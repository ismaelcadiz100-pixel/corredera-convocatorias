// Envío de correo del boletín con el Gmail de Ismael a través de un Google Apps Script (scripts/apps-script/correo.gs) y lectura de suscriptores en D1.
// Los correos de los suscriptores viven SOLO en la base de datos de Cloudflare: este script no los imprime nunca
// (ni en los registros de Actions) y el repositorio no los guarda.
// Uso: node scripts/correo.mjs confirmaciones | boletin [carpeta] | prueba <correo> [carpeta]
// Variables: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, CORREO_URL (URL de la aplicación web del Apps Script), CORREO_CLAVE.
// Límite de Google para cuentas gmail.com: 100 destinatarios al día. Las confirmaciones van primero; el boletín sigue al día siguiente si no cupo.
import { readFileSync } from 'node:fs';

const WEB = 'https://convocatorias.xyz', BD = 'corredera-boletin';
const [modo, a, b] = process.argv.slice(2);
const { CLOUDFLARE_API_TOKEN: TOKEN, CLOUDFLARE_ACCOUNT_ID: CUENTA, CORREO_URL: URL_AS, CORREO_CLAVE: CLAVE } = process.env;
if (!URL_AS || !CLAVE) { console.log('Falta CORREO_URL o CORREO_CLAVE (Apps Script sin crear o sin guardar como secreto): no se envía nada.'); process.exit(0); }
const enlace = (t, ruta) => `${WEB}/api/${ruta}?t=${t}`;
const quitaCorreo = (s) => String(s).replace(/\S+@\S+/g, '<correo>').slice(0, 120);

const apps = async (cuerpo) => {
  const r = await fetch(URL_AS, { method: 'POST', redirect: 'follow', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ clave: CLAVE, ...cuerpo }) });
  const j = await r.json().catch(() => null);
  if (!j?.ok) throw new Error('Apps Script: ' + (j?.error || r.status));
  return j;
};
let dbId;
const cf = async (metodo, ruta, cuerpo) => {
  const r = await fetch('https://api.cloudflare.com/client/v4/accounts/' + CUENTA + ruta, { method: metodo, headers: { authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok || j.success === false) throw new Error(`Cloudflare ${ruta} -> ${r.status}`); return j.result;
};
const sql = async (q, params = []) => {
  if (!dbId) { const l = await cf('GET', '/d1/database?name=' + BD); dbId = l.find((d) => d.name === BD)?.uuid; if (!dbId) throw new Error('No existe la base de datos ' + BD); }
  return (await cf('POST', `/d1/database/${dbId}/query`, { sql: q, params }))[0].results || [];
};
// Envía en lotes de 50 (máximo del Apps Script); devuelve, por mensaje, si salió. Llama a alHecho(mensaje) por cada envío correcto.
const enviar = async (mensajes, alHecho) => {
  let n = 0;
  for (let i = 0; i < mensajes.length; i += 50) {
    const lote = mensajes.slice(i, i + 50);
    const r = await apps({ mensajes: lote.map((m) => ({ para: m.para, asunto: m.asunto, texto: m.texto, html: m.html })) });
    for (let k = 0; k < lote.length; k++) if (r.enviados[k]) { n++; await alHecho(lote[k]); }
    if (r.restante < 1) break;
  }
  return n;
};
const lunes = () => { const d = new Date(); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };

if (modo === 'confirmaciones') {
  const pend = await sql("SELECT id, email, token FROM suscriptores WHERE estado='pendiente' AND confirmacion_enviada=0 LIMIT 50");
  if (!pend.length) { console.log('Sin confirmaciones pendientes'); process.exit(0); }
  const n = await enviar(pend.map((s) => ({ id: s.id, para: s.email, asunto: 'Confirma tu suscripción al boletín de convocatorias',
    texto: `Hola:\n\nPara recibir cada semana las convocatorias nuevas (empleo, ayudas, becas y oposiciones), confirma tu correo en este enlace:\n\n${enlace(s.token, 'confirmar')}\n\nSi no has sido tú, ignora este mensaje: no recibirás nada.\n\nConvocatorias.xyz`,
    html: `<p>Hola:</p><p>Para recibir cada semana las convocatorias nuevas (empleo, ayudas, becas y oposiciones), confirma tu correo:</p><p><a href="${enlace(s.token, 'confirmar')}" style="background:#0b6bcb;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Confirmar suscripción</a></p><p style="color:#667;font-size:13px">Si no has sido tú, ignora este mensaje: no recibirás nada.</p>` })),
    (m) => sql('UPDATE suscriptores SET confirmacion_enviada=1 WHERE id=?', [m.id]));
  console.log(`Confirmaciones enviadas: ${n} de ${pend.length}`);
} else if (modo === 'boletin' || modo === 'prueba') {
  const dir = (modo === 'prueba' ? b : a) || 'boletin-salida';
  const html = readFileSync(`${dir}/boletin.html`, 'utf8'), txt = readFileSync(`${dir}/boletin.txt`, 'utf8'), asunto = readFileSync(`${dir}/asunto.txt`, 'utf8').trim();
  if (!html.includes('__BAJA__')) throw new Error('El boletín no lleva enlace de baja: no se envía');
  const semana = lunes();
  const destinos = modo === 'prueba' ? [{ id: 0, email: a, token: '0'.repeat(48) }] : await sql("SELECT id, email, token FROM suscriptores WHERE estado='activo' AND (ultimo_boletin IS NULL OR ultimo_boletin <> ?)", [semana]);
  if (!destinos.length) { console.log('No hay suscriptores pendientes de este boletín.'); process.exit(0); }
  const n = await enviar(destinos.map((s) => { const baja = enlace(s.token, 'baja'); return { id: s.id, para: s.email, asunto: (modo === 'prueba' ? '[PRUEBA] ' : '') + asunto, html: html.replaceAll('__BAJA__', baja), texto: txt + `\nDarte de baja: ${baja}\n` }; }),
    (m) => modo === 'prueba' ? null : sql('UPDATE suscriptores SET ultimo_boletin=? WHERE id=?', [semana, m.id]));
  console.log(`${modo === 'prueba' ? 'Prueba' : 'Boletín'}: ${n} enviados de ${destinos.length}${n < destinos.length ? ' (el resto sale en la próxima ejecución: límite diario de Google)' : ''}`);
} else { console.log('Uso: node scripts/correo.mjs confirmaciones | boletin [carpeta] | prueba <correo> [carpeta]'); process.exit(1); }
