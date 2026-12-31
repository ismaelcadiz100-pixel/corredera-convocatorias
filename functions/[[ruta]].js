// Sirve las páginas por categoría y territorio, las estadísticas, los RSS, el sitemap y los datos del buscador.
// Las prepara scripts/paginas.mjs en cada descarga y se guardan en la rama "datos": aquí solo se entregan.
// Qué rutas pasan por aquí lo decide public/_routes.json; el resto son archivos normales.
const RAIZ = 'https://raw.githubusercontent.com/ismaelcadiz100-pixel/corredera-convocatorias/datos/public/data/paginas';
const CSP = "default-src 'none'; script-src 'self' 'sha256-JPqIEexREuAFAK8nYeKkABcd80KWu0ql0SaKaB11ZIo=' 'sha256-1j8mgSauTCj64F9p6W4Z9pue5zJQfIGYuz9nu/rj+/Q=' https://static.cloudflareinsights.com; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self' wss://convocatorias.xyz wss://www.convocatorias.xyz wss://corredera-convocatorias.pages.dev https://cloudflareinsights.com; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests";

export async function onRequest({ request, next }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Método no permitido', { status: 405, headers: { allow: 'GET, HEAD' } });
  const url = new URL(request.url), ruta = url.pathname;
  if (ruta.length > 1 && ruta.endsWith('/')) return Response.redirect(url.origin + ruta.slice(0, -1) + url.search, 301);
  const xml = ruta.endsWith('.xml'), json = ruta.startsWith('/datos/');
  if (!/^(\/[a-z0-9-]+){1,2}(\.xml)?$/.test(ruta) && !/^\/datos\/(lista|enlaces|noticias)\.json$/.test(ruta)) return next();
  let r;
  for (let i = 0; i < 2; i++) {
    try { r = await fetch(RAIZ + ruta + (xml || json ? '' : '.html'), { cf: { cacheTtlByStatus: { '200-299': 300, 404: 60, '500-599': 0 }, cacheEverything: true }, signal: AbortSignal.timeout(8000) }); } catch { r = null; }
    if (r && (r.ok || r.status === 404)) break;
  }
  if (r?.status === 404 || (!r?.ok && ruta === '/sitemap.xml')) return next();
  if (!r?.ok) return new Response('Página en mantenimiento. Vuelve a intentarlo en un minuto.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '60' } });
  const tipo = json ? 'application/json' : !xml ? 'text/html' : ruta.startsWith('/rss/') ? 'application/rss+xml' : 'application/xml';
  return new Response(r.body, { headers: { 'content-type': tipo + '; charset=utf-8', 'cache-control': 'public, max-age=300', 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-resource-policy': 'same-site', 'x-permitted-cross-domain-policies': 'none', 'referrer-policy': 'strict-origin-when-cross-origin', 'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=(), gyroscope=(), magnetometer=(), serial=(), hid=(), midi=()' } });
}
