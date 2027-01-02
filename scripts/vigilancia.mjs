// Vigilancia diaria de la web y de su presencia en buscadores. Sin IA y sin coste: solo fetch + la API de GitHub.
// Sale con código 1 si algo falla; GitHub avisa por correo al propietario cuando un workflow programado falla.
const WEB = process.env.WEB || 'https://convocatorias.xyz';
const REPO = process.env.GITHUB_REPOSITORY || 'ismaelcadiz100-pixel/corredera-convocatorias';
const MUESTRA = 40;
const fallos = [], avisos = [];
const mal = (m) => fallos.push(m);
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
const corridas = async (fichero) => (await gh(`actions/workflows/${fichero}/runs?per_page=30`))?.workflow_runs || [];
const reciente = async (fichero, nombre, horas) => {
  const ok = (await corridas(fichero)).find((x) => x.conclusion === 'success' && Date.now() - Date.parse(x.updated_at) < horas * 3600e3);
  if (!ok) mal(`«${nombre}»: sin ejecución correcta en las últimas ${horas} h`);
};
await reciente('datos.yml', 'Datos (fuentes RSS)', 3);
await reciente('indexnow.yml', 'Avisar a buscadores (IndexNow)', 12);
const desp = (await corridas('desplegar.yml')).filter((x) => x.status === 'completed');
if (desp[0]?.conclusion === 'failure') mal('el último despliegue en Cloudflare Pages ha fallado');

avisos.forEach((a) => console.log('AVISO', a));
fallos.forEach((f) => console.log('FALLO', f));
console.log(fallos.length ? `${fallos.length} fallos` : 'Todo correcto');
process.exit(fallos.length ? 1 : 0);
