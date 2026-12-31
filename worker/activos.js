// Worker "corredera-activos": contador de visitantes activos de convocatorias.xyz.
// Solo exporta la clase Durable Object "Activos" (la usa la función functions/api/activos.js de Pages).
// Todo se guarda en memoria: id anónimo aleatorio de cada pestaña + hora del último aviso. Sin IP, sin cookies, sin datos personales.
const VENTANA = 150 * 1000;   // activo = ha avisado en los últimos 150 s (la web avisa cada 60 s si la pestaña está a la vista)
const TOPE_DIA = 6000;        // tope de avisos al día: protege la cuota gratuita de 100.000 llamadas/día compartida con Noticiase
const MAX_ACTIVOS = 5000;     // anti-saturación
const json = (o) => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export class Activos {
  constructor(state) {
    this.st = state.storage; this.v = new Map(); this.dia = ''; this.n = 0; this.pend = 0;
    state.blockConcurrencyWhile(async () => {
      const g = await this.st.get(['dia', 'n']);
      this.dia = g.get('dia') || ''; this.n = g.get('n') || 0;
    });
  }
  async fetch(req) {
    let s; try { s = (await req.json()).s; } catch { return json({ off: true }); }
    if (typeof s !== 'string' || !/^[a-z0-9]{8,24}$/.test(s)) return json({ off: true });
    const ahora = Date.now(), dia = new Date(ahora).toISOString().slice(0, 10);
    if (dia !== this.dia) { this.dia = dia; this.n = 0; this.pend = 20; }
    if (this.n >= TOPE_DIA) return json({ off: true });
    this.n++;
    if (++this.pend >= 20) { this.pend = 0; await this.st.put({ dia: this.dia, n: this.n }); }
    for (const [k, t] of this.v) if (ahora - t > VENTANA) this.v.delete(k);
    if (this.v.size >= MAX_ACTIVOS && !this.v.has(s)) return json({ off: true });
    this.v.set(s, ahora);
    return json({ n: this.v.size });
  }
}
export default { fetch: () => new Response('No encontrado', { status: 404 }) };
