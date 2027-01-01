// Pone una versión (?v=huella del contenido) a los scripts propios (config.js, afiliados.js, activos.js) en las páginas de public/.
// Cloudflare sirve estos archivos con 4 h de caché en el navegador (los ajustes de la zona mandan sobre _headers):
// con la versión en la dirección, un cambio se ve al momento. Se ejecuta antes de cada despliegue (desplegar.yml) y es repetible.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const DIR = new URL('../public/', import.meta.url);
export const PROPIOS = ['config.js', 'afiliados.js', 'activos.js'];
export const ver = (nombre) => {
  const f = new URL(nombre, DIR);
  return existsSync(f) ? createHash('sha1').update(readFileSync(f)).digest('hex').slice(0, 8) : '0';
};

if (process.argv[1] === new URL(import.meta.url).pathname) {
  let cambios = 0;
  for (const f of readdirSync(DIR).filter((x) => x.endsWith('.html'))) {
    const antes = readFileSync(new URL(f, DIR), 'utf8');
    const despues = antes.replace(/src="(\/?)(config|afiliados|activos)\.js(?:\?v=[a-z0-9]+)?"/g, (m, barra, n) => `src="${barra}${n}.js?v=${ver(n + '.js')}"`);
    if (despues !== antes) { writeFileSync(new URL(f, DIR), despues); cambios++; }
  }
  console.log('Versión puesta a los scripts propios en', cambios, 'páginas');
}
