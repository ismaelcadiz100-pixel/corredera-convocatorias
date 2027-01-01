#!/usr/bin/env node
// Genera una página propia por anuncio (public/p/<id>.html) a partir de public/productos.json y añade el id que falte.
// Las páginas son noindex (poco texto propio) y no van al sitemap. La etiqueta de afiliado se lee de public/config.js.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
const R = new URL('../public/', import.meta.url);
const F = new URL('productos.json', R);
const lista = JSON.parse(readFileSync(F, 'utf8'));
const tag = readFileSync(new URL('config.js', R), 'utf8').match(/AMAZON_TAG:\s*"([^"]+)"/)?.[1] || '';
const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
// Las suscripciones de Amazon son fijas (norma de Ismael): no se pueden quitar del catálogo.
const FIJAS = ['Amazon Prime', 'Estudiantes', 'Audiolibros', 'Lectura', 'Series y películas', 'Música'];
for (const k of FIJAS) if (!lista.some((x) => x.k === k && x.fijo)) { console.error('Falta la suscripción fija: ' + k); process.exit(1); }
const usados = new Set(lista.map((x) => x.id).filter(Boolean));
for (const x of lista) if (!x.id) { let b = slug(x.t), i = 2, id = b; while (usados.has(id)) id = b + '-' + i++; x.id = id; usados.add(id); }
writeFileSync(F, JSON.stringify(lista, null, 1) + '\n');
const url = (x) => { const u = x.q ? 'https://www.amazon.es/s?k=' + encodeURIComponent(x.q) : x.u; return /[?&]tag=/.test(u) || !tag ? u : u + (u.includes('?') ? '&' : '?') + 'tag=' + tag; };
const plantilla = readFileSync(new URL('recomendados.html', R), 'utf8');
const cabeza = plantilla.slice(0, plantilla.indexOf('</style>') + 8);
mkdirSync(new URL('p/', R), { recursive: true });
const hechos = new Set();
lista.forEach((x, n) => {
  const otros = [1, 2, 3, 4].map((d) => lista[(n + d * 7) % lista.length]).filter((o) => o !== x);
  const h = cabeza
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(x.t)} · Corredera de Convocatorias</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(x.d.slice(0, 150))}">`)
    .replace('https://convocatorias.xyz/recomendados', `https://convocatorias.xyz/p/${x.id}`);
  const cuerpo = `
</head>
<body>
<main>
<p><a href="/recomendados">← Todos los productos recomendados</a> · <a href="/">Convocatorias</a></p>
<p class="m">Publicidad · ${esc(x.k)}</p>
<h1>${esc(x.t)}</h1>
<p>${esc(x.d)}</p>
<p><a class="ad-b" href="${esc(url(x))}" target="_blank" rel="sponsored noopener nofollow"><b>${esc(x.b)} ›</b></a></p>
<p class="m"><small>Enlace de afiliado: si compras a través de él recibimos una pequeña comisión, sin coste extra para ti. Como afiliado de Amazon, obtenemos ingresos por las compras adscritas que cumplen los requisitos aplicables. Comprueba siempre precio y condiciones en Amazon.</small></p>
<h2>Más recomendados</h2>
<div class="ads">${otros.map((o) => `<aside class="ad" aria-label="Publicidad"><span class="ad-e">Publicidad · ${esc(o.k)}</span><a class="ad-a" href="/p/${o.id}"><b>${esc(o.t)}</b><span>${esc(o.d)}</span><i class="ad-b">Ver ficha ›</i></a></aside>`).join('')}</div>
</main>
</body>
</html>
`;
  writeFileSync(new URL(`p/${x.id}.html`, R), h + cuerpo);
  hechos.add(x.id + '.html');
});
for (const f of readdirSync(new URL('p/', R))) if (!hechos.has(f)) rmSync(new URL('p/' + f, R));
console.log(lista.length + ' páginas de anuncio generadas');
