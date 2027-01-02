// Validación antes de publicar: una descarga dañada, vacía o con una caída brusca NO sustituye a los datos anteriores.
// Con FORZAR=1 (lanzamiento manual con «forzar») se salta solo la regla de caída brusca, por si el descenso es real.
// Sale con código 1 (y el workflow no publica nada) si algo no cuadra. Uso: node scripts/validar.mjs [carpeta-datos] [anterior.json]
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
const DIR = process.argv[2] || new URL('../public/data/', import.meta.url).pathname;
const ANT = process.argv[3] || '/tmp/anterior.json';
const fallos = [];
const mal = (m) => fallos.push(m);
const lee = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch (e) { return null; } };

const nuevo = lee(`${DIR}/convocatorias.json`);
if (!nuevo) mal('convocatorias.json no existe o no es JSON válido');
else {
  if (!Array.isArray(nuevo.items) || !nuevo.items.length) mal('convocatorias.json no trae convocatorias');
  else {
    const malas = nuevo.items.filter((x) => !x || typeof x.titulo !== 'string' || !x.titulo.trim() || !/^https?:\/\//.test(x.enlace || '') || !Number.isFinite(x.fecha ? Date.parse(x.fecha) : NaN));
    if (malas.length > nuevo.items.length * 0.02) mal(`${malas.length} de ${nuevo.items.length} convocatorias están incompletas (título, enlace o fecha)`);
    const vistos = new Set(nuevo.items.map((x) => x.enlace));
    if (vistos.size < nuevo.items.length * 0.9) mal('demasiados enlaces repetidos: los datos parecen dañados');
  }
  if (!Number.isFinite(Date.parse(nuevo.actualizado)) || Date.now() - Date.parse(nuevo.actualizado) > 3600e3) mal('la fecha de actualización no es de ahora');
  const ant = existsSync(ANT) ? lee(ANT) : null;
  if (ant?.items?.length >= 500 && nuevo.items && !process.env.FORZAR) {
    if (nuevo.items.length < ant.items.length * 0.6) mal(`caída brusca: ${nuevo.items.length} convocatorias frente a ${ant.items.length} de la descarga anterior (mínimo permitido 60 %)`);
    if (ant.fuentes >= 500 && nuevo.fuentes < ant.fuentes * 0.5) mal(`caída brusca de fuentes activas: ${nuevo.fuentes} frente a ${ant.fuentes}`);
  }
}
const cuenta = (d) => { let n = 0; for (const f of readdirSync(d)) { const p = `${d}/${f}`; n += statSync(p).isDirectory() ? cuenta(p) : /\.html$/.test(f) ? 1 : 0; } return n; };
const pag = `${DIR}/paginas`;
if (!existsSync(pag)) mal('no se han generado las páginas');
else {
  const n = cuenta(pag); if (n < 300) mal(`solo ${n} páginas generadas (mínimo 300)`);
  const sm = existsSync(`${pag}/sitemap.xml`) ? readFileSync(`${pag}/sitemap.xml`, 'utf8') : '';
  const u = (sm.match(/<loc>/g) || []).length; if (u < 150) mal(`el sitemap tiene ${u} URLs (mínimo 150)`);
}
for (const f of ['estado', 'almacen']) if (!lee(`${DIR}/${f}.json`)) mal(`${f}.json falta o está dañado`);

if (fallos.length) { fallos.forEach((f) => console.log('NO SE PUBLICA:', f)); process.exit(1); }
console.log(`Validación correcta: ${nuevo.items.length} convocatorias, ${nuevo.fuentes} fuentes activas.`);
