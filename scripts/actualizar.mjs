// Descarga las fuentes RSS desde GitHub Actions y deja en public/data/:
//   convocatorias.json  lo que lee la web (vía Worker)
//   estado.json         última comprobación de cada fuente
//   almacen.json        noticias de los últimos 7 días
// Búsquedas de Google News, boletines y datos oficiales, y el RSS propio de medios, ayuntamientos y universidades (directas.mjs).
// Norma "10 de cada 10": solo cuenta como fuente activa la que en su última comprobación dio al menos
// MINIMO convocatorias de los últimos 7 días, de medios fiables (y, si es de una zona, que hablen de esa zona).
// Las demás pasan a reserva y se vuelven a probar solas; si dan noticias, entran.
import { LECTORES, PASOS, SECCIONES, PAUSA, SIGUE } from './oficiales.mjs';
import { fichasOficiales } from './fichas.mjs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { candidatas } from './candidatas.mjs';
import { territorios, pruebaZona, sinTildes, porMedio } from './zonas.mjs';
import { descubre, directas, conTope, AGENTE, clave as claveCanal } from './directas.mjs';
import { generaPaginas } from './paginas.mjs';
import { detalles, titular } from './detalles.mjs';
import { esConvocatoria, esOficial, oficialVale, hostDe, hostFuera, fiable, nombreFuente, limpiaTitulo, esSeccion, sinRepetidas } from './filtros.mjs';

const DIR = new URL('../public/data/', import.meta.url);
const MIN = 6e4, H = 60 * MIN, DIAS = 7, MINIMO = 3, inicio = Date.now(), desde = inicio - DIAS * 24 * H;
const LIMITE = Number(process.env.MINUTOS || 20) * MIN;
const leer = async (f, d) => { try { return JSON.parse(await readFile(new URL(f, DIR))); } catch { return d; } };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

const decode = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');
const limpia = (s = '') => decode(decode(s)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (b, t) => (b.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'i')) || [])[1] || '';
const REGLAS = [
  ['empleo-publico', /ofertas? (p[uú]blicas? )?de empleo( p[uú]blico)?\b(?=.*(p[uú]blic|ayuntamiento|diputaci|universidad|\b20\d\d))(?!.*(oposici|pruebas selectivas))|^bolsas? de (empleo|trabajo)/i],
  ['oposiciones', /oposici[oó]n(es)?\b|\b(dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|doce|quince|veinte) (nuevas )?plazas (?!de (campamento|guarder))|\buna plaza (fija )?de\b|concurso-oposici|pruebas selectivas|proceso selectivo|\d+ (nuevas )?plazas|\boposici[oó]?ns\b|proc[eé]s selectiu|\d+ (places|prazas)|oposizio/i], ['becas', /\bbecas?\b|ayudas? al estudio|\bbeques\b|\bbekak?\b|bolsas de (estudo|idiomas|comedor)/i],
  ['subvenciones', /subvenci|diru-?laguntza/i], ['ayudas', /\bayudas?\b|\bbonos?\b|cheque|\bajuts\b|\baxudas?\b|laguntza/i],
  ['empleo-publico', /empleo p[uú]blico|bolsas? de (empleo|trabajo)|funcionari|personal laboral|bors(a|es) de (treball|feina)|ocupaci[oó] p[uú]blica|emprego p[uú]blico|bolsa de emprego|lan[- ]?poltsa|enplegu publiko/i], ['empleo', /\bempleos?\b|contrataci|\bprácticas\b|vacantes?|puestos? de trabajo|\bemprego\b|llocs de treball|ofertes? de (feina|treball)|postos de traballo|lanpostu|eskaintza/i]];
// En los boletines manda el enlace: muchas resoluciones distintas empiezan con el mismo texto
const clave = (t, enlace) => esOficial(enlace) ? enlace.replace(/^https?:/, '') : sinTildes(t.toLowerCase()).replace(/[^a-z0-9]/g, '').slice(0, 110);
const vale = (t, enlace) => esOficial(enlace) ? oficialVale(t) : esConvocatoria(t) && !esSeccion(t, enlace);

