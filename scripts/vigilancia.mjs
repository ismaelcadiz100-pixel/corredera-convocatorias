// Vigilancia diaria de la web y de su presencia en buscadores. Sin IA y sin coste: solo fetch + la API de GitHub.
// Sale con código 1 si algo falla; GitHub avisa por correo al propietario cuando un workflow programado falla.
const WEB = process.env.WEB || 'https://convocatorias.xyz';
const REPO = process.env.GITHUB_REPOSITORY || 'ismaelcadiz100-pixel/corredera-convocatorias';
const MUESTRA = 40;
const fallos = [], avisos = [];
const mal = (m) => fallos.push(m);
const reparado = [];
const TOKEN = process.env.GITHUB_TOKEN;
const lanza = async (fichero) => { if (!TOKEN) return false; const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${fichero}/dispatches`, { method: 'POST', headers: { authorization: `Bearer ${TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'vigilancia-convocatorias/1.0' }, body: JSON.stringify({ ref: process.env.GITHUB_REF_NAME || 'claude/project-thread-05kwa8' }) }); return r.status === 204; };
const get = async (u, o = {}) => { try { return await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(20000), ...o, headers: { 'user-agent': 'vigilancia-convocatorias/1.0', ...(o.headers || {}) } }); } catch (e) { return { ok: false, status: 0, text: async () => '' }; } };
const sinEtiquetas = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();

// 1. sitemap
const sm = await get(WEB + '/sitemap.xml');
const xml = sm.ok ? await sm.text() : '';
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
if (!sm.ok) mal(`sitemap.xml devuelve ${sm.status}`);
else if (!/<urlset[\s>]/.test(xml)) mal('sitemap.xml no es XML de sitemap válido');
else if (urls.length < 150) mal(`sitemap.xml lista solo ${urls.length} URLs (habitual ~300, mínimo 150)`);
console.log(`sitemap: ${urls.length} URLs`);

// 2. robots.txt
const rb = await get(WEB + '/robots.txt'); const rtxt = rb.ok ? await rb.text() : '';
if (!rb.ok) mal(`robots.txt devuelve ${rb.status}`);
else {
  if (/^\s*disallow:\s*\/\s*$/im.test(rtxt)) mal('robots.txt bloquea todo el sitio (Disallow: /)');
  if (!/sitemap:\s*\S*sitemap\.xml/i.test(rtxt)) mal('robots.txt no enlaza el sitemap');
}

// 3. portada
const pr = await get(WEB + '/'); const ph = pr.ok ? await pr.text() : '';
if (!pr.ok) mal(`portada devuelve ${pr.status}`);
else if (/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(ph) || /noindex/i.test(pr.headers?.get?.('x-robots-tag') || '')) mal('la portada lleva noindex');

// 4. muestra de URLs + revisión de títulos y descripciones
const mezcla = [...urls].sort(() => Math.random() - 0.5).slice(0, MUESTRA);
const titulos = new Map(), descs = new Map();
for (const u of mezcla) {
  const r = await get(u);
  if (!r.ok) { mal(`${u} devuelve ${r.status}`); continue; }
  const h = await r.text();
  if (/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(h) || /noindex/i.test(r.headers.get('x-robots-tag') || '')) mal(`${u} lleva noindex`);
  if (!/<h1[\s>]/i.test(h)) mal(`${u} no tiene h1`);
  const t = sinEtiquetas((h.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
  const d = ((h.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i) || [])[1] || '').trim();
  if (!t) mal(`${u} sin título`); else { if (t.length > 60) avisos.push(`${u}: título de ${t.length} caracteres (máx. 60)`); (titulos.get(t) || titulos.set(t, []).get(t)).push(u); }
  if (!d) avisos.push(`${u}: sin meta descripción`); else { if (d.length > 155) avisos.push(`${u}: descripción de ${d.length} caracteres (máx. 155)`); (descs.get(d) || descs.set(d, []).get(d)).push(u); }
}
for (const [t, l] of titulos) if (l.length > 1) avisos.push(`título repetido en ${l.length} páginas: «${t}»`);
for (const [, l] of descs) if (l.length > 1) avisos.push(`descripción repetida en ${l.length} páginas (ej. ${l[0]})`);
const n404 = await get(WEB + '/zona/esta-zona-no-existe-' + Date.now());
if (n404.status !== 404) mal(`una URL inexistente devuelve ${n404.status} en vez de 404`);

// 5. cadena de GitHub Actions
const gh = async (ruta) => { const r = await get(`https://api.github.com/repos/${REPO}/${ruta}`, { headers: { accept: 'application/vnd.github+json', ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) } }); return r.ok ? r.json() : null; };
const corridas = async (fichero) => (await gh(`actions/workflows/${fichero}/runs?per_page=30`))?.workflow_runs || null;
const reciente = async (fichero, nombre, horas) => {
  const l = await corridas(fichero);
  if (!l) { avisos.push(`no se pudo consultar la API de GitHub para «${nombre}»`); return; }
  // La referencia real de "datos buenos" es la fecha de lo publicado en la rama datos (una ejecución saltada o en espera de la pausa no cuenta).
  if (fichero === 'datos.yml') {
    const b = await gh('branches/datos');
    const f = b?.commit?.commit?.committer?.date;
    if (f && Date.now() - Date.parse(f) < horas * 3600e3) return;
  } else if (l.find((x) => x.conclusion === 'success' && Date.now() - Date.parse(x.updated_at) < horas * 3600e3)) return;
  if (l.some((x) => x.status === 'in_progress' || x.status === 'queued' || x.status === 'pending')) return; // ya hay una en marcha (una esperando la pausa no cuenta)
  if (await lanza(fichero)) reparado.push(`«${nombre}» llevaba más de ${horas} h sin terminar bien: relanzada automáticamente`);
  else mal(`«${nombre}»: sin ejecución correcta en las últimas ${horas} h y no se pudo relanzar`);
};
await reciente('datos.yml', 'Datos (fuentes RSS)', 8);
await reciente('indexnow.yml', 'Avisar a buscadores (IndexNow)', 14);
const desp = ((await corridas('desplegar.yml')) || []).filter((x) => x.status === 'completed');
if (desp[0]?.conclusion === 'failure') { if (await lanza('desplegar.yml')) reparado.push('el último despliegue en Cloudflare Pages falló: relanzado automáticamente'); else mal('el último despliegue en Cloudflare Pages ha fallado'); }

