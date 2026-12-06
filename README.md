# TUPLUS

Sitio web de TUPLUS (agencia digital, Perú): **web pública** con portada, cinco páginas de soluciones, **cotizador** de 5 pasos (varias monedas, cupón, PDF y envío por WhatsApp) y **Red de Socios** con su formulario de postulación. Está traducido a 8 idiomas y se publica en GitHub Pages y en Hostinger.

> Antes de nada, lee [`docs/GUIA_EQUIPO.md`](docs/GUIA_EQUIPO.md).

## Estructura

```
tuplus/
├─ front/             el sitio web (Astro, salida estática)
├─ back/              API antigua (Node + Express y PHP). El sitio publicado ya no la usa
├─ db/                esquema SQL de MySQL para back/
├─ docs/              guía del equipo, plan, decisiones técnicas y notas
├─ .github/           publicación en GitHub Pages y pruebas automáticas
└─ package.json       atajos para ejecutar todo desde la raíz
```

Cada parte instala sus propias dependencias: `front/` y `back/node/` tienen su `package.json` y su `package-lock.json`.

## Requisitos

Node.js 22.23.4 o superior (GitHub Actions usa Node 24), npm, Git y VS Code. MySQL solo hace falta si vas a levantar `back/`.

## Primeros pasos

```bash
git clone https://github.com/kmael9499/tuplus.git
cd tuplus
npm run instalar      # instala front/ y back/node/
npm run dev           # abre http://localhost:4321/tuplus/
```

## Comandos

Se ejecutan desde la raíz del repositorio.

| Comando | Qué hace |
|---|---|
| `npm run instalar` | Instala las dependencias de `front/` y `back/node/` |
| `npm run dev` | Levanta el sitio en http://localhost:4321/tuplus/ con recarga automática |
| `npm run dev:back` | Levanta la API antigua en http://localhost:8080 (necesita MySQL y `back/node/.env`) |
| `npm run build` | Compila el sitio para GitHub Pages en `front/dist/` |
| `npm run build:hostinger` | Compila para Hostinger (raíz del dominio) en `front/dist/` |
| `npm run preview` | Sirve `front/dist/` para revisarlo antes de publicar |
| `npm test` | Compila y corre todas las pruebas de `front/tests/` |
| `npm run i18n` | Regenera las traducciones desde `front/src/i18n/i18n-translations.json` |

Si prefieres trabajar dentro de `front/`, los mismos comandos funcionan ahí (`cd front` y luego `npm run dev`).

## Publicación

- **GitHub Pages:** cada push a `main` compila `front/` y lo publica en `/tuplus/` (`.github/workflows/deploy.yml`). En paralelo corre `pruebas.yml`, que ejecuta `npm test` y revisa la sintaxis de `back/node/`.
- **Hostinger:** `npm run build:hostinger` y sube **el contenido** de `front/dist/` a `public_html`, incluido el archivo oculto `.htaccess`. Para una subcarpeta: `npm run build:hostinger -- /tuplus`.

## Dónde cambiar cosas

| Qué | Archivo |
|---|---|
| WhatsApp, URL de las API y pagos | `front/public/js/config.js` |
| Tarifas y lógica del cotizador | `front/public/js/cotizador.js`, `front/public/js/quote-core.js` |
| Países y monedas | `front/public/js/countries.js`, `front/public/js/currencies.js` |
| Cupón del cotizador | `front/public/js/cotizador-cupon.js` |
| Pie de página y redes sociales | `front/src/components/SiteFooter.astro` |
| Traducciones | `front/src/i18n/i18n-translations.json` y luego `npm run i18n` |
| Tema claro y oscuro | `front/public/js/theme.js`, `front/public/css/theme.css` |
| Orígenes permitidos por la CSP | `ORIGENES` en `front/scripts/seguridad-navegador.mjs` |

## Estado

| Parte | Estado |
|---|---|
| Sitio público (12 páginas, 8 idiomas) | En producción |
| Cotizador | Guarda cotizaciones y valida cupones en el ERP (`apiUrl`). Si el ERP no responde, sigue con WhatsApp y PDF |
| Red de Socios | Las postulaciones van a la API de Partners (`partnersApiUrl`) |
| `back/` y `db/` | Se conservan como referencia. El sitio publicado no los usa |
| Pendientes de seguridad | Ver [`docs/plan/PLAN_SEGURIDAD.md`](docs/plan/PLAN_SEGURIDAD.md) |
