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
const PADRE = {}; for (const [c, ps] of Object.entries(CCAA)) for (const p of ps) PADRE[p] = c;
export const TERRITORIOS = [...Object.keys(CCAA), ...Object.keys(PADRE)];
const PAT = Object.fromEntries(TERRITORIOS.map((z) => [z, patron(z)]));
// "León" no debe saltar con "Castilla y León", ni "Santander" con el banco
const limpiaZ = (z, t) => z === 'León' ? t.replace(/Castilla y Leon/g, '') : z === 'Cantabria' ? t.replace(/(Banco|Becas|Fundacion|Universidades) Santander|Santander (Open|Universidades|X)/g, '') : z === 'Valencia' ? t.replace(/Valencia de Alcantara/g, '') : t;
// Municipio -> provincia: los conocidos valen por su nombre; el resto, solo detrás de "Ayuntamiento de"
const { grandes: GRANDES, todos: TODOS } = JSON.parse(readFileSync(new URL('./municipio-provincia.json', import.meta.url)));
const escapa = (n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RE_GRANDES = new RegExp(`(?<![\\p{L}])(${Object.keys(GRANDES).sort((a, b) => b.length - a.length).map(escapa).join('|')})(?![\\p{L}])`, 'gu');
const RE_AYTO = /(?:[Aa]yuntamiento|[Cc]oncello|[Aa]juntament|[Mm]unicipio) (?:de |do |da |d')((?:[A-Z][\p{L}'-]*|de|del|la|las|los|el|i|y)(?: (?:[A-Z][\p{L}'-]*|de|del|la|las|los|el|i|y))*)/gu;
export function territorios(texto) {
  const t = sinTildes(texto), r = new Set(), pon = (z) => { r.add(z); if (PADRE[z]) r.add(PADRE[z]); };
  for (const m of t.matchAll(RE_GRANDES)) pon(GRANDES[m[1]]);
  for (const m of t.matchAll(RE_AYTO)) for (let p = m[1].split(' '); p.length; p.pop()) if (Object.hasOwn(TODOS, p.join(' '))) { pon(TODOS[p.join(' ')]); break; }
  for (const z of TERRITORIOS) if (PAT[z].test(limpiaZ(z, t))) { r.add(z); if (PADRE[z]) r.add(PADRE[z]); }
  return [...r];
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

// Pueblos: el texto debe nombrar el pueblo y además su provincia o comunidad, o "Ayuntamiento de <pueblo>".
// Así "Mora", "Roda" o "Sada" no cuentan cuando son otra cosa.
export function pruebaPueblo(pueblo, prov) {
  const n = sinTildes(pueblo).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), z = EQ[prov] || prov;
  const nombre = re(n), oficial = new RegExp(`(?:Ayuntamiento|Concello|Ajuntament|Udala|Consistorio|municipio) (?:de |do |da |d')?${n}(?![\\p{L}])`, 'iu');
  const cerca = [z, PADRE[z]].filter((x) => PAT[x]).map((x) => PAT[x]);
  return (texto) => { const t = sinTildes(texto); return oficial.test(t) || (nombre.test(t) && cerca.some((p) => p.test(t.replace(nombre, ' ')))); };
}
export const zonasDe = (prov) => { const z = EQ[prov] || prov; return [z, PADRE[z]].filter((x) => PAT[x]); };
