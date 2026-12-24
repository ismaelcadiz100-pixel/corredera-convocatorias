// Worker de Cloudflare: descarga los feeds RSS cada 3 h, guarda el JSON en KV y lo sirve con CORS.
const DIAS = 31;
// Los feeds se leen de KV ('feeds'); si no hay, de FEEDS_POR_DEFECTO.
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
const categoriza = (def, txt) => def !== 'auto' ? def : (reglas.find(([, r]) => r.test(txt)) || [null])[0];


const TAM = 40; // feeds por ejecución (límite de 50 subrequests en el plan gratuito)
const PASO = 10 * 60 * 1000; // un cron cada 10 min; cada ejecución procesa la parte que le toca

async function leerFeeds(env) { return JSON.parse((await env.KV.get('feeds')) || 'null') || FEEDS_POR_DEFECTO; }

async function actualizarParte(env, n) {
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
        const cat = categoriza(f.cat, it.titulo + ' ' + it.resumen);
        if (!cat || todos.has(it.enlace)) continue;
        todos.set(it.enlace, { titulo: it.titulo, enlace: it.enlace, fecha: new Date(it.fecha).toISOString(), resumen: it.resumen, categoria: cat, fuente: it.fuenteItem || f.name, feed: f.id });
        k++;
      }
      estado.push({ id: f.id, nombre: f.name, ok: true, items: k });
    } catch (e) {
      estado.push({ id: f.id, nombre: f.name, ok: false, error: String(e.message || e) });
    }
  }));
  await env.KV.put('parte:' + n, JSON.stringify({ t: Date.now(), estado, items: [...todos.values()] }));
  return estado.length;
}

async function componer(env) {
  const nPartes = Math.ceil((await leerFeeds(env)).length / TAM);
  const mapa = new Map();
  const feeds = [];
  let t = 0;
  for (let n = 0; n < nPartes; n++) {
    const p = JSON.parse((await env.KV.get('parte:' + n)) || 'null');
    if (!p) continue;
    t = Math.max(t, p.t);
    feeds.push(...p.estado);
    for (const it of p.items) if (!mapa.has(it.enlace)) mapa.set(it.enlace, it);
  }
  const desde = new Date(Date.now() - DIAS * 864e5).toISOString();
  const lista = [...mapa.values()].filter((x) => x.fecha >= desde).sort((a, b) => b.fecha.localeCompare(a.fecha));
  return JSON.stringify({ actualizado: t ? new Date(t).toISOString() : null, dias: DIAS, total: lista.length, feeds: feeds.sort((a, b) => a.id.localeCompare(b.id)), items: lista });
}

const CORS = { 'access-control-allow-origin': '*', 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' };
export default {
  async scheduled(e, env, ctx) {
    const nPartes = Math.max(1, Math.ceil((await leerFeeds(env)).length / TAM));
    ctx.waitUntil(actualizarParte(env, Math.floor(e.scheduledTime / PASO) % nPartes));
  },
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/actualizar') {
      await actualizarParte(env, Number(url.searchParams.get('parte') || 0));
    }
    return new Response(await componer(env), { headers: CORS });
  },
};
