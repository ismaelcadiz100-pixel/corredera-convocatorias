// Mira qué responde cada fuente candidata: estado, tipo y un trozo del contenido
const A = 'ConvocatoriasBot/1.0 (+https://convocatorias.xyz)';
const B = 'https://www.boa.aragon.es/cgi-bin/EBOA/BRSCGI?CMD=VERLST&OUTPUTMODE=JSON&BASE=BOLE&DOCS=1-100&SEC=OPENDATABOAJSON&SORT=-PUBL&SEPARADOR=&MATE-C=02CEP&%40PUBL-GE=20261218&%40PUBL-LE=20261225';
const L = 'https://www.dipuleon.es/.galleries/Enlaces-Generales/', SE = ['santafe', 'cella', 'torrevieja', 'arucas'];
const U = [
  ['https://www.boe.es/datosabiertos/api/boe/sumario/20261224', 300], ['https://www.boe.es/robots.txt', 1200],
  [B, 2500], [L + '01-Feed-de-Ayudas-y-Subvenciones', 1500], [L + '02-Feed-de-Ofertas-de-Empleo', 1500],
  ['https://santafe.sedelectronica.es/robots.txt', 800], ...SE.map((s) => [`https://${s}.sedelectronica.es/board`, 0]), ['https://almazan.sedelectronica.es/board', 0],
  ['https://www.dip-badajoz.es/canales/index.php?id=templeo', 1500], ['https://www.bizkaia.eus/es/bob', 0], ['https://www.diputacionavila.es/boletin-oficial/', 0],
  ['https://dogv.gva.es/es', 0], ['https://dogv.gva.es/robots.txt', 500], ['https://www.bocm.es/boletines.rss', 1200], ['https://bocyl.jcyl.es/rss.do', 1200],
  ['https://analisi.transparenciacatalunya.cat/resource/szwh-xrga.json?$limit=2&$order=:updated_at%20DESC', 1500],
  ['https://analisis.datosabiertos.jcyl.es/api/explore/v2.1/catalog/datasets?limit=50&where=search(%22convocatoria%22)&select=dataset_id', 3000],
  ['https://datos.juntadeandalucia.es/api/v0/selective-processes/openapi.json', 2500],
  ['https://www.navarra.es/es/rss', 800], ['https://bon.navarra.es/es/rss', 1200], ['https://www.larioja.org/rss', 500], ['https://bopa.asturias.es/robots.txt', 500], ['https://sede.asturias.es/ast/servicios-del-bopa', 0], ['https://docm.jccm.es/docm/rss.do', 800], ['https://www.caib.es/eboibfront/rss', 800],
  ['https://www.madrid.es/portales/munimadrid/es/Inicio/Actualidad/RSS', 0], ['https://datos.madrid.es/portal/site/egob/menuitem.400a817358ce98c34e937436a8a409a0/?format=json', 300],
  ['https://es.wordpress.org/wp-json/wp/v2/categories?per_page=2', 200],
];
const sale = (s) => s.replace(/\s+/g, ' ');
for (const [u, n] of U) {
  try {
    const r = await fetch(u, { headers: { 'user-agent': A, 'accept-language': 'es-ES,es', ...(/api\/boe/.test(u) ? { accept: 'application/xml' } : {}) }, signal: AbortSignal.timeout(20000) });
    const t = new TextDecoder(/8859|1252/i.test(r.headers.get('content-type') || '') ? 'latin1' : 'utf-8').decode(await r.arrayBuffer());
    console.log(`\n### ${r.status} ${r.headers.get('content-type')} ${t.length} ${u} -> ${r.url}`);
    if (n) console.log(sale(t.slice(0, n * 2)).slice(0, n));
    else { console.log('RSS:', [...new Set((t.match(/[^"'\s]*(?:rss|feed|atom)[^"'\s]*/gi) || []))].slice(0, 12).join(' ')); const i = t.search(/<tbody|class="[^"]*board/i); console.log(sale(t.slice(Math.max(0, i), i + 9000)).slice(0, /sedelectronica/.test(u) ? 2500 : 300)); }
  } catch (e) { console.log(`\n### FALLO ${u} ${e.cause?.code || e.message}`); }
}
