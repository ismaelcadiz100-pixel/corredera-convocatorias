// Worker de Cloudflare: sirve con CORS el JSON que prepara GitHub Actions (rama "datos").
// La descarga de los RSS se hace en GitHub (scripts/actualizar.mjs): el plan gratuito de Workers
// se quedaba sin CPU con miles de fuentes y dejaba partes sin guardar.
const DATOS = 'https://raw.githubusercontent.com/ismaelcadiz100-pixel/corredera-convocatorias/datos/public/data/convocatorias.json';
const CAB = { 'access-control-allow-origin': '*', 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'cross-origin-resource-policy': 'cross-origin', 'content-security-policy': "default-src 'none'; frame-ancestors 'none'", 'strict-transport-security': 'max-age=15552000; includeSubDomains' };

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, HEAD', 'access-control-max-age': '86400' } });
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Método no permitido', { status: 405, headers: { allow: 'GET, HEAD, OPTIONS' } });
    const ruta = new URL(req.url).pathname;
    if (ruta !== '/' && ruta !== '/fuentes') return new Response('No encontrado', { status: 404, headers: { 'x-content-type-options': 'nosniff' } });
    if (ruta === '/fuentes') { const f = await env.KV.get('feeds', 'stream'); return f ? new Response(f, { headers: CAB }) : new Response('[]', { status: 503, headers: CAB }); }
    try {
      const r = await fetch(DATOS, { cf: { cacheTtl: 300, cacheEverything: true }, signal: AbortSignal.timeout(15000) });
      if (r.ok) return new Response(r.body, { headers: CAB });
    } catch (e) {}
    // Respaldo: última copia guardada en KV
    const copia = await env.KV.get('compuesto', 'stream');
    return copia ? new Response(copia, { headers: CAB }) : new Response('{"items":[],"feeds":[]}', { status: 503, headers: CAB });
  },
};
