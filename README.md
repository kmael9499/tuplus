# TUPLUS — Sitio web, cotizador y Red de Socios

Sitio de TUPLUS hecho con **Astro** (salida estática). Se publica en **GitHub Pages** (`/tuplus/`) y en **Hostinger** (raíz del dominio). Incluye la portada, cinco páginas de soluciones, el cotizador web de 5 pasos (varias monedas, cupón, PDF y envío por WhatsApp), la Red Partner con su postulación, Socios Comerciales, privacidad y 404. Está traducido a 8 idiomas.

## Requisitos

- Node.js 22.23.4 o superior (GitHub Actions compila con Node 24).

## Comandos

```bash
npm install               # instalar dependencias
npm run dev               # servidor local con recarga: http://localhost:4321/tuplus/
npm run build             # genera el sitio en dist/
npm run preview           # sirve dist/ para revisarlo
npm test                  # compila y ejecuta todas las pruebas de tests/
npm run build:hostinger   # compila para Hostinger (raíz del dominio) en dist/
npm run i18n              # regenera las traducciones desde src/i18n/i18n-translations.json
```

## Publicación

- **GitHub Pages:** cada push a `main` compila y publica el sitio (`.github/workflows/deploy.yml`). Ejecuta `npm test` antes de subir.
- **Hostinger:** `npm run build:hostinger` y sube **el contenido** de `dist/` a `public_html`, incluido el archivo oculto `.htaccess`. Activa el SSL del dominio: el `.htaccess` obliga a usar HTTPS. Para una subcarpeta, usa `node scripts/build-hostinger.mjs /tuplus`.

Cada build:

- minifica CSS y JS y les pone una huella de contenido en `?v=` (`scripts/optimizar-dist.mjs`), así que no hace falta cambiar versiones a mano;
- añade la política de seguridad (CSP) a cada página y genera el `.htaccess` con cabeceras, HTTPS, compresión, caché y página 404 (`scripts/seguridad-navegador.mjs`). Si agregas una API externa, súmala en `ORIGENES` de ese archivo o el navegador la bloqueará. Las páginas no pueden llevar estilos en línea: los estilos van en archivos CSS.

## Estructura

```
src/
  pages/                  Páginas (.astro). Las URL finales son .html (build.format: 'file')
    index.astro           Portada
    cotizador.astro       Cotizador
    partner.astro         Red Partner y formulario de postulación
    socios-comerciales.astro
    red-socios.astro      Redirección de enlaces antiguos a partner.html#postulacion
    privacidad.astro, 404.astro
    soluciones/           web, commerce, systems, automation, data-security
  components/             Pie de página, música de fondo y estilos del menú compartidos
  styles/                 CSS de esos componentes
  i18n/                   Textos traducidos (fuente de las traducciones)
  data/                   Datos compartidos (países del formulario de contacto)
public/                   Se copia tal cual a dist/
  css/, js/               Estilos y scripts de cada página (soluciones/ = páginas de soluciones)
  js/i18n/                Paquetes de traducción por idioma (generados)
  js/vendor/              Librerías de terceros alojadas en el sitio (jsPDF)
  imagenes/               Imágenes WebP por sección y logotipos SVG (marca/)
  fonts/, audio/          Fuentes locales y música de fondo
scripts/                  Integraciones del build y utilidades (Hostinger, traducciones)
tests/                    Pruebas en Node (leen dist/ y public/)
backend/                  Backend antiguo (Node + Express, PHP y MySQL). Ver backend/README.md
docs/                     Notas de seguridad, idiomas y fuentes fotográficas
```

## Dónde cambiar cosas

| Qué | Archivo |
|---|---|
| Número de WhatsApp, URL de las API y pagos | `public/js/config.js` |
| Tarifas y lógica del cotizador | `public/js/cotizador.js`, `public/js/quote-core.js` |
| Países y monedas | `public/js/countries.js`, `public/js/currencies.js` |
| Cupón del cotizador | `public/js/cotizador-cupon.js` |
| Pie de página y redes sociales | `src/components/SiteFooter.astro`, `src/styles/site-footer.css` |
| Traducciones | `src/i18n/i18n-translations.json` y luego `npm run i18n` |
| Textos propios del cotizador traducidos | `public/js/quote-translations.js` |
| Tema claro/oscuro | `public/js/theme.js`, `public/css/theme.css` |

## API

El cotizador guarda las cotizaciones y valida cupones en el panel ERP (`apiUrl` en `public/js/config.js`); las postulaciones de socios van a la API de Partners (`partnersApiUrl`). Si el ERP no responde, el cotizador sigue funcionando con WhatsApp y la descarga en PDF.

En desarrollo, `npm run dev` redirige `/api` al ERP publicado (`https://tuplusadminpanel.onrender.com`): los formularios enviados desde la web local también llegan a ese ERP. Para usar un ERP local, copia `.env.example` como `.env`, define `TUPLUS_API_PROXY_TARGET=http://127.0.0.1:8080` y reinicia Astro. `npm run preview` no redirige `/api`: ahí los cupones y descuentos del cotizador no cargan. Un error `ECONNREFUSED` indica que no hay ningún servicio en ese destino.

## Backend antiguo

`backend/` conserva la API anterior (Node + Express y PHP) y la base MySQL; el sitio publicado ya no la usa. Su instalación se explica en `backend/README.md`. No incluye las rutas de descuentos, cupones ni postulaciones del ERP.