// 6. Marcha atrás: si la web no responde (dos comprobaciones seguidas) y el último despliegue es de hace menos de 3 h,
// Cloudflare vuelve al despliegue anterior que terminó bien.
if (!pr.ok || !sm.ok) {
  await new Promise((r) => setTimeout(r, 60000));
  const otra = await get(WEB + '/');
  if (!otra.ok && process.env.CLOUDFLARE_API_TOKEN && process.env.CLOUDFLARE_ACCOUNT_ID) {
    const cf = async (m, ruta) => { const r = await get(`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/pages/projects/${process.env.CF_PAGES_PROJECT || 'corredera-convocatorias'}/${ruta}`, { method: m, headers: { authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` } }); return r.ok ? r.json() : null; };
    const lista = (await cf('GET', 'deployments?env=production'))?.result || [];
    const [actual, ...antes] = lista;
    const buena = antes.find((d) => d.latest_stage?.name === 'deploy' && d.latest_stage?.status === 'success');
    if (actual && buena && Date.now() - Date.parse(actual.created_on) < 3 * 3600e3) {
      const r = await cf('POST', `deployments/${buena.id}/rollback`);
      mal(r?.success ? `la web no respondía: Cloudflare ha vuelto al despliegue anterior (${buena.id.slice(0, 8)}, ${buena.created_on})` : 'la web no responde y la marcha atrás automática falló');
    } else mal('la web no responde y no hay un despliegue reciente al que volver');
  } else if (!otra.ok) mal('la web no responde (sin credenciales de Cloudflare para volver atrás)');
}

// 7. Que nada se pare con el tiempo.
// a) GitHub desactiva los workflows programados de un repo público tras 60 días sin actividad. Volver a «activar» cada workflow programado
//    (es la llamada que usan los mantenedores para reiniciar ese plazo) no cuesta nada y no cambia nada si ya está activo.
if (TOKEN) {
  const ws = (await gh('actions/workflows?per_page=100'))?.workflows || [];
  let n = 0;
  for (const w of ws) {
    if (w.state === 'disabled_inactivity' && !/vigilancia/.test(w.path)) avisos.push(`«${w.name}» estaba desactivado por inactividad`);
    if (!['active', 'disabled_inactivity'].includes(w.state) || w.path.startsWith('dynamic/')) continue;
    const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${w.id}/enable`, { method: 'PUT', headers: { authorization: `Bearer ${TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'vigilancia-convocatorias/1.0' } });
    if (r.status === 204) n++; else avisos.push(`no se pudo reactivar «${w.name}» (HTTP ${r.status})`);
    if (w.state === 'disabled_inactivity' && r.status === 204) reparado.push(`«${w.name}» estaba desactivado por inactividad: reactivado`);
  }
  console.log(`workflows reactivados/comprobados: ${n}`);
}
// b) Caducidad del token de Cloudflare: si tiene fecha de caducidad y quedan menos de 30 días, falla para que GitHub avise por correo.
if (process.env.CLOUDFLARE_API_TOKEN) {
  const v = await get('https://api.cloudflare.com/client/v4/user/tokens/verify', { headers: { authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` } });
  const j = v.ok ? await v.json().catch(() => null) : null;
  const vale = j?.result;
  if (vale?.status && vale.status !== 'active') mal(`el token de Cloudflare está «${vale.status}»: hay que crear otro y guardarlo en los secretos de GitHub (CLOUDFLARE_API_TOKEN)`);
  else if (vale?.expires_on) {
    const dias = Math.floor((Date.parse(vale.expires_on) - Date.now()) / 864e5);
    console.log(`token de Cloudflare: caduca en ${dias} días`);
    if (dias < 30) mal(`el token de Cloudflare caduca en ${dias} días (${vale.expires_on}): hay que crear otro y guardarlo en los secretos de GitHub (CLOUDFLARE_API_TOKEN)`);
  } else console.log('token de Cloudflare: sin fecha de caducidad (o no consultable)');
}

reparado.forEach((a) => console.log('REPARADO', a));
avisos.forEach((a) => console.log('AVISO', a));
fallos.forEach((f) => console.log('FALLO', f));
console.log(fallos.length ? `${fallos.length} fallos` : 'Todo correcto');
process.exit(fallos.length ? 1 : 0);
