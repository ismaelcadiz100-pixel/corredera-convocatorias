// Lo que el título no dice: se abre una sola vez el texto oficial de cada anuncio y se guarda el puesto, las plazas y el cierre.
// BOE: el anuncio en XML. BOCM (Madrid): la página del anuncio, con los 10 segundos entre peticiones que pide su robots.txt.
const DIA = 864e5, dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const AGENTE = { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36', 'accept-language': 'es' };
const UNI = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciséis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiuna: 21, veintiún: 21, veintidós: 22, veintitrés: 23, veinticuatro: 24, veinticinco: 25, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100 };
// «Treinta y dos» y «32» -> 32; 0 si no se entiende
export function numero(s) {
  if (/^\d+$/.test(s)) return +s;
  const [d, u] = s.toLowerCase().split(' y '); return !UNI[d] || (u && !UNI[u]) ? 0 : UNI[d] + (u ? UNI[u] : 0);
}
const N = String.raw`(\d{1,3}|[a-záéíóú]+(?: y [a-záéíóú]+)?)`;
// Festivos de toda España. Los autonómicos y locales alargarían el plazo, así que el cierre calculado nunca es posterior al real.
const FIJOS = ['01-01', '01-06', '05-01', '08-15', '10-12', '11-01', '12-06', '12-08', '12-25'];
function viernesSanto(a) { const c = Math.floor(a / 100), g = a % 19, k = Math.floor((c - 17) / 25); let i = (c - Math.floor(c / 4) - Math.floor((c - k) / 3) + 19 * g + 15) % 30; i -= Math.floor(i / 28) * (1 - Math.floor(29 / (i + 1)) * Math.floor((21 - g) / 11)); const j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, l = i - j, m = 3 + Math.floor((l + 40) / 44); return new Date(Date.UTC(a, m - 1, l + 28 - 31 * Math.floor(m / 4)) - 2 * DIA).toISOString().slice(0, 10); }
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const inhabil = (t) => { const f = iso(t); return !(new Date(t).getUTCDay() % 6) || FIJOS.includes(f.slice(5)) || f === viernesSanto(+f.slice(0, 4)); };
export function sumaDias(fecha, n, habiles) {
  let t = Date.parse(iso(Date.parse(fecha)));
  for (let k = 0; k < n;) { t += DIA; if (!habiles || !inhabil(t)) k++; }
  while (inhabil(t)) t += DIA; // si el último día es inhábil, el plazo pasa al siguiente hábil
  return iso(t);
}
// Solo si el plazo es el de presentar solicitudes y cuenta desde la publicación en este mismo boletín
const plazo = (boletin) => [
  new RegExp(String.raw`plazo (?:de|para)(?: la)? (?:presentaci[oó]n|presentar)(?: de)?(?: las)? (?:solicitudes|instancias)[^.]{0,60}?(?:ser[aá]|es) de ${N}(?: \(\d+\))? d[ií]as (h[aá]biles|naturales)[^.]{0,90}siguiente[^.]{0,90}${boletin}`, 'i'),
  new RegExp(String.raw`(?:solicitudes|instancias)[^.]{0,300}(?:en el plazo|plazo) de ${N}(?: \(\d+\))? d[ií]as (h[aá]biles|naturales)[^.]{0,90}siguiente[^.]{0,120}${boletin}`, 'i'),
];
export function cierreDelTexto(texto, fecha, boletin) {
  for (const re of plazo(boletin)) { const m = texto.match(re), n = m && numero(m[1]); if (n >= 5 && n <= 90) return sumaDias(fecha, n, /^h/i.test(m[2])); }
  return '';
}
// «Ocho plazas de Técnico/a, pertenecientes a…» -> [[8, 'Técnico/a']]
export function puestosDe(texto) {
  const r = [], re = new RegExp(String.raw`(?<![\p{L}\d.])${N} (?:\(\d+\) )?(?:plazas?|puestos?)(?: de trabajo)?(?: vacantes?)? (?:de |como )(?!trabajo|personal|funcionari|empleo|la |las |el |los |libre)([^,.;:()«]{3,70}?)(?= de la plantilla| perteneciente| correspondiente| vacante| del? (?:personal|ayuntamiento|servicio)| mediante| por el sistema| en r[eé]gimen| incluid| de acuerdo|[,.;:(]|$)`, 'giu');
  for (const m of texto.matchAll(re)) { const n = numero(m[1]); if (n) r.push([n, m[2].trim()]); }
  return r;
}
export function resumePuestos(p) {
  if (!p.length) return {};
  const plazas = p.reduce((a, [n]) => a + n, 0), [a, b] = p, uno = ([n, t], i) => `${n}${i ? '' : n > 1 ? ' plazas' : ' plaza'} de ${t}`, resto = p.slice(2).reduce((s, [n]) => s + n, 0);
  return { plazas, puesto: uno(a, 0) + (b ? (resto ? ', ' : ' y ') + uno(b, 1) : '') + (resto ? ` y ${resto} ${resto > 1 ? 'plazas' : 'plaza'} más` : '') };
}
const limpio = (s) => s.replace(/<[^>]+>/g, ' ').replace(/\\"/g, '"').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
export function leeBoe(x, xml) {
  const i = xml.indexOf('<texto>'); if (i < 0) throw new Error('sin texto');
  const t = limpio(xml.slice(i)), r = {};
  if (/referente a la convocatoria para proveer/i.test(x.titulo)) Object.assign(r, resumePuestos(puestosDe((t.match(/para proveer[\s\S]*?(?=(?:El|Los) plazos? |Se ha publicado|Dichas bases|$)/i) || [''])[0].slice(0, 6000))));
  if (/convoca/i.test(x.titulo) && !/corrig|correcci[oó]n|emplaza|relaci[oó]n de|aprobad|modific/i.test(x.titulo)) { const c = cierreDelTexto(t, x.fecha, 'Bolet[ií]n Oficial del Estado'); if (c) r.cierre = c; }
  return r;
}
export function leeBocm(x, html) {
  const t = limpio((html.match(/"text": "((?:[^"\\]|\\.)*)"/) || [])[1] || ''); if (!t) throw new Error('sin texto');
  if (!/^(Ofertas de empleo|Personal|Otros anuncios)/.test(x.titulo)) { const c = /convoca/i.test(x.titulo) ? cierreDelTexto(t, x.fecha, 'Comunidad de Madrid') : ''; return c ? { cierre: c } : {}; }
  const cab = t.slice(0, 1400), oferta = /Oferta empleo p[uú]blico/i.test(x.titulo);
  if (oferta) return { puesto: 'Oferta de empleo público' };
  if (/relaci[oó]n (definitiva|provisional)|listas? (definitiva|provisional|de)|admitid|desiert|nombramiento|nombrar|calificaci|tribunal|aprobados/i.test(cab) || !/bases|convoca/i.test(cab)) return { tramite: 1 };
  const c = cierreDelTexto(t, x.fecha, 'Comunidad de Madrid'), p = puestosDe(cab).slice(0, 1);
  return { ...resumePuestos(p), ...(c ? { cierre: c } : {}) };
}
async function carril(nombre, cola, url, lee, pausa, hasta) {
  let bien = 0, mal = 0, cierre = 0; const total = cola.length;
  while (cola.length && Date.now() < hasta && mal < 5) {
    const x = cola.shift();
    try { const r = await fetch(url(x), { headers: AGENTE, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('HTTP ' + r.status); const d = lee(x, await r.text()); Object.assign(x, d, { ficha: 1 }); bien++; if (d.cierre) cierre++; }
    catch (e) { mal++; if (mal === 1) console.log(`  ficha ${nombre} FALLA`, x.enlace, e.message); }
    await dormir(pausa);
  }
  if (total) console.log(`Fichas ${nombre}: ${bien} bien (${cierre} con fecha de cierre), ${mal} mal, ${cola.length} pendientes`);
}
export async function fichasOficiales(items, hasta) {
  const sin = (re) => items.filter((x) => !x.ficha && re.test(x.enlace)).sort((a, b) => b.fecha.localeCompare(a.fecha));
  await Promise.all([
    carril('BOE', sin(/boe\.es\/.*BOE-A-/).filter((x) => /convoca/i.test(x.titulo)).slice(0, 200), (x) => 'https://www.boe.es/diario_boe/xml.php?id=' + x.enlace.match(/BOE-A-[\d-]+/)[0], leeBoe, 500, hasta),
    carril('BOCM', sin(/bocm\.es\/bocm-\d/), (x) => x.enlace, leeBocm, 10000, hasta),
  ]);
}
