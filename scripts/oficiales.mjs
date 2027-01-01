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
// Sevilla, Granada, León y Huesca comparten programa: una página por boletín (y varias si trae muchos anuncios)
function saga(html, url) {
  return html.split(/<li class="elementoListado/).slice(1).map((b) => { const c = (n) => texto((b.match(new RegExp(`campo_${n}">\\s*<div class="container">([\\s\\S]*?)</div>`)) || [])[1]), q = c(1);
    const quien = !q || /ayuntamiento|diputaci|comarca|consorcio|mancomunidad|universidad|junta|delegaci|consejer|patronato|entidad|ministerio|instituto|organismo|agencia|comunidad|servicio|empresa|fundaci|recursos|gerencia|gesti[oó]n|urbanismo|[aá]rea\b|grupo|asociaci|sociedad|\bS\.? ?[AL]\b|\d/i.test(q) ? q : `Ayuntamiento de ${nombre(q)}`;
    return anuncio(texto((b.match(/<h3 class="titulo_elemento">([\s\S]*?)<\/h3>/) || [])[1]), quien, new URL(simbolos((b.match(/href="([^"]+)"/) || [])[1] || ''), url).href, Date.parse(fechaEs(b.slice(0, 1500)))); }).filter((x) => x.titulo && !EXTRACTO.test(x.titulo));
}
// Cádiz: portada con el último boletín
function cadiz(html) {
  const fecha = fechaLarga(texto((html.match(/<p class="fecha">([^<]+)/) || [])[1]));
  return [...html.matchAll(/<p><a href="([^"]+\.pdf)#page=(\d+)"[^>]*>\s*<strong>\s*([\d.]+)\.?-\s*([\s\S]*?)<\/strong>([\s\S]*?)<\/a>/g)].map(([, u, pag, n, quien, t]) => anuncio(texto(t), texto(quien).replace(/\.$/, ''), `https://www.bopcadiz.es${u}#page=${pag}&anuncio=${n.replace(/\D/g, '')}`, fecha)).filter((x) => !EXTRACTO.test(x.titulo));
}
// Zamora: sumario de cada boletín
function zamora(html) {
  const fecha = fechaLarga(texto((html.match(/<div class="info date"><div>([^<]+)/) || [])[1]));
  return html.split(/<div id="anuncio"/).slice(1).map((b) => anuncio(texto((b.match(/Extracto:<\/span>([\s\S]*?)<\/li>/) || [])[1]), texto((b.match(/Organismo:([\s\S]*?)<\/li>/) || [])[1]), new URL((b.match(/href="([^"]+\.pdf)"/) || [])[1] || '/', 'https://www.diputaciondezamora.es').href, fecha)).filter((x) => x.titulo && !EXTRACTO.test(x.titulo));
}
// Melilla: último boletín
function melilla(html) {
  const fecha = fechaLarga(texto((html.match(/<h1 class="display-1[^>]*>([\s\S]*?)<\/h1>/) || [])[1]).replace(/^[\s\S]*, /, '')); let quien = '';
  return html.split(/(?=<h4 class="text-uppercase h5">|<blockquote)/).slice(1).map((b) => { if (b.startsWith('<h4')) { quien = texto(b.split('</h4>')[0]); return null; } const u = (b.match(/href='([^']+\/articulo\/\d+)'/) || [])[1]; return u ? anuncio(texto(b.split('</blockquote>')[0]), quien, 'https://bomemelilla.es' + u, fecha) : null; }).filter((x) => x && !EXTRACTO.test(x.titulo));
}
// Gipuzkoa: sumario de cada día
function gipuzkoa(html, url) {
  const m = url.match(/(\d{4})\/(\d\d)\/(\d\d)\/bc/) || [];
  return html.split(/<li class="organismo">/).slice(1).flatMap((b) => { const quien = texto((b.match(/<a name="[^"]*">([\s\S]*?)<\/a>/) || [])[1]);
    return [...b.matchAll(/<div class="titulo_anuncio">([\s\S]*?)<\/div>[\s\S]*?href="([^"]+\.htm)"/g)].map(([, t, u]) => anuncio(letras(texto(t)), letras(quien), new URL(u, url).href, Date.UTC(+m[1], m[2] - 1, +m[3]))); }).filter((x) => !EXTRACTO.test(x.titulo));
}
const ACENTOS = { aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü', ccedil: 'ç', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', Uuml: 'Ü', Ccedil: 'Ç', ordf: 'ª', ordm: 'º', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', ndash: '–', mdash: '—', euro: '€', middot: '·', iexcl: '¡', iquest: '¿' };
const letras = (s) => s.replace(/&([a-z]+);/gi, (t, n) => ACENTOS[n] || t);
// Aragón: convocatorias de empleo público abiertas de los boletines de Zaragoza y Teruel (lo del BOA ya llega por el BOA)
function aragon(json) {
  return JSON.parse(json).filter((c) => c.fuente !== 'BOA' && c.tipo === 'Libre' && c.enlace).map((c) => {
    const quien = texto(c.organo_convocante).replace(/^AYTO\. /, 'AYUNTAMIENTO '), t = texto(c.titulo), d = texto(c.denominacion);
    const titulo = /\.\.\.$/.test(t) || !/convoca|bases|bolsa|proceso|oferta/i.test(t) ? (/no indicado|ordenanza/i.test(d) || d.length < 5 ? 'Convocatoria de empleo público' : `Convocatoria de empleo público: ${d.split(',')[0]}`) : t;
    return anuncio(titulo, quien, texto(c.enlace), Date.parse(fechaEs(c.fecha_publicacion || '')), { zonas: [c.fuente === 'BOPZ' ? 'Zaragoza' : c.fuente === 'BOPT' ? 'Teruel' : 'Huesca', 'Aragón'] });
  });
}
// Ofertas de empleo de los servicios públicos de empleo: el puesto y el municipio, casi siempre en mayúsculas
const oferta = (puesto, sitio, enlace, fecha, mas) => { const p = frase(puesto).replace(/\s*\.$/, ''), z = nombre(sitio.replace(/^(.+), (EL|LA|LOS|LAS)$/i, '$2 $1')); return { titulo: `Oferta de empleo: ${p}${z && !llano(p).includes(llano(z)) ? ` (${z})` : ''}`, enlace, fecha, resumen: '', ...mas }; };
function murcia(json) {
  return JSON.parse(json).map((c) => { const fin = fechaEs(c.fechaDeFin || ''); return fin && fin < iso(Date.now()) ? null : oferta(texto(c.descripcion), texto(c.municipio?.municipio), c.urlDetalles || '', Date.parse(fechaEs(c.fechaDeInicio || '')), fin ? { cierre: fin } : {}); }).filter(Boolean);
}
function madrid(html) {
  return [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(([, b]) => { const c = [...b.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => texto(m[1])), u = (b.match(/href="(\/AreaPublica\/Ofertas\/DetalleOferta[^"]+)"/) || [])[1]; return u && c.length > 5 ? oferta(c[2], c[5], 'https://oficinavirtualempleo.comunidad.madrid' + simbolos(u), Date.parse(fechaEs(c[3]))) : null; }).filter(Boolean);
}
function cantabria(html) {
  return [...html.matchAll(/<a href="([^"]+\/-\/oferta\/\d+)">\d+<\/a>\s*<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/g)].map(([, u, t, z, f]) => { const n = +(texto(t).match(/^(\d{1,2}) /) || [])[1] || 0; return oferta(texto(t).replace(/^\d{1,2} /, ''), texto(z), u, Date.parse(fechaEs(f)), n ? { plazas: n } : {}); });
}
// Portales de empleo con RSS propio (informática y diseño): el título solo trae el puesto y el sitio
function portal(xml) {
  return (xml.match(/<(item|entry)>[\s\S]*?<\/\1>/gi) || []).map((b) => { const [puesto, ...resto] = letras(campo(b, 'title')).replace(/\s*\*+\s*/g, ' ').split(' - '), sitio = (resto.pop() || '').split(',').map((x) => x.trim());
    if (!/^(ES|Espa[ñn]a)$/i.test(sitio.at(-1) || '')) return null;
    return { ...oferta(`${puesto.trim()}${resto.length > 1 ? ' - ' + resto.slice(0, -1).join(' - ') : ''}`, sitio[0] || '', campo(b, 'link') || (b.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/) || [])[1] || '', Date.parse(campo(b, 'pubDate') || campo(b, 'published'))) }; }).filter(Boolean);
}
export const LECTORES = { saga, cadiz, zamora, melilla, gipuzkoa, aragon, murcia, madrid, cantabria, portal, bdns, boe, boa, bocyl, avila, leon, catalunya, euskadi, dogv, docm, rioja, botha, bizkaia, boib, bocm, guadalajara, lugo, cordoba };
// Boletines cuya portada solo enlaza los sumarios: qué páginas hay que abrir después (la primera vez, las de toda la semana)
const varios = (t, re, base, n) => [...new Set([...t.matchAll(re)].map((m) => simbolos(m[1])))].slice(0, n).map((u) => new URL(u, base).href);
export const PASOS = {
  // La primera página ya trae anuncios: solo se piden las siguientes
  saga: (t, _, url) => Array.from({ length: Math.min(6, Math.ceil((+(t.match(/data-numero-resultados="(\d+)"/) || [])[1] || 0) / (t.split('<li class="elementoListado').length - 1 || 1))) - 1 }, (_, i) => `${url}?reloaded&page=${i + 2}`).filter(() => t.includes('<li class="elementoListado')),
  melilla: (t) => varios(t, /href="(\/bome\/BOME-B-\d+-\d+)"/g, 'https://bomemelilla.es', 1),
  zamora: (t, primera) => varios(t, /href="(\/opencms\/servicios\/BOP\/indice-bop\/[0-9a-f-]{30,}\/)"/g, 'https://www.diputaciondezamora.es', primera ? 4 : 2),
  bdns: (t, primera, url) => Array.from({ length: Math.min(primera ? 25 : 6, JSON.parse(t).totalPages || 1) - 1 }, (_, i) => url.replace('page=0', `page=${i + 1}`)),
  bizkaia: (t) => varios(t, /last-boletin-detail"\s+href="([^"]+)"/g, 'https://www.bizkaia.eus', 1),
  guadalajara: (t, primera) => varios(t, /<h3 class="catItemTitle">\s*<a href="([^"]*\/9-general\/[^"]+)"/g, 'https://boletin.dguadalajara.es', primera ? 4 : 1),
  bocm: (t, primera) => varios(t, /<link>\s*(https?:\/\/www\.bocm\.es\/boletin(?:-completo)?\/[^<\s]+)/g, 'https://www.bocm.es', primera ? 5 : 1).map((u) => u.replace(/boletin\/bocm-(\d+)-(\d+)$/i, 'boletin-completo/BOCM-$1/$2')),
  boib: (t, primera) => varios(t, /<link>\s*(https:\/\/www\.caib\.es\/eboibfront\/es\/\d+\/\d+)\/?\s*<\/link>/g, 'https://www.caib.es', primera ? 3 : 1),
};
// En Baleares, además, cada boletín se reparte en secciones: autoridades y personal, y otras disposiciones
export const SECCIONES = { boib: (t) => varios(t, /href="([^"]*\/seccion-(?:ii-|iii-)[^"]+)"/g, 'https://www.caib.es', 2) };
export const SIGUE = new Set(['bdns', 'saga']); // su primera página también trae anuncios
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
  // Boletines provinciales con una página por día
  ...laborables(6).flatMap((t, i) => { const [a, m, d] = iso(t).split('-'), cada = i ? 48 : 2; return [
    ...[['sevilla', 'Sevilla', 'bopsevilla.dipusevilla.es', 'Andalucía'], ['granada', 'Granada', 'bop.dipgra.es', 'Andalucía'], ['leon', 'León', 'bop.dipuleon.es', 'Castilla y León'], ['huesca', 'Huesca', 'bop.dphuesca.es', 'Aragón']].map(([id, n, h, c]) => [`bop-${id}-${a}${m}${d}`, `Boletín de la Provincia de ${n}`, `https://${h}/publica/consulta-de-bops/buscador/BOP-${d}-${m}-${a}/`, [n, c], 'saga', cada]),
    [`bog-${a}${m}${d}`, 'Boletín Oficial de Gipuzkoa', `https://egoitza.gipuzkoa.eus/gao-bog/castell/bog/${a}/${m}/${d}/bc${a.slice(2)}${m}${d}.htm`, ['Gipuzkoa', 'País Vasco'], 'gipuzkoa', cada]]; }),
  ['bop-cadiz', 'Boletín de la Provincia de Cádiz', 'https://www.bopcadiz.es/', ['Cádiz', 'Andalucía'], 'cadiz', 4],
  ['bop-zamora', 'Boletín de la Provincia de Zamora', 'https://www.diputaciondezamora.es/opencms/servicios/BOP/bop/index.html', ['Zamora', 'Castilla y León'], 'zamora', 6],
  ['bome-melilla', 'Boletín Oficial de Melilla', 'https://bomemelilla.es/', ['Melilla'], 'melilla', 6],
  ['aragon-empleo', 'Empleo público de Aragón', 'https://opendata.aragon.es/GA_OD_Core/download?resource_id=309&formato=json', ['Aragón'], 'aragon', 6],
  // Ofertas de los servicios públicos de empleo
  ['sef-murcia', 'Empleo Región de Murcia (SEF)', 'https://sefapps.carm.es/sefApps/rest/ofertas/ofertas', ['Murcia'], 'murcia', 4, 'empleo'],
  ['madrid-ofertas', 'Empleo Comunidad de Madrid', 'https://oficinavirtualempleo.comunidad.madrid/AreaPublica/Ofertas/', ['Comunidad de Madrid'], 'madrid', 4, 'empleo'],
  ['cantabria-ofertas', 'Empleo Cantabria (EMCAN)', 'https://empleacantabria.es/ofertas-cantabria', ['Cantabria'], 'cantabria', 4, 'empleo'],
  // Portales de empleo con RSS propio: ofertas de informática y de diseño en España
  ['ofertas-ticjob', 'ticjob', 'https://ticjob.es/esp/rss', [], 'portal', 3, 'empleo'],
  ['ofertas-domestika', 'Domestika', 'https://www.domestika.org/es/jobs', [], 'portal', 3, 'empleo'],
  ['euskadi-empleo', 'Open Data Euskadi', 'https://opendata.euskadi.eus/contenidos/ds_rrhh/empleo_publico_otras_ope/opendata/ofertas.xml', [], 'euskadi', 6],
];
