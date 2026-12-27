// Lo que se puede saber de cada anuncio: si es algo a lo que apuntarse o solo una noticia,
// y las plazas, el importe y el plazo cuando el propio titular los dice.
import { esOficial } from './filtros.mjs';

// Frases de quien convoca, abre plazo, ofrece plazas o explica cómo pedir algo
const SI = new RegExp([
  String.raw`\bconvoca(r|n|r[aá]n?|toria|torias|das?|dos?|t[oò]ri\w*|nt|ndo)?\b(?! (elecciones|huelga|paros|una? (rueda|reuni[oó]n|protesta|concentraci)))`, String.raw`\babr(e|en|ir[aá]n?|i[oó]|ieron)\b.*(plazo|convocatoria|ayudas|becas|subvenci|inscripci|solicitud|bolsa|proceso|plazas)`, String.raw`\babiert[oa]s?\b.*(plazo|convocatoria|inscripci|solicitud|bolsa|ayudas|becas)`, String.raw`(plazo|inscripci[oó]n(es)?|solicitudes|matr[ií]cula).*\babiert[oa]s?\b`,
  String.raw`\bplazo\b(?!.*(corto|largo|medio) plazo)`, String.raw`\b(se puede|puede[ns]?|podr[aá]n?|c[oó]mo) (solicitar|pedir|optar|inscribir|presentar|apuntar|acceder|cobrar)`, String.raw`c[oó]mo (solicitarl[oa]s?|pedirl[oa]s?|optar|inscribirse|apuntarse|acceder)`, String.raw`\bsolicit(ar|arse|arl[oa]s?|a (tu|la|el)|ud(es)?)\b`, String.raw`\brequisitos\b`, String.raw`inscr[ií]b(e|ete|irse)`,
  String.raw`\b(\d[\d.]*|un[ao]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte) (nuevas |nuevos )?(plazas?|puestos?|vacantes?|becas|empleos p[uú]blicos)\b`, String.raw`\bplazas? (fijas?|de|para|vacantes?|libres?)\b`,
  String.raw`\b(bolsas?) (de|d'|temporal)`, String.raw`oferta (p[uú]blica )?de empleo`, String.raw`\bO[PE]{2}\b|\bOPE\b`, String.raw`ofertas? de (empleo|trabajo)`, String.raw`\b(busca|buscan|selecciona|contrata(r[aá]n?)?|necesita|necesitan|incorpora|se necesitan?|se buscan?|recluta)\b`, String.raw`(proceso|procesos|pruebas?) selectiv`, String.raw`^(oposici[oó]n(es)?|becas?|bono|cheque|ayudas?|subvenci[oó]n(es)?|empleo|bolsa|plazas?|convocatoria|premios?|concurso)\b (a|al|de|del|en|para|por|[A-ZÁÉÍÓÚ0-9])`, String.raw`^(nuevas?|estas? son las) (ayudas|becas|subvenci|convocatoria|bolsa|oposici)`,
  String.raw`(lanza|ofrece|ofertan?|publica|saca|convocar[aá]|aprueba (las |la |su |una |nueva )*(bases|convocatoria|oferta|bolsa)|pone en marcha|activa|habilita|anuncia|estrena|destina(r[aá])?|dispondr[aá]|contar[aá] con)\b.*(ayudas?|becas?|bono|subvenci|plazas|empleo p[uú]blico|bolsa|oposici|cheque|l[ií]nea)`, String.raw`\b(ayudas?|becas?|subvenci[oó]n(es)?|bono)\b.* (de|con) hasta [\d.,]+`, String.raw`\bhasta [\d.,]+ ?(euros|€).*(ayuda|beca|subvenci|bono)`, String.raw`(aspirantes|admitid|lista (definitiva|provisional)|listado (definitivo|provisional)|temario|fecha(s)? (de|del) examen|bases (de|reguladoras|para))`, String.raw`\bax?udas (para|a|ao)\b|\bajuts (per|a)\b|\bprazas?\b|\bplaces\b`,
  // Catalán, gallego y euskera
  String.raw`\b(obert|obre|obren|oberta|aberto|abre)\b.*(termini|convocat|inscripci|prazo|ajuts|beques|axudas)|termini (de|per a?) (sol|inscrip|present)|prazo (de|para) (solicit|inscrip|present)`, String.raw`\bbors(a|es) (de|d')|proc[eé]s selectiu|ofert(a|es) (de|d'|p[uú]blica)|oferta de emprego|deialdi|eskaintza|\b(com|c[oó]mo) (sol·licitar|demanar)`, String.raw`^(beques|ajuts|axudas|subvencions|subvenci[oó]ns|oposicions)\b`, String.raw`\bsol·licit|\b(laguntzak|bekak|lanpostuak)\b`,
].join('|'), 'i');
// Opinión, política, datos del paro, sucesos o dinero ya repartido: es noticia, no convocatoria
const NO = new RegExp([
  String.raw`\b(tasa|cifra|datos?|encuesta|creaci[oó]n|destrucci[oó]n|crecimiento|calidad|mercado|r[eé]cord|p[eé]rdida|ca[ií]da) (de |del |de la )?(empleo|paro|desempleo|laboral)`, String.raw`\b(crea|crear[aá]n?|generar?|generar[aá]n?|genera|destruye|pierde|perder)\b.*\bempleos?\b`, String.raw`\bempleos? (directos?|indirectos?|creados?|destruid|perdid)`, String.raw`\b(paro|desempleo|afiliaci[oó]n|cotizantes|despid\w+|\bERE\b|ERTE)\b`, String.raw`(perder|costar\w*|quitar\w*) (te |le )?(el |su |tu )?empleo`,
  String.raw`\b(critica|denuncia|exige|reclama|pide|piden|exigen|reclaman|denuncian|critican|reprocha|acusa|lamenta|rechaza|alerta|advierte|avisa|censura|insta|reivindica|defiende|cuestiona|tacha|carga contra|arremete|se queja|protest\w+|malestar|pol[eé]mica|fraude|estaf\w+|investiga(do|da|n)|juicio|juzgad\w+|tribunal (supremo|constitucional|superior)|TSJ\w*|Supremo|sentencia|anula(da)?|condena\w*|justicia|recurr\w+|suspend\w+|huelga|dimisi[oó]n|imputad\w+|detenid\w+|corrupci[oó]n)\b`,
  String.raw`\b(PP|PSOE|Vox|VOX|Podemos|Sumar|BNG|Junts|ERC|Bildu|Compromís|Ciudadanos|IU|PNV|CCOO|UGT|CSIF|CGT|USO|ELA|LAB)\b.*\b(pide|critica|exige|denuncia|plantea|reclama|propone|dice|vota|insta|considera|lleva|registra)`,
  String.raw`\b(la|toda la|con la|de la) oposici[oó]n (en contra|del|municipal|pol[ií]tica|no|se|ha|vota)`, String.raw`\boposici[oó]n (vecinal|frontal|ciudadana|de (los )?vecinos)`,
  String.raw`\b(ha |han |haber |son |fueron |ya )(repartid|entregad|conced|recibid|financiad|beneficiad|abonad|pagad|cobrad|destinad)\w*`, String.raw`\b(entrega|entregan|reparte|reparten|abona|abonan|paga|pagan|ingresa|recibe|reciben|recibir[aá]n?|cobra|cobran|concede|conceden|resuelve|resuelven|adjudica|reconoce|distribuye|benefician?|beneficiar[aá]n?)\b.*\b(ayudas?|becas?|subvenci|euros|millones)`, String.raw`\b(aprob[oó]|sac[oó]|consigui[oó]|logr[oó])\b.*(oposici|plaza)`, String.raw`super(estudiante|a las oposiciones)|historia de|entrevista|opini[oó]n|editorial|balance|radiograf[ií]a|(^|\W)(por qu[eé])\b`,
  String.raw`(fuera del?|sin|recort\w+|falta de|retras\w+|demora|retir\w+|devol\w+|reintegr\w+|p[eé]rdida de|elimin\w+|adi[oó]s a) (las |la |los |el |en |de )*(ayudas?|becas?|subvenci|plan)`, String.raw`presupuestos? (de|para|municipal|general)|\bpleno\b|\bprograma .*concluye|clausur\w+|finaliza(n|r)?\b|culmina|gracias a`, String.raw`(desmiente|bulo|maldita|fact.?check)`, String.raw`resultados de la encuesta|estad[ií]stica`,
].join('|'), 'i');
// Aunque lleve palabras de noticia, esto solo lo dice una convocatoria
const FUERTE = /\bconvoca(n|r[aá]n?)?\b.*(plazas?|ayudas|becas|subvenci|bolsa|oposici|proceso|puestos?|premios?)|\b(abre|abren|abierto|ampl[ií]a) (el |un |nuevo )?plazo|plazo (de|para) (solicit|inscrip|present)|bolsas? de (empleo|trabajo)|c[oó]mo (solicitar|pedir|inscribir)|ofertas? de (empleo|trabajo)|proceso selectivo|pruebas selectivas|convocatoria (de |para |p[uú]blica|\d{4})/i;
const TAJANTE = /desconvoc|\b(anula(da|n)?|suspend\w+|sentencia|fraude|estaf\w+|huelga|denuncian?|critican?|exigen?|reclaman?|detenid\w+|tumba)\b|\bpolémica|encuesta de|(PP|PSOE|Vox) |comisi[oó]n de investigaci[oó]n|\bcenso de\b|beneficiarios de|(obtienen|consiguen|logran) (una )?plaza|se examinan?\b|recibe (m[aá]s de )?\d|sin confirmarse|programaci[oó]n|recibos?\b|notifican|beneficiarios menos|^[“"«‘']/i;

// Trámites que publican los boletines y a los que nadie puede apuntarse
const TRAMITE = /relaci[oó]n (\w+ )?de (las |los )?(personas|aspirantes|admitid|aprobad)|listas? (definitiv|provisional)|admitid[oa]s y excluid|corrigen errores|correcci[oó]n de errores|deja sin efecto|declara desiert|por (la|el) que se modifica|se resuelve (la|el|las) (convocatoria|concurso|provisi)|adjudicaci[oó]n de (las )?plazas|Acuerdo de convalidaci[oó]n/i;
export const esAbierta = (titulo, enlace) => esOficial(enlace) ? !TRAMITE.test(titulo) : !TAJANTE.test(titulo) && (FUERTE.test(titulo) || (SI.test(titulo) && !NO.test(titulo)));

const LETRAS = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, veinte: 20 };
export function plazasDe(t) {
  const m = t.match(new RegExp(String.raw`(?<![\d.,/])(\d{1,3}(?:\.\d{3})+|\d{1,5}|${Object.keys(LETRAS).join('|')}) (?:nuevas |nuevos )?(?:plazas?|puestos? de (?:trabajo|empleo)|puestos|vacantes|empleos p[uú]blicos|places|prazas)\b(?! hoteleras| de (?:aparcamiento|garaje))`, 'i'));
  if (!m) return 0;
  const n = LETRAS[m[1].toLowerCase()] || Number(m[1].replace(/\./g, ''));
  return n > 0 && n < 100000 && !(n >= 2015 && n <= 2035 && !m[1].includes('.')) ? n : 0;
}
// "14,5 millones", "hasta 6.000 euros": se copia tal cual lo dice el titular
// el sueldo de una oferta de empleo no es el importe de una convocatoria
const SUELDO = /\b(sueldos?|salarios?|salarial(?:es)?|n[oó]minas?|retribu\w+|remuneraci\w+)\b/i;
export function importeDe(t) {
  if (SUELDO.test(t)) return '';
  const m = t.match(/(hasta |m[aá]s de |casi )?(?<![\d.,])(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?) ?(millones(?: de euros)?|M ?€|€|euros?)(?![\wáéíóú])/i);
  if (!m) return '';
  const millones = /^m/i.test(m[3]); if (!millones && Number(m[2].replace(/\./g, '').replace(',', '.')) < 50) return '';
  return (m[1] || '').toLowerCase() + m[2] + (millones ? ' M€' : ' €');
}
const MES = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12 };
// Fecha de cierre ISO (AAAA-MM-DD) si el titular dice "hasta el 15 de enero", "termina el 15 de enero" o "inscripción del 2 al 15 de enero"
// (no si esa fecha es el final de una ayuda en vigor o de un trámite distinto de apuntarse)
const NO_CIERRE = /pr[oó]rrog|mantendr|mantienen? los descuentos|descuentos?|utilizar|alegaciones|reclamar|aceptar|despedir|c[eé]ntimos|escudo|pol[ií]ticas|ampl[ií]a hasta (?!.*(plazo|solicit))|mercado/i;
export function cierreDe(t, fecha) {
  if (NO_CIERRE.test(t)) return '';
  const m = t.match(/\b(?:hasta(?: el)?|(?:termina|finaliza|acaba|cierra)n? el|(?<=(?:plazo|solicit|inscri).{0,80}\d(?: de [a-z]{3,10})? )al) (?:pr[oó]ximo )?(?:(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo),? )?(\d{1,2}) (?:de )?(ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic)[a-z]*\b(?: de (\d{4}))?/i);
  if (!m || +m[1] < 1 || +m[1] > 31) return '';
  const pub = new Date(fecha), mes = MES[m[2].toLowerCase()], anio = m[3] ? +m[3] : pub.getUTCFullYear() + (mes < pub.getUTCMonth() ? 1 : 0);
  const f = `${anio}-${String(mes).padStart(2, '0')}-${m[1].padStart(2, '0')}`, dias = (Date.parse(f) - pub) / 864e5;
  return dias > -1.5 && dias < 330 ? f : '';
}

// Todo junto, para la web. Lo que ya trae la ficha (Base Nacional de Subvenciones) manda sobre el titular.
export function detalles(x) {
  if (!esAbierta(x.titulo, x.enlace)) return { noticia: true };
  const plazas = x.plazas || plazasDe(x.titulo), importe = x.importe || importeDe(x.titulo), cierre = x.cierre || cierreDe(x.titulo, x.fecha);
  return { ...(plazas ? { plazas } : {}), ...(importe ? { importe } : {}), ...(cierre ? { cierre } : {}) };
}
