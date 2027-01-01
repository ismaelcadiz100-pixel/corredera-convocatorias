// Crea (si no existe) la base de datos D1 de suscriptores, aplica el esquema y la conecta a Pages como DB_BOLETIN.
// Es idempotente. Se lanza desde el workflow "Preparar base de datos del boletín" con el token de Cloudflare del repositorio.
import { readFileSync } from 'node:fs';
const { CLOUDFLARE_API_TOKEN: TOKEN, CLOUDFLARE_ACCOUNT_ID: CUENTA, CF_PAGES_PROJECT: PROYECTO = 'corredera-convocatorias' } = process.env;
const BD = 'corredera-boletin';
const cf = async (metodo, ruta, cuerpo) => {
  const r = await fetch('https://api.cloudflare.com/client/v4/accounts/' + CUENTA + ruta, { method: metodo, headers: { authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.success === false) throw new Error(`Cloudflare ${metodo} ${ruta} -> ${r.status} ${JSON.stringify(j.errors || []).slice(0, 300)}`);
  return j.result;
};
let bd = (await cf('GET', '/d1/database?name=' + BD)).find((d) => d.name === BD);
if (!bd) { bd = await cf('POST', '/d1/database', { name: BD }); console.log('Base de datos creada'); } else console.log('La base de datos ya existe');
for (const q of readFileSync(new URL('../migraciones/suscriptores.sql', import.meta.url), 'utf8').replace(/--.*$/gm, '').split(';').map((s) => s.trim()).filter(Boolean)) await cf('POST', `/d1/database/${bd.uuid}/query`, { sql: q });
console.log('Esquema aplicado');
const proyecto = await cf('GET', '/pages/projects/' + PROYECTO);
const prod = proyecto.deployment_configs.production, prev = proyecto.deployment_configs.preview;
if (prod.d1_databases?.DB_BOLETIN?.id === bd.uuid) console.log('Pages ya tiene la conexión DB_BOLETIN');
else {
  await cf('PATCH', '/pages/projects/' + PROYECTO, { deployment_configs: { preview: prev, production: { ...prod, d1_databases: { ...(prod.d1_databases || {}), DB_BOLETIN: { id: bd.uuid } } } } });
  const despues = (await cf('GET', '/pages/projects/' + PROYECTO)).deployment_configs.production;
  if (despues.d1_databases?.DB_BOLETIN?.id !== bd.uuid) throw new Error('La conexión DB_BOLETIN no quedó guardada');
  for (const k of Object.keys(prod.durable_object_namespaces || {})) if (!despues.durable_object_namespaces?.[k]) throw new Error('Se perdió la conexión ' + k + ' de Pages: revisar a mano');
  console.log('Conexión DB_BOLETIN añadida a Pages (la aplica el siguiente despliegue)');
}
