// Prueba puntual: qué webs nuevas tienen RSS propio con convocatorias de verdad (respeta robots.txt, una sola visita)
import { readFileSync } from 'node:fs';
import { mira, conTope, AGENTE } from '../scripts/directas.mjs';
import { esConvocatoria, limpiaTitulo, esSeccion, hostBloqueado } from '../scripts/filtros.mjs';
import { esAbierta } from '../scripts/detalles.mjs';
const L = readFileSync(new URL('./hosts.txt', import.meta.url), 'utf8').trim().split('\n'), HOY = Date.now();
const dec = (s = '') => { for (let i = 0; i < 2; i++) s = s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&'); return s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); };
const tag = (b, t) => dec((b.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'i')) || [])[1]);
async function uno(h) {
  let r; try { r = await conTope(mira(h), 45000); } catch { } if (!r) return console.log(`@@ ${h} NO`);
  const vistos = new Map(); let bien = 0;
  await Promise.all(r.urls.map(async (u) => { try {
    const x = await fetch(u, { headers: { 'user-agent': AGENTE }, signal: AbortSignal.timeout(15000) }); if (!x.ok) return; const t = await x.text(); bien++;
    for (const [b] of t.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)) { const f = Date.parse(tag(b, 'pubDate') || tag(b, 'dc:date') || tag(b, 'published') || tag(b, 'updated')), l = tag(b, 'link') || (b.match(/<link[^>]*href="([^"]+)/i) || [])[1] || ''; if (f > HOY - 30 * 864e5 && f < HOY + 864e5) vistos.set(limpiaTitulo(tag(b, 'title'), h), [f, l]); }
  } catch { } }));
  const conv = [...vistos].filter(([t, [, l]]) => t && esConvocatoria(t) && !esSeccion(t, l)), n7 = conv.filter(([, [f]]) => f > HOY - 7 * 864e5).length, ab = conv.filter(([t, [, l]]) => esAbierta(t, l));
  console.log(`@@ ${h} canales=${bien}/${r.urls.length} noticias30=${vistos.size} conv30=${conv.length} conv7=${n7} abiertas30=${ab.length}${hostBloqueado(h) ? ' BLOQ' : ''} || ${ab.slice(0, 3).map(([t]) => t.slice(0, 90)).join(' | ')}`);
}
await Promise.all(Array.from({ length: 30 }, async () => { while (L.length) await uno(L.shift()); }));
process.exit(0);
