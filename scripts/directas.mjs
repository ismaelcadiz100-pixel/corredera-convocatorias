// Fuentes directas: el RSS propio de cada medio, ayuntamiento, universidad y boletín, sin pasar por Google.
// La lista se hace sola: se visita la portada de cada web, se leen los canales RSS que anuncia y se guardan en directas.json.
// Se respeta robots.txt y cada web se vuelve a mirar cada 15 días (cada 30 si no tenía RSS).
import { readFileSync } from 'node:fs';
import { MEDIOS, WEBS, candidatas } from './candidatas.mjs';
import { FUERTES, MEDIANOS, PRENSA, TEMAS_PROPIOS } from './tandas.mjs';
import { sinTildes, PADRE } from './zonas.mjs';
import { hostBloqueado, hostEspanol, hostDe } from './filtros.mjs';

export const AGENTE = 'ConvocatoriasBot/1.0 (+https://convocatorias.xyz)';
const DIA = 864e5, MAXIMO = 24, VUELTA = 2; // VUELTA: al subirla, las webs con WordPress se vuelven a mirar una vez
const BOLETINES = ['boa.aragon.es', 'bop.dipgra.es', 'bop.dipucordoba.es', 'bop.dipuleon.es', 'bop.dpz.es', 'bop.dip-caceres.es', 'bopsevilla.dipusevilla.es', 'boletin.dguadalajara.es', 'bopmalaga.es', 'bopcadiz.es', 'dogv.gva.es', 'bocyl.jcyl.es', 'bopb.diba.cat', 'dogc.gencat.cat', 'bon.navarra.es', 'docm.jccm.es', 'bocce.ceuta.es', 'bomemelilla.es', 'sede.asturias.es', 'web.larioja.org', 'bopz.dpz.es', 'boplaspalmas.net', 'bopsantacruzdetenerife.es', 'bop.sede.depo.gal', 'empleate.gob.es', 'empleo.gob.es', 'administracion.gob.es', 'empleopublico.castillalamancha.es', 'empleopublico.carm.es', 'empleopublico.aragon.es', 'opositor.com', 'buscaoposiciones.com', 'oposiciones.es', 'becas.com', 'aprendemas.com', 'gipeyop.com', 'cdti.es', 'idae.es', 'fecyt.es', 'incibe.es', 'csic.es', 'injuve.es', 'aei.gob.es', 'fundaciononce.es', 'fundacionlacaixa.org', 'plenainclusion.org', 'dipucordoba.es', 'web.dipualba.es', 'diputaciolleida.cat', 'dip-alicante.es', 'diputacionalicante.es', 'euraxess.es'];
const slug = (s) => sinTildes(s).toLowerCase().replace(/[^a-z0-9]+/g, '');
const { grandes, todos } = JSON.parse(readFileSync(new URL('./municipio-provincia.json', import.meta.url)));

// Webs que mirar: las que ya dan noticias, la prensa conocida y las oficiales; después, la web de cada municipio de España
// Webs especializadas (sindicatos, oposiciones, cámaras, fundaciones…) cuyo RSS dio convocatorias al probarlas el 1-ene-2027
const ESPECIALIZADAS = JSON.parse(readFileSync(new URL('./especializadas.json', import.meta.url)));

export function webs(publicadas) {
  const r = new Map(), pon = (h, extra = {}) => { h = h.replace(/^www\./, ''); if (h && !r.has(h) && !hostBloqueado(h) && !/(^|\.)(google|bing|msn|yahoo|facebook|twitter|x|youtube|instagram|linkedin)\.\w+$/.test(h)) r.set(h, extra); };
  for (const h of [...FUERTES, ...BOLETINES, ...MEDIANOS, ...MEDIOS, ...PRENSA, ...WEBS, ...ESPECIALIZADAS]) pon(h);
  for (const x of publicadas) { const h = x.host || ''; if (h && (hostEspanol(h) || x.zonas?.length)) pon(h); }
  for (const [n, z] of [...Object.entries(grandes), ...Object.entries(todos)]) pon(`${slug(n)}.es`, { municipio: n, zona: z });
  return r;
}

// Tope de tiempo de verdad: hay webs que cortan la respuesta a medias y dejan la petición colgada para siempre
export const conTope = (promesa, ms) => { let t; return Promise.race([promesa, new Promise((_, no) => { t = setTimeout(() => no(new Error('sin respuesta')), ms); })]).finally(() => clearTimeout(t)); };

