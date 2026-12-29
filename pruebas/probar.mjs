// Prueba puntual: qué boletines y registros responden desde GitHub y con qué forma
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36', B = 'https://www.infosubvenciones.es/bdnstrans/api/convocatorias/';
const U = {
  docm: 'https://docm.jccm.es/docm/cambiarBoletin.do?fecha=20261228', bon: 'https://bon.navarra.es/es/ultimo-boletin', bor: 'https://web.larioja.org/bor-portada', borb: 'https://web.larioja.org/bor-portada/bor?q=convocatoria', botha: 'https://www.araba.eus/botha/Inicio/SGBO5001.aspx',
  bocm: 'https://www.bocm.es/rss', bocm2: 'https://www.bocm.es/sumarios.rss', bopb: 'https://bop.diba.cat/dades-obertes', coruna: 'https://bop.dacoruna.gal/bopportal/', cordoba: 'https://bop.dipucordoba.es/', guadalajara: 'https://boletin.dguadalajara.es/boletin/', lugo: 'https://deputacionlugo.gal/es/boletin-oficial-da-provincia-de-lugo', palencia: 'https://www.diputaciondepalencia.es/servicios/boletin-oficial-provincia', soria: 'https://bop.dipsoria.es/', zamora: 'https://www.diputaciondezamora.es/opencms/servicios/BOP/bop/index.html',
  dogv: 'https://dogv.gva.es/es/inici', dogv2: 'https://dogv.gva.es/dogv-portal/dogv/ultimo?lang=es_es', dogv3: 'https://dogv.gva.es/es/rss', boib: 'https://www.caib.es/eboibfront/es/', bopa: 'https://miprincipado.asturias.es/bopa', dogrss: 'https://www.xunta.gal/diario-oficial-galicia/suscricionsRSS.do?lang=es', boja: 'https://www.juntadeandalucia.es/boja/distribucion/boja.xml', bocce: 'https://www.ceuta.es/ceuta/bocce', bome: 'https://bomemelilla.es/',
  ult0: B + 'ultimas?vpd=GE&page=0&pageSize=200', ult1: B + 'ultimas?vpd=GE&page=1&pageSize=200', bus: B + 'busqueda?vpd=GE&page=0&pageSize=100&fechaDesde=22/12/2026&fechaHasta=29/12/2026', bus2: B + 'busqueda?vpd=GE&page=1&pageSize=100&order=numeroConvocatoria&direccion=desc&fechaDesde=22/12/2026&fechaHasta=29/12/2026',
  boedoc: 'https://www.boe.es/diario_boe/xml.php?id=BOE-A-2026-26949',
};
const pide = async (u) => { const r = await fetch(u, { headers: { 'user-agent': UA, 'accept-language': 'es' }, signal: AbortSignal.timeout(25000) }); const b = await r.arrayBuffer(); const cs = ((r.headers.get('content-type') || '').match(/charset=["']?([\w-]+)/i) || [])[1] || 'utf-8'; return [r, new TextDecoder(cs).decode(b)]; };
const S = await fetch('https://www.boe.es/datosabiertos/api/boe/sumario/20261228', { headers: { accept: 'application/xml' } }).then((r) => r.text()); const ids = [...S.split('codigo="2B"')[1].split('<seccion')[0].matchAll(/<identificador>(BOE-A[^<]+)/g)].map((m) => m[1]);
ids.filter((_, i) => i % 7 === 0).slice(0, 6).forEach((d, i) => U['boe' + i] = 'https://www.boe.es/diario_boe/xml.php?id=' + d);
await Promise.all(Object.entries(U).map(async ([k, u]) => { let o = `\n### ${k} ${u}\n`; try {
  const [r, t] = await pide(u); o += `${r.status} ${r.headers.get('content-type')} ${t.length} ${r.url}\n`;
  if (/infosubv/.test(u)) { const j = JSON.parse(t); o += JSON.stringify({ n: j.content?.length, tot: j.totalElements, pag: j.totalPages, primera: j.content?.[0], ultima: j.content?.at(-1)?.fechaRecepcion }).slice(0, 900); }
  else if (/xml.php/.test(u)) o += t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(-2600);
  else { const as = [...t.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)].map((m) => [m[1], m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()]);
    const b = as.filter(([h, x]) => /convoca|plaza|subven|ayuda|axuda|bolsa|selec|oposic|rss|xml|json/i.test(h + x)); o += `enlaces ${as.length} útiles ${b.length}\n` + b.slice(0, 14).map((x) => '  ' + x.join(' | ').slice(0, 300)).join('\n');
    const i = t.search(/convocatoria|subvenci/i); o += '\n--html ' + t.slice(Math.max(0, i - 500), i + 900).replace(/\s+/g, ' '); }
} catch (e) { o += 'FALLO ' + (e.cause?.code || e.message); }
try { const [r, t] = await pide(new URL('/robots.txt', u).href); o += `\n--robots ${r.status} ` + (/html/i.test(t.slice(0, 200)) ? 'no' : t.replace(/\s+/g, ' ').slice(0, 350)); } catch { o += '\n--robots fallo'; }
console.log(o); }));
process.exit(0);
