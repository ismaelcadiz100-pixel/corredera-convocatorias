# Corredera de Convocatorias
Agregador de convocatorias (empleo, empleo público, oposiciones, ayudas, becas, subvenciones) de los últimos 31 días.

- `public/`: web estática (Cloudflare Pages, proyecto `corredera-convocatorias`, dominio convocatorias.xyz).
- `public/config.js`: URL de datos, enlace del botón PayPal (1 €) y PID/WSID de Infolinks.
- `worker/worker.js`: Worker de Cloudflare `corredera-feeds` (cron cada 3 h). Descarga los feeds, guarda el JSON en KV y lo sirve con CORS. La lista de feeds vive en KV (clave `feeds`); `scripts/feeds.json` es su copia.
- `scripts/fetch-feeds.mjs`: versión local para pruebas (`node scripts/fetch-feeds.mjs`).
