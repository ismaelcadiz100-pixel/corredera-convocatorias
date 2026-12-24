# Corredera de Convocatorias
Agregador de convocatorias (empleo, empleo público, oposiciones, ayudas, becas, subvenciones) de los últimos 7 días.

- `public/`: web estática (Cloudflare Pages `corredera-convocatorias`, dominio convocatorias.xyz). Se despliega sola con `.github/workflows/desplegar.yml`.
- `scripts/actualizar.mjs` + `.github/workflows/datos.yml`: cada 30 min descargan las fuentes (Bing News, Google News, BOE) desde GitHub Actions, filtran el ruido y publican `public/data/convocatorias.json` en la rama `datos`.
- Norma «10 de cada 10»: solo cuentan como fuente activa las que dan noticias; las vacías pasan a reserva y se reprueban (`scripts/candidatas.mjs` es la lista completa).
- `worker/worker.js`: Worker `corredera-feeds`, solo sirve ese JSON con CORS (con copia de respaldo en KV).
