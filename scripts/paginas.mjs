// Páginas con contenido visible sin JavaScript: categorías, territorios, estadísticas, RSS propios y sitemap.
// Se guardan en public/data/paginas/ (rama "datos") y las entrega functions/[[ruta]].js.
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { TERRITORIOS, PADRE } from './zonas.mjs';
import { ver } from './version.mjs';

const WEB = 'https://convocatorias.xyz', POR_PAGINA = 40, MINIMO_INDEXAR = 5;
export const CATS = { empleo: 'Empleo', 'empleo-publico': 'Empleo público', oposiciones: 'Oposiciones', ayudas: 'Ayudas', becas: 'Becas', subvenciones: 'Subvenciones' };
const COL = { empleo: '#0b6bcb', 'empleo-publico': '#7c3aed', oposiciones: '#c2410c', ayudas: '#be185d', becas: '#0f766e', subvenciones: '#a16207' };
const ICO = { empleo: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>', 'empleo-publico': '<path d="M3 21h18M5 21V10m4 11V10m6 11V10m4 11V10M2 10l10-7 10 7z"/>', oposiciones: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>', ayudas: '<path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.800-8 11-8 11z"/>', becas: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.500V16c0 1.500 3 3 6 3s6-1.500 6-3v-4.500M22 9v6"/>', subvenciones: '<circle cx="12" cy="12" r="9"/><path d="M14.500 9a2.500 2 0 0 0-2.500-1.500c-1.500 0-2.500.8-2.500 2s1 1.700 2.500 2 2.500.8 2.500 2-1 2-2.500 2A2.500 2 0 0 1 9.500 15M12 6v1.500M12 16.500V18"/>' };
const svg = (c) => `<svg class="ic" aria-hidden="true" viewBox="0 0 24 24">${ICO[c] || ''}</svg>`;
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const esc = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (n) => n.toLocaleString('es-ES', { useGrouping: 'always' });
const visible = (z) => ({ 'Coruña': 'A Coruña' }[z] || z);
// Nombre con el que la gente busca al gobierno de cada comunidad ("ayudas junta de andalucia"): va en el título y en el texto de su página.
const GOBIERNO = { 'Andalucía': 'Junta de Andalucía', 'Galicia': 'Xunta de Galicia', 'Asturias': 'Principado de Asturias', 'Canarias': 'Gobierno de Canarias', 'Cataluña': 'Generalitat de Catalunya', 'Comunidad Valenciana': 'Generalitat Valenciana', 'Aragón': 'Gobierno de Aragón', 'Extremadura': 'Junta de Extremadura', 'Castilla-La Mancha': 'Junta de Castilla-La Mancha', 'Castilla y León': 'Junta de Castilla y León', 'Murcia': 'Región de Murcia', 'Comunidad de Madrid': 'Comunidad de Madrid', 'Navarra': 'Gobierno de Navarra', 'País Vasco': 'Gobierno Vasco', 'La Rioja': 'Gobierno de La Rioja', 'Baleares': 'Govern balear', 'Cantabria': 'Gobierno de Cantabria' };
const enZona = (z) => ({ 'Baleares': 'en Baleares', 'Comunidad de Madrid': 'en la Comunidad de Madrid', 'Comunidad Valenciana': 'en la Comunidad Valenciana' }[z] || 'en ' + visible(z));
const dia = (f) => new Date(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' });
const isoDia = (f) => new Date(f).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
const cuenta = (l, k) => { const c = {}; for (const x of l) for (const v of [].concat(k(x))) c[v] = (c[v] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]); };
const diaCorto = (f) => new Date(f + 'T12:00Z').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', ...(f.slice(0, 4) !== new Date().getFullYear() + '' ? { year: 'numeric' } : {}), timeZone: 'UTC' });
const plural = (n) => num(n) + (n === 1 ? ' convocatoria' : ' convocatorias');

const CSS = `:root{--bg:#f4f6f9;--card:#fff;--tx:#1b2430;--mut:#5b6678;--ac:#0b6bcb;--bd:#e3e7ee;--barra:var(--brand);color-scheme:light dark}
@media(prefers-color-scheme:dark){:root:not([data-tema=claro]){--bg:#0f141b;--card:#18202a;--tx:#e8edf3;--mut:#a3afbf;--ac:#7bbcff;--bd:#27323f;--barra:color-mix(in srgb,var(--brand) 65%,#fff)}:root:not([data-tema=claro]) .tag{color:color-mix(in srgb,var(--c) 45%,#fff)!important}}
:root[data-tema=oscuro]{--bg:#0f141b;--card:#18202a;--tx:#e8edf3;--mut:#a3afbf;--ac:#7bbcff;--bd:#27323f;--barra:color-mix(in srgb,var(--brand) 65%,#fff);color-scheme:dark}:root[data-tema=oscuro] .tag{color:color-mix(in srgb,var(--c) 45%,#fff)!important}:root[data-tema=claro]{--bg:#f4f6f9;--card:#fff;--tx:#1b2430;--mut:#5b6678;--ac:#0b6bcb;--bd:#e3e7ee;--barra:var(--brand);color-scheme:light}
:root{--brand:#0b6bcb;--brand2:#0a4a8f}
:root[data-paleta=verde]{--brand:#0f7a4d;--brand2:#0a5435;--ac:#0f7a4d}
:root[data-paleta=violeta]{--brand:#6d3fd0;--brand2:#47269c;--ac:#6d3fd0}
:root[data-paleta=ambar]{--brand:#b45309;--brand2:#7c2d12;--ac:#b45309}
:root[data-paleta=rosa]{--brand:#be185d;--brand2:#831843;--ac:#be185d}
:root[data-paleta=grafito]{--brand:#374151;--brand2:#111827;--ac:#374151}
@media(prefers-color-scheme:dark){:root[data-paleta=verde]:not([data-tema=claro]){--ac:#6fdca6}:root[data-paleta=violeta]:not([data-tema=claro]){--ac:#bfa6ff}:root[data-paleta=ambar]:not([data-tema=claro]){--ac:#fbbf6a}:root[data-paleta=rosa]:not([data-tema=claro]){--ac:#f9a8d4}:root[data-paleta=grafito]:not([data-tema=claro]){--ac:#cbd5e1}}
:root[data-paleta=verde][data-tema=oscuro]{--ac:#6fdca6}:root[data-paleta=violeta][data-tema=oscuro]{--ac:#bfa6ff}:root[data-paleta=ambar][data-tema=oscuro]{--ac:#fbbf6a}:root[data-paleta=rosa][data-tema=oscuro]{--ac:#f9a8d4}:root[data-paleta=grafito][data-tema=oscuro]{--ac:#cbd5e1}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;font:16px/1.5 system-ui,sans-serif;background:var(--bg);color:var(--tx);overflow-wrap:anywhere}
header{background:linear-gradient(135deg,var(--brand),var(--brand2));color:#fff;padding:18px 16px}header a{color:#fff}.w,main{max-width:1100px;margin:auto}main{padding:12px 16px}
h1{font-size:clamp(1.3rem,4vw + .5rem,2rem);margin:.4em 0 .2em;line-height:1.2}h2{font-size:1.15rem;margin:1.6em 0 .6em}a{color:var(--ac)}a:focus-visible{outline:3px solid #f59e0b;outline-offset:2px}
.miga{font-size:.88rem}.item{background:var(--card);border:1px solid var(--bd);border-left:4px solid var(--c,var(--bd));border-radius:12px;padding:12px 14px;margin:0 0 8px}.item h3{font-size:1rem;font-weight:600;margin:0;line-height:1.35}.item h3 a{color:var(--tx);text-decoration:none}.item h3 a:hover{text-decoration:underline}
.meta{font-size:.85rem;color:var(--mut);margin:.35em 0 0}.tag{color:var(--c);font-weight:600}.datos{display:flex;gap:6px;flex-wrap:wrap;margin:.45em 0 0;padding:0;list-style:none;font-size:.85rem}.datos li{background:var(--bg);border-radius:6px;padding:1px 8px;font-weight:600}.datos .cierra{background:#fef3c7;color:#713f12}.datos .ya{background:#fee2e2;color:#7f1d1d}.datos .cerrado{font-weight:400;color:var(--mut)}.item.n{border-left-color:var(--bd)}.res{font-size:.9rem;color:var(--mut);margin:.35em 0 0}
.bot{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}.bot a,.nav a{display:inline-block;min-height:40px;background:var(--card);border:1px solid var(--bd);border-radius:99px;padding:9px 14px;text-decoration:none}.bot a.p{background:var(--brand);color:#fff;border-color:var(--brand)}.nav{display:flex;gap:6px;flex-wrap:wrap}.nav a{font-size:.9rem}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}.tile{background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:12px 14px}.tile b{display:block;font-size:1.6rem;line-height:1.2}.tile span{color:var(--mut);font-size:.88rem}
.graf{background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:10px 14px}.graf table{width:100%;border-collapse:collapse;font-size:.92rem}.graf th{text-align:left;font-weight:400;padding:4px 10px 4px 0;width:34%}.graf td{padding:4px 0}.graf tr:hover{background:var(--bg)}.b{display:flex;align-items:center;gap:8px}.b i{display:block;height:14px;min-width:2px;background:var(--barra);border-radius:0 4px 4px 0}.b span{font-variant-numeric:tabular-nums;color:var(--tx);white-space:nowrap}
.lnk{background:none;border:0;color:var(--ac);text-decoration:underline;padding:8px 4px;min-height:44px;font:inherit;cursor:pointer}.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}footer{color:var(--mut);font-size:.85rem;text-align:center;padding:20px 16px 96px}footer a{display:inline-block;padding:8px 4px}
.skip{position:absolute;left:-999px;top:0;background:#fff;color:#000;padding:8px 12px;z-index:99}.skip:focus{left:8px;top:8px}
.tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:8px 16px;position:sticky;top:0;z-index:5;background:var(--bg)}.tabs::-webkit-scrollbar{display:none}
.tabs a{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border:1px solid var(--bd);background:var(--card);border-radius:99px;text-decoration:none;color:var(--tx);font-size:.92rem;white-space:nowrap}.tabs a small{color:var(--mut)}.tabs a[aria-current=page]{background:var(--brand);border-color:var(--brand);color:#fff}.tabs a[aria-current=page] small{color:#fff}
.tabs a[style] .ic{color:var(--c)}.tabs a[aria-current=page][style]{background:var(--c);border-color:var(--c)}.tabs a[aria-current=page] .ic{color:#fff}
.ic{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
.nav a[style]{display:inline-flex;align-items:center;gap:8px;border-left:4px solid var(--c);border-radius:12px;min-height:46px;padding:6px 16px 6px 12px;font-weight:600}.nav a[style] .ic{color:var(--c);width:20px;height:20px}.nav a[style]:hover{box-shadow:0 3px 12px color-mix(in srgb,var(--c) 25%,transparent)}
.hcat{display:flex;align-items:center;gap:14px}.hcat .big{flex:none;width:56px;height:56px;border-radius:16px;background:#fff2;display:grid;place-items:center}.hcat .big .ic{width:32px;height:32px;stroke:#fff}.hcat h1{margin:0}
@media(prefers-color-scheme:dark){:root:not([data-tema=claro]) .tabs a[style] .ic,:root:not([data-tema=claro]) .nav a[style] .ic{color:color-mix(in srgb,var(--c) 55%,#fff)}}:root[data-tema=oscuro] .tabs a[style] .ic,:root[data-tema=oscuro] .nav a[style] .ic{color:color-mix(in srgb,var(--c) 55%,#fff)}:root[data-tema=oscuro] .tabs a[aria-current=page] .ic,:root:not([data-tema=claro]) .tabs a[aria-current=page] .ic{color:#fff}
.rej{display:grid;grid-template-columns:1fr;gap:8px}.rej .item{margin:0}
.rej h3{font-size:.98rem}
.pronto{border-left-color:#d97706}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
#cafe{position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:9;display:flex;align-items:center;gap:8px;background:#6f4e37;color:#fff;border-radius:14px;padding:8px 14px;text-decoration:none;box-shadow:0 4px 14px #0005;min-height:48px;font-size:.92rem}#cafe:hover{background:#8a6246}#cafe svg{width:24px;height:24px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
@media(min-width:800px){.rej{grid-template-columns:1fr 1fr}main{padding:12px 24px}.tabs{margin:0 -24px;padding:8px 24px;flex-wrap:wrap;overflow:visible}}
@media(min-width:1100px){.rej.tres{grid-template-columns:1fr 1fr 1fr}}
@media print{#cafe,.tabs,.bot,footer nav{display:none!important}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
.mapa{display:grid;grid-template-columns:repeat(11,minmax(0,1fr));gap:3px;max-width:640px;margin:0 auto}.mapa a{aspect-ratio:1;border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-decoration:none;color:var(--tx);font-size:.68rem;line-height:1.15;border:1px solid var(--bd);background:var(--card)}.mapa a b{font-size:.82rem}.mapa a.q1{background:color-mix(in srgb,var(--brand) 15%,var(--card))}.mapa a.q2{background:color-mix(in srgb,var(--brand) 35%,var(--card))}.mapa a.q3{background:color-mix(in srgb,var(--brand) 42%,var(--card));color:var(--tx)}.mapa a.q4{background:var(--brand);color:#fff}.mapa a:hover,.mapa a:focus-visible{outline:3px solid #f59e0b;outline-offset:1px}.mapa-n{text-align:center;color:var(--mut);font-size:.85rem}
@media(min-width:560px){.mapa a{font-size:.78rem}.mapa a b{font-size:.98rem}}
.ads:not(:empty){display:grid;gap:10px;grid-template-columns:1fr;margin:22px 0}@media(min-width:760px){.ads:not(:empty){grid-template-columns:1fr 1fr}}
.ad{background:var(--card);border:1px dashed var(--bd);border-radius:12px;text-align:left;min-width:0}.ad-e{display:block;font-size:.7rem;letter-spacing:.04em;text-transform:uppercase;color:var(--mut);padding:8px 14px 0}
.ad-a{display:flex;flex-direction:column;gap:4px;padding:6px 14px 12px;color:var(--tx);text-decoration:none;min-height:44px;overflow-wrap:anywhere}.ad-a b{color:var(--ac);font-size:1rem}.ad-a span{color:var(--mut);font-size:.9rem}.ad-b{font-style:normal;font-weight:600;color:var(--ac);font-size:.9rem;padding-top:2px}.ad-a:hover b,.ad-a:focus-visible .ad-b{text-decoration:underline}
@media print{.ads{display:none!important}}
@media(forced-colors:active){.b i{background:CanvasText}.tabs a{border:1px solid CanvasText}}`;

export const SCRIPT_TEMA = 'try{var d=document.documentElement,t=localStorage.getItem("tema"),q=localStorage.getItem("paleta");if(t)d.dataset.tema=JSON.parse(t);if(q)d.dataset.paleta=JSON.parse(q)}catch(e){}';
export const SCRIPT_BOTONES = "(function(){var d=document.documentElement,P=['azul','verde','violeta','ámbar','rosa','grafito'],K=['azul','verde','violeta','ambar','rosa','grafito'],T=['auto','claro','oscuro'],N={auto:'automático',claro:'claro',oscuro:'oscuro'};function g(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}function s(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}var t=g('tema')||'auto',c=g('paleta')||'azul';if(K.indexOf(c)<0)c='azul';var bt=document.getElementById('tm'),bc=document.getElementById('cl');if(!bt||!bc)return;function p(){if(t==='auto')delete d.dataset.tema;else d.dataset.tema=t;if(c==='azul')delete d.dataset.paleta;else d.dataset.paleta=c;bt.textContent='Tema: '+N[t];bc.textContent='Color: '+P[K.indexOf(c)]}bt.hidden=bc.hidden=false;bt.onclick=function(){t=T[(T.indexOf(t)+1)%3];s('tema',t);p()};bc.onclick=function(){c=K[(K.indexOf(c)+1)%K.length];s('paleta',c);p()};p()})();";
const PAYPAL = 'R64JX2KZR25WL';
const CAFE = `<aside aria-label="Donaciones"><a id="cafe" href="https://www.paypal.com/donate/?hosted_button_id=${PAYPAL}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2.5 2.5 0 0 1 0 5h-2M7 2v3M10 2v3M13 2v3"/></svg><b>Donar un café</b></a></aside>`;
// Recorta por palabras sin dejar cabos sueltos: primero quita el último tramo tras « · » o «: », si aún pasa, corta en un espacio.
const recorta = (t, max) => {
  if (t.length <= max) return t;
  for (const sep of [' · ', ': ']) { const i = t.lastIndexOf(sep); if (i > 15 && t.slice(0, i).length <= max) return t.slice(0, i); }
  const c = t.slice(0, max - 1); const i = c.lastIndexOf(' ');
  return (i > max * 0.6 ? c.slice(0, i) : c).replace(/[\s,;:·.-]+$/, '') + '…';
};
function marco({ ruta, titulo, desc, h1, cuerpo, indexar = true, miga = [], rss, tabs, cat }) {
  // Reglas SEO automáticas: título <=60 y descripción <=155 caracteres, y descripción única (lleva el nombre de la página delante).
  titulo = recorta(titulo, 60);
  if (!desc.toLowerCase().includes(h1.toLowerCase())) desc = `${h1}: ${desc}`;
  desc = recorta(desc, 155);
  tabs ??= `<nav class="tabs" aria-label="Tipo de convocatoria"><a href="/">Todas</a>${Object.entries(CATS).map(([c, n]) => `<a href="/${c}" style="--c:${COL[c]}">${svg(c)}${n}</a>`).join('')}<a href="/hoy"${ruta === '/hoy' ? ' aria-current="page"' : ''}>Hoy</a><a href="/cierran-esta-semana"${ruta === '/cierran-esta-semana' ? ' aria-current="page"' : ''}>Cierran esta semana</a><a href="/zona"${ruta === '/zona' ? ' aria-current="page"' : ''}>Territorios</a><a href="/estadisticas"${ruta === '/estadisticas' ? ' aria-current="page"' : ''}>Estadísticas</a></nav>`;
  const migas = [['Inicio', '/'], ...miga, [h1, ruta]];
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: migas.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: WEB + u })) };
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}"><meta name="robots" content="${indexar ? 'index,follow,max-snippet:-1' : 'noindex,follow'}"><link rel="canonical" href="${WEB}${ruta}">
<meta name="theme-color" content="#0b6bcb"><script>${SCRIPT_TEMA}</script><link rel="icon" href="/icono-192.png"><link rel="manifest" href="/manifest.webmanifest">${rss ? `<link rel="alternate" type="application/rss+xml" title="${esc(h1)}" href="${rss}">` : ''}
<meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${WEB}${ruta}"><meta property="og:type" content="website"><meta property="og:locale" content="es_ES"><meta property="og:image" content="${WEB}/portada.png"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script><style>${CSS}</style></head>
<body><a class="skip" href="#main">Saltar al contenido</a><header${cat ? ` style="background:linear-gradient(135deg,${COL[cat]},color-mix(in srgb,${COL[cat]} 55%,#000))"` : ''}><div class="w"><nav class="miga" aria-label="Ruta">${migas.slice(0, -1).map(([n, u]) => `<a href="${u}">${esc(n)}</a>`).join(' › ')}</nav>${cat ? `<div class="hcat"><span class="big">${svg(cat)}</span><h1>${esc(h1)}</h1></div>` : `<h1>${esc(h1)}</h1>`}<div>${esc(desc)}</div></div></header>
<main id="main">${tabs}${cuerpo}</main>
<footer><button class="lnk" id="tm" hidden></button> · <button class="lnk" id="cl" hidden></button><br>Corredera de Convocatorias · <a href="/">Buscador</a> · <a href="/estadisticas">Estadísticas</a> · <a href="/legal#aviso">Aviso legal</a> · <a href="/legal#privacidad">Privacidad</a><br>Cada enlace lleva a la fuente original: comprueba siempre las bases y los plazos oficiales.</footer>${CAFE}<script>${SCRIPT_BOTONES}</script>
<script src="/config.js?v=${ver('config.js')}"></script><script src="/afiliados.js?v=${ver('afiliados.js')}" defer></script><script src="/activos.js?v=${ver('activos.js')}" defer></script><script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"8a11158106d44a8aa41089e414e3b4bf"}'></script></body></html>`;
}

