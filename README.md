# Corredera de Convocatorias
Agregador de convocatorias (empleo, empleo público, oposiciones, ayudas, becas, subvenciones) de los últimos 31 días.

- `public/`: web estática (Cloudflare Pages, proyecto `corredera-convocatorias`, dominio convocatorias.xyz).
- `public/config.js`: URL de datos, enlace del botón PayPal (1 €) y PID/WSID de Infolinks.
- `worker/worker.js`: Worker de Cloudflare `corredera-feeds` (cron cada 3 h). Descarga los feeds, guarda el JSON en KV y lo sirve con CORS. La lista de feeds vive en KV (clave `feeds`); `scripts/feeds.json` es su copia.
- `scripts/fetch-feeds.mjs`: versión local para pruebas (`node scripts/fetch-feeds.mjs`).

Nota: el plan gratuito de Workers permite 50 subrequests por ejecución, así que los feeds se procesan en partes de 40 (tres cron a :07, :17 y :27 cada 3 h) y `/` compone el resultado. Hay más feeds en KV (83) que en `scripts/feeds.json`; la lista viva está en KV (clave `feeds`).
