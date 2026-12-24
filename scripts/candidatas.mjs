// Todas las fuentes posibles. Solo se publican las que dan noticias (lo decide actualizar.mjs en cada ejecución).
import { readFileSync } from 'node:fs';
import { consultas } from './consultas.mjs';
import { MUNICIPIOS } from './zonas.mjs';
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const bing = [], google = [], vistas = new Set();
const add = (id, nombre, q, cat, mas) => { const k = slug(q); if (!vistas.has(k)) { vistas.add(k); bing.push({ id, nombre, q, cat, motor: 'bing', ...mas }); } };
for (const [id, nombre, q, cat] of JSON.parse(readFileSync(new URL('./fuentes.json', import.meta.url)))) add(id, nombre, q, cat);

const PROV = ['Álava', 'Albacete', 'Alicante', 'Almería', 'Asturias', 'Ávila', 'Badajoz', 'Baleares', 'Barcelona', 'Burgos', 'Cáceres', 'Cádiz', 'Cantabria', 'Castellón', 'Ciudad Real', 'Córdoba', 'A Coruña', 'Cuenca', 'Girona', 'Granada', 'Guadalajara', 'Gipuzkoa', 'Huelva', 'Huesca', 'Jaén', 'León', 'Lleida', 'Lugo', 'Madrid', 'Málaga', 'Murcia', 'Navarra', 'Ourense', 'Palencia', 'Las Palmas', 'Pontevedra', 'La Rioja', 'Salamanca', 'Tenerife', 'Segovia', 'Sevilla', 'Soria', 'Tarragona', 'Teruel', 'Toledo', 'Valencia', 'Valladolid', 'Bizkaia', 'Zamora', 'Zaragoza', 'Ceuta', 'Melilla'];
const CCAA = ['Andalucía', 'Aragón', 'Canarias', 'Castilla-La Mancha', 'Castilla y León', 'Cataluña', 'Comunidad Valenciana', 'Extremadura', 'Galicia', 'País Vasco'];
// Consultas cortas: las largas casi siempre devuelven noticias repetidas o de otra zona
const CORTAS = [['oposiciones', 'oposiciones'], ['plazas', 'oposiciones'], ['bolsa de trabajo', 'empleo-publico'], ['empleo público', 'empleo-publico'], ['oferta de empleo', 'empleo'], ['empleo', 'empleo'], ['ayudas', 'ayudas'], ['subvenciones', 'subvenciones'], ['becas', 'becas'], ['convocatoria', 'auto'], ['cursos desempleados', 'empleo'], ['contratación ayuntamiento', 'empleo']];
for (const z of [...PROV, ...CCAA]) for (const [t, c] of CORTAS) add(`c-${slug(z)}-${slug(t)}`, `${z}: ${t}`, `${t} ${z}`, c);
for (const z of [...PROV, ...CCAA]) for (const [t, c] of [['policía local plazas', 'oposiciones'], ['bomberos plazas', 'oposiciones'], ['universidad becas', 'becas'], ['diputación ayudas', 'ayudas'], ['diputación subvenciones', 'subvenciones'], ['ayudas alquiler', 'ayudas'], ['ayudas autónomos', 'ayudas'], ['ayudas agricultura', 'ayudas'], ['ayudas empresas', 'subvenciones'], ['plan de empleo', 'empleo'], ['feria de empleo', 'empleo'], ['oposiciones sanidad', 'oposiciones'], ['oposiciones docentes', 'oposiciones'], ['bono consumo', 'ayudas'], ['ayudas vivienda', 'ayudas'], ['ayudas familias', 'ayudas']]) add(`d-${slug(z)}-${slug(t)}`, `${z}: ${t}`, `${t} ${z}`, c);
for (const m of MUNICIPIOS) for (const [t, c] of [['oposiciones', 'oposiciones'], ['plazas ayuntamiento', 'oposiciones'], ['empleo ayuntamiento', 'empleo'], ['ayudas ayuntamiento', 'ayudas'], ['subvenciones ayuntamiento', 'subvenciones'], ['becas', 'becas'], ['bolsa de trabajo', 'empleo-publico']]) add(`m-${slug(m)}-${slug(t)}`, `${m}: ${t}`, `${t} ${m}`, c);
// Tanda: más temas cortos por comunidad y provincia
const TEMAS = [['ayudas natalidad', 'ayudas'], ['ayudas dependencia', 'ayudas'], ['ayudas discapacidad', 'ayudas'], ['ayudas mayores', 'ayudas'], ['ayudas jóvenes', 'ayudas'], ['ayudas mujeres', 'ayudas'], ['ayudas libros de texto', 'ayudas'], ['ayudas comedor escolar', 'ayudas'], ['ayudas transporte', 'ayudas'], ['ayudas rehabilitación viviendas', 'ayudas'], ['ayudas comercio', 'ayudas'], ['ayudas turismo', 'ayudas'], ['ayudas ganaderos', 'ayudas'], ['ayudas DANA', 'ayudas'], ['ayudas emergencia social', 'ayudas'], ['bono alquiler joven', 'ayudas'], ['ayudas emprendedores', 'ayudas'], ['ayudas contratación', 'ayudas'], ['ayudas cultura', 'ayudas'], ['ayudas deporte', 'ayudas'], ['subvenciones asociaciones', 'subvenciones'], ['subvenciones clubes', 'subvenciones'], ['subvenciones ayuntamientos', 'subvenciones'], ['subvenciones empresas', 'subvenciones'], ['subvenciones ONG', 'subvenciones'], ['becas estudiantes', 'becas'], ['becas investigación', 'becas'], ['becas prácticas', 'becas'], ['becas universidad', 'becas'], ['becas deportistas', 'becas'], ['oferta pública de empleo', 'empleo-publico'], ['oferta de empleo público ayuntamiento', 'empleo-publico'], ['plazas diputación', 'oposiciones'], ['plazas universidad', 'oposiciones'], ['plazas hospital', 'oposiciones'], ['plazas policía', 'oposiciones'], ['plazas profesores', 'oposiciones'], ['plazas administrativo', 'oposiciones'], ['proceso selectivo', 'oposiciones'], ['interinos', 'empleo-publico'], ['puestos de trabajo empresa', 'empleo'], ['contratará trabajadores', 'empleo'], ['programa de empleo jóvenes', 'empleo'], ['formación y empleo', 'empleo'], ['escuela taller', 'empleo'], ['empleo Navidad', 'empleo'], ['empleo discapacidad', 'empleo'], ['SEPE', 'empleo']];
for (const z of [...PROV, ...CCAA]) for (const [t, c] of TEMAS) add(`e-${slug(z)}-${slug(t)}`, `${z}: ${t}`, `${t} ${z}`, c);

