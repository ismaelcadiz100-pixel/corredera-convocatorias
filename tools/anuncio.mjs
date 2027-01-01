#!/usr/bin/env node
// Añade anuncios de afiliado de Amazon a public/productos.json sin tocar código.
// Uso:  node tools/anuncio.mjs lote.tsv        (un producto por línea, separado por tabuladores)
//       columnas:  ASIN<TAB>Título<TAB>Descripción<TAB>grupo(opcional, p. ej. camara)
// Después genera la página propia de cada anuncio (tools/generar.mjs).
// El ASIN se convierte en https://www.amazon.es/dp/ASIN (la etiqueta de afiliado la pone afiliados.js).
// Un ASIN ya publicado se omite. Usa solo datos verificados y ningún precio.
import { readFileSync, writeFileSync } from 'node:fs';
const F = new URL('../public/productos.json', import.meta.url);
const lista = JSON.parse(readFileSync(F, 'utf8'));
const ya = new Set(lista.map((x) => (x.u || '').match(/\/dp\/([A-Z0-9]{10})/)?.[1]).filter(Boolean));
let nuevos = 0;
for (const l of readFileSync(process.argv[2] || 0, 'utf8').split('\n')) {
  const [asin, t, d, g] = l.split('\t').map((x) => x?.trim());
  if (!asin || asin.startsWith('#')) continue;
  if (!/^[A-Z0-9]{10}$/.test(asin) || !t || !d) { console.error('Línea no válida:', l); continue; }
  if (ya.has(asin)) { console.log('Ya publicado, se omite:', asin); continue; }
  const o = { k: 'Recomendado', t, d, b: 'Ver en Amazon', u: 'https://www.amazon.es/dp/' + asin };
  if (g) o.g = g;
  lista.push(o); ya.add(asin); nuevos++;
}
writeFileSync(F, JSON.stringify(lista, null, 1) + '\n');
console.log(nuevos + ' anuncios nuevos; total ' + lista.length);
await import('./generar.mjs');