const estado = await leer('estado.json', {}); // id -> [hora, noticias, desde cuándo no da ninguna]
const almacen = new Map();
for (const x of await leer('almacen.json', [])) {
  const fuente = nombreFuente(x.fuente), titulo = limpiaTitulo(x.titulo, x.fuente);
  if (!(Date.parse(x.fecha) >= desde) || /(^|\.)msn\.com$/.test(hostDe(x.enlace)) || !fiable(fuente, x.host || hostDe(x.enlace), titulo + ' ' + x.resumen) || !vale(titulo, x.enlace)) continue;
  const categoria = (REGLAS.find(([, r]) => r.test(titulo)) || [x.categoria])[0];
  almacen.set(clave(titulo, x.enlace), { ...x, titulo, categoria, fuente, zonas: [...new Set([...(x.zonas || []), ...territorios(titulo + ' ' + x.resumen)])] });
}
const antes = almacen.size;
const errores = {};

// RSS normal, Atom y el BOJA (una entrada por boletín con la lista de resoluciones dentro)
function entradas(xml) {
  const de = (b, enlace, fecha) => ({ titulo: limpia(tag(b, 'title')), enlace: limpia(enlace), fecha: Date.parse(limpia(fecha)), resumen: limpia(tag(b, 'description') || tag(b, 'summary')), fuente: limpia(tag(b, 'source')), origen: (b.match(/<source[^>]*url="([^"]+)"/i) || [])[1] });
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi);
  if (items) return items.map((b) => ({ ...de(b, tag(b, 'link'), tag(b, 'pubDate') || tag(b, 'dc:date') || tag(b, 'modDate')), etiquetas: limpia(tag(b, 'categorias')) }));
  return (xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || []).flatMap((b) => {
    const fecha = tag(b, 'published') || tag(b, 'updated'), dentro = [...b.matchAll(/<li>\s*<a href="([^"]+\/boja\/[^"]+\.html)">([\s\S]*?)<\/a>/gi)];
    if (dentro.length) return dentro.map(([, u, t]) => ({ titulo: limpia(t), enlace: u.replace(/^http:/, 'https:'), fecha: Date.parse(fecha), resumen: '', fuente: '' }));
    return [de(b, (b.match(/<link[^>]*href="([^"]+)"/i) || [])[1] || '', fecha)];
  });
}

// Base de Datos Nacional de Subvenciones (JSON): el órgano que convoca sirve para saber el territorio
const MENUDAS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'i', 'e', 'en', 'da', 'do', 'para', 'por']);
const nombrePropio = (s) => s.toLowerCase().replace(/[\p{L}]+/gu, (w, i) => i && MENUDAS.has(w) ? w : w[0].toUpperCase() + w.slice(1));
function entradasBdns(texto) {
  return (JSON.parse(texto).content || []).map((c) => ({ titulo: limpia(c.descripcion), enlace: `https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/${c.numeroConvocatoria}`, fecha: Date.parse(c.fechaRecepcion), resumen: 'Convoca: ' + [...new Set([c.nivel3, c.nivel1 === 'ESTADO' ? '' : c.nivel2].filter(Boolean).map(nombrePropio))].join(' · '), fuente: '' }));
}

// Datos abiertos de la Junta de Castilla y León (JSON): ofertas del ECYL y convocatorias de empleo público
const frase = (s) => s === s.toUpperCase() ? s[0] + s.slice(1).toLowerCase() : s;
function entradasJcyl(texto) {
  return JSON.parse(texto).filter((c) => c.provincia !== 'Otra').map((c) => { // «Otra» son ofertas en el extranjero
    if (!c.fechabocyl) {
      const titulo = frase(limpia(c.titulo)).replace(/, en general$/i, ''), sitio = [c.localidad_asset0?.replace(/^(.+) \((El|La|Los|Las)\)$/, '$2 $1'), c.provincia].filter((z, i, a) => z && a.indexOf(z) === i && !titulo.includes(z)).join(', ');
      return { titulo: `Oferta de empleo: ${titulo}${sitio ? ` (${sitio})` : ''}`, enlace: c.enlace_al_contenido || '', fecha: Date.parse(c.fecha_publicacion), resumen: `Provincia: ${c.provincia || 'Castilla y León'}`, fuente: '' };
    }
    const plazas = Number(c.numero_de_plazas) || 0, titulo = limpia(c.titulo);
    return { titulo: /^(convocatoria|bolsa)/i.test(titulo) ? titulo : `${c.tipo === 'Convocatoria' ? 'Convocatoria de empleo público' : 'Bolsa de empleo'}: ${titulo}`, enlace: c.enlace_al_contenido || '', fecha: Date.parse(c.fechabocyl), resumen: `Convoca: ${limpia(c.organismo_gestor || 'Junta de Castilla y León')}`, fuente: '', ...(plazas ? { plazas } : {}), ...(c.fecha_de_finalizacion ? { cierre: c.fecha_de_finalizacion.slice(0, 10) } : {}) };
  });
}
// Titulares que el organismo publica sin decir qué son: se aclara, y se quita lo que no es para apuntarse
function aclara(f, b) {
  if (f.id === 'cantabria-bolsas') return /Bolsas abiertas|Concursos abiertos/i.test(b.etiquetas) ? { ...b, titulo: frase(b.titulo).replace(/^Bolsa (de empleo )?(abierta y permanente )?/i, 'Bolsa de empleo abierta: ') } : null;
  if (f.id.startsWith('boccan') && b.titulo.length > 150 && !/[.)]$/.test(b.titulo)) return { ...b, titulo: b.titulo.replace(/\s+\S*$/, '') + '…' };
  return b;
}

