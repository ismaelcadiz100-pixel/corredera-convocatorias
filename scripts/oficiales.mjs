// Registros oficiales que no son un RSS corriente: cada lector convierte su respuesta en entradas
// { titulo, enlace, fecha, resumen, fuente, plazas?, cierre?, zonas?, porver? }
const DIA = 864e5, iso = (t) => new Date(t).toISOString().slice(0, 10), junto = (t) => iso(t).replace(/-/g, '');
const simbolos = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const texto = (s = '') => simbolos(simbolos(s)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const campo = (b, t) => texto((b.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'i')) || [])[1]);
const MENUDAS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'en', 'da', 'do', 'para', 'por']);
const nombre = (s) => s !== s.toUpperCase() ? s : s.toLowerCase().replace(/\p{L}+/gu, (w, i) => i && MENUDAS.has(w) ? w : w[0].toUpperCase() + w.slice(1));
// Los títulos escritos (casi) enteros en mayúsculas se pasan a minúsculas
const frase = (s) => (s.match(/\p{Ll}/gu) || []).length < s.length / 10 ? s[0] + s.slice(1).toLowerCase() : s;
const fechaEs = (s) => { const m = s.match(/(\d\d)[/-](\d\d)[/-](\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : ''; };

// BOE: el sumario completo del día (el RSS solo trae una parte). Oposiciones, otras disposiciones y otros anuncios.
// Los extractos de subvenciones se dejan fuera porque ya llegan por la Base Nacional de Subvenciones.
const EXTRACTO = /^extracto/i;
function boe(xml) {
  const fecha = Date.parse(campo(xml, 'fecha_publicacion').replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3')), r = [];
  for (const s of xml.split(/<seccion\s/).slice(1)) {
    if (!/^codigo="(2B|3|5B)"/.test(s)) continue;
    for (const d of s.split(/<departamento\s/).slice(1)) {
      const convoca = nombre(texto((d.match(/nombre="([^"]*)"/) || [])[1]));
      for (const [b] of d.matchAll(/<item>[\s\S]*?<\/item>/g)) { const titulo = campo(b, 'titulo'); if (EXTRACTO.test(titulo) || (s.startsWith('codigo="5B"') && (!/plaza|beca|ayuda|subvenci|premio|oposici|empleo|proceso selectivo/i.test(titulo) || /regantes|usuarios|aprovechamiento|expropia/i.test(titulo)))) continue; r.push({ titulo, enlace: campo(b, 'url_html'), fecha, resumen: `Convoca: ${convoca}` }); }
    }
  }
  return r;
}
// BOA: datos abiertos de Aragón, con el texto entero de cada resolución; solo se usan los campos cortos
function boa(json) {
  return json.split(/\{\s*"NOrden"/).slice(1).map((b) => {
    const c = (k) => texto((b.match(new RegExp(`"${k}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`)) || [])[1]), f = c('FechaPublicacion');
    return { titulo: c('Titulo'), enlace: ((b.match(/https?:\/\/www\.boa\.aragon\.es\/cgi-bin\/EBOA\/BRSCGI\?CMD=VER(?:DOC|OBJ)[^"`´\s]*/i) || [])[0] || '').replace(/&amp;/g, '&'), fecha: Date.parse(f.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3')), resumen: `Convoca: ${nombre(c('Emisor'))}` };
  }).filter((x) => !EXTRACTO.test(x.titulo));
}
// BOCYL: una entrada por boletín con la lista de resoluciones dentro
function bocyl(xml) {
  return (xml.match(/<item>[\s\S]*?<\/item>/gi) || []).flatMap((b) => {
    const fecha = Date.parse(fechaEs(campo(b, 'title'))), dentro = simbolos((b.match(/<description>([\s\S]*?)<\/description>/i) || [])[1] || '');
    return [...dentro.matchAll(/<a href="([^"]+\.pdf)">([\s\S]*?)<\/a>\s*<\/p>\s*<p[^>]*>([\s\S]*?)<\/p>/gi)].map(([, enlace, quien, titulo]) => ({ titulo: texto(titulo), enlace, fecha, resumen: `Convoca: ${nombre(texto(quien).split(' - ').pop())}` })).filter((x) => !EXTRACTO.test(x.titulo));
  });
}
// Boletín de la provincia de Ávila: el organismo va en el título y el asunto en la descripción
function avila(xml) {
  return (xml.match(/<item>[\s\S]*?<\/item>/gi) || []).map((b) => { const enlace = campo(b, 'link'), quien = nombre(campo(b, 'title').replace(/ - \d+\/\d+$/, '')); return { titulo: `${frase(campo(b, 'description')).replace(/\.$/, '')} (${quien})`, enlace, fecha: Date.parse(fechaEs(enlace)), resumen: `Convoca: ${quien}` }; });
}
// Diputación de León: los títulos vienen en mayúsculas y sin decir quién convoca
function leon(xml) {
  return (xml.match(/<entry>[\s\S]*?<\/entry>/gi) || []).map((b) => ({ titulo: `${frase(campo(b, 'title')).replace(/\.$/, '').replace(/\boep\b/g, 'OEP')} (Diputación de León)`, enlace: (b.match(/<link[^>]*href="([^"]+)"/i) || [])[1] || '', fecha: Date.parse(campo(b, 'published') || campo(b, 'updated')), resumen: campo(b, 'summary').replace(/^Objeto$/, '') }));
}
// Cataluña: plazas, bolsas y ayudas de los entes locales con el plazo todavía abierto (AOC y Diputación de Barcelona)
const PROV_CAT = { '08': 'Barcelona', 17: 'Girona', 25: 'Lleida', 43: 'Tarragona' };
function catalunya(json) {
  // Las de los ministerios ya llegan por el BOE; las de organismos estatales no son solo de Cataluña
  return JSON.parse(json).filter((c) => !/^Ministerio [^-]*$|Administración Tributaria$/.test(texto(c.nom_ens))).map((c) => {
    const titulo = texto(c.resum).replace(/^convocat[òo]ria:? /i, ''), n = +(titulo.match(/^(\d+) (?:pla[çc]a|places)\b/) || [])[1] || 0, cierre = (c.termini_presentaci_ || '').slice(0, 10), prov = PROV_CAT[String(c.codi_ens || '').padStart(10, '0').slice(0, 2)];
    return { titulo: `Convocatòria: ${titulo} (${texto(c.nom_ens)})`, enlace: c.enlla?.url || '', fecha: Date.parse(c.data_pub), resumen: `Convoca: ${texto(c.nom_ens)}`, zonas: prov ? [prov, 'Cataluña'] : /^Ministerio|Banco de España/.test(texto(c.nom_ens)) ? [] : ['Cataluña'], ...(n ? { plazas: n } : {}), ...(cierre ? { cierre } : {}) };
  });
}
// Euskadi: empleo público de ayuntamientos y otras administraciones. Lo de los ministerios ya llega por el BOE.
function euskadi(xml) {
  const hoy = iso(Date.now());
  return (xml.match(/<row num[\s\S]*?<\/row>/g) || []).filter((b) => fechaEs(campo(b, 'rrhhStartDate')) >= iso(Date.now() - 8 * DIA)).map((b) => {
    const quien = nombre(campo(b, 'rrhhSponsor').replace(/^UPV(\/EHU)?$/, 'Universidad del País Vasco')), puesto = campo(b, 'documentName').replace(/[.,\s]+$/, ''), cierre = fechaEs(campo(b, 'rrhhEndDate')), zona = campo(b, 'rrhhTerritory');
    if (/^empleo_publico_|^$/.test(puesto) || /^Ministerio/i.test(quien) || (cierre && cierre < hoy)) return null;
    return { titulo: `Convocatoria: ${puesto}${quien && !puesto.includes(quien) ? ` (${quien})` : ''}`, enlace: campo(b, 'friendlyUrl') || campo(b, 'physicalUrl'), fecha: Date.parse(fechaEs(campo(b, 'rrhhStartDate'))), resumen: `Convoca: ${quien}${zona ? ` · ${zona}` : ''}`, plazas: +campo(b, 'rrhhVacancies') || 0, ...(cierre ? { cierre } : {}) };
  }).filter(Boolean);
}
// Los boletines de sumario dan el asunto y, aparte, quién lo publica: se añade al título si no lo dice ya
const llano = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const LUGAR = /^(ayuntamiento|ayto\.?|concello|ajuntament|concejo|junta administrativa|mancomunidad|consorcio|diputaci[oó]n( provincial)?|universidad|consell( insular)?|entidad local( aut[oó]noma| menor)?) (de |del |d'|de la |de los )*/i;
const deQuien = (titulo, quien) => { const t = frase(titulo).replace(/\s*[.;]$/, ''), q = nombre(quien).replace(/\s*\.$/, ''), sitio = q.replace(LUGAR, ''); return q && q.length < 90 && !llano(t).includes(llano(sitio)) ? `${t} (${q})` : t; };
const anuncio = (titulo, quien, enlace, fecha, mas) => ({ titulo: deQuien(titulo, quien), enlace, fecha, resumen: `Convoca: ${nombre(quien)}`, ...mas });
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fechaLarga = (s) => { const m = s.match(/(\d{1,2}) de ([a-z]+) de (\d{4})/i); return m && MESES.includes(m[2].toLowerCase()) ? Date.UTC(+m[3], MESES.indexOf(m[2].toLowerCase()), +m[1]) : NaN; };
// Comunitat Valenciana: el sumario del día en JSON. Sin nombramientos ni convenios (secciones aparte).
function dogv(json) {
  return (JSON.parse(json).disposiciones || []).filter((d) => /empleo p|subvenciones|otros asuntos/i.test(d.subseccion?.descripcion || '')).map((d) => anuncio(texto(d.titulo), texto(d.organismo), 'https://dogv.gva.es/datos' + d.urlPdf, Date.parse(fechaEs(d.fechaPublicacion)))).filter((x) => !EXTRACTO.test(x.titulo));
}
// Castilla-La Mancha: el boletín de cada día
function docm(html, url) {
  const fecha = Date.parse((url.match(/fecha=(\d{8})/) || [])[1]?.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3'));
  return html.split(/<h4 class ?= ?"tituloOrganismo">/).slice(1).flatMap((b) => { const quien = texto(b.split('</h4>')[0]);
    return [...b.matchAll(/<p class ?= ?"sumario">\s*<a href="([^"]+)"[^>]*>([\s\S]*?)<\/p>/g)].map(([, u, p]) => anuncio(texto(p).replace(/\s*\[NID [^\]]*\]\s*$/, '').replace(/ , /g, ', ').replace(/^([^.]{4,80})\. (?=Resoluci|Orden|Anuncio|Acuerdo|Decreto|Extracto)/, ''), quien, new URL(simbolos(u), 'https://docm.jccm.es/docm/').href, fecha)); }).filter((x) => !EXTRACTO.test(x.titulo));
}
// La Rioja: buscador del boletín, lo último primero
function rioja(html) {
  return [...html.matchAll(/<h6[^>]*>([\s\S]*?)<\/h6>\s*<p[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>\s*<\/p>\s*<p[^>]*>([\s\S]*?)<\/p>/g)].map(([, quien, enlace, t, pie]) => anuncio(texto(t), texto(quien), new URL(simbolos((pie.match(/href="([^"]*boranuncio[^"]*)"/) || [])[1] || enlace), 'https://web.larioja.org').href, Date.parse(fechaEs(pie)))).filter((x) => !EXTRACTO.test(x.titulo) && !/^plan estrat/i.test(x.titulo));
}
// Álava: último boletín (solo la versión en castellano)
function botha(html) {
  const fecha = fechaLarga(texto((html.match(/id="lblTitBOTHA">([^<]+)/) || [])[1])); let quien = '';
  return html.split(/(?=<div class='titulo_bloque_resultados'|<td id="celda|class="titulo_organismo)/).flatMap((b) => [...b.matchAll(/href="([^"]*File=[^"]*_C\.xml[^"]*)"[^>]*color:Black[^>]*>([\s\S]*?)<\/a>/g)].map(([, u, t]) => ({ u, t }))).map(({ u, t }) => anuncio(texto(t), quien, new URL(simbolos(u), 'https://www.araba.eus/botha/Inicio/').href, fecha));
}
// Bizkaia: sumario del último boletín
function bizkaia(html) {
  const fecha = fechaLarga(texto((html.match(/bibob_fecharesult">([^<]+)/) || [])[1]));
  let quien = '';
  return html.split(/(?=<h4 id="emisorEntidad|<p id="emisorResumen)/).slice(1).map((b) => { if (b.startsWith('<h4')) { quien = texto(b); return null; }
    const u = (b.match(/href="([^"]+_cas\.pdf)"/) || [])[1]; return u ? anuncio(texto(b.split('</p>')[0]), quien, u, fecha) : null; }).filter((x) => x && !EXTRACTO.test(x.titulo));
}
// Baleares: página de cada sección del boletín
function boib(html) {
  const fecha = fechaLarga(texto((html.match(/<title>([\s\S]*?)<\/title>/) || [])[1]).replace(/(\d+) \/ (\S+) \/ (\d+)/, '$1 de $2 de $3'));
  return html.split(/<h3 class="organisme">/).slice(1).flatMap((b) => { const cab = b.split('</h3>')[0], quien = texto((cab.match(/<strong>([\s\S]*?)<\/strong>/) || [])[1]) || texto(cab);
    return [...b.matchAll(/<li>\s*<p>([\s\S]*?)<\/p>\s*<p class="registre">[\s\S]*?href="(https:\/\/www\.caib\.es\/eboibfront\/es\/\d+\/\d+\/\d+\/[^"]*)"/g)].map(([, t, u]) => anuncio(texto(t), /^ajuntament|^ayuntamiento/i.test(texto(cab)) ? texto(cab.replace(/<strong>[\s\S]*/, '')) : quien, u, fecha)); });
}
// Madrid: boletín completo. Los anuncios de los ayuntamientos llegan muy resumidos («Alcorcón. Ofertas de empleo. Proceso selectivo»)
// y se completan después con el texto del propio anuncio (fichas.mjs).
function bocm(html) {
  return html.split(/<article id="node-\d+" class="node node-orden/).slice(1).map((b) => {
    const m = (b.match(/about="\/bocm-(\d{4})(\d\d)(\d\d)-(\d+)"/) || []), t = texto((b.match(/field-name-field-short-description[\s\S]*?<div class="field-item even">([\s\S]*?)<\/div>/) || [])[1]).replace(/^[–-]\s*/, '');
    if (!m[1] || /licitaci|contrataci[oó]n|urbanismo|r[eé]gimen econ|presupuest|juzgado/i.test(t)) return null;
    const muni = t.match(/^([^.]{3,60})\. (Ofertas de empleo|Otros anuncios|Personal|Subvenciones|Bases[^.]*|Convocatorias?[^.]*)\. (.+)$/);
    return { titulo: muni ? `${muni[2]}. ${muni[3].replace(/\.$/, '')} (Ayuntamiento de ${muni[1]})` : t.replace(/^[^–]{3,80} – (?=Orden|Resoluci|Acuerdo|Extracto|Anuncio|Convenio)/, ''), enlace: `https://www.bocm.es/bocm-${m[1]}${m[2]}${m[3]}-${m[4]}`, fecha: Date.UTC(+m[1], m[2] - 1, +m[3]), resumen: muni ? `Convoca: Ayuntamiento de ${muni[1]}` : '' };
  }).filter((x) => x && !EXTRACTO.test(x.titulo));
}
// Guadalajara: sumario de cada boletín
function guadalajara(html) {
  const fecha = fechaLarga(texto((html.match(/correspondiente a los anuncios con fecha ([^<]+)/) || [])[1]));
  return [...html.matchAll(/<div class='itemSumario'>\s*<h3 class='catItemTitle'>\s*<a href='([^']+)'>([\s\S]*?)<\/a>\s*<\/h3>\s*<p class='pTituloCorto'>([\s\S]*?)<\/p>/g)].map(([, u, t, quien]) => anuncio(texto(t), texto(quien).split('. ')[0], new URL(encodeURI(simbolos(u)), 'https://boletin.dguadalajara.es').href, fecha));
}
// Lugo: un elemento por boletín con las listas de anuncios dentro (en gallego, casi todo en mayúsculas)
function lugo(xml) {
  return (xml.match(/<item>[\s\S]*?<\/item>/gi) || []).flatMap((b) => { const dentro = simbolos((b.match(/<description>([\s\S]*?)<\/description>/i) || [])[1] || ''), fecha = Date.parse(campo(b, 'pubDate'));
    return dentro.split(/<strong>/).slice(1).flatMap((c) => { const quien = texto(c.split('</strong>')[0]).replace(/^.*\(BDNS\) - /, ''), propio = /DEPUTACI|SERVIZO|MINISTERIO|XUNTA|BDNS/i.test(quien);
      return [...c.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].filter(([, , t]) => !/EXTRACTO/i.test(t)).map(([, u, t]) => anuncio(texto(t).replace(/\s*\(P[ÁA]X[\s\S]*$/, ''), propio ? 'Deputación de Lugo' : `Concello de ${nombre(quien)}`, new URL(u, 'https://deputacionlugo.gal').href, fecha)); }); });
}
// Córdoba: último boletín
function cordoba(html) {
  return html.split(/<li class="emisor">/).slice(1).flatMap((b) => { const quien = texto((b.match(/<h2>([\s\S]*?)<\/h2>/) || [])[1]);
    return [...b.matchAll(/<li class="announcement[^>]*>\s*<p>([\s\S]*?)<\/p>[\s\S]*?href="(\/visor-pdf\/(\d\d)-(\d\d)-(\d{4})\/[^"]+)"/g)].map(([, t, u, d, m, a]) => anuncio(texto(t.replace(/<!--[\s\S]*?-->/g, '')), quien, 'https://bop.dipucordoba.es' + u, Date.UTC(+a, m - 1, +d))); }).filter((x) => !EXTRACTO.test(x.titulo));
}
// Base Nacional de Subvenciones, búsqueda completa: «últimas convocatorias» se deja muchas fuera. Nueve de cada diez son ayudas a dedo
// con beneficiario ya elegido: se quitan por el título y, después, por el tipo que dice su ficha (hasta entonces no se publican).
const A_DEDO = /conven|nominad|nominativ|\bnom\b|direct[ao]s?\b(?!.*pr[eé]stamo)|\ba favor de|excluida de concurrencia|excepcional|instrumental|patrocini|aportaci[oó]|concede|concesi[oó]n a|col·?laboraci|colaboraci[oó]n con|resoluci[oó] d'atorgament|\bdiras\b/i;
const PARA_PEDIR = /convoca|\bbases\b|\bayudas\b|subvenci(ones|ons)|\bbecas|\bbeques|premios?\b|premis?\b|concurso|\bajuts\b|axudas|pr[eé]stamos|concurrencia|laguntzak|diru-?laguntzak/i;
function bdns(json) {
  return (JSON.parse(json).content || []).map((c) => ({ t: texto(c.descripcion), c })).filter(({ t }) => PARA_PEDIR.test(t) && !A_DEDO.test(t)).map(({ t, c }) => ({ titulo: frase(t), enlace: `https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/${c.numeroConvocatoria}`, fecha: Date.parse(c.fechaRecepcion), resumen: 'Convoca: ' + [...new Set([c.nivel3, c.nivel1 === 'ESTADO' ? '' : c.nivel2].filter(Boolean).map(nombre))].join(' · '), porver: 1 }));
}
export const LECTORES = { bdns, boe, boa, bocyl, avila, leon, catalunya, euskadi, dogv, docm, rioja, botha, bizkaia, boib, bocm, guadalajara, lugo, cordoba };
// Boletines cuya portada solo enlaza los sumarios: qué páginas hay que abrir después (la primera vez, las de toda la semana)
const varios = (t, re, base, n) => [...new Set([...t.matchAll(re)].map((m) => simbolos(m[1])))].slice(0, n).map((u) => new URL(u, base).href);
export const PASOS = {
  bdns: (t, primera, url) => Array.from({ length: Math.min(primera ? 25 : 6, JSON.parse(t).totalPages || 1) - 1 }, (_, i) => url.replace('page=0', `page=${i + 1}`)),
  bizkaia: (t) => varios(t, /last-boletin-detail"\s+href="([^"]+)"/g, 'https://www.bizkaia.eus', 1),
  guadalajara: (t, primera) => varios(t, /<h3 class="catItemTitle">\s*<a href="([^"]*\/9-general\/[^"]+)"/g, 'https://boletin.dguadalajara.es', primera ? 4 : 1),
  bocm: (t, primera) => varios(t, /<link>\s*(https?:\/\/www\.bocm\.es\/boletin(?:-completo)?\/[^<\s]+)/g, 'https://www.bocm.es', primera ? 5 : 1).map((u) => u.replace(/boletin\/bocm-(\d+)-(\d+)$/i, 'boletin-completo/BOCM-$1/$2')),
  boib: (t, primera) => varios(t, /<link>\s*(https:\/\/www\.caib\.es\/eboibfront\/es\/\d+\/\d+)\/?\s*<\/link>/g, 'https://www.caib.es', primera ? 3 : 1),
};
// En Baleares, además, cada boletín se reparte en secciones: autoridades y personal, y otras disposiciones
export const SECCIONES = { boib: (t) => varios(t, /href="([^"]*\/seccion-(?:ii-|iii-)[^"]+)"/g, 'https://www.caib.es', 2) };
export const PAUSA = { bocm: 10000, bdns: 1000 }; // lo que pide cada web entre una página y otra

// [id, nombre, dirección, zonas, lector, cada cuántas horas]
const hoy = Date.now(), socrata = (id, donde) => `https://analisi.transparenciacatalunya.cat/resource/${id}.json?` + new URLSearchParams({ $limit: 1500, $order: 'data_pub DESC', $where: `data_pub>='${iso(hoy - 7 * DIA)}' and data_pub<='${iso(hoy)}T23:59:59' and ${donde}` });
const boaUrl = (materia) => `https://www.boa.aragon.es/cgi-bin/EBOA/BRSCGI?CMD=VERLST&OUTPUTMODE=JSON&BASE=BOLE&DOCS=1-100&SEC=OPENDATABOAJSON&SORT=-PUBL&SEPARADOR=&MATE-C=${materia}&%40PUBL-GE=${junto(hoy - 7 * DIA)}&%40PUBL-LE=${junto(hoy)}`;
const laborables = (n) => Array.from({ length: 8 }, (_, i) => hoy - i * DIA).filter((t) => new Date(t).getUTCDay() % 6).slice(0, n);
export const REGISTROS = [
  // Un sumario por día de la semana: el de hoy y ayer se miran a menudo; los anteriores ya no cambian. En domingo no hay BOE.
  ...Array.from({ length: 8 }, (_, i) => hoy - i * DIA).filter((t) => new Date(t).getUTCDay()).slice(0, 7).map((t, i) => [`boe-dia-${junto(t)}`, 'BOE', `https://www.boe.es/datosabiertos/api/boe/sumario/${junto(t)}`, [], 'boe', i ? 48 : 2]),
  ['boa-oposiciones', 'BOA Aragón', boaUrl('02CEP'), ['Aragón'], 'boa', 6], ['boa-ayudas', 'BOA Aragón', boaUrl('03CAS'), ['Aragón'], 'boa', 6],
  ['bocyl', 'BOCYL Castilla y León', 'https://bocyl.jcyl.es/rss.do', ['Castilla y León'], 'bocyl', 3],
  ['bop-avila', 'Boletín de la Provincia de Ávila', 'https://www.diputacionavila.es/bop/rss.xml', ['Ávila'], 'avila', 3],
  ['leon-empleo', 'Diputación de León', 'https://www.dipuleon.es/.galleries/Enlaces-Generales/02-Feed-de-Ofertas-de-Empleo', ['León'], 'leon', 3],
  ['leon-ayudas', 'Diputación de León', 'https://www.dipuleon.es/.galleries/Enlaces-Generales/01-Feed-de-Ayudas-y-Subvenciones', ['León'], 'leon', 3],
  ['cat-plazas', 'Convocatorias de Cataluña (CIDO)', socrata('a2hm-uzyj', `termini_presentaci_>='${iso(hoy)}'`), [], 'catalunya', 3],
  ['cat-ayudas', 'Convocatorias de Cataluña (CIDO)', socrata('3gku-b36y', "estat='Termini obert'"), [], 'catalunya', 3],
  ['bdns-todas', 'Base Nacional de Subvenciones', `https://www.infosubvenciones.es/bdnstrans/api/convocatorias/busqueda?vpd=GE&page=0&pageSize=100&fechaDesde=${iso(hoy - 7 * DIA).split('-').reverse().join('/')}&fechaHasta=${iso(hoy).split('-').reverse().join('/')}`, [], 'bdns', 6],
  // Boletines autonómicos y provinciales sin RSS útil: se lee su sumario
  ...laborables(6).flatMap((t, i) => [[`dogv-${junto(t)}`, 'DOGV Comunitat Valenciana', `https://dogv.gva.es/dogv-portal/dogv?date=${iso(t)}&lang=es_es`, ['Comunidad Valenciana'], 'dogv', i ? 48 : 2], [`docm-${junto(t)}`, 'DOCM Castilla-La Mancha', `https://docm.jccm.es/docm/cambiarBoletin.do?fecha=${junto(t)}`, ['Castilla-La Mancha'], 'docm', i ? 48 : 2]]),
  ...['convocatoria', 'subvenciones', 'oposici%C3%B3n', 'bolsa'].map((q, i) => [`bor-${i + 1}`, 'BOR La Rioja', `https://web.larioja.org/bor-portada/bor?q=${q}`, ['La Rioja'], 'rioja', 4]),
  ['bocm', 'BOCM Madrid', 'https://www.bocm.es/boletines.rss', ['Comunidad de Madrid'], 'bocm', 4],
  ['boib', 'BOIB Illes Balears', 'https://www.caib.es/eboibfront/indexrss.do?lang=es', ['Baleares'], 'boib', 6],
  ['bob-bizkaia', 'Boletín Oficial de Bizkaia', 'https://www.bizkaia.eus/es/bob', ['Bizkaia', 'País Vasco'], 'bizkaia', 4],
  ['botha', 'Boletín Oficial de Álava', 'https://www.araba.eus/botha/Inicio/SGBO5001.aspx', ['Álava', 'País Vasco'], 'botha', 4],
  ['bop-cordoba', 'Boletín de la Provincia de Córdoba', 'https://bop.dipucordoba.es/', ['Córdoba', 'Andalucía'], 'cordoba', 4],
  ['bop-guadalajara', 'Boletín de la Provincia de Guadalajara', 'https://boletin.dguadalajara.es/boletin/', ['Guadalajara', 'Castilla-La Mancha'], 'guadalajara', 6],
  ['bop-lugo', 'Boletín de la Provincia de Lugo', 'https://deputacionlugo.gal/boletin-oficial-da-provincia-de-lugo/bop/feed.xml', ['Lugo', 'Galicia'], 'lugo', 4],
  ['euskadi-empleo', 'Open Data Euskadi', 'https://opendata.euskadi.eus/contenidos/ds_rrhh/empleo_publico_otras_ope/opendata/ofertas.xml', [], 'euskadi', 6],
];