// Mapa de cuadros: cada provincia (o comunidad de una sola provincia) en su sitio aproximado, con la matrícula como etiqueta
const MAPA = { 'Coruña': ['C', 1, 0], 'Lugo': ['LU', 2, 0], 'Asturias': ['O', 3, 0], 'Cantabria': ['S', 4, 0], 'Bizkaia': ['BI', 5, 0], 'Gipuzkoa': ['SS', 6, 0],
  'Pontevedra': ['PO', 1, 1], 'Ourense': ['OU', 2, 1], 'León': ['LE', 3, 1], 'Palencia': ['P', 4, 1], 'Burgos': ['BU', 5, 1], 'Álava': ['VI', 6, 1], 'Navarra': ['NA', 7, 1], 'Huesca': ['HU', 8, 1], 'Lleida': ['L', 9, 1], 'Girona': ['GI', 10, 1],
  'Zamora': ['ZA', 3, 2], 'Valladolid': ['VA', 4, 2], 'Soria': ['SO', 5, 2], 'La Rioja': ['LO', 6, 2], 'Zaragoza': ['Z', 8, 2], 'Tarragona': ['T', 9, 2], 'Barcelona': ['B', 10, 2],
  'Salamanca': ['SA', 3, 3], 'Ávila': ['AV', 4, 3], 'Segovia': ['SG', 5, 3], 'Guadalajara': ['GU', 6, 3], 'Teruel': ['TE', 8, 3], 'Castellón': ['CS', 9, 3], 'Baleares': ['IB', 11, 3],
  'Cáceres': ['CC', 3, 4], 'Toledo': ['TO', 4, 4], 'Comunidad de Madrid': ['M', 5, 4], 'Cuenca': ['CU', 6, 4], 'Albacete': ['AB', 7, 4], 'Valencia': ['V', 8, 4],
  'Badajoz': ['BA', 3, 5], 'Ciudad Real': ['CR', 5, 5], 'Jaén': ['J', 6, 5], 'Murcia': ['MU', 7, 5], 'Alicante': ['A', 8, 5],
  'Huelva': ['H', 3, 6], 'Sevilla': ['SE', 4, 6], 'Córdoba': ['CO', 5, 6], 'Granada': ['GR', 6, 6], 'Almería': ['AL', 7, 6],
  'Cádiz': ['CA', 4, 7], 'Málaga': ['MA', 5, 7], 'Ceuta': ['CE', 3, 7], 'Melilla': ['ML', 7, 7], 'Tenerife': ['TF', 1, 7], 'Las Palmas': ['GC', 2, 7] };