async function baja(f, url) {
  const json = /^(bdns|jcyl)/.test(f.id), propio = LECTORES[f.lector];
  const r = await fetch(url, { headers: { 'user-agent': f.directa ? AGENTE : 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36', 'accept-language': 'es-ES,es', ...(json ? { accept: 'application/json' } : f.lector === 'boe' ? { accept: 'application/xml' } : {}) }, signal: AbortSignal.timeout(propio ? 60000 : 20000) });
  if (r.status === 404 && /^(boe|saga|gipuzkoa)$/.test(f.lector)) { await r.body?.cancel(); return ''; } // festivos: ese día no hay boletín
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const buf = await r.arrayBuffer();
  const juego = ((r.headers.get('content-type') || '').match(/charset=["']?([\w-]+)/i) || new TextDecoder('latin1').decode(buf.slice(0, 200)).match(/encoding=["']([\w-]+)/i) || [])[1] || 'utf-8';
  let xml = new TextDecoder(juego).decode(buf); if (xml.includes('\ufffd') && !propio) xml = new TextDecoder('windows-1252').decode(buf);
  if (!json && !propio && !/<(rss|feed|rdf:RDF)[\s>]/i.test(xml)) throw new Error('no es RSS');
  return xml;
}
// Boletines que se leen en varios pasos: portada -> sumarios -> secciones, con la pausa que pide cada web
async function leePasos(f, xml, url) {
  const leer = LECTORES[f.lector], sigue = PASOS[f.lector], pausa = PAUSA[f.lector] || 1000; if (!sigue) return leer(xml, url);
  const r = SIGUE.has(f.lector) ? leer(xml, url) : [];
  for (const u of sigue(xml, !hora(f), url)) {
    await dormir(pausa); const t = await baja(f, u), dentro = SECCIONES[f.lector]?.(t);
    if (dentro) for (const v of dentro) { await dormir(pausa); r.push(...leer(await baja(f, v), v)); } else r.push(...leer(t, u));
  }
  return r;
}
async function probar(f) {
  const propio = LECTORES[f.lector], jcyl = f.id.startsWith('jcyl'), bdns = !propio && f.id.startsWith('bdns');
  const url = f.url || `https://news.google.com/rss/search?q=${encodeURIComponent(f.q + ' when:7d')}&hl=es&gl=ES&ceid=ES:es`;
  const xml = await baja(f, url); if (!xml) return 0;
  const enZona = f.oficial || f.directa ? null : pruebaZona(f.nombre); let n = 0;
  const lista = (propio ? await leePasos(f, xml, url) : bdns ? entradasBdns(xml) : jcyl ? entradasJcyl(xml) : entradas(xml)).map((b) => f.oficial ? aclara(f, b) : b).filter(Boolean);
  if (f.oficial && !hora(f)) console.log('  nueva', f.id, lista.length, 'entradas;', lista.slice(0, 2).map((b) => `${b.titulo} | ${b.enlace} | ${b.fecha}`).join(' // '));
  for (const b of lista) {
    const { fecha } = b, enlace = f.oficial || f.directa ? b.enlace.replace(/^http:/, 'https:') : b.enlace;
    if (!b.titulo || !/^https?:/.test(enlace) || !(fecha >= desde) || fecha > Date.now() + 24 * H) continue;
    const host = hostDe(f.directa ? enlace : b.origen || enlace); if (f.directa && (!host.endsWith(f.sitio) || (/^https?:\/\/[^/]+\/?$/).test(enlace))) continue; if (!host || hostFuera(host)) continue;
    const autor = f.directa ? f.nombre : b.fuente || (f.oficial ? f.nombre : host), fuente = nombreFuente(autor), titulo = limpiaTitulo(f.id === 'borm' ? b.titulo.replace(/^\d+ /, '').replace(/ \(\d+ p[aá]gina.*$/, '') : b.titulo, autor), resumen = f.oficial ? b.resumen : '', txt = titulo + ' ' + resumen;
    if ((!f.oficial && !fiable(fuente, host, txt)) || !vale(titulo, enlace)) continue;
    const cat = (REGLAS.find(([, x]) => x.test(titulo)) || REGLAS.find(([, x]) => x.test(resumen)) || [f.cat])[0];
    if (cat === 'auto') continue;
    const acierta = !enZona || enZona(txt); if (acierta) n++;
    const k = clave(titulo, enlace), ya = almacen.get(k), zonas = [...new Set([...territorios(txt), ...(f.zonas || []), ...(b.zonas || [])])];
    if (ya && (propio || (zonas.length && !ya.zonas?.length))) ya.zonas = zonas;
    if (ya && f.lector === 'saga') ya.titulo = titulo;
    if (ya) { if (!f.oficial) ya.host = host; if (bdns) delete ya.porver; if (f.directa && /news\.google\.com/.test(ya.enlace)) ya.enlace = enlace; continue; } // mejor el enlace directo que el de Google
    almacen.set(k, { titulo, enlace, fecha: new Date(Math.min(fecha, Date.now())).toISOString(), resumen: sinTildes(resumen).startsWith(sinTildes(titulo).slice(0, 40)) ? '' : resumen.slice(0, 200), categoria: cat, fuente, zonas, ...(b.plazas ? { plazas: b.plazas } : {}), ...(b.cierre ? { cierre: b.cierre } : {}), ...(b.porver ? { porver: 1 } : {}), ...(f.oficial ? {} : { host }) });
  }
  return n;
}

// Los boletines oficiales a veces cortan la conexión: se reintentan antes de darlos por fallidos
async function conReintentos(f) {
  for (let i = 0; ; i++) try { return await probar(f); } catch (e) { if (!f.oficial || i === 3 || /HTTP 404/.test(e.message)) throw e; await dormir(4000 * (i + 1)); }
}

const noticias = (f) => (estado[f.id] || [0, 0])[1], hora = (f) => (estado[f.id] || [0])[0], activa = (f) => noticias(f) >= MINIMO;

// Cada fuente se juzga sola en cada consulta. Si pasa 7 días seguidos vacía queda descartada y no se vuelve a consultar.
// Como cada consulta ya mira los 7 días anteriores, son dos semanas sin una sola noticia; un fallo de red suelto no la descarta.
// Los boletines oficiales no se descartan nunca: hay secciones que pasan semanas sin publicar.
const SILENCIO = 7 * 24 * H, vacia = (e) => e && !e[1] ? e[2] || e[0] : 0;
const descartada = (f) => { const e = estado[f.id]; return (!f.oficial || f.portal) && !!vacia(e) && e[0] - vacia(e) >= SILENCIO; };
const apunta = (f, n, hora = Date.now()) => { estado[f.id] = n ? [hora, n] : [hora, 0, vacia(estado[f.id]) || hora]; };

// Si una web oficial no responde ni con reintentos, sus demás canales se dejan para la siguiente vuelta y no frenan al resto
const caidas = new Set(), sitio = (f) => hostDe(f.url || '');
async function carril(nombre, cola, hilos, pausa) {
  let i = 0, ok = 0, mal = 0, seguidos = 0, espera = pausa;
  await Promise.all(Array.from({ length: hilos }, async () => {
    while (i < cola.length && Date.now() - inicio < LIMITE && seguidos < 12) {
      const f = cola[i++]; if (f.oficial && caidas.has(sitio(f))) { console.log('  oficial', f.id, 'se salta, no responde', sitio(f)); continue; }
      try { const n = await conReintentos(f); apunta(f, n); ok++; if (f.oficial) console.log('  oficial', f.id, n); seguidos = 0; espera = Math.max(pausa, espera * 0.8); }
      catch (e) { mal++; seguidos++; const m = nombre + ' ' + (e.name === 'TimeoutError' ? 'sin respuesta' : e.message); if (f.oficial && /fetch failed/.test(e.message)) caidas.add(sitio(f)); if (f.oficial) console.log('  oficial', f.id, 'FALLA', e.message, e.cause?.code || e.cause?.message || ''); errores[m] = (errores[m] || 0) + 1; espera = Math.min(60000, Math.max(2000, espera * 2)); }
      await dormir(espera);
    }
  }));
  console.log(`${nombre}: ${ok} bien, ${mal} mal, ${cola.length - i} sin tiempo, ${Math.round((Date.now() - inicio) / 1000)} s`);
}

// Google admite un ritmo limitado, así que el tiempo se reparte: dos búsquedas activas que toca refrescar
// (cada 3 h las que más dan, cada 7 h las medianas, cada 13 h las que dan pocas; las que dan una o dos noticias, cada 2 días, y las vacías cada vez menos;
// con 2 descargas por hora caben unas 800 búsquedas) y una de prueba (nunca probadas primero,
// empezando por las tandas más prometedoras; luego las de reserva).
function turnos(lista) {
  const cada = (f) => activa(f) ? (noticias(f) >= 20 ? 3 : noticias(f) >= 8 ? 7 : 13) * H : noticias(f) > 0 ? 48 * H : vacia(estado[f.id]) && hora(f) - vacia(estado[f.id]) >= 72 * H ? 168 * H : 84 * H;
  const retraso = (f) => (inicio - hora(f)) / cada(f), toca = lista.filter((f) => !descartada(f) && retraso(f) > 1);
  const vivas = toca.filter(activa).sort((a, b) => retraso(b) - retraso(a)), prueba = [...toca.filter((f) => !hora(f) && f.primero), ...toca.filter((f) => !hora(f) && !f.primero), ...toca.filter((f) => hora(f) && !activa(f)).sort((a, b) => (noticias(b) > 0) - (noticias(a) > 0) || retraso(b) - retraso(a))];
  const cola = []; for (let i = 0; i < Math.max(vivas.length, prueba.length); i++) cola.push(...vivas.slice(2 * i, 2 * i + 2), ...prueba.slice(i, i + 1)); // dos activas por cada prueba
  return cola;
}

// RSS propios: cada web es distinta, así que se piden muchas a la vez sin cargar a ninguna (nunca dos canales de la misma web a la vez)
const guardado = await leer('directas.json', {}), publicadas = [...almacen.values()];
async function carrilDirecto() {
  const cada = (f) => (activa(f) ? 1 : noticias(f) > 0 ? 3 : 24) * H, porWeb = new Map(); let ok = 0, mal = 0; const porque = {};
  const lista = directas(guardado, publicadas);
  for (const f of lista) if (!descartada(f) && inicio - hora(f) > cada(f)) porWeb.set(f.sitio, [...(porWeb.get(f.sitio) || []), f]);
  const cola = [...porWeb.values()].sort((a, b) => Math.min(...a.map(hora)) - Math.min(...b.map(hora)));
  await Promise.all(Array.from({ length: 16 }, async () => {
    while (cola.length && Date.now() - inicio < LIMITE) for (const f of cola.shift()) {
      if (Date.now() - inicio > LIMITE) break;
      try { apunta(f, await conTope(probar(f), 30000)); ok++; } catch (e) {
        // Un fallo suelto no la borra; varios seguidos, sí. La que nunca dio nada se reintenta a las 6 h y, si sigue igual dos días, una vez al día
        const antes = noticias(f) >> 1, v = vacia(estado[f.id]); apunta(f, antes, antes || (v && Date.now() - v > 48 * H) ? Date.now() : Date.now() - 18 * H); mal++;
        const m = e.name === 'TimeoutError' ? 'sin respuesta' : e.message; porque[m] = (porque[m] || 0) + 1; if (/sin respuesta|fetch failed|HTTP (403|429|5)/.test(m)) break; // la web entera no responde: sus demás canales, otro día
      }
      await dormir(800);
    }
  }));
  console.log(`RSS propios: ${ok} bien, ${mal} mal, ${cola.length} webs sin tiempo, ${lista.length} canales, ${Math.round((Date.now() - inicio) / 1000)} s`, porque);
}
// Fechas de solicitud y presupuesto de cada ficha de la Base Nacional de Subvenciones (una sola vez por ficha)
const euros = (n) => n >= 1e6 ? (n / 1e6).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' M€' : n.toLocaleString('es-ES', { maximumFractionDigits: 0, useGrouping: 'always' }) + ' €';
async function fichasBdns() {
  const cola = [...almacen.values()].filter((x) => /\/bdnstrans\/GE\//.test(x.enlace) && !x.ficha).sort((a, b) => (b.porver || 0) - (a.porver || 0)).slice(0, 400), tope = Math.min(inicio + LIMITE, Date.now() + 6 * MIN);
  let bien = 0, mal = 0, conCierre = 0;
  await Promise.all([0, 1].map(async () => {
    while (cola.length && Date.now() < tope && mal < 8) {
      const x = cola.shift();
      try {
        const r = await fetch('https://www.infosubvenciones.es/bdnstrans/api/convocatorias?vpd=GE&numConv=' + x.enlace.split('/').pop(), { headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36' }, signal: AbortSignal.timeout(20000) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const d = await r.json(), fin = String(d.fechaFinSolicitud || '').slice(0, 10), total = Number(d.presupuestoTotal);
        if (/^\d{4}-\d\d-\d\d$/.test(fin)) { x.cierre = fin; conCierre++; }
        if (total > 0) x.importe = euros(total);
        // Las que ya tienen beneficiario elegido no se publican
        if (x.porver) { delete x.porver; if (/instrumental/i.test(d.tipoConvocatoria || '') || (/concesi[oó]n directa/i.test(d.tipoConvocatoria || '') && !fin)) x.fuera = 1; }
        if (/^\d{4}-\d\d-\d\d$/.test(fin) && fin < new Date().toISOString().slice(0, 10)) x.tramite = 1; // el plazo ya había terminado al publicarse
        x.ficha = 1; bien++;
      } catch (e) { mal++; if (mal === 1) console.log('  ficha BDNS FALLA', e.message); }
      await dormir(400);
    }
  }));
  console.log(`Fichas BDNS: ${bien} bien (${conCierre} con fecha de cierre), ${mal} mal, ${cola.length} pendientes`);
}
// Los boletines van primero y solos: si coinciden con cientos de webs a la vez, la red del ejecutor se satura y fallan
const oficiales = carril('Oficiales', candidatas.oficiales.filter((f) => !descartada(f) && inicio - hora(f) > (f.cada ? f.cada * H - 10 * MIN : /^bdns-[1-9]/.test(f.id) ? 3 * H : 10 * MIN)), 3, 500);
const fichas = oficiales.then(() => Promise.all([fichasBdns(), fichasOficiales([...almacen.values()], inicio + LIMITE)])).catch((e) => console.log('Fichas:', e.message));
await Promise.all([fichas, conTope(oficiales.then(carrilDirecto).then(() => descubre(guardado, publicadas, inicio + LIMITE, (u) => noticias({ id: claveCanal(u) }) > 0)), LIMITE + 60000).catch((e) => console.log('RSS propios:', e.message)), carril('Google', turnos(candidatas.google), 1, 1200)]);


const todas = [...candidatas.oficiales, ...directas(guardado, publicadas), ...candidatas.google], ids = new Set(todas.map((f) => f.id));
for (const id of Object.keys(estado)) if (!ids.has(id)) delete estado[id];
const probadas = todas.filter((f) => estado[f.id]).length, activas = todas.filter(activa).length, descartadas = todas.filter(descartada).length;
const guarda = [...almacen.values()], items = sinRepetidas(guarda.filter((x) => !x.fuera && !x.porver)).sort((a, b) => b.fecha.localeCompare(a.fecha));
await mkdir(DIR, { recursive: true });
const deCasa = porMedio(items), conZona = (x, d) => ({ zonas: d.noticia ? x.zonas : deCasa(x), ...d });
const salida = { actualizado: new Date().toISOString(), dias: DIAS, total: items.length, fuentes: activas, fuentesOk: activas, reserva: probadas - activas - descartadas, descartadas, sinProbar: todas.length - probadas, errores, feeds: [], items: items.map(({ host, ficha, puesto, tramite, ...x }) => ({ ...x, titulo: titular({ ...x, puesto }), ...conZona({ ...x, host }, detalles({ ...x, tramite })) })) };
await writeFile(new URL('convocatorias.json', DIR), JSON.stringify(salida));
await writeFile(new URL('estado.json', DIR), JSON.stringify(estado));
await writeFile(new URL('directas.json', DIR), JSON.stringify(guardado));
await writeFile(new URL('almacen.json', DIR), JSON.stringify([...items, ...guarda.filter((x) => x.fuera || x.porver)]));
await generaPaginas(DIR, salida.items, { actualizado: salida.actualizado, activas, reserva: salida.reserva, historial: await leer('historial.json', {}) });
console.log({ candidatas: todas.length, probadas, activas, descartadas, antes, noticias: items.length, errores });
if (!items.length) process.exit(1); // no publicar una web vacía
