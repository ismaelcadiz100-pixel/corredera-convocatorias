// Worker de Cloudflare: sirve con CORS el JSON que prepara GitHub Actions (rama "datos").
// La descarga de los RSS se hace en GitHub (scripts/actualizar.mjs): el plan gratuito de Workers
// se quedaba sin CPU con miles de fuentes y dejaba partes sin guardar.
const DATOS = 'https://raw.githubusercontent.com/ismaelcadiz100-pixel/corredera-convocatorias/datos/public/data/convocatorias.json';
const CAB = { 'access-control-allow-origin': '*', 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300', 'x-content-type-options': 'nosniff' };

export default {
  async fetch(req, env) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Método no permitido', { status: 405 });
    if (new URL(req.url).pathname === '/fuentes') return new Response(await env.KV.get('feeds', 'stream'), { headers: CAB });
    try {
      const r = await fetch(DATOS, { cf: { cacheTtl: 300, cacheEverything: true }, signal: AbortSignal.timeout(15000) });
      if (r.ok) return new Response(r.body, { headers: CAB });
    } catch (e) {}
    // Respaldo: última copia guardada en KV
    const copia = await env.KV.get('compuesto', 'stream');
    return copia ? new Response(copia, { headers: CAB }) : new Response('{"items":[],"feeds":[]}', { status: 503, headers: CAB });
  },
};
