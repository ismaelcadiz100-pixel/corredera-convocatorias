// Registros oficiales que no son un RSS corriente: cada lector convierte su respuesta en entradas
// { titulo, enlace, fecha, resumen, fuente, plazas?, cierre?, zonas? }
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
export const LECTORES = { boe, boa, bocyl, avila, leon, catalunya, euskadi };

// [id, nombre, dirección, zonas, lector, cada cuántas horas]
const hoy = Date.now(), socrata = (id, donde) => `https://analisi.transparenciacatalunya.cat/resource/${id}.json?` + new URLSearchParams({ $limit: 1500, $order: 'data_pub DESC', $where: `data_pub>='${iso(hoy - 7 * DIA)}' and data_pub<='${iso(hoy)}T23:59:59' and ${donde}` });
const boaUrl = (materia) => `https://www.boa.aragon.es/cgi-bin/EBOA/BRSCGI?CMD=VERLST&OUTPUTMODE=JSON&BASE=BOLE&DOCS=1-100&SEC=OPENDATABOAJSON&SORT=-PUBL&SEPARADOR=&MATE-C=${materia}&%40PUBL-GE=${junto(hoy - 7 * DIA)}&%40PUBL-LE=${junto(hoy)}`;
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
  ['euskadi-empleo', 'Open Data Euskadi', 'https://opendata.euskadi.eus/contenidos/ds_rrhh/empleo_publico_otras_ope/opendata/ofertas.xml', [], 'euskadi', 6],
];
