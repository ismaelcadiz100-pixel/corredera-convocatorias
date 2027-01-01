// Baja del boletín: enlace del correo (GET, con botón de confirmar) y baja de un clic de Gmail (POST, cabecera List-Unsubscribe-Post).
import { pagina } from './_pagina.js';
export async function onRequest({ request, env }) {
  const t = new URL(request.url).searchParams.get('t') || '';
  if (!env.DB_BOLETIN || !/^[0-9a-f]{48}$/.test(t)) return pagina('Enlace no válido', 'Este enlace no es válido.', 400);
  const baja = () => env.DB_BOLETIN.prepare("UPDATE suscriptores SET estado='baja' WHERE token=?").bind(t).run();
  if (request.method === 'POST') { await baja(); return new Response('ok', { headers: { 'cache-control': 'no-store' } }); }
  if (request.method !== 'GET') return new Response('Método no permitido', { status: 405, headers: { allow: 'GET, POST' } });
  if (new URL(request.url).searchParams.get('ok') === '1') { await baja(); return pagina('Baja realizada', 'Te hemos dado de baja del boletín. No recibirás más correos.'); }
  return pagina('Darte de baja', 'Pulsa el botón para dejar de recibir el boletín.', 200, `<p><a class="b" href="?t=${t}&ok=1">Darme de baja</a></p>`);
}
