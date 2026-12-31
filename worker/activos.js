// Worker "corredera-activos": contador de visitantes activos de convocatorias.xyz EN TIEMPO REAL.
// Solo exporta la clase Durable Object "Activos" (la usa functions/api/activos.js de Pages).
// Cada navegador abre UN WebSocket: el contador es el número de conexiones abiertas y se difunde al entrar o salir alguien.
// Sin IP, sin cookies, sin identificadores: solo conexiones abiertas. WebSockets con hibernación: el objeto duerme entre eventos.
const VENTANA = 150 * 1000;   // una conexión sin "ping" en 150 s se da por muerta (la web envía ping cada 50 s)
const TOPE_DIA = 6000;        // tope de conexiones nuevas al día: protege la cuota gratuita de 100.000 llamadas/día compartida con Noticiase
const MAX_ABIERTAS = 5000;    // anti-saturación

export class Activos {
  constructor(state) {
    this.state = state; this.dia = ''; this.n = 0; this.pend = 0;
    state.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    state.blockConcurrencyWhile(async () => {
      const g = await state.storage.get(['dia', 'n']);
      this.dia = g.get('dia') || ''; this.n = g.get('n') || 0;
    });
  }
  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Se espera WebSocket', { status: 426 });
    const ahora = Date.now(), dia = new Date(ahora).toISOString().slice(0, 10);
    if (dia !== this.dia) { this.dia = dia; this.n = 0; this.pend = 20; }
    if (this.n >= TOPE_DIA || this.state.getWebSockets().length >= MAX_ABIERTAS) return new Response('Contador en pausa', { status: 503, headers: { 'retry-after': '600' } });
    this.n++;
    if (++this.pend >= 20) { this.pend = 0; await this.state.storage.put({ dia: this.dia, n: this.n }); }
    const [cliente, servidor] = Object.values(new WebSocketPair());
    this.state.acceptWebSocket(servidor);
    servidor.serializeAttachment({ t: ahora });
    await this.difundir();
    return new Response(null, { status: 101, webSocket: cliente });
  }
  vivos() {
    const ahora = Date.now(), vivos = [];
    for (const ws of this.state.getWebSockets()) {
      if (ws.readyState !== 1) continue;
      const t = this.state.getWebSocketAutoResponseTimestamp(ws);
      const base = t ? t.getTime() : (ws.deserializeAttachment() || {}).t || 0;
      if (ahora - base < VENTANA) vivos.push(ws);
      else { try { ws.close(1001, 'inactivo'); } catch {} }
    }
    return vivos;
  }
  async difundir() {
    const v = this.vivos(), msg = JSON.stringify({ n: v.length });
    for (const ws of v) { try { ws.send(msg); } catch {} }
    if (v.length) { if (!(await this.state.storage.getAlarm())) await this.state.storage.setAlarm(Date.now() + 60000); }
    else await this.state.storage.deleteAlarm();
  }
  async webSocketMessage() {}
  async webSocketClose(ws, code) { try { ws.close(code && code !== 1005 && code !== 1006 ? code : 1000, 'adios'); } catch {} await this.difundir(); }
  async webSocketError() { await this.difundir(); }
  async alarm() { await this.difundir(); }
}
export default { fetch: () => new Response('No encontrado', { status: 404 }) };