async function trae(url, ms = 12000) {
  const r = await fetch(url, { headers: { 'user-agent': AGENTE, 'accept-language': 'es-ES,es' }, signal: AbortSignal.timeout(ms) });
  const texto = r.ok ? (await r.text()).slice(0, 2e6) : ''; if (!r.ok) await r.body?.cancel();
  return { ok: r.ok, texto, url: r.url };
}
// Reglas de robots.txt para todos los robots
export function permitido(robots) {
  const reglas = []; let nuestro = false, antesAgente = false;
  for (const l of robots.split(/\r?\n/)) {
    const m = l.replace(/#.*/, '').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/); if (!m) continue;
    const k = m[1].toLowerCase();
    if (k === 'user-agent') { if (!antesAgente) nuestro = false; if (m[2] === '*') nuestro = true; antesAgente = true; continue; }
    antesAgente = false;
    if (nuestro && m[2] && (k === 'disallow' || k === 'allow')) reglas.push([k === 'allow', m[2].length, new RegExp('^' + m[2].replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\$(?!$)/g, '\\$'))]);
  }
  return (url) => { const u = new URL(url), p = u.pathname + u.search; let mejor = [true, -1]; for (const [si, n, re] of reglas) if (re.test(p) && (n > mejor[1] || (n === mejor[1] && si))) mejor = [si, n]; return mejor[0]; };
}
const INTERES = /emple|oposic|beca|ayud|subven|convoc|bolsa|trabaj|econom|educa|juven|agro|campo|local|provinc|munic|noticia|actualidad|anuncio|tabl[oó]n|novedad|rrhh|personal|estudiant/i;
const NO_CANAL = /comment|coment|\/feed\/(atom|rdf)|feed=(atom|rdf)|type=atom|\.atom\b|podcast|wp-json|oembed|\/author\/|deport|sports?|futbol|horoscop|agenda|video|galeria|licitaci|contratante/i;
const esRss = (t) => /<(rss|feed|rdf:RDF)[\s>]/i.test(t.slice(0, 3000)) && /<(item|entry)[\s>]/i.test(t);

// A cuál de las 50 tandas de temas pertenece una sección
const GENERALES = new Set(['Empleo', 'Trabajo', 'Ayudas', 'Subvenciones', 'Becas', 'Convocatorias']);
export const temaDe = (nombre) => { const n = sinTildes(nombre.replace(/&amp;/g, '&')).toLowerCase().trim(), son = TEMAS_PROPIOS.filter(([, re]) => re.test(n)).map(([t]) => t); return son.find((t) => !GENERALES.has(t)) || son[0]; };

