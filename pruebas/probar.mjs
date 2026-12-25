// Prueba los lectores oficiales con datos reales y la lectura de secciones en una muestra de webs
import { readFileSync } from 'node:fs';
import { LECTORES, REGISTROS } from './scripts/oficiales.mjs';
import { mira, conTope } from './scripts/directas.mjs';
import { esOficial, oficialVale, limpiaTitulo } from './scripts/filtros.mjs';
import { detalles } from './scripts/detalles.mjs';
await Promise.all(REGISTROS.map(async ([id, , url, , l]) => { try {
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36', ...(l === 'boe' ? { accept: 'application/xml' } : {}) }, signal: AbortSignal.timeout(60000) });
  const b = await r.arrayBuffer(), cs = ((r.headers.get('content-type') || '').match(/charset=["']?([\w-]+)/i) || [])[1] || 'utf-8', t = new TextDecoder(cs).decode(b);
  const e = LECTORES[l](t), semana = e.filter((x) => x.fecha > Date.now() - 7 * 864e5 && x.fecha < Date.now() + 864e5), v = semana.filter((x) => esOficial(x.enlace) && oficialVale(x.titulo));
  console.log(`\n### ${id} ${r.status} ${t.length} entradas ${e.length} semana ${semana.length} valen ${v.length} sin enlace oficial ${semana.filter((x) => !esOficial(x.enlace)).length}`);
  for (const x of v.filter((_, i) => i % Math.ceil(v.length / 7) === 0)) console.log('  +', limpiaTitulo(x.titulo, 'X').slice(0, 260), '|', x.enlace.slice(0, 150), '|', x.resumen.slice(0, 80), JSON.stringify(detalles(x)), (x.zonas || []).join());
  for (const x of semana.filter((x) => !v.includes(x)).slice(0, 5)) console.log('  -', x.titulo.slice(0, 160), '|', x.enlace.slice(0, 120));
  if (!e.length) console.log(t.slice(0, 600).replace(/\s+/g, ' ')); if (id === 'boa-oposiciones') console.log((t.match(/"Ur?l[^:]*:[^,\n]{0,200}/g) || []).slice(0, 8).join('\n'));
} catch (e) { console.log(`\n### ${id} FALLO ${e.cause?.code || e.stack}`); } }));
const W = JSON.parse(readFileSync(new URL('./wp.json', import.meta.url))); let i = 0, antes = 0, ahora = 0, mal = 0; const T = {};
await Promise.all(Array.from({ length: 20 }, async () => { while (i < W.length) { const [h, f] = W[i++]; try { const r = await conTope(mira(h), 45000); if (!r) { mal++; continue; } antes += f.length; ahora += r.urls.length; for (const t of r.temas || []) T[t] = (T[t] || 0) + 1; const n = r.urls.filter((u) => !f.includes(u)); if (n.length) console.log('WP', h, f.length, '->', r.urls.length, n.slice(0, 4).join(' ')); } catch { mal++; } } }));
console.log('canales antes', antes, 'ahora', ahora, 'webs', W.length, 'mal', mal, JSON.stringify(T));
process.exit(0);