const mapa = (cuentaDe) => {
  const max = Math.max(1, ...Object.keys(MAPA).map(cuentaDe)), banda = (v) => !v ? '' : v / max > .66 ? ' q4' : v / max > .33 ? ' q3' : v / max > .12 ? ' q2' : ' q1';
  return `<div class="mapa" role="group" aria-label="Mapa de provincias">${Object.entries(MAPA).map(([z, [m, x, y]]) => { const v = cuentaDe(z); return `<a class="${banda(v).trim()}" style="grid-column:${x};grid-row:${y + 1}" href="/zona/${slug(z)}" title="${esc(visible(z))}: ${plural(v)}"><span aria-hidden="true">${m}</span><b aria-hidden="true">${num(v)}</b><span class="vh">${esc(visible(z))}: ${plural(v)}</span></a>`; }).join('')}</div><p class="mapa-n">Cada cuadro es una provincia (la comunidad entera si solo tiene una) con su matrícula; cuanto más intenso el color, más convocatorias. Toca uno para verlas.</p>`;
};
const datosDe = (x, hoy) => {
  const d = [x.plazas && num(x.plazas) + (x.plazas === 1 ? ' plaza' : ' plazas'), x.importe && esc(x.importe)].filter(Boolean).map((t) => `<li>${t}</li>`);
  if (x.cierre) { const n = Math.round((Date.parse(x.cierre) - Date.parse(hoy)) / 864e5); d.push(n < 0 ? `<li class="cerrado">Plazo cerrado el ${diaCorto(x.cierre)}</li>` : `<li class="cierra${n <= 3 ? ' ya' : ''}">${n === 0 ? 'Cierra hoy' : n === 1 ? 'Cierra mañana' : `Plazo hasta el ${diaCorto(x.cierre)}${n <= 15 ? ` (${n} días)` : ''}`}</li>`); }
  return d.length ? `<ul class="datos">${d.join('')}</ul>` : '';
};
const ficha = (hoy) => (x) => `<article class="item${x.noticia ? ' n' : ''}" style="--c:${COL[x.categoria]}"><h3><a href="${esc(x.enlace)}" target="_blank" rel="noopener nofollow">${esc(x.titulo)}</a></h3>${datosDe(x, hoy)}${x.resumen ? `<p class="res">${esc(x.resumen)}</p>` : ''}<p class="meta"><span class="tag">${CATS[x.categoria]}</span> · ${esc(x.fuente)} · <time datetime="${x.fecha}">${dia(x.fecha)}</time></p></article>`;
const barras = (titulo, col, filas) => { const max = Math.max(1, ...filas.map((f) => f[1])); return `<h2>${titulo}</h2><div class="graf"><table><thead class="vh"><tr><th scope="col">${col}</th><th scope="col">Convocatorias</th></tr></thead><tbody>${filas.map(([n, v, u]) => `<tr title="${esc(n)}: ${plural(v)}"><th scope="row">${u ? `<a href="${u}">${esc(n)}</a>` : esc(n)}</th><td><div class="b"><i style="width:${(v / max * 78).toFixed(1)}%"></i><span>${num(v)}</span></div></td></tr>`).join('')}</tbody></table></div>`; };
const canal = (titulo, ruta, l, hora) => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${esc(titulo)}</title><link>${WEB}${ruta}</link><description>${esc(titulo)}, de los últimos 7 días</description><language>es</language><lastBuildDate>${new Date(hora).toUTCString()}</lastBuildDate>
${l.slice(0, 50).map((x) => `<item><title>${esc(x.titulo)}</title><link>${esc(x.enlace)}</link><guid isPermaLink="false">${esc(x.enlace)}</guid><pubDate>${new Date(x.fecha).toUTCString()}</pubDate><category>${CATS[x.categoria]}</category><description>${esc(x.resumen || 'Fuente: ' + x.fuente)}</description></item>`).join('\n')}
</channel></rss>`;

// Datos del buscador en tres archivos para que la portada abra rápido: la lista de convocatorias (ligera), los
// enlaces de Google News, que son lo que más pesa (las más recientes ya lo llevan en la lista), y las noticias
// relacionadas, que solo se descargan si se piden.
const GOOGLE = 'https://news.google.com/rss/articles/', CON_ENLACE = 120;
function datosBuscador(pon, items, meta) {
  const claves = Object.keys(CATS), fuentes = [], zonas = [], indice = (l, v) => { let i = l.indexOf(v); if (i < 0) i = l.push(v) - 1; return i; };
  const corto = (u) => u.startsWith(GOOGLE) ? '~' + u.slice(GOOGLE.length).replace(/\?oc=5$/, '') : u, enlaces = {};
  let directas = 0;
  const fila = (x) => {
    const id = createHash('sha1').update(x.enlace).digest('base64url').slice(0, 7), directo = x.noticia || directas++ < CON_ENLACE;
    if (!directo) enlaces[id] = corto(x.enlace);
    // Primero la provincia y después su comunidad
    const z = [...(x.zonas || [])].sort((a, b) => !!PADRE[b] - !!PADRE[a]).map((v) => indice(zonas, v));
    return [id, x.titulo, Math.round(Date.parse(x.fecha) / 6e4), claves.indexOf(x.categoria), indice(fuentes, x.fuente), z, x.plazas || 0, x.importe || '', x.cierre || '', x.resumen || '', directo ? corto(x.enlace) : 0];
  };
  const noticias = items.filter((x) => x.noticia), lista = items.filter((x) => !x.noticia).map(fila), n = [fuentes.length, zonas.length], masLista = noticias.map(fila);
  pon('/datos/lista.json', JSON.stringify({ ...meta, noticias: noticias.length, items: lista, fuentes: fuentes.slice(0, n[0]), zonas: zonas.slice(0, n[1]) }));
  pon('/datos/noticias.json', JSON.stringify({ items: masLista, fuentes, zonas }));
  pon('/datos/enlaces.json', JSON.stringify(enlaces));
}

export async function generaPaginas(DIR, items, { actualizado, activas, reserva, historial }) {
  const raiz = new URL('paginas/', DIR), salidas = [], sitio = [];
  const pon = (ruta, texto) => salidas.push([ruta, texto]);
  const comunidades = TERRITORIOS.filter((z) => !PADRE[z]), porZona = new Map(TERRITORIOS.map((z) => [z, []]));
  for (const x of items) for (const z of x.zonas || []) porZona.get(z)?.push(x);
  const abiertas = (l) => l.filter((x) => !x.noticia);
  const navCats = (z, no) => `<nav class="nav" aria-label="Categorías">${Object.entries(CATS).filter(([c]) => c !== no).map(([c, n]) => `<a href="/${c}${z ? '/' + slug(z) : ''}" style="--c:${COL[c]}">${svg(c)}${n}</a>`).join('')}</nav>`;
  const navZonas = (c, zonas, et = 'Territorios') => `<nav class="nav" aria-label="${et}">${zonas.map((z) => `<a href="/${c || 'zona'}/${slug(z)}">${esc(visible(z))}</a>`).join('')}</nav>`;
  const cercanas = (z) => { const p = PADRE[z] || z; return [p, ...TERRITORIOS.filter((x) => PADRE[x] === p)].filter((x) => x !== z); };

  function lista(ruta, todo, h1, { cat, zona, miga, rss, especial, seccion, desc: descFija }) {
    const l = todo.filter((x) => !x.noticia), noticias = todo.filter((x) => x.noticia), carta = ficha(isoDia(actualizado));
    const hoy = l.filter((x) => Date.parse(actualizado) - Date.parse(x.fecha) < 864e5).length, medios = cuenta(l, (x) => x.fuente).slice(0, 3).map(([n]) => n);
    const buscar = '/?' + new URLSearchParams({ ...(cat ? { c: cat } : {}), ...(zona ? { t: zona } : {}) }), indexar = todo.length >= MINIMO_INDEXAR;
    const desc = descFija ? descFija(l.length, hoy) : l.length ? `${plural(l.length)} de los últimos 7 días, ${num(hoy)} en las últimas 24 horas. Actualizado el ${dia(actualizado)}.` : noticias.length ? `Sin convocatorias nuevas en los últimos 7 días. ${noticias.length === 1 ? 'Hay 1 noticia relacionada' : `Hay ${num(noticias.length)} noticias relacionadas`}. La página se actualiza sola.` : 'Ahora mismo no hay convocatorias de los últimos 7 días. La página se actualiza sola.';
    const hoyIso = isoDia(actualizado), pronto = l.filter((x) => x.cierre >= hoyIso).sort((a, b) => a.cierre.localeCompare(b.cierre)).slice(0, 4);
    const cn = {}; for (const x of l) cn[x.categoria] = (cn[x.categoria] || 0) + 1;
    const tabs = `<nav class="tabs" aria-label="Tipo de convocatoria"><a href="${zona ? '/zona/' + slug(zona) : '/'}"${cat || especial ? '' : ' aria-current="page"'}>Todas</a>${Object.entries(CATS).map(([c, n]) => `<a href="/${c}${zona ? '/' + slug(zona) : ''}" style="--c:${COL[c]}"${c === cat ? ' aria-current="page"' : ''}>${svg(c)}${n}${zona || cat || especial ? '' : ` <small>${num(cn[c] || 0)}</small>`}</a>`).join('')}<a href="/hoy"${ruta === '/hoy' ? ' aria-current="page"' : ''}>Hoy</a><a href="/cierran-esta-semana"${ruta === '/cierran-esta-semana' ? ' aria-current="page"' : ''}>Cierran esta semana</a><a href="/zona">Territorios</a><a href="/estadisticas">Estadísticas</a></nav>`;
    const reparto = cat ? '' : cuenta(l, (x) => CATS[x.categoria]).map(([n, v]) => `${n.toLowerCase()} (${num(v)})`).join(', ');
    const cuerpo = `${zona && GOBIERNO[zona] && l.length ? `<p>Convocatorias y ayudas de la ${esc(GOBIERNO[zona])} y de los ayuntamientos y diputaciones de ${esc(visible(zona))}, con los plazos abiertos y las últimas novedades.</p>` : ''}${l.length ? `<p>${reparto ? `Por tipo: ${esc(reparto)}. ` : ''}Medios y boletines que más han publicado: ${esc(medios.join(', '))}.</p>` : ''}
