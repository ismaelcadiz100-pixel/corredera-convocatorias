# Corredera de Convocatorias
Agregador de convocatorias (empleo, empleo público, oposiciones, ayudas, becas, subvenciones) de los últimos 7 días.

- `public/`: web estática (Cloudflare Pages `corredera-convocatorias`, dominio convocatorias.xyz). Se despliega sola con `.github/workflows/desplegar.yml`.
- `scripts/actualizar.mjs` + `.github/workflows/datos.yml`: sin parar (una vuelta cada ~15 min) descargan las fuentes (Google News y los boletines y datos oficiales de `scripts/candidatas.mjs`) desde GitHub Actions, filtran el ruido y publican `public/data/convocatorias.json` en la rama `datos`.
- Norma «10 de cada 10»: solo cuentan como fuente activa las que dan al menos 3 noticias en 7 días y de medios fiables (`scripts/medios-revisados.json`, `scripts/filtros.mjs`); las demás pasan a reserva y se reprueban (`scripts/candidatas.mjs` es la lista completa).
- `worker/worker.js` + `worker/feeds.toml`: Worker `corredera-feeds`, solo sirve ese JSON con CORS (con copia de respaldo en KV). Se despliega solo desde GitHub (`.github/workflows/feeds.yml`).