// Tanda: medios y webs que ya han dado convocatorias, buscados uno a uno
const MEDIOS = JSON.parse(readFileSync(new URL('./medios.json', import.meta.url)));
const POR_MEDIO = [['oposiciones plazas', 'oposiciones'], ['ayudas', 'ayudas'], ['subvenciones', 'subvenciones'], ['empleo', 'empleo'], ['becas', 'becas']];
for (const h of MEDIOS) for (const [t, c] of POR_MEDIO) add(`s-${slug(h)}-${slug(t)}`, `${h}: ${t}`, `site:${h} ${t}`, c);

// Tanda: temas nacionales concretos
const ORG = ['Policía Nacional', 'Guardia Civil', 'Correos', 'Renfe', 'Adif', 'Aena', 'Hacienda', 'Agencia Tributaria', 'Seguridad Social', 'Justicia', 'Instituciones Penitenciarias', 'Ejército', 'Armada', 'INGESA', 'SAS', 'SERGAS', 'SACYL', 'SESCAM', 'SERMAS', 'Osakidetza', 'Osasunbidea', 'Servicio Extremeño de Salud', 'Servicio Murciano de Salud', 'Servicio Canario de Salud', 'Conselleria de Sanitat', 'CSIC', 'RTVE', 'Navantia', 'Tragsa', 'Metro de Madrid', 'EMT', 'Banco de España', 'Mercadona', 'Inditex', 'Lidl', 'Amazon', 'Ikea', 'Carrefour', 'El Corte Inglés', 'Leroy Merlin', 'Airbus', 'Indra', 'Telefónica', 'Repsol', 'Iberdrola', 'Cruz Roja', 'Fundación ONCE', 'Cáritas'];
for (const o of ORG) for (const [t, c] of [['empleo', 'empleo'], ['plazas', 'oposiciones'], ['oferta de empleo 2027', 'empleo']]) add(`o-${slug(o)}-${slug(t)}`, `${o} (organismo): ${t}`, `${t} ${o}`, c);
const AYU = ['Plan Auto', 'coche eléctrico', 'placas solares', 'bono social', 'bono cultural', 'ingreso mínimo vital', 'subsidio desempleo', 'cheque bebé', 'familia numerosa', 'familia monoparental', 'alquiler', 'hipoteca joven', 'PAC', 'jóvenes agricultores', 'olivar', 'viñedo', 'ganadería', 'pesca', 'LEADER', 'kit digital', 'kit consulting', 'inteligencia artificial empresas', 'startups ENISA', 'CDTI', 'PERTE', 'Next Generation', 'fondos FEDER', 'cine', 'teatro', 'música', 'editoriales', 'museos', 'eficiencia energética', 'ascensores', 'víctimas violencia de género', 'celiacos', 'gafas', 'dentista', 'autónomos', 'tarifa plana', 'cooperativas', 'hostelería', 'taxi', 'transportistas', 'guarderías', 'mascotas ayuntamientos', 'investigación cáncer', 'doctorado', 'máster', 'Erasmus', 'Fulbright', 'La Caixa', 'MEC', 'FP Dual', 'idiomas', 'deportistas', 'opositores', 'comedor', 'transporte escolar', 'bachillerato'];
for (const a of AYU) for (const [t, c] of [['ayudas', 'ayudas'], ['subvenciones', 'subvenciones'], ['becas', 'becas'], ['plazo solicitud', 'ayudas']]) add(`k-${slug(a)}-${slug(t)}`, `Tema ${a.toLowerCase()}: ${t}`, `${t} ${a} España`, c);

