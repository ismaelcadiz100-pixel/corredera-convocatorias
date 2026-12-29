// Prueba de seguridad: falla (código 1) si el código de la web incumple las normas de SECURITY.md.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { csp } from './csp.mjs';

const fallos = [];
const mal = (m) => fallos.push(m);
const raiz = new URL('../', import.meta.url);
const recorre = (dir, ext, salida = []) => {
  for (const n of readdirSync(new URL(dir, raiz))) {
    if (['node_modules', '.git', 'data'].includes(n)) continue;
    const r = dir + n;
    if (statSync(new URL(r, raiz)).isDirectory()) recorre(r + '/', ext, salida);
    else if (ext.some((e) => n.endsWith(e))) salida.push(r);
  }
  return salida;
};

for (const f of recorre('public/', ['.html'])) {
  const h = readFileSync(new URL(f, raiz), 'utf8');
  if (/\son[a-z]+\s*=\s*["']/i.test(h)) mal(`${f}: atributo de evento en línea (onclick=…); usa addEventListener`);
  if (/javascript:/i.test(h)) mal(`${f}: enlace javascript:`);
  for (const m of h.matchAll(/<a\b[^>]*target=["']?_blank[^>]*>/gi)) if (!/noopener/i.test(m[0])) mal(`${f}: enlace _blank sin noopener: ${m[0].slice(0, 80)}`);
  for (const m of h.matchAll(/<script\b[^>]*\bsrc=["']?(http:|\/\/)/gi)) mal(`${f}: script externo sin https`);
}
const codigo = [...recorre('public/', ['.js', '.html']), ...recorre('functions/', ['.js']), ...recorre('worker/', ['.js'])];
for (const f of codigo) {
  const t = readFileSync(new URL(f, raiz), 'utf8');
  if (/\beval\s*\(|new Function\s*\(|document\.write\s*\(/.test(t)) mal(`${f}: eval/new Function/document.write`);
  if (/(ghp_|github_pat_|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|xox[bp]-[0-9A-Za-z-]{10,})/.test(t)) mal(`${f}: parece contener una clave o token`);
}
const cab = readFileSync(new URL('public/_headers', raiz), 'utf8');
for (const c of ['X-Content-Type-Options: nosniff', 'X-Frame-Options: DENY', 'Referrer-Policy:', 'Permissions-Policy:', 'Cross-Origin-Opener-Policy:', 'Content-Security-Policy:']) if (!cab.includes(c)) mal(`_headers: falta ${c}`);
const script = csp.split('; ').find((d) => d.startsWith('script-src'));
if (/unsafe-inline|unsafe-eval|\*\s|https:\s*$/.test(script.replace(/https:\/\/\*\.infolinks\.(com|net)/g, ''))) mal('CSP: script-src demasiado permisivo');
for (const d of ["object-src 'none'", "frame-ancestors 'none'", "base-uri 'self'"]) if (!csp.includes(d)) mal(`CSP: falta ${d}`);

if (fallos.length) { console.error('FALLOS DE SEGURIDAD:\n- ' + fallos.join('\n- ')); process.exit(1); }
console.log('Seguridad OK:', codigo.length, 'archivos de código revisados');
