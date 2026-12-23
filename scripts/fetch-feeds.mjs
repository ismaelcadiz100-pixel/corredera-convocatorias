// Descarga todos los feeds RSS/Atom, normaliza, filtra a los ultimos 31 dias y escribe public/data/convocatorias.json
import { readFile, writeFile } from 'node:fs/promises';

const DIAS = 31;
const feeds = JSON.parse(await readFile(new URL('./feeds.json', import.meta.url)));
const desde = Date.now() - DIAS * 864e5;

const decode = (s) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const limpia = (s = '') => decode(decode(s)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (b, t) => { const m = b.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'i')); return m ? m[1] : ''; };

function parse(xml) {
  const bloques = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || [];
  return bloques.map((b) => {
    let link = limpia(tag(b, 'link'));
    if (!link) { const m = b.match(/<link[^>]*href="([^"]+)"/i); link = m ? decode(m[1]) : ''; }
    const fecha = new Date(limpia(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date'))).getTime();
    return {
      titulo: limpia(tag(b, 'title')),
      enlace: link,
      fecha,
      resumen: limpia(tag(b, 'description') || tag(b, 'summary') || tag(b, 'content')).slice(0, 280),
      fuenteItem: limpia(tag(b, 'source')),
    };
  }).filter((x) => x.titulo && x.enlace && Number.isFinite(x.fecha));
}

const reglas = [
  ['oposiciones', /oposici|concurso[- ]oposici|pruebas selectivas|cuerpo (de|general)|plazas? (de|para)/i],
  ['becas', /\bbecas?\b|beca de|ayudas? al estudio/i],
  ['subvenciones', /subvenci/i],
  ['ayudas', /\bayudas?\b/i],
  ['empleo-publico', /empleo p[uú]blico|bolsa de (empleo|trabajo)|funcionari|personal laboral/i],
  ['empleo', /oferta de empleo|ofertas de empleo|contrataci[oó]n|\bempleo\b|\bprácticas\b/i],
];
const categoriza = (def, txt) => def !== 'auto' ? def : (reglas.find(([, r]) => r.test(txt)) || [null])[0];

const estado = [];
const todos = new Map();
await Promise.all(feeds.map(async (f) => {
  try {
    const r = await fetch(f.url, { headers: { 'user-agent': 'CorrederaConvocatorias/1.0 (+rss)' }, signal: AbortSignal.timeout(25000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const items = parse(await r.text());
    let n = 0;
    for (const it of items) {
      if (it.fecha < desde || it.fecha > Date.now() + 864e5) continue;
      const cat = categoriza(f.cat, it.titulo + ' ' + it.resumen);
      if (!cat) continue;
      const k = it.enlace;
      if (todos.has(k)) continue;
      todos.set(k, { titulo: it.titulo, enlace: it.enlace, fecha: new Date(it.fecha).toISOString(), resumen: it.resumen, categoria: cat, fuente: it.fuenteItem || f.name, feed: f.id });
      n++;
    }
    estado.push({ id: f.id, nombre: f.name, ok: true, items: n });
  } catch (e) {
    estado.push({ id: f.id, nombre: f.name, ok: false, error: String(e.message || e) });
  }
}));

const lista = [...todos.values()].sort((a, b) => b.fecha.localeCompare(a.fecha));
await writeFile(new URL('../public/data/convocatorias.json', import.meta.url), JSON.stringify({ actualizado: new Date().toISOString(), dias: DIAS, total: lista.length, feeds: estado.sort((a, b) => a.id.localeCompare(b.id)), items: lista }));
console.log(`${lista.length} convocatorias; feeds OK ${estado.filter((e) => e.ok).length}/${estado.length}`);
for (const e of estado.filter((e) => !e.ok)) console.log('FALLO', e.id, e.error);
