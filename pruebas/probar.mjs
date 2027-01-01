// Prueba puntual: copia comprimida de las páginas para escribir los lectores sin volver a pedirlas
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
const UA = 'Mozilla/5.0 (compatible; ConvocatoriasBot/1.0; +https://convocatorias.xyz)';
const L = readFileSync(new URL('./lista.txt', import.meta.url), 'utf8').split('\n').map((l) => l.trim().split(/\s+/)).filter((l) => l[1]);
async function uno([k, u, cuerpo]) {
  try {
    const r = await fetch(u, { method: cuerpo ? 'POST' : 'GET', body: cuerpo, headers: { 'user-agent': UA, 'accept-language': 'es', ...(cuerpo ? { 'content-type': cuerpo[0] === '{' ? 'application/json' : 'application/x-www-form-urlencoded' } : {}) }, signal: AbortSignal.timeout(40000) });
    const b = Buffer.from(await r.arrayBuffer()), cs = ((r.headers.get('content-type') || '').match(/charset=["']?([\w-]+)/i) || b.subarray(0, 2000).toString('latin1').match(/(?:charset|encoding)=["']?([\w-]+)/i) || [])[1] || 'utf-8';
    let t; try { t = new TextDecoder(cs).decode(b); } catch { t = b.toString('utf8'); }
    console.log(`@@${k} ${r.status} ${r.url} ${b.length} ${gzipSync(t.slice(0, 2500000)).toString('base64')}`);
  } catch (e) { console.log(`@@${k} FALLO ${e.cause?.code || e.message}`); }
}
await Promise.all(Array.from({ length: 24 }, async () => { while (L.length) await uno(L.shift()); }));
process.exit(0);
