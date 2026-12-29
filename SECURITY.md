# Seguridad

## Cómo avisar de un fallo
Escribe a ismaelcadiz100@gmail.com (o abre un aviso privado de seguridad en GitHub: pestaña Security > Report a vulnerability). Responderemos lo antes posible. No publiques el fallo hasta que esté corregido.

## Qué protege la web
- Es una web estática: no hay cuentas, contraseñas ni base de datos de usuarios. Lo único que se guarda del visitante (tema, guardadas, alertas) queda en su propio navegador.
- Cabeceras en `public/_headers`: HTTPS forzado con HSTS, CSP estricta sin `unsafe-inline` en scripts (se generan las huellas con `scripts/csp.mjs` en cada despliegue), `X-Frame-Options: DENY`, `nosniff`, COOP/CORP, Permissions-Policy cerrada.
- Todo texto que llega de las fuentes RSS se escapa antes de pintarse y los enlaces solo se admiten si son `http(s)`; los enlaces externos llevan `rel="noopener nofollow"`.
- Descarga de datos solo desde GitHub Actions con permisos mínimos; las acciones están fijadas por huella (SHA) y Dependabot propone las actualizaciones. CodeQL revisa el código y GitHub vigila secretos (secret scanning y push protection).
- `scripts/seguridad.mjs` (se ejecuta en cada cambio) falla si alguien añade scripts en línea en atributos, enlaces `_blank` sin `noopener`, `eval`, claves o tokens en el código.

## Reglas para quien edite
1. Nunca escribir tokens ni claves en el repositorio: van en secretos de GitHub.
2. Nada de `onclick=`/`onerror=` en el HTML: usar `addEventListener`.
3. Si se activa Infolinks, basta con poner `INFOLINKS_PID` en `public/config.js`; `scripts/csp.mjs` abre solo lo necesario.
