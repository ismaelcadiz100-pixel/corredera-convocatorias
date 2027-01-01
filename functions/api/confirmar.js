// Enlace del correo de confirmación: pasa al suscriptor de "pendiente" a "activo".
import { pagina } from './_pagina.js';
export async function onRequest({ request, env }) {
  const t = new URL(request.url).searchParams.get('t') || '';
  if (!env.DB_BOLETIN || !/^[0-9a-f]{48}$/.test(t)) return pagina('Enlace no válido', 'Este enlace no es válido o ha caducado.', 400);
  const r = await env.DB_BOLETIN.prepare("UPDATE suscriptores SET estado='activo', confirmado=? WHERE token=? AND estado IN ('pendiente','activo')").bind(new Date().toISOString(), t).run();
  return r.meta.changes ? pagina('Suscripción confirmada', 'Ya estás apuntado al boletín semanal de convocatorias. Puedes darte de baja en cualquier momento desde el enlace que lleva cada correo.') : pagina('Enlace no válido', 'Este enlace no es válido o ya no está activo.', 400);
}
