// Envía el boletín semanal (el que deja scripts/boletin.mjs en boletin-salida/) con la API de Brevo.
// Necesita el secreto BREVO_API_KEY; sin él no hace nada. Variables: MODO=prueba|envio (por defecto prueba),
// EMAIL_PRUEBA (destino de la prueba), REMITENTE_EMAIL (debe estar verificado en Brevo), REMITENTE_NOMBRE, LISTA (nombre de la lista).
// prueba: crea la campaña, la manda SOLO a EMAIL_PRUEBA y la borra. envio: la manda a todos los suscritos de la lista.
import { readFileSync } from 'node:fs';

const KEY = process.env.BREVO_API_KEY;
if (!KEY) { console.log('Sin BREVO_API_KEY: no se envía nada (falta crear la cuenta de Brevo y guardar la clave como secreto).'); process.exit(0); }
const API = process.env.BREVO_API || 'https://api.brevo.com/v3';
const MODO = process.env.MODO || 'prueba', LISTA = process.env.LISTA || 'Convocatorias';
const DE = { name: process.env.REMITENTE_NOMBRE || 'Corredera de Convocatorias', email: process.env.REMITENTE_EMAIL || 'ismaelcadiz100@gmail.com' };
const DIR = process.argv[2] || 'boletin-salida';
if (!['prueba', 'envio'].includes(MODO)) throw new Error('MODO debe ser prueba o envio');
if (MODO === 'prueba' && !process.env.EMAIL_PRUEBA) throw new Error('La prueba necesita EMAIL_PRUEBA');

const api = async (metodo, ruta, cuerpo) => {
  const r = await fetch(API + ruta, { method: metodo, headers: { 'api-key': KEY, 'content-type': 'application/json', accept: 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  const t = await r.text();
  if (!r.ok) throw new Error(`Brevo ${metodo} ${ruta} -> ${r.status}: ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : {};
};
const html = readFileSync(`${DIR}/boletin.html`, 'utf8'), asunto = readFileSync(`${DIR}/asunto.txt`, 'utf8').trim();
if (!html.includes('{{ unsubscribe }}')) throw new Error('El boletín no lleva enlace de baja: no se envía');

// Lista: se busca por nombre y, si no existe, se crea en la primera carpeta de contactos.
let lista = (await api('GET', '/contacts/lists?limit=50')).lists?.find((l) => l.name === LISTA);
if (!lista) {
  const carpeta = (await api('GET', '/contacts/folders?limit=50')).folders?.[0];
  if (!carpeta) throw new Error('Brevo no tiene ninguna carpeta de contactos');
  lista = await api('POST', '/contacts/lists', { name: LISTA, folderId: carpeta.id });
  lista = { ...lista, name: LISTA };
  console.log(`Lista «${LISTA}» creada (id ${lista.id})`);
}
const suscritos = (await api('GET', `/contacts/lists/${lista.id}`)).uniqueSubscribers ?? 0;
console.log(`Lista «${LISTA}»: ${suscritos} suscriptores`);

const c = await api('POST', '/emailCampaigns', { name: `Boletín ${new Date().toISOString().slice(0, 10)} (${MODO})`, subject: asunto, sender: DE, htmlContent: html, recipients: { listIds: [lista.id] } });
if (MODO === 'prueba') {
  await api('POST', `/emailCampaigns/${c.id}/sendTest`, { emailTo: [process.env.EMAIL_PRUEBA] });
  await api('DELETE', `/emailCampaigns/${c.id}`);
  console.log('Prueba enviada solo a EMAIL_PRUEBA. Campaña de prueba borrada.');
} else {
  if (!suscritos) { await api('DELETE', `/emailCampaigns/${c.id}`); throw new Error('La lista no tiene suscriptores: no se envía'); }
  await api('POST', `/emailCampaigns/${c.id}/sendNow`);
  console.log(`Boletín enviado a ${suscritos} suscriptores: «${asunto}»`);
}
