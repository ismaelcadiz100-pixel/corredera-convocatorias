// Descarga Google News RSS para todas las consultas (Google bloquea las IP de Cloudflare, por eso se hace desde GitHub Actions)
// y escribe public/data/google.json, que el Worker de Cloudflare incorpora a la web.
import { writeFile, mkdir } from 'node:fs/promises';
import { consultas } from './consultas.mjs';

const DIAS = 31, desde = Date.now() - DIAS * 864e5;
const decode = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
const limpia = (s = '') => decode(decode(s)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (b, t) => { const m = b.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'i')); return m ? m[1] : ''; };
const reglas = [['oposiciones', /oposici|concurso[- ]oposici|pruebas selectivas|plazas? (de|para)/i], ['becas', /\bbecas?\b|ayudas? al estudio/i], ['subvenciones', /subvenci/i], ['ayudas', /\bayudas?\b/i], ['empleo-publico', /empleo p[uú]blico|bolsa de (empleo|trabajo)|funcionari|personal laboral/i], ['empleo', /oferta de empleo|ofertas de empleo|contrataci[oó]n|\bempleo\b|\bprácticas\b/i]];
const categoriza = (def, t) => def !== 'auto' ? def : (reglas.find(([, r]) => r.test(t)) || [null])[0];
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

const todos = new Map(), estado = [];
let esperar = 1200;
for (const c of consultas) {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(c.q + ' when:30d')}&hl=es&gl=ES&ceid=ES:es`;
  try {
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36' }, signal: AbortSignal.timeout(25000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const xml = await r.text(); let n = 0;
    for (const b of xml.match(/<item>[\s\S]*?<\/item>/gi) || []) {
      const fecha = new Date(limpia(tag(b, 'pubDate'))).getTime(), titulo = limpia(tag(b, 'title')), enlace = limpia(tag(b, 'link'));
      if (!titulo || !enlace || !Number.isFinite(fecha) || fecha < desde || fecha > Date.now() + 864e5) continue;
      const resumen = limpia(tag(b, 'description')).slice(0, 280);
      const cat = categoriza(c.cat, titulo + ' ' + resumen);
      if (!cat || todos.has(enlace)) continue;
      todos.set(enlace, { titulo, enlace, fecha: new Date(fecha).toISOString(), resumen, categoria: cat, fuente: limpia(tag(b, 'source')) || 'Google Noticias', feed: 'g-' + c.id });
      n++;
    }
    estado.push({ id: 'g-' + c.id, nombre: 'Google: ' + c.name, ok: true, items: n });
    esperar = Math.max(1200, esperar - 100);
  } catch (e) {
    estado.push({ id: 'g-' + c.id, nombre: 'Google: ' + c.name, ok: false, error: String(e.message || e) });
    esperar = Math.min(15000, esperar * 2); // freno ante 429/503
  }
  await dormir(esperar);
}
const items = [...todos.values()].sort((a, b) => b.fecha.localeCompare(a.fecha));
await mkdir(new URL('../public/data/', import.meta.url), { recursive: true });
await writeFile(new URL('../public/data/google.json', import.meta.url), JSON.stringify({ actualizado: new Date().toISOString(), total: items.length, feeds: estado, items }));
console.log(`${items.length} items; OK ${estado.filter((e) => e.ok).length}/${estado.length}`);