<div class="bot"><a class="p" href="${esc(buscar)}">Buscar y filtrar</a><a href="https://wa.me/?text=${encodeURIComponent(h1 + ' ' + WEB + ruta)}" target="_blank" rel="noopener">Compartir</a>${rss ? `<a href="${rss}">RSS</a>` : ''}</div>
${pronto.length && !especial ? `<h2>Cierran pronto</h2><div class="rej">${pronto.map(carta).join('\n')}</div>` : ''}
<h2>${seccion || 'Lo último'}</h2>${l.length ? `<div class="rej tres">${l.slice(0, POR_PAGINA).map(carta).join('\n')}</div>` : ''}${l.length ? '' :  '<p>Ahora mismo no hay ninguna. Prueba con otra categoría o con un territorio cercano.</p>'}${l.length > POR_PAGINA ? `<p><a href="${esc(buscar)}">Ver las ${num(l.length)} en el buscador</a></p>` : ''}
${noticias.length ? `<h2>Noticias relacionadas</h2><div class="rej">${noticias.slice(0, 10).map(carta).join('\n')}</div>` : ''}
${zona ? `<h2>Más ${enZona(zona)}</h2>${navCats(zona, cat)}${cercanas(zona).length ? `<h2>Cerca</h2>${navZonas(cat, cercanas(zona))}` : ''}` : `<h2>Otras categorías</h2>${navCats('', cat)}<h2>Por comunidad</h2>${navZonas(cat, comunidades, 'Comunidades')}<h2>Por provincia</h2>${navZonas(cat, TERRITORIOS.filter((z) => PADRE[z]), 'Provincias')}`}`;
    pon(ruta + '.html', marco({ ruta, h1, titulo: especial ? `${h1} · últimos 7 días` : `${h1} ${isoDia(actualizado).slice(0, 4)} · ${GOBIERNO[zona] && GOBIERNO[zona] !== visible(zona) ? GOBIERNO[zona] : 'plazos abiertos'}`, desc, cuerpo, indexar, miga, rss, tabs, cat }));
    if (indexar) sitio.push([ruta, todo[0].fecha]);
  }

  for (const [c, n] of Object.entries(CATS)) {
    const l = items.filter((x) => x.categoria === c);
    lista('/' + c, l, `${n} en toda España`, { cat: c, miga: [], rss: `/rss/${c}.xml` });
    pon(`/rss/${c}.xml`, canal(`${n} en toda España`, '/' + c, abiertas(l), actualizado));
  }
  { // Páginas de acceso rápido: lo de hoy y lo que cierra esta semana
    const ahora = Date.parse(actualizado), h = isoDia(actualizado);
    const hoy24 = items.filter((x) => ahora - Date.parse(x.fecha) < 864e5);
    lista('/hoy', hoy24, 'Convocatorias de hoy', { especial: true, miga: [], rss: '/rss/todo.xml', seccion: 'Publicadas en las últimas 24 horas', desc: (n) => n ? `${plural(n)} publicadas en las últimas 24 horas, de empleo, oposiciones, ayudas, becas y subvenciones de toda España. Actualizado el ${dia(actualizado)}.` : 'Ahora mismo no hay convocatorias de las últimas 24 horas. La página se actualiza sola.' });
    const semana = items.filter((x) => !x.noticia && x.cierre >= h && Math.round((Date.parse(x.cierre) - Date.parse(h)) / 864e5) <= 7).sort((a, b) => a.cierre.localeCompare(b.cierre) || Date.parse(b.fecha) - Date.parse(a.fecha));
    lista('/cierran-esta-semana', semana, 'Convocatorias que cierran esta semana', { especial: true, miga: [], seccion: 'De la que antes cierra a la que más tarde', desc: (n) => n ? `${plural(n)} con el plazo abierto que cierran en los próximos 7 días, ordenadas por fecha de cierre. Actualizado el ${dia(actualizado)}.` : 'Ahora mismo no hay convocatorias con plazo que cierre en los próximos 7 días.' });
  }
  for (const z of TERRITORIOS) {
    const l = porZona.get(z), s = slug(z), padre = PADRE[z] ? [[visible(PADRE[z]), '/zona/' + slug(PADRE[z])]] : [];
    lista('/zona/' + s, l, `Convocatorias ${enZona(z)}`, { zona: z, miga: [['Territorios', '/zona'], ...padre], rss: `/rss/${s}.xml` });
    pon(`/rss/${s}.xml`, canal(`Convocatorias ${enZona(z)}`, '/zona/' + s, abiertas(l), actualizado));
    for (const [c, n] of Object.entries(CATS)) lista(`/${c}/${s}`, l.filter((x) => x.categoria === c), `${n} ${enZona(z)}`, { cat: c, zona: z, miga: [[n, '/' + c], [visible(z), '/zona/' + s]] });
  }
  pon('/rss/todo.xml', canal('Corredera de Convocatorias', '/', abiertas(items), actualizado));
  pon('/zona.html', marco({ ruta: '/zona', h1: 'Convocatorias por territorio', titulo: 'Convocatorias por comunidad y provincia', desc: 'Elige tu comunidad o tu provincia para ver empleo, oposiciones, ayudas, becas y subvenciones de los últimos 7 días.',
    cuerpo: `${mapa((z) => abiertas(porZona.get(z) || []).length)}` + comunidades.map((c) => `<h2>${esc(visible(c))}</h2><nav class="nav" aria-label="${esc(visible(c))}">${[c, ...TERRITORIOS.filter((x) => PADRE[x] === c)].map((z, i) => `<a href="/zona/${slug(z)}">${esc(i ? visible(z) : 'Todo ' + visible(z))} (${num(abiertas(porZona.get(z)).length)})</a>`).join('')}</nav>`).join('') }));
  sitio.push(['/zona', actualizado]);

  datosBuscador(pon, items, { actualizado, activas, reserva });

  // Desde aquí solo cuentan las convocatorias, no las noticias relacionadas.
  const noticias = items.length; items = abiertas(items); for (const [z, l] of porZona) porZona.set(z, abiertas(l));
  // La versión 2 del historial cuenta solo convocatorias; la 1 mezclaba también las noticias
  if (historial.version !== 2) historial = { version: 2 };
  // Estadísticas: el historial guarda el recuento de cada día aunque las noticias caduquen a los 7
  const primero = isoDia(Date.parse(actualizado) - 7 * 864e5);
  for (const [d, n] of cuenta(items, (x) => isoDia(x.fecha))) if (d > primero) historial[d] = Math.max(historial[d] || 0, n);
  const dias = Object.entries(historial).filter(([d]) => d !== 'version').sort().slice(-30), hoy = items.filter((x) => Date.parse(actualizado) - Date.parse(x.fecha) < 864e5).length;
  pon('/estadisticas.html', marco({ ruta: '/estadisticas', h1: 'Estadísticas de convocatorias en España', titulo: 'Estadísticas de convocatorias: ayudas, empleo y oposiciones por provincia', desc: 'Cuántas convocatorias se publican, de qué tipo y en qué comunidades y provincias, con datos de los últimos 7 días.',
    cuerpo: `<div class="tiles"><div class="tile"><b>${num(items.length)}</b><span>convocatorias en 7 días</span></div><div class="tile"><b>${num(hoy)}</b><span>en las últimas 24 horas</span></div><div class="tile"><b>${num(items.filter((x) => x.cierre >= isoDia(actualizado)).length)}</b><span>con fecha de cierre y plazo abierto</span></div><div class="tile"><b>${num(noticias - items.length)}</b><span>noticias relacionadas</span></div><div class="tile"><b>${num(Math.round(dias.filter(([d]) => d !== isoDia(actualizado)).slice(-7).reduce((t, [, v], _, a) => t + v / a.length, 0)))}</b><span>de media al día (última semana)</span></div><div class="tile"><b>${num(cuenta(items, (x) => x.fuente).length)}</b><span>medios y boletines</span></div><div class="tile"><b>${num(activas)}</b><span>fuentes activas</span></div></div>
