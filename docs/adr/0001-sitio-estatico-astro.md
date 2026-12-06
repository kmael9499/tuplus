# 0001. Sitio estático con Astro

## Contexto

La web tiene que publicarse gratis en GitHub Pages y también en Hostinger. Ninguno de los dos ejecuta Node en este plan.

## Decisión

El sitio se hace con Astro y sale como archivos estáticos. `build.format: 'file'` genera URL que terminan en `.html`, y `base` es `/tuplus` en GitHub Pages y `/` en Hostinger (`npm run build:hostinger`).

## Consecuencias

- Todo lo que necesite guardar datos va a un servicio aparte (el ERP y la API de Partners).
- Las rutas internas son relativas; en local hay que entrar por `/tuplus/` con la barra final.
