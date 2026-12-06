# 0004. Repositorio dividido en front, back y db

## Contexto

El sitio, la API antigua y el SQL estaban mezclados en la raíz (`src/`, `public/`, `backend/`). Era difícil saber qué se publicaba y qué no.

## Decisión

- `front/`: todo el sitio Astro, con su `package.json`, pruebas y scripts.
- `back/`: la API antigua (`node/` y `php/`).
- `db/esquema/`: los archivos SQL numerados en el orden en que se ejecutan.
- La raíz solo tiene configuración, documentación y atajos (`package.json`).

GitHub Pages compila `front/` con `path: ./front` en `deploy.yml`.

## Consecuencias

- El sitio publicado es idéntico al de antes: se comparó `dist/` archivo por archivo con el build anterior.
- Los comandos se pueden correr desde la raíz o desde `front/`.
- El archivo `.env` del sitio ahora va en `front/.env`.