<p class="meta">Actualizado el ${new Date(actualizado).toLocaleString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'long', timeStyle: 'short' })}. Son las noticias y resoluciones que detecta esta web, no un registro oficial. Una misma convocatoria puede contar en su provincia y en su comunidad.</p>
${(() => { // Qué días de la semana se publica más, con el historial de hasta 30 días (el día en curso no cuenta: está a medias)
  const sem = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'], suma = Array(7).fill(0), n = Array(7).fill(0), hoyD = isoDia(actualizado);
  for (const [d, v] of dias) if (d !== hoyD) { const i = (new Date(d + 'T12:00Z').getUTCDay() + 6) % 7; suma[i] += v; n[i]++; }
  const filas = sem.map((x, i) => [x[0].toUpperCase() + x.slice(1), n[i] ? Math.round(suma[i] / n[i]) : 0]);
  return n.filter(Boolean).length >= 5 ? barras('Qué días se publica más (según los días registrados)', 'Día', filas) : ''; })()}
${barras('Por tipo', 'Tipo', cuenta(items, (x) => x.categoria).map(([c, v]) => [CATS[c], v, '/' + c]))}
${barras('Por día de publicación', 'Día', dias.map(([d, v]) => [new Date(d + 'T12:00Z').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }) + (d === isoDia(actualizado) ? ' (hasta ahora)' : ''), v]))}
${(() => { const h = isoDia(actualizado), prox = cuenta(items.filter((x) => x.cierre >= h && Math.round((Date.parse(x.cierre) - Date.parse(h)) / 864e5) < 14), (x) => x.cierre).sort((a, b) => a[0].localeCompare(b[0])); return prox.length ? barras('Plazos que vencen en los próximos 14 días', 'Día', prox.map(([d, v]) => [new Date(d + 'T12:00Z').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }) + (d === h ? ' (hoy)' : ''), v])) : ''; })()}
${(() => { const top = items.filter((x) => x.plazas > 0).sort((a, b) => b.plazas - a.plazas).filter((x, i, l) => l.findIndex((y) => y.plazas === x.plazas && y.categoria === x.categoria) === i).slice(0, 8); return top.length ? `<h2>Las convocatorias con más plazas</h2>${top.map(ficha(isoDia(actualizado))).join('\n')}` : ''; })()}
<h2>Mapa de provincias</h2>${mapa((z) => porZona.get(z)?.length || 0)}
${barras('Por comunidad', 'Comunidad', comunidades.map((z) => [visible(z), porZona.get(z).length, '/zona/' + slug(z)]).sort((a, b) => b[1] - a[1]))}
${barras('Las 15 provincias con más', 'Provincia', TERRITORIOS.filter((z) => PADRE[z]).map((z) => [visible(z), porZona.get(z).length, '/zona/' + slug(z)]).sort((a, b) => b[1] - a[1]).slice(0, 15))}
${barras('Los 15 medios y boletines que más publican', 'Medio', cuenta(items, (x) => x.fuente).slice(0, 15))}` }));
  sitio.push(['/estadisticas', actualizado]);
  pon('/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[['/', actualizado], ...sitio].map(([u, f]) => `<url><loc>${WEB}${u}</loc><lastmod>${isoDia(f)}</lastmod></url>`).join('\n')}\n<url><loc>${WEB}/legal</loc></url>\n</urlset>\n`);

  await rm(raiz, { recursive: true, force: true });
  for (const d of ['', 'zona/', 'rss/', 'datos/', ...Object.keys(CATS).map((c) => c + '/')]) await mkdir(new URL(d, raiz), { recursive: true });
  await Promise.all(salidas.map(([ruta, texto]) => writeFile(new URL('.' + ruta, raiz), texto)));
  await writeFile(new URL('historial.json', DIR), JSON.stringify(historial));
  console.log(`Páginas: ${salidas.length}, en el sitemap: ${sitio.length + 2}`);
}
