// Worker "corredera-activos": visitantes activos y actividad EN TIEMPO REAL de convocatorias.xyz.
// Solo exporta la clase Durable Object "Activos" (la usa functions/api/activos.js de Pages).
// Cada navegador abre UN WebSocket. El servidor cuenta sesiones y difunde a todos, en conjunto y de forma anónima:
// cuántos hay, en qué sección están, y un registro de hechos reales (entrar, cambiar de sección, abrir una convocatoria, salir).
// Sin IP, sin cookies. La sesión es un código aleatorio de la pestaña (sessionStorage); el servidor solo lo usa para no contar
// dos veces a quien cambia de página y no lo guarda más allá de lo que dura la visita.
const VENTANA = 150 * 1000;   // conexión sin "ping" en 150 s = muerta (la web envía ping cada 50 s)
const GRACIA = 8 * 1000;      // al cambiar de página la conexión se cierra y se reabre: 8 s para no contarlo como salida
const TOPE_DIA = 5000;        // tope de conexiones nuevas al día (5 % de la cuota gratuita de 100.000 llamadas/día, compartida con Noticiase)
const MAX_ABIERTAS = 5000;    // anti-saturación
const MAX_MENSAJES = 150;     // mensajes por conexión (anti-abuso)
const MAX_FEED = 20;
const CATS = { empleo: 'Empleo', 'empleo-publico': 'Empleo público', oposiciones: 'Oposiciones', ayudas: 'Ayudas', becas: 'Becas', subvenciones: 'Subvenciones' };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const bonito = (s) => cap(s.replace(/-/g, ' '));
function seccion(p) {
  if (typeof p !== 'string' || p.length > 80) return 'Otras páginas';
  p = p.split('?')[0].split('#')[0].replace(/\/$/, '') || '/';
  if (p === '/') return 'Portada';
  let m = /^\/(empleo|empleo-publico|oposiciones|ayudas|becas|subvenciones)(?:\/([a-z0-9-]{1,40}))?$/.exec(p);
  if (m) return CATS[m[1]] + (m[2] ? ' · ' + bonito(m[2]) : '');
  m = /^\/zona\/([a-z0-9-]{1,40})$/.exec(p);
  if (m) return 'Zona · ' + bonito(m[1]);
  if (p === '/estadisticas') return 'Estadísticas';
  if (p === '/legal') return 'Aviso legal';
  return 'Otras páginas';
}
const base = (s) => String(s || '').split(' · ')[0];
function duracion(ms) {
  const s = Math.max(1, Math.round(ms / 1000));
  if (s < 60) return s + ' s';
  const m = Math.round(s / 60);
  return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
}
const HOY0 = () => ({ e: 0, v: 0, c: 0, s: 0, p: 0 });
const MAX_DIAS = 7;

