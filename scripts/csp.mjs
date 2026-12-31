// Genera la política de seguridad de contenidos (CSP) de public/_headers a partir de lo que de verdad hay en las páginas:
// los scripts en línea se autorizan por su huella (sha256), así que ya no hace falta 'unsafe-inline' en script-src.
// Se ejecuta antes de cada despliegue (desplegar.yml) y en la prueba de seguridad; si alguien edita un script, la huella se recalcula sola.
// Los anuncios de Infolinks solo se permiten si hay INFOLINKS_PID en public/config.js.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const DIR = new URL('../public/', import.meta.url);
const huellas = new Set();
for (const f of readdirSync(DIR).filter((x) => x.endsWith('.html'))) {
  const html = readFileSync(new URL(f, DIR), 'utf8');
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*[^>]*>/gi)) {
    if (/\bsrc\s*=/i.test(m[1]) || /type\s*=\s*["']?application\/(ld\+)?json/i.test(m[1])) continue;
    if (m[2].trim()) huellas.add("'sha256-" + createHash('sha256').update(m[2]).digest('base64') + "'");
  }
}
const config = readFileSync(new URL('config.js', DIR), 'utf8');
const il = /INFOLINKS_PID:\s*"\d+"/.test(config);
const IL = il ? ' https://*.infolinks.com https://*.infolinks.net' : '';
export const csp = [
  "default-src 'self'",
  `script-src 'self' ${[...huellas].sort().join(' ')} https://static.cloudflareinsights.com https://news.google.com${IL}`,
  `style-src 'self' 'unsafe-inline' https://news.google.com${il ? ' https://*.infolinks.com' : ''}`,
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: https:",
  `connect-src 'self' wss://convocatorias.xyz wss://www.convocatorias.xyz wss://corredera-convocatorias.pages.dev https://corredera-feeds.ismaelcadiz100.workers.dev https://cloudflareinsights.com https://news.google.com https://play.google.com${il ? ' https://*.infolinks.com' : ''}`,
  `frame-src https://news.google.com https://accounts.google.com${il ? ' https://*.infolinks.com' : ''}`,
  "object-src 'none'", "base-uri 'self'", "form-action 'none'", "frame-ancestors 'none'",
  "manifest-src 'self'", "worker-src 'self'", 'upgrade-insecure-requests',
].join('; ');

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const ruta = new URL('_headers', DIR);
  let h = readFileSync(ruta, 'utf8');
  if (!/^  Content-Security-Policy: .*$/m.test(h)) throw new Error('No hay línea Content-Security-Policy en _headers');
  h = h.replace(/^  Content-Security-Policy: .*$/m, () => '  Content-Security-Policy: ' + csp);
  writeFileSync(ruta, h);
  console.log('CSP actualizada con', huellas.size, 'huellas de scripts en línea');
}
