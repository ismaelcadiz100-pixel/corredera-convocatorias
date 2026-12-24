// Worker de Cloudflare: descarga los feeds RSS por partes (cron cada 2 min), guarda el JSON en KV y lo sirve con CORS.
// La web muestra desde hace 7 días hasta lo más reciente.
const DIAS = 7;
const FEEDS_POR_DEFECTO = [];

const decode = (s) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');
const limpia = (s = '') => decode(decode(s)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (b, t) => { const m = b.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'i')); return m ? m[1] : ''; };

async function texto(r) {
  const buf = await r.arrayBuffer();
  let cs = ((r.headers.get('content-type') || '').match(/charset=([\w-]+)/i) || [])[1];
  if (!cs) cs = (new TextDecoder('latin1').decode(buf.slice(0, 200)).match(/encoding=["']([\w-]+)/i) || [])[1] || 'utf-8';
  try { return new TextDecoder(cs).decode(buf); } catch { return new TextDecoder('utf-8').decode(buf); }
}

function parse(xml) {
  const bloques = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || [];
  return bloques.map((b) => {
    let link = limpia(tag(b, 'link'));
    if (!link) { const m = b.match(/<link[^>]*href="([^"]+)"/i); link = m ? decode(m[1]) : ''; }
    const fecha = new Date(limpia(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date'))).getTime();
    return {
      titulo: limpia(tag(b, 'title')),
      enlace: link,
      fecha,
      resumen: limpia(tag(b, 'description') || tag(b, 'summary') || tag(b, 'content')).slice(0, 280),
      fuenteItem: limpia(tag(b, 'source')),
    };
  }).filter((x) => x.titulo && x.enlace && Number.isFinite(x.fecha));
}

const reglas = [
  ['oposiciones', /oposici|concurso[- ]oposici|pruebas selectivas|cuerpo (de|general)|plazas? (de|para)/i],
  ['becas', /\bbecas?\b|beca de|ayudas? al estudio/i],
  ['subvenciones', /subvenci/i],
  ['ayudas', /\bayudas?\b/i],
  ['empleo-publico', /empleo p[uú]blico|bolsa de (empleo|trabajo)|funcionari|personal laboral/i],
  ['empleo', /oferta de empleo|ofertas de empleo|contrataci[oó]n|\bempleo\b|\bprácticas\b/i],
];
// Filtros de calidad: debe hablar de convocatorias/ayudas/empleo y no ser ruido (deportes, sucesos, etc.)
const RELEVANTE = /convocatoria|ayuda|beca|subvenci|oposici|empleo|plaza|bolsa|oferta|contrata|curso|pr[aá]cticas|concurso|plazo|solicitud|bases|bono|cheque|plan de|programa|financiaci|incentivo|prueba selectiva|lista de admitidos|nombramiento|proceso selectivo|vacante|trabajo/i;
const RUIDO = /hor[oó]scopo|loter[ií]a|quiniela|f[uú]tbol|baloncesto|\bliga\b|resultado[s]? del partido|gol(es)?\b|fichaje|asesin|apuñal|detenid[oa]|accidente|fallece|muere|incendio|tiroteo|crimen|cotizaci[oó]n bolsa|\bibex\b|tiempo para|previsi[oó]n meteorol/i;
const categoriza = (def, txt) => def !== 'auto' ? def : (reglas.find(([, r]) => r.test(txt)) || [null])[0];

const TAM = 40; // feeds por ejecución (límite de 50 subrequests en el plan gratuito)
const PASO = 2 * 60 * 1000; // un cron cada 2 min; cada ejecución procesa la parte que le toca
const COMPONER_CADA = 8; // se recompone el JSON final cada 8 ejecuciones (ahorra escrituras de KV)
const GOOGLE_URL = 'https://raw.githubusercontent.com/ismaelcadiz100-pixel/corredera-convocatorias/datos/public/data/google.json';

async function leerFeeds(env) { return JSON.parse((await env.KV.get('feeds')) || 'null') || FEEDS_POR_DEFECTO; }

async function traerGoogle(env) {
  try {
    const r = await fetch(GOOGLE_URL, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) return;
    const j = await r.json();
    if (j && j.items && j.items.length) await env.KV.put('google', JSON.stringify({ t: Date.parse(j.actualizado) || Date.now(), estado: j.feeds || [], items: j.items }));
  } catch (e) {}
}

async function actualizarParte(env, n, recomponer) {
  const FEEDS = (await leerFeeds(env)).slice(n * TAM, (n + 1) * TAM);
  const desde = Date.now() - DIAS * 864e5;
  const estado = [];
  const todos = new Map();
  await Promise.all(FEEDS.map(async (f) => {
    try {
      const r = await fetch(f.url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; CorrederaConvocatorias/1.0)' }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const items = parse(await texto(r));
      let k = 0;
      for (const it of items) {
        if (it.fecha < desde || it.fecha > Date.now() + 864e5) continue;
        const txt = it.titulo + ' ' + it.resumen;
        if (RUIDO.test(it.titulo) || (!f.oficial && !RELEVANTE.test(txt))) continue;
        const cat = categoriza(f.cat, txt);
        if (!cat || todos.has(it.enlace)) continue;
        todos.set(it.enlace, { titulo: it.titulo, enlace: it.enlace, fecha: new Date(it.fecha).toISOString(), resumen: it.resumen, categoria: cat, fuente: it.fuenteItem || f.name, zona: f.name.includes(':') ? f.name.split(':')[0] : '', feed: f.id });
        k++;
      }
      estado.push({ id: f.id, nombre: f.name, ok: true, items: k });
    } catch (e) {
      estado.push({ id: f.id, nombre: f.name, ok: false, error: String(e.message || e) });
    }
  }));
  await env.KV.put('parte:' + n, JSON.stringify({ t: Date.now(), estado, items: [...todos.values()] }));
  if (n === 0) await traerGoogle(env);
  if (recomponer) await env.KV.put('compuesto', await componer(env));
  return estado.length;
}

async function componer(env) {
  const nPartes = Math.ceil((await leerFeeds(env)).length / TAM);
  const mapa = new Map();
  const feeds = [];
  let t = 0;
  const partes = [];
  for (let n = 0; n < nPartes; n++) partes.push(JSON.parse((await env.KV.get('parte:' + n)) || 'null'));
  partes.push(JSON.parse((await env.KV.get('google')) || 'null'));
  const desde = new Date(Date.now() - DIAS * 864e5).toISOString();
  for (const p of partes) {
    if (!p) continue;
    t = Math.max(t, p.t);
    feeds.push(...p.estado);
    for (const it of p.items) if (it.fecha >= desde && !mapa.has(it.enlace)) mapa.set(it.enlace, it);
  }
  // Salida ligera: sin resumen repetido, sin lista completa de feeds (solo contadores y los que fallan)
  const lista = [...mapa.values()].sort((a, b) => b.fecha.localeCompare(a.fecha)).map((x) => {
    const r = x.resumen || '';
    const igual = r.startsWith(x.titulo.slice(0, 40));
    return { titulo: x.titulo, enlace: x.enlace, fecha: x.fecha, resumen: igual ? '' : r.slice(0, 180), categoria: x.categoria, fuente: x.fuente, zona: x.zona || '' };
  });
  const fallan = feeds.filter((f) => !f.ok).map((f) => ({ id: f.id, nombre: f.nombre, ok: false, error: f.error }));
  return JSON.stringify({ actualizado: t ? new Date(t).toISOString() : null, dias: DIAS, total: lista.length, fuentes: feeds.length, fuentesOk: feeds.length - fallan.length, feeds: fallan, items: lista });
}

const CORS = { 'access-control-allow-origin': '*', 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=120' };
export default {
  async scheduled(e, env, ctx) {
    const nPartes = Math.max(1, Math.ceil((await leerFeeds(env)).length / TAM));
    const slot = Math.floor(e.scheduledTime / PASO);
    ctx.waitUntil(actualizarParte(env, slot % nPartes, slot % COMPONER_CADA === 0));
  },
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/actualizar') {
      await actualizarParte(env, Number(url.searchParams.get('parte') || 0), true);
    }
    const json = (await env.KV.get('compuesto')) || (await componer(env));
    return new Response(json, { headers: CORS });
  },
};