// Tanda: profesiones y puestos por provincia y comunidad
const PUESTOS = ['enfermería', 'auxiliar de enfermería', 'celador', 'médicos', 'auxiliar administrativo', 'conserje', 'limpieza', 'maestros', 'bombero forestal', 'trabajador social', 'informáticos', 'conductores autobús', 'socorristas', 'ayuda a domicilio', 'peones', 'técnico educación infantil', 'arquitecto', 'ingenieros', 'músicos banda', 'hostelería'];
for (const z of [...PROV, ...CCAA]) for (const t of PUESTOS) add(`p-${slug(z)}-${slug(t)}`, `${z}: plazas ${t}`, `plazas empleo ${t} ${z}`, 'oposiciones');

// Tanda: todos los demás municipios de España (nombres oficiales del INE), con su provincia
const PUEBLOS = JSON.parse(readFileSync(new URL('./pueblos.json', import.meta.url)));
for (const [prov, lista] of Object.entries(PUEBLOS)) for (const m of lista) for (const [t, c] of [['ayuntamiento', 'auto'], ['ayudas', 'ayudas']]) add(`q2-${slug(prov)}-${slug(m)}-${slug(t)}`, `${m} (${prov}): ${t}`, `${t} ${m}`, c, { pueblo: m, prov });

// Tanda automática: medios españoles nuevos que van apareciendo en las noticias ya publicadas
let publicadas = []; try { publicadas = JSON.parse(readFileSync(new URL('../public/data/almacen.json', import.meta.url))); } catch {}
const NO_MEDIO = /(^|\.)(msn|google|bing|yahoo|infobae|sdpnoticias|eldestapeweb|directoriocubano|notigram|charrytv|as|marca)\.|\.(it|mx|ar|pe|cl|co|br)$/;
const cuenta = {};
for (const x of publicadas) { let h = ''; try { h = new URL(x.enlace).hostname.replace(/^www\./, ''); } catch { continue; } if (x.zonas?.length && !NO_MEDIO.test(h)) cuenta[h] = (cuenta[h] || 0) + 1; }
for (const h of Object.keys(cuenta).filter((h) => !MEDIOS.includes(h)).sort()) for (const [t, c] of POR_MEDIO) add(`s-${slug(h)}-${slug(t)}`, `${h}: ${t}`, `site:${h} ${t}`, c);

