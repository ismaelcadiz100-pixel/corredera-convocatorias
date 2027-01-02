// Procesa las incidencias de formulario (anuncio de Amazon, fuente nueva). Todo lo escrito se trata como TEXTO:
// se valida con listas cerradas de caracteres, nunca se ejecuta ni se pasa a una shell.
// Lee el evento de GitHub de GITHUB_EVENT_PATH y escribe el resultado en GITHUB_OUTPUT (hecho=true/false, mensaje=…).
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const ev = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
const cuerpo = String(ev.issue?.body || '');
const campo = (etiqueta) => { const m = cuerpo.match(new RegExp(`###\\s*${etiqueta}[^\\n]*\\n+([\\s\\S]*?)(?=\\n###\\s|$)`, 'i')); const v = (m?.[1] || '').trim(); return /^_No response_$/i.test(v) ? '' : v; };
const salida = (hecho, mensaje) => { appendFileSync(process.env.GITHUB_OUTPUT, `hecho=${hecho}\nmensaje<<FIN\n${mensaje}\nFIN\n`); process.exit(0); };
const limpio = (t, max, nombre) => {
  const v = t.replace(/\s+/g, ' ').trim();
  if (!v) throw new Error(`Falta «${nombre}».`);
  if (v.length > max) throw new Error(`«${nombre}» tiene ${v.length} caracteres; el máximo es ${max}.`);
  if (/[<>&"`\\\u0000-\u001f]/.test(v)) throw new Error(`«${nombre}» lleva caracteres no permitidos (< > & " \` \\).`);
  return v;
};

try {
  if (/^###\s*Enlace de Amazon/im.test(cuerpo)) {
    // --- Anuncio de Amazon ---
    let enlace = campo('Enlace de Amazon').split(/\s/)[0];
    if (!/^https:\/\/(www\.amazon\.es|amzn\.to|amzn\.eu|a\.co)\//.test(enlace)) throw new Error('El enlace debe empezar por https://www.amazon.es/, https://amzn.to/, https://amzn.eu/ o https://a.co/.');
    if (!/^https:\/\/www\.amazon\.es\//.test(enlace)) {
      const r = await fetch(enlace, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) Chrome/124 Safari/537.36' } });
      enlace = r.url;
      if (!/^https:\/\/www\.amazon\.es\//.test(enlace)) throw new Error('El enlace corto no lleva a amazon.es.');
    }
    const asin = enlace.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})(?:[/?#]|$)/)?.[1];
    if (!asin) throw new Error('No encuentro el código del producto (ASIN de 10 caracteres) en el enlace.');
    const titulo = limpio(campo('Título del anuncio'), 90, 'Título');
    const desc = limpio(campo('Descripción'), 200, 'Descripción');
    if (/€|\beur\b|euros?\b|\d+[.,]\d{2}\s*(?:€|eur)/i.test(titulo + ' ' + desc)) throw new Error('No se publican precios: quítalos del título y la descripción.');
    const grupo = campo('Grupo').toLowerCase();
    if (grupo && !/^[a-z0-9-]{1,30}$/.test(grupo)) throw new Error('El grupo solo puede llevar letras minúsculas, números y guiones.');
    writeFileSync('/tmp/lote.tsv', [asin, titulo, desc, grupo].join('\t') + '\n');
    const r = spawnSync('node', ['tools/anuncio.mjs', '/tmp/lote.tsv'], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error('El generador de anuncios falló: ' + (r.stderr || r.stdout).slice(0, 300));
    if (/Ya publicado/.test(r.stdout)) salida(false, `Ese producto (${asin}) ya estaba publicado. No he cambiado nada.`);
    salida(true, `Anuncio publicado: ${titulo} (${asin}). En un par de minutos está en la web.`);
  } else if (/^###\s*Web o RSS de la fuente/im.test(cuerpo)) {
    // --- Fuente nueva ---
    const u = new URL(campo('Web o RSS de la fuente').split(/\s/)[0]);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('La dirección debe empezar por http:// o https://.');
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) throw new Error('No reconozco el nombre de la web.');
    const F = new URL('./especializadas.json', import.meta.url);
    const lista = JSON.parse(readFileSync(F, 'utf8'));
    if (lista.includes(host)) salida(false, `${host} ya estaba en la lista de fuentes. No he cambiado nada.`);
    lista.push(host); lista.sort();
    writeFileSync(F, JSON.stringify(lista, null, 0).replace(/","/g, '",\n"').replace('["', '[\n"').replace('"]', '"\n]') + '\n');
    salida(true, `Fuente añadida: ${host}. La próxima descarga lee su RSS y la comprueba; si no da convocatorias, se descarta sola.`);
  } else salida(false, 'Esta incidencia no es de ningún formulario conocido; no hago nada.');
} catch (e) { salida(false, 'No se ha publicado: ' + e.message); }
