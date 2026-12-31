// Conexión en tiempo real del contador de visitantes activos (WebSocket hacia un Durable Object, worker/activos.js).
// No se guarda IP, cookie ni identificador: el contador es el número de conexiones abiertas.
const texto = (m, status, extra) => new Response(m, { status, headers: Object.assign({ 'cache-control': 'no-store' }, extra || {}) });
export async function onRequest({ request, env }) {
  if (request.method !== 'GET') return texto('Método no permitido', 405, { allow: 'GET' });
  if (!/^https:\/\/((www\.)?convocatorias\.xyz|corredera-convocatorias\.pages\.dev)$/.test(request.headers.get('origin') || '')) return texto('Origen no permitido', 403);
  if (request.headers.get('upgrade') !== 'websocket') return texto('Se espera WebSocket', 426);
  if (!env.ACT) return texto('Contador no disponible', 503);
  try { return await env.ACT.get(env.ACT.idFromName('global')).fetch(request); } catch { return texto('Contador no disponible', 503); }
}
