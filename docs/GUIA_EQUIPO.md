# Guía del equipo

Lo que hay que saber para trabajar en TUPLUS sin romper la web publicada.

## 1. Instalación en Windows

1. Instala Node.js 22.23.4 o superior (recomendado 24 LTS) desde nodejs.org.
2. Instala Git y VS Code.
3. Clona el repositorio y entra a la carpeta:
   ```bash
   git clone https://github.com/kmael9499/tuplus.git
   cd tuplus
   npm run instalar
   ```
4. Levanta el sitio con `npm run dev` y abre http://localhost:4321/tuplus/ (con la barra final; sin ella los estilos no cargan).

Si vas a probar contra un ERP local, copia `front/.env.example` como `front/.env` y cambia `TUPLUS_API_PROXY_TARGET`. Sin ese archivo, `/api` apunta al ERP publicado en Render y los formularios que envíes desde tu máquina llegan de verdad.

## 2. Dónde va cada cosa

| Quiero cambiar... | Carpeta |
|---|---|
| Una página | `front/src/pages/` |
| Pie de página, audio o menú compartido | `front/src/components/` |
| Estilos o scripts de una página | `front/public/css/` y `front/public/js/` |
| Imágenes | `front/public/imagenes/` (en WebP) |
| Textos traducidos | `front/src/i18n/i18n-translations.json` y luego `npm run i18n` |
| La API antigua | `back/node/` o `back/php/` |
| Tablas de MySQL | `db/esquema/` |
| Documentación | `docs/` |

Las páginas usan rutas relativas (`css/...`, `js/...`). No muevas archivos dentro de `front/public/` sin cambiar también las páginas que los cargan y correr `npm test`.

## 3. Git

1. Actualiza antes de empezar: `git pull`.
2. Crea una rama por tarea: `git checkout -b feat/cotizador-cupon`.
3. Commits cortos y en imperativo, con prefijo: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`.
   Ejemplo: `fix(cotizador): corregir el total con IGV`.
4. Antes de subir: `npm test`. Si falla, no se sube.
5. Sube la rama y abre un pull request hacia `main`. Explica qué cambiaste, cómo lo probaste y agrega capturas si cambia algo visible.

Todo lo que entra a `main` se publica solo en GitHub Pages.

## 4. Reglas

- Nunca subas `.env`, contraseñas ni claves. Solo los `.env.example`.
- No pongas estilos en línea (`style="..."`) en las páginas ni los crees desde un script con HTML: la CSP los bloquea. Usa un archivo CSS o `elemento.style`.
- Si agregas un servicio externo (API, fuente, script), súmalo en `ORIGENES` de `front/scripts/seguridad-navegador.mjs`.
- No inventes testimonios, clientes ni casos: la web no tiene ninguno real todavía.
- Los nombres TuPlus y WhatsApp no se traducen.
- Si agregas una prueba, nómbrala `front/tests/<tema>.test.cjs` y súmala al script `test` de `front/package.json`.

## 5. Publicar

| Destino | Cómo |
|---|---|
| GitHub Pages | Merge a `main`. La acción compila `front/` y publica en `/tuplus/` |
| Hostinger | `npm run build:hostinger` y sube el contenido de `front/dist/` (incluido `.htaccess`) a `public_html` |

Después de publicar en Hostinger, revisa con `curl -I https://tudominio.com/` que salgan las cabeceras de seguridad.

## 6. Glosario

| Palabra | Qué significa |
|---|---|
| ERP | Sistema de planificación de recursos empresariales. Aquí es el panel donde llegan las cotizaciones |
| CSP | Política de seguridad de contenido: la lista de lo que el navegador puede cargar |
| `base` | La carpeta donde vive el sitio: `/tuplus` en GitHub Pages y `/` en Hostinger |
| Huella `?v=` | Código que el build agrega a cada CSS y JS para que el navegador no use una copia vieja |
| i18n | Internacionalización: las traducciones del sitio |
| SRI | Integridad de subrecursos: comprobar que un archivo de terceros no fue cambiado |