export class Activos {
  constructor(state) {
    this.state = state; this.dia = ''; this.n = 0; this.pend = 0; this.feed = []; this.hoy = HOY0(); this.salidas = {}; this.hist = [];
    state.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    state.blockConcurrencyWhile(async () => {
      const g = await state.storage.get(['dia', 'n', 'feed', 'hoy', 'salidas', 'hist']);
      this.dia = g.get('dia') || ''; this.n = g.get('n') || 0; this.feed = g.get('feed') || []; this.hoy = g.get('hoy') || HOY0(); this.salidas = g.get('salidas') || {}; this.hist = g.get('hist') || [];
    });
  }
  guardar() { return this.state.storage.put({ dia: this.dia, n: this.n, feed: this.feed, hoy: this.hoy, salidas: this.salidas, hist: this.hist }); }
  hecho(m) { this.feed.unshift({ t: Date.now(), m }); if (this.feed.length > MAX_FEED) this.feed.length = MAX_FEED; }
  cambioDia(ahora) {
    const dia = new Date(ahora).toISOString().slice(0, 10);
    if (dia !== this.dia) {
      if (this.dia) { this.hist.push(Object.assign({ d: this.dia }, this.hoy)); if (this.hist.length > MAX_DIAS) this.hist.splice(0, this.hist.length - MAX_DIAS); }
      this.dia = dia; this.n = 0; this.pend = 20; this.hoy = HOY0();
    }
  }
  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Se espera WebSocket', { status: 426 });
    const ahora = Date.now();
    this.cambioDia(ahora);
    if (this.n >= TOPE_DIA || this.state.getWebSockets().length >= MAX_ABIERTAS) return new Response('Contador en pausa', { status: 503, headers: { 'retry-after': '600' } });
    this.n++;
    const [cliente, servidor] = Object.values(new WebSocketPair());
    this.state.acceptWebSocket(servidor);
    servidor.serializeAttachment({ t: ahora, k: '', sec: '', ini: 0, pags: 0, q: 0 });
    await this.difundir();
    return new Response(null, { status: 101, webSocket: cliente });
  }
  vivos() {
    const ahora = Date.now(), vivos = [];
    for (const ws of this.state.getWebSockets()) {
      if (ws.readyState !== 1) continue;
      const t = this.state.getWebSocketAutoResponseTimestamp(ws);
      const a = ws.deserializeAttachment() || {};
      const base = t ? t.getTime() : a.t || 0;
      if (ahora - base < VENTANA) vivos.push(ws);
      else { try { ws.close(1001, 'inactivo'); } catch {} }
    }
    return vivos;
  }
  async salidasCaducadas() {
    const ahora = Date.now();
    for (const [k, p] of Object.entries(this.salidas)) {
      if (p.hasta > ahora) continue;
      delete this.salidas[k];
      this.hoy.s++;
      this.hecho('Alguien salió · estuvo ' + duracion(p.hasta - GRACIA - p.ini) + ' y vio ' + p.pags + (p.pags === 1 ? ' página' : ' páginas'));
    }
  }
  async difundir(cambio = true) {
    this.cambioDia(Date.now());
    await this.salidasCaducadas();
    const v = this.vivos(), ks = new Set(), sec = {};
    let sinId = 0;
    for (const ws of v) {
      const a = ws.deserializeAttachment() || {};
      if (!a.k) { sinId++; continue; }
      if (ks.has(a.k)) continue;
      ks.add(a.k);
      const b = base(a.sec) || 'Otras páginas'; sec[b] = (sec[b] || 0) + 1;
    }
    const enGracia = Object.keys(this.salidas).filter((k) => !ks.has(k)).length;
    const total = ks.size + sinId + enGracia;
    if (total > (this.hoy.p || 0)) { this.hoy.p = total; cambio = true; }
    const msg = JSON.stringify({ n: total, sec, hoy: this.hoy, hist: this.hist, feed: this.feed });
    for (const ws of v) { try { ws.send(msg); } catch {} }
    if (cambio) await this.guardar();
    let t = Infinity;
    for (const p of Object.values(this.salidas)) t = Math.min(t, p.hasta);
    if (v.length) t = Math.min(t, Date.now() + 60000);
    const cur = await this.state.storage.getAlarm();
    if (t === Infinity) { if (cur) await this.state.storage.deleteAlarm(); }
    else if (!cur || t < cur) await this.state.storage.setAlarm(Math.max(t, Date.now() + 100));
  }
  async webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > 300) return;
    let d; try { d = JSON.parse(msg); } catch { return; }
    const a = ws.deserializeAttachment() || {};
    if (++a.q > MAX_MENSAJES) { try { ws.close(1008, 'demasiados mensajes'); } catch {} return; }
    const ahora = Date.now();
    if (d.t === 'h') {
      if (typeof d.k !== 'string' || !/^[a-z0-9]{8,24}$/.test(d.k)) return;
      const sec = seccion(d.p);
      const previa = this.salidas[d.k];
      const abierta = this.state.getWebSockets().some((w) => w !== ws && w.readyState === 1 && (w.deserializeAttachment() || {}).k === d.k);
      if (previa) { delete this.salidas[d.k]; a.ini = previa.ini; a.pags = previa.pags + 1; this.hoy.v++; this.hecho('Alguien pasó a ' + sec); }
      else if (abierta || (a.k === d.k && a.ini)) { a.ini = a.ini || ahora; a.pags = (a.pags || 0) + 1; this.hoy.v++; this.hecho('Alguien pasó a ' + sec); }
      else { a.ini = ahora; a.pags = 1; this.hoy.e++; this.hoy.v++; this.hecho('Alguien entró en la web · ' + sec); }
      a.k = d.k; a.sec = sec; ws.serializeAttachment(a);
    } else if (d.t === 'c') {
      if (!a.k) return;
      this.hoy.c++; this.hecho('Alguien abrió una convocatoria · ' + (a.sec || 'Otras páginas')); ws.serializeAttachment(a);
    } else return;
    await this.difundir();
  }
  async webSocketClose(ws, code) {
    const a = ws.deserializeAttachment() || {};
    try { ws.close(code && code !== 1005 && code !== 1006 ? code : 1000, 'adios'); } catch {}
    if (a.k) this.salidas[a.k] = { ini: a.ini || Date.now(), pags: a.pags || 1, hasta: Date.now() + GRACIA };
    await this.difundir();
  }
  async webSocketError(ws) { await this.webSocketClose(ws, 1006); }
  async alarm() { await this.difundir(false); }
}
export default { fetch: () => new Response('No encontrado', { status: 404 }) };
