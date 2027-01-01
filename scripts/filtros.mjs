// Qué es una convocatoria y qué no. Se aplica al descargar y también a lo ya guardado.
import { readFileSync } from 'node:fs';
import { sinTildes } from './zonas.mjs';

const DIRECTO = /\bayudas\b|\bbecas?\b|subvenci|oposiciones\b|concurso[- ]oposici|\bempleos?\b|bolsas? de (empleo|trabajo)|\bbonos?\b|cheque|procesos? selectiv|pruebas selectivas|vacantes?\b|puestos? de trabajo|ofertas? de trabajo|\bOP?E\b|\bOEP\b|interin[oa]s?\b|\bErasmus\b|\bajuts\b|\baxudas\b|\bbeques\b|\bbekak?\b|laguntza(k|rako|ren)?\b|\boposicions\b|\boposici[oó]ns\b|oposizio|\bbors(a|es) (de treball|d'ocupaci|de feina)|proc[eé]s(sos)? selectiu|llocs de treball|ofert(a|es) (de feina|de treball|d'ocupaci|p[uú]blica d'ocupaci)|ocupaci[oó] p[uú]blica|\bemprego\b|postos de traballo|lan[- ]?eskaintza|lan[- ]?poltsa|enplegu[- ]?(eskaintza|publiko|deialdi)|\blanpostu/i;
const PLAZA = /\bplazas?\b|\bprazas?\b|\bplaces (de|d'|per|vacants|fixes)/i;
const PUESTO = /convoca|oposici|concurso|aspirant|admitid|examen|\bbases\b|empleo|polic[ií]a|bombero|t[eé]cnic|auxiliar|administrativ|enfermer|m[eé]dic|facultativ|sanitari|celador|docente|profesor|maestr|conserje|pe[oó]n|oficial|arquitect|ingenier|trabajador|agente|funcionari|personal|interin|psic[oó]log|veterinari|letrad|jurist|inspector|gestor|monitor|vigilante|conductor|operari|limpieza|cocin|gerocultor|bibliotec|inform[aá]tic|bolsa|promoci[oó]n interna|traslado|oferta|cubrir|escala|intendente|radiodiagn|urgencias|\bconcurso|SERIS|jefatura|definitiv|provisional|list(a|ado)|nuevas plazas|plazas? (fijas?|de funcionario|vacantes?)|Renfe|Correos|Sergas|Sacyl|Sescam|Osakidetza|SAS\b|universidad|curso|formaci[oó]n|\bFP\b|alumn|bomber|mestre|professor|metge|infermer|treballador|guàrdia|funcionari|opositor|concello|coidador/i;
const DINERO = /euros|€|c[eé]ntimos|millones|solicit|convoca|plazo|requisitos|cobr|alquiler|prorrog|beneficiari|tramita|Gobierno|Junta|Xunta|Generalitat/i;
const NO_AYUDA = /ayudas? a domicilio|(pid\w+|solicita\w*|necesit\w+|falta de|sin|gracias a la|con la) ayuda\b(?! (de|para|econ[oó]mica))|ayuda (ciudadana|humanitaria|psicol[oó]gica|alimentaria|internacional|mutua)|\b(le|te|les|nos|se|que|a) ayuda\b|ayuda a (que |los |las |la |el |un |una |tu |su )?\w+(ar|er|ir|arse|erse|irse)\b|ayuda a \d/i;
const CONVOCA = /convocatorias?\b|convocat[oòó]ri(a|es)\b|\bdeialdi|\bconvoquen?\b|\bconvocan?\b|\bconvocad[oa]s?\b/i;
const CONVOCA_SI = /ayuda|beca|subvenci|plaza|proceso|prueba|examen|puesto|bolsa|oposici|empleo|m[eé]ritos|millones|euros|premios?\b|l[ií]nea|contrato|investiga|Erasmus|t[eé]cnic|personal|aspirant|bases|proyectos|solicitud|inscripci|sol·licitud|solicitude|entitats|empreses|projectes|artistes|premis?\b|discapacidad|doctora|artist|creaci[oó]n|cultura|comerci|empresa|entidades|asociaciones|autonom|LEADER|FP\b/i;
const NO_CONVOCA = /huelga|\bparos?\b.*convoc|convoc.*\bparos?\b|manifestaci|concentraci[oó]n|elecciones|asamblea|\bpleno\b|junta general|ronda de consultas|rueda de prensa|desconvoc|regresos? en la convocatoria|convocatoria (del|de) (Real|Bar[cç]a|Atl[eé]tic|Sevilla FC|Betis|Valencia CF|equipo|selecci[oó]n)|convocad[oa]s? (por|con|para) (el|la) (selecci[oó]n|partido)|encuentro por la vida|protesta|movilizaci/i;
const NO_PLAZA = /Mesa del Congreso|Poder Judicial|\bhotel(es|eras?)?\b|vuelos?\b|aerol[ií]nea|San Silvestre|carrera|traves[ií]a|marat[oó]n|calles y plazas|plazas y calles|aparcar|aparcamientos?|p[aá]rking|estacionamiento|\bOTA\b|sin hogar|albergue|refugiados|centros? (de )?d[ií]a|recarga|cuatro plazas de \w+ acerc|comedores|se llenan? de m[uú]sica|excursi|autob[uú]s(es)? de \d+ plazas|places (de|d') ?(p[aà]rquing|aparcament|hotel|garatge|dormir|l'hospital)|prazas de (garaxe|aparcamento)/i;
const RUIDO = /^A-20\d\d-\d{3}|\bcasinos?\b|sin dep[oó]sito|casas? de apuestas|tragaperras|plazas? de (abastos|toros|garaje|aparcamiento)|plazas hoteleras|hor[oó]scopo|loter[ií]a|quiniela|f[uú]tbol|baloncesto|\bliga\b(?! espa[nñ]ola contra)|\bgol(es)?\b|fichaje|asesin|apuñal|detenid[oa]s?\b|tiroteo|hach[ií]s|marihuana|\bibex\b|previsi[oó]n meteorol|oposici[oó]n (critica|acusa|exige|pide|denuncia|reprocha|venezolana)|l[ií]der de la oposici[oó]n|grupos? parlamentarios?|subvenci\S+ (electoral\S*|a Bildu)|bono(s)? del (tesoro|estado)|prima de riesgo|ayuda(s)? de c[aá]mara/i;
const FUERA_TXT = /M[eé]xico|mexican[oa]|\bPer[uú]\b|peruan[oa]|Colombia|Argentin|\bChile\b|chilen[oa]|Ecuador|ecuatorian|Bolivia|Guatemala|Honduras|Venezuela|venezolan|El Salvador|Nicaragua|Costa Rica|Panam[aá]|Paragua|Urugua|Rep[uú]blica Dominicana|Puerto Rico|Pronabec|Beca 18|Benito Ju[aá]rez|Rita Cetina|\bANSES\b|Minedu|ICETEX|Bienestar 202|\bpesos\b|\bsoles\b|\bUGEL\b|Milei|Sheinbaum|\bKast\b|Bogot[aá]|Agencia Andina|Infobae|Edomex|Senacyt|Red Uno|Reino Unido|Estados Unidos/i;
// "La plaza de San Julián" es un sitio, no un puesto
const SITIO = /\b[Pp]laza (de |del |Mayor\b)(la |las |los |el )?(?!Polic|T[eé]cnic|Auxiliar|Administrativ|Bomber|Arquitect|Ingenier|Trabajador|Agente|Oficial|Profesor|M[eé]dic|Conserje|Pe[oó]n|Renfe|Correos|Gesti[oó]n|Enfermer|Psic|Secretari|Intervent)[A-ZÁÉÍÓÚ][\wáéíóúñ]*/g;
const FUERA_HOST = /\.(mx|ar|pe|cl|co|ec|gt|uy|py|bo|ve|cr|pa|do|hn|sv|ni|cu|br|us|pr|au|uk|vn|it|de|fr|pt|in|ru|ch)$/i;
const OFICIAL = /(^|\.)(boe\.es|juntadeandalucia\.es|gobiernodecanarias\.org|bocyl\.jcyl\.es|xunta\.gal|bocm\.es|doe\.juntaex\.es|borm\.es|infosubvenciones\.es|euskadi\.eus|cantabria\.es|jcyl\.es|boa\.aragon\.es|diputacionavila\.es|dipuleon\.es|cido\.diba\.cat|dogv\.gva\.es|docm\.jccm\.es|web\.larioja\.org|araba\.eus|bizkaia\.eus|caib\.es|dipucordoba\.es|dguadalajara\.es|deputacionlugo\.gal|bopsevilla\.dipusevilla\.es|bop\.dipgra\.es|bop\.dphuesca\.es|bopcadiz\.es|diputaciondezamora\.es|bomemelilla\.es|gipuzkoa\.eus|sefoficinavirtual\.carm\.es|oficinavirtualempleo\.comunidad\.madrid|empleacantabria\.es)$/i;

export const hostDe = (u) => { try { return new URL(u).hostname; } catch { return ''; } };
export const esOficial = (enlace) => OFICIAL.test(hostDe(enlace)) && /BOE-|\/boja\/|\/boc\/|bocyl|diario-oficial-galicia|dog\/|\/pdfs\/doe\/|\/services\/anuncio\/|\/bdnstrans\/GE\/|y22-bopv|\/bopv2\/|verAnuncioAction|empleopublico\.cantabria|\/OfertasEmpleo\/|\/EmpleoPublico\/.*\/Convocatoria\/|\/cgi-bin\/EBOA\/|\/bops\/|\/anuncios-y-convocatorias\/|cido\.diba\.cat\/(oposicions|subvencions)\/|\/empleo_publico\/|dogv\.gva\.es\/datos\/|docm\/descargarArchivo|bor-portada\/boranuncio|botha\/Busquedas|Bao_bob|eboibfront\/es\/|bocm\.es\/bocm-\d|visor-pdf\/|\/2-anuncios\/|lugo\.org\/files\/inline-files|\/publica\/buscador-anuncios\/|boletines_pdf\/|BOP\/anuncios\/|\/bome\/BOME-|\/castell\/bog\/|detalle-oferta\.xhtml|\/DetalleOferta\/|\/-\/oferta\//i.test(enlace);
export const hostFuera = (h) => FUERA_HOST.test(h);


// Medios revisados uno a uno (24-dic-2026). Un medio nuevo entra solo si su web es española
// o si la noticia nombra un territorio español que no exista también en América.
const llave = (s) => sinTildes(s).toLowerCase().replace(/^www\./, '').replace(/[^\p{L}\p{N}]+/gu, '');
const { revisados, bloqueados, hostsBloqueados } = JSON.parse(readFileSync(new URL('./medios-revisados.json', import.meta.url)));
const REVISADOS = new Set(revisados.map(llave)), BLOQUEADOS = new Set(bloqueados.map(llave));
const HOSTS = new Set(JSON.parse(readFileSync(new URL('./medios.json', import.meta.url))));
const sinW = (h) => h.replace(/^www\./, '');
const INEQUIVOCO = /España|Andaluc[ií]a|Arag[oó]n|Asturias|Baleares|Mallorca|Canarias|Cantabria|Castilla|Catalu[nñ]|Catalunya|Comunitat Valenciana|Comunidad Valenciana|Extremadura|Galicia|Navarra|Pa[ií]s Vasco|Euskadi|Ceuta|Melilla|Xunta|Generalitat|Diputaci[oó]n|Almer[ií]a|C[aá]diz|Huelva|Ja[eé]n|M[aá]laga|Sevilla|Huesca|Teruel|Zaragoza|Albacete|Ciudad Real|[AÁ]vila|Burgos|Palencia|Salamanca|Segovia|Soria|Valladolid|Zamora|Girona|Lleida|Tarragona|Alicante|Castell[oó]n|Badajoz|C[aá]ceres|Lugo|Ourense|Pontevedra|Coru[nñ]a|Tenerife|Gran Canaria|Lanzarote|Fuerteventura|[AÁ]lava|Bizkaia|Gipuzkoa|\bBOE\b|\bSEPE\b/;
export const hostBloqueado = (h) => FUERA_HOST.test(h) || hostsBloqueados.some((b) => sinW(h) === b || h.endsWith('.' + b));
export const hostEspanol = (h) => HOSTS.has(sinW(h)) || /\.(es|cat|gal|eus|madrid|barcelona)$/i.test(h);
export function fiable(fuente, host, texto) {
  const k = llave(fuente);
  if (BLOQUEADOS.has(k) || hostBloqueado(host) || hostFuera(fuente)) return false;
  return REVISADOS.has(k) || hostEspanol(host) || INEQUIVOCO.test(texto);
}

// Noticias sobre otros países: el país es el protagonista de la frase, no el destino de una beca española
const PAIS = 'Dinamarca|Alemania|Francia|Italia|China|Jap[oó]n|India|Rusia|Ucrania|Brasil|Israel|Marruecos|Turqu[ií]a|Polonia|Suecia|Noruega|Grecia|EE\\.? ?UU\\.?|Canad[aá]';
const FUERA_PAIS = new RegExp(`^(${PAIS})(?=[ ,])(?! (y|o|e) Espa)|(empleo|paro|subvenciones|bonos|ayudas) (de|en|a) (${PAIS})(?=[ ,.]|$)|(trabajo|negocios|empleos?|puestos de trabajo) en (${PAIS})(?=[ ,.]|$)|(planta|f[aá]brica|obras) en (${PAIS})|en Marruecos|en Miami|Choc[oó]\\b|(da|dan) a (${PAIS}) `, 'i');
export function esConvocatoria(titulo) {
  const t = titulo.replace(SITIO, ' ');
  if (RUIDO.test(t) || FUERA_TXT.test(t) || (FUERA_PAIS.test(t) && !/becas?\b|erasmus|espa[nñ]ol|galicia|euskadi|navarra|catalu/i.test(t)) || t.includes('\ufffd')) return false;
  if (CONVOCA.test(t) && NO_CONVOCA.test(t) && !/oposiciones|plazas|becas|ayudas/i.test(t)) return false;
  if (/\bfiesta|\bbel[eé]n\b|cabalgata/i.test(t) && !/subvenci|ayudas|becas|empleo/i.test(t)) return false;
  if (DIRECTO.test(t)) return true;
  if (PLAZA.test(t)) return PUESTO.test(t) && !NO_PLAZA.test(t);
  if (/\bayuda\b/i.test(t)) return DINERO.test(t) && !NO_AYUDA.test(t);
  if (/\boposici[oó]n\b/i.test(t)) return /plaza|convoca|examen|aspirant|temario|concurso|libre|prueba|admitid|bases|cuerpo|t[eé]cnic|polic/i.test(t);
  return CONVOCA.test(t) && CONVOCA_SI.test(t);
}
// Los boletines oficiales usan un lenguaje fijo: basta con que hable de una convocatoria
const OFICIAL_SI = /convoca|\bprazas?\b|oferta empleo p[uú]blico|proceso selectivo|\bbases (espec[ií]ficas|reguladoras|que)|convocat[oò]ri|\bborsa\b|\bplaces\b|proc[eé]s selectiu|\bayudas?\b|\bbecas?\b|subvenci|oposici|proceso selectivo|procesos selectivos|pruebas selectivas|\bplazas?\b|bolsa de (empleo|trabajo)|oferta de empleo|lista de (admitidos|espera)|personas? aspirantes?|premios?\b/i;
// Nombramientos, ceses y subvenciones a dedo no son convocatorias (y llevan nombres de personas)
const OFICIAL_NO = /\bse nombran?\b(?!.*tribunal)|\bnombramientos?\b|\bcese\b|toma de posesi[oó]n|concesi[oó]n (directa|de (la |una )?subv)|concessi[oó]|subvenci[oó]n(es)? (directas?|nominativas?)|nominativ|\bconvenio\b|recurso (de alzada|potestativo|contencioso)|tr[aá]mite de audiencia|emplazamiento|adjudicaci[oó]n directa|\bconcede(n|r)?\b|\bse resuelven?\b.*(subvenci|ayudas|becas|premios)|adjudicaci[oó]n de (las )?plazas|asamblea general|junta general|\bruina\b|expropia|justiprecio|actas previas|emplaza a|transferencia de cr[eé]dito|cobratori|padr[oó]n|interposici[oó]n de recurso|\bnomeamento|ayuda a domicilio|estudio de detalle|ordenanza fiscal|licencia (urban|de obra|ambiental|de actividad)|explotaci[oó]n de (vacuno|porcino|ganado|gallinas|pollos)|contrataci[oó]n en periodo de prueba|adjudicaci[oó]n de (espacios|parcelas|puestos|huertos|viviendas)|ampliaci[oó]n de cr[eé]dito|pavimentaci[oó]n|proyecto t[eé]cnico de (la |las )?obra|licencias? de (auto-?)?taxi|liquidaci[oó]n (del )?ejercicio|plan estrat[eé]gico de subvenci|selecci[oó]n de proyecto y socio|^concesi[oó]n (definitiva|provisional)|^aprobaci[oó]n (definitiva )?de (la )?concesi[oó]n|determinaci[oó]n de la aplicaci|^comisi[oó]n de servicios|explotaci[oó]n ganadera|denominaci[oó]n (de la )?plaza|enajenaci[oó]n|desafectaci|memoria valorada/i;
export const oficialVale = (titulo) => OFICIAL_SI.test(titulo) && !OFICIAL_NO.test(titulo);

// Texto en UTF-8 leído como Latin-1 ("AndalucÃ­a")
export function arregla(s) {
  if (!/[ÃÂ][\u0080-\u00bf]/.test(s)) return s;
  try { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, (c) => { const n = c.charCodeAt(0); if (n > 255) throw 0; return n; })); } catch { return s; }
}
export function nombreFuente(f) {
  const n = f === 'x' ? 'X (Twitter)' : arregla(f).replace(/ on MSN$/i, '').replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '').trim();
  return n.length > 48 ? n.slice(0, 47).trimEnd() + '…' : n;
}
// Google News añade " - Nombre del medio" al titular
export function limpiaTitulo(titulo, fuente) {
  let t = arregla(titulo).replace(/^[\s\ufe0f\u200b]+/, '').trim();
  for (const f of [fuente, nombreFuente(fuente)]) {
    const i = t.toLowerCase().lastIndexOf(' - ' + f.toLowerCase());
    if (f && i > 20 && i + 3 + f.length >= t.length) t = t.slice(0, i).trim();
  }
  t = t.replace(/\s*https?:\/\/t\.co\/\S+/g, '');
  return t.replace(/\s+[-|]\s+(https?:\/\/|www\.)\S+$/i, '');
}
// Portadas de sección, no noticias
export const esSeccion = (titulo, enlace) => titulo.split(/\s+/).length < 4 || /\/(tag|tags|temas|etiqueta|category|categoria)\//i.test(enlace);