export async function mira(host) {
  let inicio; for (const u of [`https://www.${host}/`, `https://${host}/`]) { try { inicio = await trae(u); if (inicio.ok) break; } catch {} if (host.split('.').length > 2) { try { inicio = await trae(`https://${host}/`); } catch {} break; } }
  if (!inicio?.ok) return null;
  const base = new URL(inicio.url), html = inicio.texto; let robots = () => true;
  try { const r = await trae(base.origin + '/robots.txt', 6000); if (r.ok && !/<html/i.test(r.texto)) robots = permitido(r.texto); } catch {}
  if (!robots(base.href)) return { html, urls: [] };
  const canales = new Map();
  const apunta = (href, titulo = '', de = base) => { try { const u = new URL(href.replace(/&amp;/g, '&').trim(), de); u.hash = ''; if (!/^https?:$/.test(u.protocol) || NO_CANAL.test(u.href + ' ' + titulo) || !(u.hostname.endsWith(host) || /feedburner\.com$/.test(u.hostname)) || !robots(u.href)) return; canales.set(u.href.replace(/^http:/, 'https:'), INTERES.test(u.href + ' ' + titulo) ? 1 : 0); } catch {} };
  const anuncia = (t, de) => { for (const [l] of t.matchAll(/<link\b[^>]*>/gi)) if (/application\/(rss|atom)\+xml/i.test(l)) apunta((l.match(/href\s*=\s*["']([^"']+)/i) || [])[1] || '', (l.match(/title\s*=\s*["']([^"']+)/i) || [])[1], de); };
  const enlaza = (t, de) => { for (const [, h, txt] of t.matchAll(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]{0,200}?)<\/a>/gi)) if (/(\.rss|rss\.xml|\/rss[\w/-]*\.xml|\/feed\/?$|format=feed|\/rss\/[\w-]+|rss\.php|rss\.aspx)/i.test(h)) apunta(h, txt.replace(/<[^>]+>/g, ' '), de); };
  anuncia(html, base); enlaza(html, base);
  // Página "RSS" con la lista de canales
  const pagina = (html.match(/<a\b[^>]*href\s*=\s*["']([^"']*(?:\/rss\/?|canales-rss|rss\.html?|servicio-rss|sindicacion)[^"']*)["']/i) || [])[1];
  if (pagina) try { const u = new URL(pagina, base); if (u.hostname.endsWith(host) && robots(u.href)) { const p = await trae(u.href); if (esRss(p.texto)) apunta(u.href); else { anuncia(p.texto, new URL(p.url)); enlaza(p.texto, new URL(p.url)); } } } catch {}
  // Webs hechas con WordPress: hay un canal por sección y por etiqueta. La propia web da la lista; si la tiene cerrada, se prueban las más comunes
  const wp = /wp-content|wp-includes/i.test(html), temas = new Set(); let leidas = 0;
  if (wp) for (const p of ['categories', 'tags']) {
    const u = `${base.origin}/wp-json/wp/v2/${p}?per_page=100&orderby=count&order=desc&_fields=link,name,count`; if (!robots(u)) continue;
    try {
      const r = await trae(u, 10000); if (!r.ok || !r.texto.trimStart().startsWith('[')) continue; leidas++;
      for (const c of JSON.parse(r.texto)) { const t = temaDe(c.name); if (c.count > 1 && t && c.link && !/\?/.test(c.link)) { apunta(c.link.replace(/\/?$/, '/feed/'), 'empleo ' + c.name); temas.add(t); } }
    } catch {}
  }
  const probar = wp ? ['/feed/', ...(leidas ? [] : ['/tag/empleo/feed/', '/tag/ayudas/feed/', '/tag/becas/feed/', '/tag/subvenciones/feed/', '/tag/oposiciones/feed/', '/category/empleo/feed/', '/category/convocatorias/feed/'])] : canales.size ? [] : ['/rss', '/feed', '/rss.xml'];
  for (const p of probar) { const u = base.origin + p; if (canales.has(u) || !robots(u)) continue; try { const r = await trae(u, 8000); if (r.ok && esRss(r.texto) && !(p !== '/feed/' && wp && new URL(r.url).pathname === '/feed/')) canales.set(u, 1); } catch {} }
  return { html, urls: [...canales].sort((a, b) => b[1] - a[1]).slice(0, MAXIMO).map(([u]) => u), temas: [...temas] };
}

// El nombre con sus tildes, tal como lo escribe la propia web
const conTildes = (n, html) => { const t = html.normalize('NFC'), i = sinTildes(t).indexOf(n), v = i < 0 ? '' : t.slice(i, i + n.length); return v && sinTildes(v) === n ? v : n; };

// Mira las webs que tocan durante un tiempo limitado y apunta los canales encontrados
// (los que ya daban noticias se conservan aunque la web no los nombre)
export async function descubre(guardado, publicadas, hasta, daNoticias = () => false, hilos = 20) {
  const lista = webs(publicadas), ahora = Date.now(); let i = 0, vistas = 0, nuevas = 0;
  // Se vuelve a mirar a los 15 días si tenía RSS, a los 30 si no, y a los 2 si no respondió
  const cola = [...lista].filter(([h]) => { const g = guardado[h]; return !g || (g.v !== VUELTA && g.f?.some((u) => /\/feed\/?$/.test(u))) || ahora - g.t > (g.f ? 15 : g.s ? 30 : g.x ? 2 : 0) * DIA; }).sort(([a], [b]) => (guardado[a]?.t || 0) - (guardado[b]?.t || 0));
  await Promise.all(Array.from({ length: hilos }, async () => {
    while (i < cola.length && Date.now() < hasta) {
      const [h, { municipio, zona }] = cola[i++]; let r = null; try { r = await conTope(mira(h), 45000); } catch {}
      vistas++; const g = { t: Date.now(), v: VUELTA, [r ? 's' : 'x']: 1 };
      // El dominio de un municipio solo vale si de verdad es la web de su ayuntamiento
      const vale = r && (!municipio || (/ayuntamiento|ajuntament|concello|udala/i.test((r.html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '') && sinTildes(r.html).toLowerCase().includes(sinTildes(municipio).toLowerCase())));
      if (vale && r.urls.length) { g.f = [...new Set([...(guardado[h]?.f || []).filter(daNoticias), ...r.urls])].slice(0, MAXIMO); delete g.s; if (r.temas?.length) g.c = r.temas; if (municipio) { g.n = `Ayuntamiento de ${conTildes(municipio, r.html)}`; g.z = [zona, ...(PADRE[zona] ? [PADRE[zona]] : [])]; } if (!guardado[h]?.f) nuevas++; }
      else if (!r && guardado[h]?.f) g.f = guardado[h].f, g.n = guardado[h].n, g.z = guardado[h].z, g.c = guardado[h].c;
      guardado[h] = g;
    }
  }));
  for (const h of Object.keys(guardado)) if (!lista.has(h) && !guardado[h].f) delete guardado[h];
  console.log(`Webs miradas en busca de RSS: ${vistas} (${nuevas} nuevas con RSS), ${cola.length - i} pendientes`);
}

export const clave = (u) => 'd-' + u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').toLowerCase();
// Canales guardados -> fuentes, con el nombre del medio tal como sale en las noticias
export function directas(guardado, publicadas) {
  const nombres = {}; for (const x of publicadas) if (x.host) nombres[x.host.replace(/^www\./, '')] ??= x.fuente;
  const vistas = new Set(candidatas.oficiales.map((f) => clave(f.url))), r = [];
  for (const [h, g] of Object.entries(guardado)) for (const u of g.f || []) {
    const id = clave(u); if (vistas.has(id) || hostBloqueado(hostDe(u))) continue; vistas.add(id);
    r.push({ id, url: u, sitio: h, nombre: g.n || nombres[h] || h, zonas: g.z, cat: 'auto', directa: true, motor: 'directo' });
  }
  return r;
}
