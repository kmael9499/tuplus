# front/

El sitio web de TUPLUS hecho con Astro. Se publica en GitHub Pages (`/tuplus/`) y en Hostinger (raíz del dominio).

```
front/
├─ src/
│  ├─ pages/            páginas (.astro). Las URL finales son .html
│  │  ├─ index.astro            portada
│  │  ├─ cotizador.astro        cotizador de 5 pasos
│  │  ├─ partner.astro          Red Partner y postulación
│  │  ├─ socios-comerciales.astro
│  │  ├─ red-socios.astro       redirige enlaces antiguos a partner.html#postulacion
│  │  ├─ privacidad.astro, 404.astro
│  │  └─ soluciones/            web, commerce, systems, automation, data-security
│  ├─ components/       pie de página, música de fondo y estilos del menú
│  ├─ styles/           CSS de esos componentes
│  ├─ i18n/             textos traducidos (fuente de las traducciones)
│  └─ data/             países del formulario de contacto
├─ public/              se copia tal cual a dist/
│  ├─ css/, js/         estilos y scripts de cada página
│  ├─ js/i18n/          paquetes de traducción por idioma (generados)
│  ├─ js/vendor/        jsPDF alojado en el sitio
│  ├─ imagenes/         imágenes WebP y logotipos SVG (marca/)
│  └─ fonts/, audio/
├─ scripts/             integraciones del build (minificado, CSP, Hostinger, traducciones)
├─ tests/               pruebas en Node (leen dist/ y public/)
├─ astro.config.mjs
└─ .env.example         destino del proxy /api en desarrollo
```

## Comandos

Desde esta carpeta: `npm run dev`, `npm run build`, `npm run build:hostinger`, `npm run preview`, `npm test` y `npm run i18n`. Desde la raíz funcionan igual.

## Qué hace cada build

- Minifica CSS y JS y les pone una huella en `?v=` (`scripts/optimizar-dist.mjs`). No hace falta cambiar versiones a mano.
- Agrega la CSP a cada página y genera el `.htaccess` con cabeceras, HTTPS, compresión, caché y página 404 (`scripts/seguridad-navegador.mjs`).

## API en desarrollo

`npm run dev` redirige `/api` al ERP publicado (`https://tuplusadminpanel.onrender.com`). Para usar un ERP local, copia `.env.example` como `.env` en esta carpeta, pon `TUPLUS_API_PROXY_TARGET=http://127.0.0.1:8080` y reinicia Astro. Un error `ECONNREFUSED` quiere decir que no hay ningún servicio en ese destino.
