// Alta en el boletín: guarda el correo como "pendiente" en D1 (binding DB_BOLETIN). El correo de confirmación lo envía después
// el workflow correo-confirmaciones.yml; hasta que la persona pulse el enlace no recibe el boletín (doble confirmación).
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const token = () => [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return json({ ok: false, error: 'Método no permitido' }, 405);
  if (!/^https:\/\/((www\.)?convocatorias\.xyz|corredera-convocatorias\.pages\.dev)$/.test(request.headers.get('origin') || '')) return json({ ok: false, error: 'Origen no permitido' }, 403);
  if (!env.DB_BOLETIN) return json({ ok: false, error: 'Boletín no disponible' }, 503);
  let d; try { d = await request.json(); } catch { return json({ ok: false, error: 'Datos no válidos' }, 400); }
  if (d.web) return json({ ok: true }); // campo trampa para bots: se finge que fue bien
  const email = String(d.email || '').trim().toLowerCase();
  if (email.length > 120 || !/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/.test(email)) return json({ ok: false, error: 'Escribe un correo válido' }, 400);
  const ahora = new Date().toISOString();
  const fila = await env.DB_BOLETIN.prepare('SELECT estado FROM suscriptores WHERE email = ?').bind(email).first();
  if (!fila) await env.DB_BOLETIN.prepare('INSERT INTO suscriptores (email, token, creado) VALUES (?, ?, ?)').bind(email, token(), ahora).run();
  else if (fila.estado === 'baja') await env.DB_BOLETIN.prepare("UPDATE suscriptores SET estado='pendiente', token=?, confirmacion_enviada=0, creado=? WHERE email=?").bind(token(), ahora, email).run();
  // Si ya estaba pendiente o activo no se hace nada; la respuesta es la misma para no revelar quién está apuntado.
  return json({ ok: true });
}
