// Territorios: detecta de qué comunidad/provincia/municipio habla de verdad un texto.
import { readFileSync } from 'node:fs';
export const sinTildes = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const CCAA = {
  'Andalucía': ['Almería', 'Cádiz', 'Córdoba', 'Granada', 'Huelva', 'Jaén', 'Málaga', 'Sevilla'], 'Aragón': ['Huesca', 'Teruel', 'Zaragoza'],
  'Asturias': [], 'Baleares': [], 'Canarias': ['Las Palmas', 'Tenerife'], 'Cantabria': [],
  'Castilla-La Mancha': ['Albacete', 'Ciudad Real', 'Cuenca', 'Guadalajara', 'Toledo'],
  'Castilla y León': ['Ávila', 'Burgos', 'León', 'Palencia', 'Salamanca', 'Segovia', 'Soria', 'Valladolid', 'Zamora'],
  'Cataluña': ['Barcelona', 'Girona', 'Lleida', 'Tarragona'], 'Comunidad Valenciana': ['Alicante', 'Castellón', 'Valencia'],
  'Extremadura': ['Badajoz', 'Cáceres'], 'Galicia': ['Coruña', 'Lugo', 'Ourense', 'Pontevedra'], 'La Rioja': [], 'Comunidad de Madrid': [],
  'Murcia': [], 'Navarra': [], 'País Vasco': ['Álava', 'Bizkaia', 'Gipuzkoa'], 'Ceuta': [], 'Melilla': [],
};
const ALIAS = {
  'Baleares': 'Balear(?:es)?|Mallorca|Menorca|Ibiza|Eivissa|Formentera', 'Asturias': 'Asturias|Principado|Oviedo|Gijon',
  'Castilla-La Mancha': 'Castilla[- ]La Mancha|SESCAM', 'Castilla y León': 'Castilla y Leon|SACYL', 'Cataluña': 'Cataluna|Catalunya|Generalitat de Cat\\w+',
  'Comunidad Valenciana': 'Comunidad Valenciana|Comunitat Valenciana|Generalitat Valenciana', 'Comunidad de Madrid': 'Madrid', 'Murcia': 'Murcia|Cartagena',
  'País Vasco': 'Pais Vasco|Euskadi|Osakidetza', 'Andalucía': 'Andalucia|Junta de Andalucia|SAS|BOJA', 'Galicia': 'Galicia|Xunta|SERGAS', 'La Rioja': 'La Rioja|Logrono',
  'Las Palmas': 'Las Palmas|Gran Canaria|Lanzarote|Fuerteventura', 'Tenerife': 'Tenerife|La Palma|La Gomera|El Hierro', 'Álava': 'Alava|Araba|Vitoria',
  'Bizkaia': 'Bizkaia|Vizcaya|Bilbao', 'Gipuzkoa': 'Gipuzkoa|Guipuzcoa|Donostia|San Sebastian', 'Coruña': 'Coruna|Ferrol|Santiago de Compostela',
  'Girona': 'Girona|Gerona', 'Lleida': 'Lleida|Lerida', 'Ourense': 'Ourense|Orense', 'Navarra': 'Navarra|Pamplona|Osasunbidea', 'Cantabria': 'Cantabria|Santander',
  'Canarias': 'Canarias|Canario|Canaria', 'Aragón': 'Aragon', 'Extremadura': 'Extremadura', 'Cáceres': 'Caceres|Plasencia', 'Badajoz': 'Badajoz|Merida', 'Cádiz': 'Cadiz|Jerez|Algeciras',
};
const re = (p) => new RegExp(`(?<![\\p{L}])(?:${p})(?![\\p{L}])`, 'u');
const patron = (z) => re(ALIAS[z] || sinTildes(z));
export const PADRE = {}; for (const [c, ps] of Object.entries(CCAA)) for (const p of ps) PADRE[p] = c;
export const TERRITORIOS = [...Object.keys(CCAA), ...Object.keys(PADRE)];
const PAT = Object.fromEntries(TERRITORIOS.map((z) => [z, patron(z)]));
// "León" no debe saltar con "Castilla y León", ni "Santander" con el banco
const limpiaZ = (z, t) => z === 'León' ? t.replace(/Castilla y Leon/g, '') : z === 'Cantabria' ? t.replace(/(Banco|Becas|Fundacion|Universidades) Santander|Santander (Open|Universidades|X)/g, '') : z === 'Valencia' ? t.replace(/Valencia de Alcantara/g, '') : t;
// Municipio -> provincia: los conocidos valen por su nombre; el resto, solo detrás de "Ayuntamiento de"
const { grandes: GRANDES, todos: TODOS } = JSON.parse(readFileSync(new URL('./municipio-provincia.json', import.meta.url)));
const escapa = (n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RE_GRANDES = new RegExp(`(?<![\\p{L}])(${Object.keys(GRANDES).sort((a, b) => b.length - a.length).map(escapa).join('|')})(?![\\p{L}])`, 'gu');
const RE_AYTO = /(?:[Aa]yuntamiento|[Cc]oncello|[Aa]juntament|[Mm]unicipio) (?:de |do |da |d')((?:[A-Z][\p{L}'-]*|de|del|la|las|los|el|i|y)(?: (?:[A-Z][\p{L}'-]*|de|del|la|las|los|el|i|y))*)/gu;
// Sin «Ayuntamiento de» delante solo valen los nombres de varias palabras (Monforte del Cid), o los largos detrás de «en»
const PARTIDOS = new Map(); for (const n of Object.keys(TODOS)) { const p = n.split(' '); if (p.length > 1 && p.filter((w) => /^\p{Lu}/u.test(w)).length > 1 && n.length >= 10) PARTIDOS.set(p[0], [...(PARTIDOS.get(p[0]) || []), n]); }
const RE_EN = /(?<![\p{L}])en ((?:(?:El|La|Los|Las|A|O) )?[A-Z][a-z][\p{L}-]{4,})(?![\p{L}])(?! [A-Z])/gu;
const COMUNES = new Set(['Navidad', 'Espana', 'Europa', 'Granada', 'Diciembre', 'Enero', 'Madrid', 'Sanidad', 'Justicia', 'America', 'Internet', 'Formentera']);
function sueltos(t) {
  for (const m of t.matchAll(/(?<![\p{L}])\p{Lu}[\p{L}'-]*/gu)) for (const n of PARTIDOS.get(m[0]) || []) if (t.startsWith(n, m.index) && !/\p{L}/u.test(t[m.index + n.length] || ' ')) return TODOS[n];
  for (const m of t.matchAll(RE_EN)) if (!COMUNES.has(m[1]) && Object.hasOwn(TODOS, m[1])) return TODOS[m[1]];
}
export function territorios(texto) {
  const t = sinTildes(texto), r = new Set(), pon = (z) => { r.add(z); if (PADRE[z]) r.add(PADRE[z]); };
  for (const m of t.matchAll(RE_GRANDES)) pon(GRANDES[m[1]]);
  for (const m of t.matchAll(RE_AYTO)) for (let p = m[1].split(' '); p.length; p.pop()) if (Object.hasOwn(TODOS, p.join(' '))) { pon(TODOS[p.join(' ')]); break; }
  for (const z of TERRITORIOS) if (PAT[z].test(limpiaZ(z, t))) { r.add(z); if (PADRE[z]) r.add(PADRE[z]); }
  if (!r.size) { const z = sueltos(t); if (z) pon(z); }
  return [...r];
}
// Medios y webs de un solo territorio: si casi todo lo que publican es de la misma comunidad, lo que no dice de dónde es también lo es,
// salvo que hable de algo de toda España
const ESTATAL = /Espana|espanol|\bEstado\b|estatal|nacional|Gobierno|Ministerio|\bBOE\b|\bSEPE\b|\bINEM\b|\bIMV\b|ingreso minimo|Seguridad Social|Correos|Renfe|Adif|Aena|RTVE|Policia Nacional|Guardia Civil|Ejercito|Hacienda|Erasmus|Europ|\bUE\b|\bMEC\b|bono social|comunidades autonomas|\bCCAA\b|Defensa|militar|Mercadona|Amazon|Lidl|Ikea/i;
export function porMedio(items) {
  const m = new Map(), clave = (x) => (x.host || '').replace(/^www\./, '');
  for (const x of items) { const k = clave(x); if (!k) continue; const e = m.get(k) || { n: 0, z: 0, c: {} }; m.set(k, e); e.n++; const cs = new Set((x.zonas || []).map((z) => PADRE[z] || z)); if (cs.size) e.z++; for (const c of cs) e.c[c] = (e.c[c] || 0) + 1; }
  const casa = new Map(); for (const [k, e] of m) { const [c, n] = Object.entries(e.c).sort((a, b) => b[1] - a[1])[0] || []; if (n >= 8 && n >= e.z * 0.85 && e.z >= e.n * 0.5) casa.set(k, c); }
  return (x) => !x.zonas?.length && casa.has(clave(x)) && !ESTATAL.test(sinTildes(x.titulo)) ? [casa.get(clave(x))] : x.zonas;
}
export const MUNICIPIOS = JSON.parse(readFileSync(new URL('./municipios.json', import.meta.url)));
const NOMBRES = [...new Set([...TERRITORIOS, 'Madrid', 'Santa Cruz de Tenerife', 'A Coruña', ...MUNICIPIOS])].sort((a, b) => b.length - a.length).map((z) => [z, re(sinTildes(z))]);
const EQ = { 'Santa Cruz de Tenerife': 'Tenerife', 'A Coruña': 'Coruña', 'Madrid': 'Comunidad de Madrid' };
// Zona que promete una fuente según su nombre -> función que dice si un texto habla de esa zona
export function pruebaZona(nombre) {
  const n = sinTildes(nombre), hit = NOMBRES.find(([, r]) => r.test(n));
  if (!hit) return null;
  const z = EQ[hit[0]] || hit[0], p = PAT[z] || hit[1];
  return (texto) => { const t = sinTildes(texto); return p.test(PAT[z] ? limpiaZ(z, t) : t); };
}

