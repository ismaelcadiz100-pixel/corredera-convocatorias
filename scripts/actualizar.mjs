// Descarga las fuentes RSS desde GitHub Actions y deja en public/data/:
//   convocatorias.json  lo que lee la web (vía Worker)
//   estado.json         última comprobación de cada fuente
//   almacen.json        noticias de los últimos 7 días
// Norma "10 de cada 10": solo cuenta como fuente activa la que en su última comprobación dio al menos
// una convocatoria (y, si es de una zona, que hable de esa zona). Las vacías pasan a reserva y se
// vuelven a probar poco a poco; si dan noticias, entran solas.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { candidatas } from './candidatas.mjs';
import { territorios, pruebaZona, pruebaPueblo, zonasDe, sinTildes } from './zonas.mjs';

const DIR = new URL('../public/data/', import.meta.url);
const MIN = 6e4, H = 60 * MIN, DIAS = 7, inicio = Date.now(), desde = inicio - DIAS * 24 * H;
const LIMITE = Number(process.env.MINUTOS || 20) * MIN;
const leer = async (f, d) => { try { return JSON.parse(await readFile(new URL(f, DIR))); } catch { return d; } };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

const decode = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');
const limpia = (s = '') => decode(decode(s)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (b, t) => (b.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'i')) || [])[1] || '';
const REGLAS = [
  ['oposiciones', /oposici[oó]n(es)?\b|concurso-oposici|pruebas selectivas|proceso selectivo|\d+ (nuevas )?plazas/i], ['becas', /\bbecas?\b|ayudas? al estudio/i],
  ['subvenciones', /subvenci/i], ['ayudas', /\bayudas?\b|\bbonos?\b|cheque/i],
  ['empleo-publico', /empleo p[uú]blico|bolsa de (empleo|trabajo)|funcionari|personal laboral/i], ['empleo', /\bempleos?\b|contrataci|\bprácticas\b|vacantes?|puestos? de trabajo/i]];
const RELEVANTE = /convocatoria|convoca\b|convocan|\bayudas?\b|\bbecas?\b|subvenci|oposici[oó]n(es)?\b|empleo|\bplazas?\b (de|para|en)|\d+ (nuevas )?plazas|bolsa de (empleo|trabajo)|\bbono\b|cheque|proceso selectivo|vacantes?|puestos? de trabajo/i;
const RUIDO = /plazas? de (abastos|toros|garaje|aparcamiento)|plazas hoteleras|hor[oó]scopo|loter[ií]a|quiniela|f[uú]tbol|baloncesto|\bliga\b|\bgol(es)?\b|fichaje|asesin|apuñal|detenid[oa]s?\b|tiroteo|\bibex\b|previsi[oó]n meteorol|l[ií]der de la oposici[oó]n|oposici[oó]n (critica|acusa|exige|pide|venezolana)/i;
const FUERA_TXT = /M[eé]xico|mexican[oa]|\bPer[uú]\b|peruan[oa]|Colombia|Argentin|\bChile\b|chilen[oa]|Ecuador|Bolivia|Guatemala|Honduras|Venezuela|venezolan|El Salvador|Nicaragua|Costa Rica|Panam[aá]|Paragua|Urugua|Rep[uú]blica Dominicana|Puerto Rico|Pronabec|Beca 18|Benito Ju[aá]rez|Rita Cetina|\bANSES\b|Minedu|ICETEX|Bienestar 202|\bpesos\b|\bsoles\b|\bUGEL\b|Milei|Sheinbaum|\bKast\b|Bogot[aá]|Agencia Andina|Infobae|Edomex|Senacyt/i;
const POLITICA = /\boposici[oó]n\b/i, EXAMEN = /plaza|convoca|examen|aspirant|temario|concurso|oposiciones|libre|prueba|admitid|bases|cuerpo/i;
// "Plazas" que no son de empleo: aparcamientos, albergues... y noticias de partidos
const OTRAS_PLAZAS = /(aparcamientos?|p[aá]rking|estacionamiento|centro de d[ií]a|sin hogar|albergue|camas)\b.*\bplazas\b|\bplazas\b.*\b(aparcamientos?|p[aá]rking|estacionamiento|centro de d[ií]a|sin hogar|albergue|hoteler)|grupos? parlamentarios?/i, SI_EMPLEO = /oposici[oó]n(es)?\b|convoca|admitid|\bbases\b|gerocultor|auxiliar|vigilante|personal|empleo p[uú]blico/i;
// "La plaza de San Julián" es un sitio, no un puesto; las subvenciones electorales tampoco son convocatorias
const SITIO = /\b[Pp]laza (de |del )?(la |las |los |el )?(?!Polic|T[eé]cnic|Auxiliar|Administrativ|Bomber|Arquitect|Ingenier|Trabajador|Agente|Oficial|Profesor|M[eé]dic|Conserje|Pe[oó]n)[A-ZÁÉÍÓÚ][\wáéíóúñ]*/g;
const fuera = (t) => (/\b[Pp]laza\b/.test(t) && !SI_EMPLEO.test(t) && !RELEVANTE.test(t.replace(SITIO, ' '))) || /subvenci\S+ electoral/i.test(t) || (OTRAS_PLAZAS.test(t) && !SI_EMPLEO.test(t)) || RUIDO.test(t) || FUERA_TXT.test(t) || (POLITICA.test(t) && !EXAMEN.test(t)) || t.includes('\ufffd');
const FUERA = /\.(mx|ar|pe|cl|co|ec|gt|uy|py|bo|ve|cr|pa|do|hn|sv|ni|cu|br|us|pr)$/i;

