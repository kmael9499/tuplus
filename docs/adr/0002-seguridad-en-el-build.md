# 0002. Cabeceras de seguridad generadas en el build

## Contexto

GitHub Pages no deja configurar cabeceras HTTP, y la auditoría pidió CSP y protección contra incrustar la web en iframes.

## Decisión

`front/scripts/seguridad-navegador.mjs` corre en cada build. Mete la CSP y la `Referrer-Policy` como `<meta>` en cada página y genera `dist/.htaccess` con las cabeceras reales para Hostinger.

## Consecuencias

- No se permiten estilos en línea ni scripts de orígenes que no estén en `ORIGENES`.
- En GitHub Pages solo actúan los `<meta>`; la protección completa está en Hostinger.
- Detalle en `docs/seguridad/CABECERAS.md`.
