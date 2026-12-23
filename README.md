# Corredera de Convocatorias
Agregador estático de convocatorias (empleo, empleo público, oposiciones, ayudas, becas, subvenciones) de los últimos 31 días.

- `scripts/feeds.json`: lista de feeds RSS (añade los que quieras).
- `scripts/fetch-feeds.mjs`: descarga, normaliza y escribe `public/data/convocatorias.json` (sin dependencias, Node 20).
- `.github/workflows/actualizar.yml`: cada 3 h actualiza datos y despliega en Cloudflare Pages.
- `public/config.js`: URL del botón PayPal (1 €) y datos de Infolinks.
- Secretos de GitHub necesarios para desplegar: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; variable `CF_PAGES_PROJECT`.