// La misma resolución dos veces: el extracto y la orden completa, el boletín y la Base Nacional de Subvenciones,
// o la copia que da Google de una página que ya tenemos del propio boletín
const FORMULA = /resoluci[oó]n|orden|anuncio|extracto|decreto|acuerdo/i;
const nucleo = (t) => sinTildes(t).toLowerCase().replace(/^(dog|boe|boja|bopz|bocyl)\b.{0,40}? - /, '').replace(/^extracto (de|del) (la |el )?/, '').replace(/[^a-z0-9]+/g, ' ').trim();
function copiasDeBoletin(items) {
  const vistos = new Map(), fuera = new Set(), copia = (x) => /news\.google/.test(x.enlace);
  const orden = (x) => copia(x) ? 3 : /^extracto/i.test(x.titulo) ? 2 : x.cierre ? 0 : 1;
  for (const x of items.filter((x) => (esOficial(x.enlace) || copia(x)) && FORMULA.test(x.titulo.slice(0, 90))).sort((a, b) => orden(a) - orden(b))) {
    const n = nucleo(x.titulo.replace(/…$/, '')); if (n.length < 110) continue;
    const k = n.slice(0, 110), otros = vistos.get(k) || [], ya = otros.find((o) => (o.n.startsWith(n) || n.startsWith(o.n) || (n.length > 200 && o.n.slice(0, 200) === n.slice(0, 200))) && (orden(x) >= 2 || hostDe(o.x.enlace) !== hostDe(x.enlace)));
    if (ya) { for (const c of ['cierre', 'importe', 'plazas']) if (x[c] && !ya.x[c]) ya.x[c] = x[c]; fuera.add(x); } else vistos.set(k, [...otros, { n, x }]);
  }
  // Google también copia los boletines provinciales que ya se leen directamente, sin decir de qué ayuntamiento son
  const propios = items.filter((x) => /\/publica\/buscador-anuncios\//.test(x.enlace)).map((x) => nucleo(x.titulo));
  for (const x of items) if (copia(x) && /^bolet[ií]n/i.test(x.fuente || '')) { const n = nucleo(x.titulo.replace(/\S*…$/, '')); if (n.length >= 40 && propios.some((p) => p.startsWith(n))) fuera.add(x); }
  return items.filter((x) => !fuera.has(x));
}
// Mismo hecho contado con casi las mismas palabras: se queda la de enlace directo
const palabras = (s) => new Set(sinTildes(s).toLowerCase().match(/[a-z0-9,.]*[a-z0-9]{3,}|\d+/g) || []);
export function sinRepetidas(items) {
  const indirecto = (x) => /msn\.com|news\.google/.test(x.enlace), indice = new Map(), fuera = new Set();
  const enlaces = new Set(); items = copiasDeBoletin(items.filter((x) => !enlaces.has(x.enlace) && enlaces.add(x.enlace)));
  const datos = items.map((x) => ({ x, p: palabras(x.titulo), n: (x.titulo.match(/\d[\d.,]*/g) || []).join(), may: new Set((x.titulo.match(/(?<=\s)[A-ZÁÉÍÓÚÑ][\wáéíóúñ]+/g) || []).map((m) => sinTildes(m).toLowerCase())), ini: sinTildes((x.titulo.match(/^[A-ZÁÉÍÓÚÑ]\S*/) || [''])[0]).toLowerCase() }));
  datos.sort((a, b) => indirecto(a.x) - indirecto(b.x));
  for (const d of datos) {
    if (esOficial(d.x.enlace) || d.p.size < 5) continue;
    const cerca = new Map();
    for (const w of d.p) for (const o of indice.get(w) || []) cerca.set(o, (cerca.get(o) || 0) + 1);
    let rep = false;
    // Un mismo medio que cuenta dos veces lo mismo cambia más las palabras
    for (const [o, k] of cerca) if (k / Math.max(o.p.size, d.p.size) >= (d.x.host && o.x.host === d.x.host ? 0.7 : 0.85) && o.n === d.n) {
      const dif = [...d.p].filter((w) => !o.p.has(w)).concat([...o.p].filter((w) => !d.p.has(w)));
      if (!dif.some((w) => d.may.has(w) || o.may.has(w) || w === d.ini || w === o.ini)) { rep = true; break; }
    }
    if (rep) { fuera.add(d.x); continue; }
    for (const w of d.p) { if (!indice.has(w)) indice.set(w, []); indice.get(w).push(d); }
  }
  return items.filter((x) => !fuera.has(x));
}
