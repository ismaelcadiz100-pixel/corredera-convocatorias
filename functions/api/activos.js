// Aviso de "sigo aquí" de cada visitante (una vez por minuto, solo con la pestaña a la vista) y respuesta con los activos ahora.
// El conteo vive en un Durable Object (worker/activos.js). No se guarda IP ni cookie; solo un id aleatorio por pestaña, en memoria 150 s.
const CAB = { 'content-type': 'application/json', 'cache-control': 'no-store' };
const resp = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: CAB });
export async function onRequestPost({ request, env }) {
  if (!/^https:\/\/((www\.)?convocatorias\.xyz|corredera-convocatorias\.pages\.dev)$/.test(request.headers.get('origin') || '')) return resp({ off: true }, 403);
  let s;
  try { const t = await request.text(); if (t.length > 100) throw 0; s = JSON.parse(t).s; } catch { return resp({ off: true }, 400); }
  if (typeof s !== 'string' || !/^[a-z0-9]{8,24}$/.test(s)) return resp({ off: true }, 400);
  if (!env.ACT) return resp({ off: true });
  try {
    const r = await env.ACT.get(env.ACT.idFromName('global')).fetch('https://activos/', { method: 'POST', body: JSON.stringify({ s }) });
    return new Response(r.body, { headers: CAB });
  } catch { return resp({ off: true }); }
}
export const onRequest = () => new Response('Método no permitido', { status: 405, headers: { allow: 'POST' } });
