// Todas las fuentes posibles: búsquedas RSS de Google News y boletines oficiales.
// Solo cuentan como activas las que dan noticias de forma constante (lo decide actualizar.mjs en cada ejecución).
// El orden importa: las que nunca se han probado se prueban de arriba abajo.
import { readFileSync } from 'node:fs';
import { consultas } from './consultas.mjs';
import { MUNICIPIOS } from './zonas.mjs';
import { hostBloqueado, hostEspanol } from './filtros.mjs';
import { tandas } from './tandas.mjs';
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const leer = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const google = [], vistas = new Set();
const add = (id, nombre, q, cat) => { const k = slug(q); if (!vistas.has(k)) { vistas.add(k); google.push({ id: 'g-' + id, nombre: 'Google: ' + nombre, q, cat, motor: 'google' }); } };
const limpio = (t) => t.replace(/["()]/g, '');

const PROV = ['Álava', 'Albacete', 'Alicante', 'Almería', 'Asturias', 'Ávila', 'Badajoz', 'Baleares', 'Barcelona', 'Burgos', 'Cáceres', 'Cádiz', 'Cantabria', 'Castellón', 'Ciudad Real', 'Córdoba', 'A Coruña', 'Cuenca', 'Girona', 'Granada', 'Guadalajara', 'Gipuzkoa', 'Huelva', 'Huesca', 'Jaén', 'León', 'Lleida', 'Lugo', 'Madrid', 'Málaga', 'Murcia', 'Navarra', 'Ourense', 'Palencia', 'Las Palmas', 'Pontevedra', 'La Rioja', 'Salamanca', 'Tenerife', 'Segovia', 'Sevilla', 'Soria', 'Tarragona', 'Teruel', 'Toledo', 'Valencia', 'Valladolid', 'Bizkaia', 'Zamora', 'Zaragoza', 'Ceuta', 'Melilla'];
const CCAA = ['Andalucía', 'Aragón', 'Canarias', 'Castilla-La Mancha', 'Castilla y León', 'Cataluña', 'Comunidad Valenciana', 'Extremadura', 'Galicia', 'País Vasco'];
const ZONAS = [...PROV, ...CCAA], MEDIOS = leer('./medios.json');

// Temas nacionales, regionales y provinciales
for (const c of consultas) add(c.id, c.name, c.q, c.cat);
for (const z of ZONAS) for (const [t, c] of [['oposiciones OR plazas', 'oposiciones'], ['ayudas', 'ayudas'], ['subvenciones', 'subvenciones'], ['becas', 'becas'], ['"oferta de empleo"', 'empleo'], ['"empleo público"', 'empleo-publico'], ['"bolsa de empleo" OR "bolsa de trabajo"', 'empleo-publico'], ['"ayudas al alquiler"', 'ayudas']]) add(`z2-${slug(z)}-${slug(t)}`, `${z}: ${limpio(t)}`, `${t} "${z}"`, c);

// Medio a medio: es lo que más noticias da (casi todas las búsquedas dentro de un medio traen algo cada semana)
const POR_MEDIO = [['oposiciones OR plazas OR empleo', 'empleo'], ['ayudas OR subvenciones OR becas', 'ayudas'], ['ayudas', 'ayudas'], ['empleo', 'empleo'], ['subvenciones OR subvención', 'subvenciones'], ['plazas OR oposiciones', 'oposiciones'], ['convocatoria OR convoca', 'auto'], ['becas OR beca', 'becas'], ['"empleo público" OR "bolsa de empleo" OR "bolsa de trabajo"', 'empleo-publico']];
const porMedio = (h, temas) => { for (const [t, c] of temas) add(`s-${slug(h)}-${slug(t)}`, `${h}: ${limpio(t)}`, `${t} site:${h}`, c); };
for (const h of MEDIOS) porMedio(h, POR_MEDIO.slice(0, 2));
for (const h of MEDIOS) porMedio(h, POR_MEDIO.slice(2));

// Medios españoles nuevos que van apareciendo en las noticias ya publicadas: entran solos, con cuatro búsquedas cada uno
let publicadas = []; try { publicadas = leer('../public/data/almacen.json'); } catch {}
const nuevos = new Set();
for (const x of publicadas) {
  let h = x.host || ''; try { h ||= new URL(x.enlace).hostname; } catch { continue; }
  h = h.replace(/^www\./, '');
  if (!/(^|\.)(google|bing|msn|yahoo)\./.test(h) && !hostBloqueado(h) && (hostEspanol(h) || x.zonas?.length) && !MEDIOS.includes(h)) nuevos.add(h);
}
for (const h of [...nuevos].sort()) porMedio(h, POR_MEDIO.slice(0, 4));

// Zona por tema, agrupando palabras parecidas para que cada búsqueda traiga más
const GRUPOS = [['(ayudas OR subvenciones) (autónomos OR pymes OR empresas)', 'ayudas'], ['(ayudas OR subvenciones) (agricultura OR ganadería OR agricultores)', 'ayudas'], ['ayudas (vivienda OR alquiler OR rehabilitación)', 'ayudas'], ['ayudas (familias OR mayores OR dependencia OR discapacidad)', 'ayudas'], ['(ayudas OR subvenciones) (cultura OR deporte OR asociaciones)', 'subvenciones'], ['ayudas (jóvenes OR mujeres OR contratación)', 'ayudas'], ['(diputación OR cabildo) (ayudas OR subvenciones OR plazas)', 'auto'], ['(plazas OR oposiciones) (policía OR bomberos)', 'oposiciones'], ['(plazas OR oposiciones OR bolsa) (sanidad OR hospital OR enfermería OR médicos)', 'oposiciones'], ['(plazas OR oposiciones) (docentes OR profesores OR maestros)', 'oposiciones'], ['(plazas OR oposiciones) (administrativo OR auxiliar OR técnico)', 'oposiciones'], ['"plan de empleo" OR "programa de empleo" OR "taller de empleo"', 'empleo'], ['"puestos de trabajo" OR vacantes OR contratará', 'empleo'], ['universidad (becas OR plazas OR ayudas)', 'becas'], ['"proceso selectivo" OR "lista de admitidos" OR interinos', 'empleo-publico'], ['ayuntamiento (convoca OR convocatoria OR bases)', 'auto']];
for (const [t, c] of GRUPOS) for (const z of ZONAS) add(`t-${slug(z)}-${slug(t)}`, `${z}: ${limpio(t)}`, `${t} "${z}"`, c);

// Búsquedas de antes que daban noticias, ahora en Google
for (const [id, nombre, q, cat] of leer('./probadas.json')) add(`v-${id}`, nombre, q, cat);

// Organismos, empresas y temas nacionales
const ORG = ['Policía Nacional', 'Guardia Civil', 'Correos', 'Renfe', 'Adif', 'Aena', 'Hacienda', 'Agencia Tributaria', 'Seguridad Social', 'Justicia', 'Instituciones Penitenciarias', 'Ejército', 'Armada', 'INGESA', 'SAS', 'SERGAS', 'SACYL', 'SESCAM', 'SERMAS', 'Osakidetza', 'Osasunbidea', 'Servicio Extremeño de Salud', 'Servicio Murciano de Salud', 'Servicio Canario de Salud', 'Conselleria de Sanitat', 'CSIC', 'RTVE', 'Navantia', 'Tragsa', 'Metro de Madrid', 'EMT', 'Banco de España', 'Mercadona', 'Inditex', 'Lidl', 'Amazon', 'Ikea', 'Carrefour', 'El Corte Inglés', 'Leroy Merlin', 'Airbus', 'Indra', 'Telefónica', 'Repsol', 'Iberdrola', 'Cruz Roja', 'Fundación ONCE', 'Cáritas'];
for (const o of ORG) for (const [t, c] of [['empleo OR contratación', 'empleo'], ['plazas OR oposiciones OR vacantes', 'oposiciones'], ['convocatoria OR bolsa', 'auto']]) add(`o-${slug(o)}-${slug(t)}`, `${o} (organismo): ${limpio(t)}`, `"${o}" (${t})`, c);
const AYU = ['Plan Auto', 'coche eléctrico', 'placas solares', 'bono social', 'bono cultural', 'ingreso mínimo vital', 'subsidio desempleo', 'cheque bebé', 'familia numerosa', 'familia monoparental', 'alquiler', 'hipoteca joven', 'PAC', 'jóvenes agricultores', 'olivar', 'viñedo', 'ganadería', 'pesca', 'LEADER', 'kit digital', 'kit consulting', 'inteligencia artificial empresas', 'startups ENISA', 'CDTI', 'PERTE', 'Next Generation', 'fondos FEDER', 'cine', 'teatro', 'música', 'editoriales', 'museos', 'eficiencia energética', 'ascensores', 'víctimas violencia de género', 'celiacos', 'gafas', 'dentista', 'autónomos', 'tarifa plana', 'cooperativas', 'hostelería', 'taxi', 'transportistas', 'guarderías', 'mascotas ayuntamientos', 'investigación cáncer', 'doctorado', 'máster', 'Erasmus', 'Fulbright', 'La Caixa', 'MEC', 'FP Dual', 'idiomas', 'deportistas', 'opositores', 'comedor', 'transporte escolar', 'bachillerato'];
for (const a of AYU) for (const [t, c] of [['ayudas OR ayuda', 'ayudas'], ['subvenciones OR subvención', 'subvenciones'], ['becas OR convocatoria', 'becas']]) add(`k-${slug(a)}-${slug(t)}`, `Tema ${a.toLowerCase()}: ${limpio(t)}`, `${a} (${t})`, c);

// Municipios grandes y medianos
for (const m of MUNICIPIOS) add(`m-${slug(m)}`, `${m}: convocatorias`, `"${m}" (oposiciones OR plazas OR ayudas OR subvenciones OR empleo) ayuntamiento`, 'auto');
for (const [t, c] of [['ayudas OR subvenciones OR becas', 'ayudas'], ['plazas OR oposiciones OR empleo', 'empleo']]) for (const m of MUNICIPIOS) add(`m-${slug(m)}-${slug(t)}`, `${m}: ${t}`, `"${m}" (${t})`, c);

// Webs oficiales, universidades, profesiones, frases, más temas y organismos, islas y lenguas cooficiales
for (const [id, nombre, q, cat] of tandas) add(slug(id), limpio(nombre), q, cat);
// Los medios que entraron solos y ya dan bastantes noticias se buscan también por el resto de temas
const cuantas = {}; for (const x of publicadas) { const h = (x.host || '').replace(/^www\./, ''); cuantas[h] = (cuantas[h] || 0) + 1; }
for (const h of [...nuevos].sort()) if (cuantas[h] >= 5) porMedio(h, POR_MEDIO.slice(4));

// Boletines y organismos con RSS propio (los que fallen o vengan vacíos no cuentan)
const B = 'https://www.boe.es/rss/', C = 'https://www.gobiernodecanarias.org/boc/feeds/capitulo/', G = 'https://www.xunta.gal/diario-oficial-galicia/rss/', J = 'https://analisis.datosabiertos.jcyl.es/api/explore/v2.1/catalog/datasets/';
const oficiales = [
  ['boe', 'BOE', B + 'boe.php'], ['boe-2b', 'BOE', B + 'boe.php?s=2B'], ['boe-3', 'BOE', B + 'boe.php?s=3'], ['boe-5b', 'BOE', B + 'boe.php?s=5B'],
  ['boe-ayudas', 'BOE', B + 'canal.php?c=ayudas'], ['boe-becas', 'BOE', B + 'canal.php?c=becas'], ['boe-premios', 'BOE', B + 'canal.php?c=premios'], ['boe-oposiciones', 'BOE', B + 'canal_per.php?l=p&c=140'],
  ['boja', 'BOJA', 'https://www.juntadeandalucia.es/boja/distribucion/boja.xml', ['Andalucía']],
  ['boc-o', 'BOC Canarias', C + 'otras_resoluciones.rss', ['Canarias']], ['boc-a', 'BOC Canarias', C + 'anuncios.rss', ['Canarias']],
  ['dog', 'DOG', G + 'Sumario_es.rss', ['Galicia']], ...[1, 2, 3, 4, 5, 6].map((n) => [`dog-${n}`, 'DOG', `${G}Seccion${n}_es.rss`, ['Galicia']]),
  ...[2, 3, 4].map((n) => [`doe-${n}`, 'DOE Extremadura', `https://doe.juntaex.es/rss/rss.php?seccion=${n}`, ['Extremadura']]),
  ['borm', 'BORM Murcia', 'https://www.borm.es/rss/boletin.xml', ['Murcia']],
  ['boc-op', 'BOC Canarias', C + 'autoridades_personal_oposiciones.rss', ['Canarias']], ['boc-dg', 'BOC Canarias', C + 'disposiciones_generales.rss', ['Canarias']], ['boc-otros', 'BOC Canarias', C + 'otros_anuncios.rss', ['Canarias']],
  ['bopv', 'BOPV País Vasco', 'https://www.euskadi.eus/bopv2/datos/Ultimo.xml', ['País Vasco']],
  // Boletín Oficial de Cantabria: disposiciones, oposiciones y concursos, otros de personal, ayudas y anuncios varios
  ...[6802081, 6802085, 6802086, 6802092, 6802095, 6802301].map((n) => [`boccan-${n}`, 'BOC Cantabria', `https://www.cantabria.es/o/BOC/feed/${n}`, ['Cantabria']]),
  ['cantabria-bolsas', 'Empleo público de Cantabria', 'https://empleopublico.cantabria.es/o/GOBIERNO/feed/group16475/ins56_INSTANCE_DETALLE/size50', ['Cantabria']],
  // Datos abiertos de la Junta de Castilla y León (CC BY): ofertas de empleo del ECYL y oposiciones de la Junta, últimos 7 días
  ['jcyl-ofertas', 'Empleo Castilla y León (ECYL)', J + "ofertas-de-empleo/exports/json?limit=500&select=titulo,provincia,localidad_asset0,fecha_publicacion,enlace_al_contenido&where=" + encodeURIComponent('fecha_publicacion>=now(days=-7)'), ['Castilla y León']],
  ['jcyl-publico', 'Junta de Castilla y León', J + "convocatorias-de-empleo-publico/exports/json?limit=200&select=titulo,tipo,organismo_gestor,numero_de_plazas,fechabocyl,fecha_de_finalizacion,municipio,enlace_al_contenido&where=" + encodeURIComponent('fechabocyl>=now(days=-8)'), ['Castilla y León']],
  // CIDO, Diputació de Barcelona (CC BY): procesos selectivos de todas las administraciones catalanas
  ...['oposicions', 'borses-treball', 'obertes', 'convocades-sistema-concurs'].map((n) => [`cido-${n}`, 'CIDO Diputació de Barcelona', `https://cido.diba.cat/rss/oposicions/${n}`, ['Cataluña']]),
  // Base de Datos Nacional de Subvenciones: todas las administraciones de España (reutilización permitida citando el origen)
  ...[0, 1, 2, 3, 4, 5].map((n) => [`bdns-${n}`, 'Base Nacional de Subvenciones', `https://www.infosubvenciones.es/bdnstrans/api/convocatorias/ultimas?vpd=GE&page=${n}&pageSize=200`]),
].map(([id, nombre, url, zonas]) => ({ id, nombre, url, zonas, cat: id.startsWith('bdns') ? 'subvenciones' : /^(cido|jcyl|cantabria)/.test(id) ? 'empleo-publico' : 'auto', oficial: true, motor: 'oficial' }));
// Identificadores siempre únicos: si dos fuentes coinciden, la segunda lleva sufijo
const usados = new Set();
for (const f of [...oficiales, ...google]) { let id = f.id, n = 2; while (usados.has(id)) id = `${f.id}-${n++}`; f.id = id; usados.add(id); }
export const candidatas = { oficiales, google };
