# 0003. jsPDF alojado en el propio sitio

## Contexto

El cotizador genera un PDF con jsPDF. Cargarlo desde un CDN obligaba a confiar en un servidor ajeno.

## Decisión

Se guarda una copia en `front/public/js/vendor/jspdf.umd.min.js` (versión 2.5.1). Su SHA-512 está anotado en `LEEME.md` de esa carpeta.

## Consecuencias

- La CSP no necesita permitir el CDN.
- La comprobación del hash es manual por ahora. Automatizarla está en el plan de seguridad (punto 2.1).
