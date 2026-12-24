// Todas las fuentes posibles. Solo se publican las que dan noticias (lo decide actualizar.mjs en cada ejecución).
import { readFileSync } from 'node:fs';
import { consultas } from './consultas.mjs';
import { MUNICIPIOS } from './zonas.mjs';
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const bing = [], google = [], vistas = new Set();
const add = (id, nombre, q, cat) => { const k = slug(q); if (!vistas.has(k)) { vistas.add(k); bing.push({ id, nombre, q, cat, motor: 'bing' }); } };
for (const [id, nombre, q, cat] of JSON.parse(readFileSync(new URL('./fuentes.json', import.meta.url)))) add(id, nombre, q, cat);

const PROV = ['Álava', 'Albacete', 'Alicante', 'Almería', 'Asturias', 'Ávila', 'Badajoz', 'Baleares', 'Barcelona', 'Burgos', 'Cáceres', 'Cádiz', 'Cantabria', 'Castellón', 'Ciudad Real', 'Córdoba', 'A Coruña', 'Cuenca', 'Girona', 'Granada', 'Guadalajara', 'Gipuzkoa', 'Huelva', 'Huesca', 'Jaén', 'León', 'Lleida', 'Lugo', 'Madrid', 'Málaga', 'Murcia', 'Navarra', 'Ourense', 'Palencia', 'Las Palmas', 'Pontevedra', 'La Rioja', 'Salamanca', 'Tenerife', 'Segovia', 'Sevilla', 'Soria', 'Tarragona', 'Teruel', 'Toledo', 'Valencia', 'Valladolid', 'Bizkaia', 'Zamora', 'Zaragoza', 'Ceuta', 'Melilla'];
const CCAA = ['Andalucía', 'Aragón', 'Canarias', 'Castilla-La Mancha', 'Castilla y León', 'Cataluña', 'Comunidad Valenciana', 'Extremadura', 'Galicia', 'País Vasco'];
// Consultas cortas: las largas casi siempre devuelven noticias repetidas o de otra zona
const CORTAS = [['oposiciones', 'oposiciones'], ['plazas', 'oposiciones'], ['bolsa de trabajo', 'empleo-publico'], ['empleo público', 'empleo-publico'], ['oferta de empleo', 'empleo'], ['empleo', 'empleo'], ['ayudas', 'ayudas'], ['subvenciones', 'subvenciones'], ['becas', 'becas'], ['convocatoria', 'auto'], ['cursos desempleados', 'empleo'], ['contratación ayuntamiento', 'empleo']];
for (const z of [...PROV, ...CCAA]) for (const [t, c] of CORTAS) add(`c-${slug(z)}-${slug(t)}`, `${z}: ${t}`, `${t} ${z}`, c);
for (const z of [...PROV, ...CCAA]) for (const [t, c] of [['policía local plazas', 'oposiciones'], ['bomberos plazas', 'oposiciones'], ['universidad becas', 'becas'], ['diputación ayudas', 'ayudas'], ['diputación subvenciones', 'subvenciones'], ['ayudas alquiler', 'ayudas'], ['ayudas autónomos', 'ayudas'], ['ayudas agricultura', 'ayudas'], ['ayudas empresas', 'subvenciones'], ['plan de empleo', 'empleo'], ['feria de empleo', 'empleo'], ['oposiciones sanidad', 'oposiciones'], ['oposiciones docentes', 'oposiciones'], ['bono consumo', 'ayudas'], ['ayudas vivienda', 'ayudas'], ['ayudas familias', 'ayudas']]) add(`d-${slug(z)}-${slug(t)}`, `${z}: ${t}`, `${t} ${z}`, c);
for (const m of MUNICIPIOS) for (const [t, c] of [['oposiciones', 'oposiciones'], ['plazas ayuntamiento', 'oposiciones'], ['empleo ayuntamiento', 'empleo'], ['ayudas ayuntamiento', 'ayudas'], ['subvenciones ayuntamiento', 'subvenciones'], ['becas', 'becas'], ['bolsa de trabajo', 'empleo-publico']]) add(`m-${slug(m)}-${slug(t)}`, `${m}: ${t}`, `${t} ${m}`, c);
for (const c of consultas) google.push({ id: 'g-' + c.id, nombre: 'Google: ' + c.name, q: c.q, cat: c.cat, motor: 'google' });
export const candidatas = { bing, google };