// Tanda: Google News por zona, municipio y medio
const gv = new Set(consultas.map((c) => slug(c.q)));
const addG = (id, nombre, q, cat) => { const k = slug(q); if (!gv.has(k)) { gv.add(k); google.push({ id: 'g-' + id, nombre: 'Google: ' + nombre, q, cat, motor: 'google' }); } };
for (const c of consultas) google.push({ id: 'g-' + c.id, nombre: 'Google: ' + c.name, q: c.q, cat: c.cat, motor: 'google' });
for (const z of [...PROV, ...CCAA]) for (const [t, c] of [['oposiciones OR plazas', 'oposiciones'], ['ayudas', 'ayudas'], ['subvenciones', 'subvenciones'], ['becas', 'becas'], ['"oferta de empleo"', 'empleo'], ['"empleo público"', 'empleo-publico'], ['"bolsa de empleo" OR "bolsa de trabajo"', 'empleo-publico'], ['"ayudas al alquiler"', 'ayudas']]) addG(`z2-${slug(z)}-${slug(t)}`, `${z}: ${t.replace(/"/g, '')}`, `${t} "${z}"`, c);
for (const h of MEDIOS.slice(0, 150)) for (const [t, c] of [['oposiciones OR plazas OR empleo', 'empleo'], ['ayudas OR subvenciones OR becas', 'ayudas']]) addG(`s-${slug(h)}-${slug(t)}`, `${h}: ${t}`, `${t} site:${h}`, c);
for (const m of MUNICIPIOS) addG(`m-${slug(m)}`, `${m}: convocatorias`, `"${m}" (oposiciones OR plazas OR ayudas OR subvenciones OR empleo) ayuntamiento`, 'auto');

// Boletines y organismos con RSS propio (los que fallen o vengan vacíos no cuentan)
const B = 'https://www.boe.es/rss/', C = 'https://www.gobiernodecanarias.org/boc/feeds/capitulo/', G = 'https://www.xunta.gal/diario-oficial-galicia/rss/';
const oficiales = [
  ['boe', 'BOE', B + 'boe.php'], ['boe-2b', 'BOE', B + 'boe.php?s=2B'], ['boe-3', 'BOE', B + 'boe.php?s=3'], ['boe-5b', 'BOE', B + 'boe.php?s=5B'],
  ['boe-ayudas', 'BOE', B + 'canal.php?c=ayudas'], ['boe-becas', 'BOE', B + 'canal.php?c=becas'], ['boe-premios', 'BOE', B + 'canal.php?c=premios'], ['boe-oposiciones', 'BOE', B + 'canal_per.php?l=p&c=140'],
  ['boja', 'BOJA', 'https://www.juntadeandalucia.es/boja/distribucion/boja.xml', ['Andalucía']],
  ['boc-o', 'BOC Canarias', C + 'otras_resoluciones.rss', ['Canarias']], ['boc-p', 'BOC Canarias', C + 'autoridades_y_personal.rss', ['Canarias']], ['boc-a', 'BOC Canarias', C + 'anuncios.rss', ['Canarias']],
  ['dog', 'DOG', G + 'Sumario_es.rss', ['Galicia']], ...[1, 2, 3, 4, 5, 6].map((n) => [`dog-${n}`, 'DOG', `${G}Seccion${n}_es.rss`, ['Galicia']]),
].map(([id, nombre, url, zonas]) => ({ id, nombre, url, zonas, cat: 'auto', oficial: true, motor: 'oficial' }));
// Identificadores siempre únicos: si dos fuentes coinciden, la segunda lleva sufijo
const usados = new Set();
for (const f of [...oficiales, ...bing, ...google]) { let id = f.id, n = 2; while (usados.has(id)) id = `${f.id}-${n++}`; f.id = id; usados.add(id); }
export const candidatas = { oficiales, bing, google };
