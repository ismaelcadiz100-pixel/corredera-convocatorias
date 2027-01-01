// Prepara el borrador del boletín semanal con las convocatorias nuevas de los últimos 7 días.
// NO envía nada: deja boletin.html (para pegar en el correo) y boletin.txt en la carpeta de salida (por defecto ./boletin-salida).
// Uso: node scripts/boletin.mjs [carpeta]   (lee https://convocatorias.xyz/datos/lista.json y enlaces.json)
import { mkdirSync, writeFileSync } from 'node:fs';

const WEB = 'https://convocatorias.xyz';
const CATS = { empleo: 'Empleo', 'empleo-publico': 'Empleo público', oposiciones: 'Oposiciones', ayudas: 'Ayudas', becas: 'Becas', subvenciones: 'Subvenciones' };
const TIPOS = Object.keys(CATS), POR_CAT = 6, DIAS = 7;
const SALIDA = process.argv[2] || 'boletin-salida';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const get = async (r) => { const x = await fetch(WEB + r); if (!x.ok) throw new Error(r + ' ' + x.status); return x.json(); };

const [lista, enlaces] = await Promise.all([get('/datos/lista.json'), get('/datos/enlaces.json').catch(() => ({}))]);
const largo = (u) => (!u ? '' : u[0] === '~' ? 'https://news.google.com/rss/articles/' + u.slice(1) : /^https?:/.test(u) ? u : enlaces[u] ? largo(enlaces[u]) : '');
const desde = Date.now() - DIAS * 864e5, vistos = new Set();
const todas = lista.items
  .map((f) => ({ titulo: f[1], t: f[2] * 6e4, cat: TIPOS[f[3]], fuente: lista.fuentes[f[4]], plazas: f[6], importe: f[7], cierre: f[8], enlace: largo(f[10]) }))
  .filter((d) => d.cat && d.t >= desde && /^https?:/.test(d.enlace) && new URL(d.enlace).hostname !== 'news.google.com')
  .filter((d) => { const k = d.titulo.toLowerCase().replace(/\W+/g, ' ').trim(); if (vistos.has(k)) return false; vistos.add(k); return true; });
// Solo enlaces directos a la fuente (los de Google News son redirecciones largas). Primero las que traen datos útiles (plazas, importe, fecha de cierre) y después las más recientes.
const valor = (d) => (d.plazas ? 2 : 0) + (d.importe ? 2 : 0) + (d.cierre ? 2 : 0);
const grupos = TIPOS.map((c) => [c, todas.filter((d) => d.cat === c).sort((a, b) => valor(b) - valor(a) || b.t - a.t).slice(0, POR_CAT)]).filter(([, l]) => l.length);
if (!grupos.length) throw new Error('No hay convocatorias de los últimos ' + DIAS + ' días: no se genera boletín');

const fecha = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' });
const dato = (d) => [d.plazas ? d.plazas + ' plazas' : '', d.importe, d.cierre ? 'cierre ' + d.cierre : ''].filter(Boolean).join(' · ');
const asunto = `Convocatorias de la semana · ${fecha}`;
const html = `<!doctype html><html lang="es"><meta charset="utf-8"><title>${esc(asunto)}</title>
<body style="margin:0;background:#f4f6fa;font-family:Arial,Helvetica,sans-serif;color:#1c2530"><div style="max-width:620px;margin:0 auto;background:#fff;padding:20px">
<h1 style="font-size:22px;margin:0 0 4px;color:#0b6bcb">Convocatorias de la semana</h1><p style="margin:0 0 16px;color:#667">${esc(fecha)} · ${todas.length} convocatorias nuevas en 7 días</p>
${grupos.map(([c, l]) => `<h2 style="font-size:17px;margin:22px 0 8px;border-bottom:2px solid #dde3ee">${CATS[c]}</h2>${l.map((d) => `<p style="margin:0 0 12px"><a href="${esc(d.enlace)}" style="color:#0b6bcb;font-weight:bold;text-decoration:none">${esc(d.titulo)}</a><br><span style="font-size:13px;color:#667">${esc([dato(d), d.fuente].filter(Boolean).join(' · '))}</span></p>`).join('')}`).join('')}
<p style="margin:24px 0 8px"><a href="${WEB}/" style="background:#0b6bcb;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;display:inline-block">Ver todas en convocatorias.xyz</a></p>
<p style="font-size:12px;color:#889;margin-top:20px">Recibes este correo porque te suscribiste al boletín de Corredera de Convocatorias. <a href="__BAJA__" style="color:#889">Darte de baja</a>. Las convocatorias las publican sus fuentes oficiales: revisa siempre las bases. Aviso legal y privacidad: ${WEB}/legal</p></div></body></html>`;
const txt = `${asunto}\n\n${grupos.map(([c, l]) => `== ${CATS[c].toUpperCase()} ==\n${l.map((d) => `- ${d.titulo}${dato(d) ? ' (' + dato(d) + ')' : ''}\n  ${d.enlace}`).join('\n')}`).join('\n\n')}\n\nVer todas: ${WEB}/\nAviso legal y privacidad: ${WEB}/legal\n`;
mkdirSync(SALIDA, { recursive: true });
writeFileSync(`${SALIDA}/boletin.html`, html); writeFileSync(`${SALIDA}/boletin.txt`, txt); writeFileSync(`${SALIDA}/asunto.txt`, asunto + '\n');
console.log(`Borrador listo en ${SALIDA}/: ${grupos.reduce((n, [, l]) => n + l.length, 0)} convocatorias, asunto «${asunto}»`);