function real(enlace) { // Bing envuelve el enlace: sacamos el original
  try { const u = new URL(enlace); if (u.hostname.endsWith('bing.com') && u.searchParams.get('url')) return u.searchParams.get('url'); } catch {}
  return enlace;
}
const clave = (t) => sinTildes(t.replace(/\s[-|–]\s[^-|–]{2,40}$/, '').toLowerCase()).replace(/[^a-z0-9]/g, '').slice(0, 70);

const estado = await leer('estado.json', {}); // id -> [hora, noticias]
const almacen = new Map((await leer('almacen.json', [])).filter((x) => Date.parse(x.fecha) >= desde && !fuera(x.titulo) && !FUERA_TXT.test(x.fuente)).map((x) => [clave(x.titulo), { ...x, zonas: [...new Set([...(x.zonas || []), ...territorios(x.titulo + ' ' + x.resumen)])] }]));
const antes = almacen.size;
const errores = {};

async function probar(f) {
  const url = f.url || (f.motor === 'google'
    ? `https://news.google.com/rss/search?q=${encodeURIComponent(f.q + ' when:7d')}&hl=es&gl=ES&ceid=ES:es`
    : `https://www.bing.com/news/search?q=${encodeURIComponent(f.q)}&format=rss&setlang=es-ES&cc=ES${f.extra || ''}`);
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36', 'accept-language': 'es-ES,es' }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const buf = await r.arrayBuffer();
  const juego = ((r.headers.get('content-type') || '').match(/charset=["']?([\w-]+)/i) || new TextDecoder('latin1').decode(buf.slice(0, 200)).match(/encoding=["']([\w-]+)/i) || [])[1] || 'utf-8';
  let xml = new TextDecoder(juego).decode(buf); if (xml.includes('\ufffd')) xml = new TextDecoder('windows-1252').decode(buf);
  if (!/<(rss|feed|rdf:RDF)[\s>]/i.test(xml)) throw new Error('no es RSS');
  const enZona = f.pueblo ? pruebaPueblo(f.pueblo, f.prov) : pruebaZona(f.nombre); let n = 0;
  for (const b of xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || []) {
    const fecha = Date.parse(limpia(tag(b, 'pubDate'))), titulo = limpia(tag(b, 'title')), enlace = real(limpia(tag(b, 'link')));
    if (!titulo || !/^https?:/.test(enlace) || !(fecha >= desde) || fecha > Date.now() + 24 * H) continue;
    const resumen = limpia(tag(b, 'description')), txt = titulo + ' ' + resumen;
    let host = ''; try { host = new URL((b.match(/<source[^>]*url="([^"]+)"/i) || [])[1] || enlace).hostname; } catch { continue; }
    if (fuera(titulo) || FUERA.test(host) || !RELEVANTE.test(f.oficial ? txt : titulo)) continue;
    const cat = (REGLAS.find(([, x]) => x.test(titulo)) || REGLAS.find(([, x]) => x.test(resumen)) || [f.cat])[0];
    if (cat === 'auto') continue;
    const acierta = !enZona || enZona(txt); if (acierta) n++;
    const k = clave(titulo), ya = almacen.get(k), zonas = [...new Set([...territorios(txt), ...(f.pueblo && acierta ? zonasDe(f.prov) : [])])];
    if (ya && zonas.length && !ya.zonas?.length) ya.zonas = zonas;
    if (ya && !(/msn\.com|news\.google/.test(ya.enlace) && !/msn\.com|news\.google/.test(enlace))) continue;
    const fuente = limpia(tag(b, 'News:Source') || tag(b, 'source')) || (f.oficial ? f.nombre : host.replace(/^www\./, ''));
    almacen.set(k, { titulo, enlace, fecha: new Date(fecha).toISOString(), resumen: sinTildes(resumen).startsWith(sinTildes(titulo).slice(0, 40)) ? '' : resumen.slice(0, 200), categoria: cat, fuente, zonas });
  }
  return n;
}

async function carril(nombre, lista, hilos, pausa, repetir) {
  const activa = (f) => (estado[f.id] || [0, 0])[1] > 0, hora = (f) => (estado[f.id] || [0])[0];
  // primero las activas; luego las de reserva, empezando por las que llevan más tiempo sin probarse
  const cola = [...lista.filter((f) => activa(f) && inicio - hora(f) > repetir), ...lista.filter((f) => !activa(f) && inicio - hora(f) > 20 * H).sort((a, b) => hora(a) - hora(b))];
  let i = 0, ok = 0, mal = 0, seguidos = 0, espera = pausa;
  await Promise.all(Array.from({ length: hilos }, async () => {
    while (i < cola.length && Date.now() - inicio < LIMITE && seguidos < 60) {
      const f = cola[i++];
      try { estado[f.id] = [Date.now(), await probar(f)]; ok++; seguidos = 0; espera = Math.max(pausa, espera * 0.8); }
      catch (e) { mal++; seguidos++; const m = nombre + ' ' + (e.name === 'TimeoutError' ? 'sin respuesta' : e.message); errores[m] = (errores[m] || 0) + 1; espera = Math.min(15000, Math.max(500, espera * 1.5)); }
      await dormir(espera);
    }
  }));
  console.log(`${nombre}: ${ok} bien, ${mal} mal, ${cola.length - i} sin tiempo, ${Math.round((Date.now() - inicio) / 1000)} s`);
}

await Promise.all([
  carril('Oficiales', candidatas.oficiales, 3, 0, 0),
  carril('Bing', candidatas.bing, Number(process.env.HILOS || 12), 50, 30 * MIN),
  carril('Google', candidatas.google, 1, 1200, 3 * H),
]);

const todas = [...candidatas.oficiales, ...candidatas.bing, ...candidatas.google], ids = new Set(todas.map((f) => f.id));
for (const id of Object.keys(estado)) if (!ids.has(id)) delete estado[id];
const probadas = todas.filter((f) => estado[f.id]).length, activas = todas.filter((f) => (estado[f.id] || [0, 0])[1] > 0).length;
const items = [...almacen.values()].sort((a, b) => b.fecha.localeCompare(a.fecha));
await mkdir(DIR, { recursive: true });
const salida = { actualizado: new Date().toISOString(), dias: DIAS, total: items.length, fuentes: activas, fuentesOk: activas, reserva: probadas - activas, sinProbar: todas.length - probadas, errores, feeds: [], items };
await writeFile(new URL('convocatorias.json', DIR), JSON.stringify(salida));
await writeFile(new URL('estado.json', DIR), JSON.stringify(estado));
await writeFile(new URL('almacen.json', DIR), JSON.stringify(items));
console.log({ candidatas: todas.length, probadas, activas, antes, noticias: items.length, errores });
if (!items.length) process.exit(1); // no publicar una web vacía
