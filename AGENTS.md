# Repository Guidelines

## Project Structure

The repository has three parts. `front/` is the Astro static site deployed under `/tuplus/`: pages in `front/src/pages/`, components in `front/src/components/`, shared styles and data in `front/src/styles/` and `front/src/data/`, static JS/CSS/images/audio in `front/public/` (copied to `front/dist/`), checks in `front/tests/` and build utilities in `front/scripts/`. `back/` holds the legacy Node and PHP API (see `back/README.md`) and `db/esquema/` its MySQL schema. Team guide, plan and ADRs are in `docs/` (start with `docs/GUIA_EQUIPO.md`). The root `package.json` only delegates to `front/` and `back/node/`.

## Build, Test, and Development

- `npm run instalar` (root) installs `front/` and `back/node/` dependencies.
- `npm run dev` starts Astro on port 4321; visit `http://localhost:4321/tuplus/`.
- `npm run build` generates the static site in `front/dist/`.
- `npm run preview` serves the built site locally.
- `npm test` builds the site and runs the configured Node checks.
- `npm run i18n` regenerates translation data (`front/public/js/i18n-data.js` and one file per language in `front/public/js/i18n/`) after editing `front/src/i18n/i18n-translations.json`.

## Coding Style and Naming

Follow the surrounding file's formatting; existing JavaScript commonly uses two-space indentation, semicolons, and single quotes. Use descriptive names and keep page-specific code near its page or in the corresponding `front/public/js/` or `front/public/css/` module. Astro routes use lowercase, hyphenated filenames. `.editorconfig` sets UTF-8, LF and two-space indentation; no formatter or linter is configured. Linked CSS and JS get a content hash in `?v=` at build time (`front/scripts/optimizar-dist.mjs`); no manual cache bump is needed.

## Testing

Tests use Node's built-in assertions and, where needed, `linkedom`. Name new checks `front/tests/<feature>.test.cjs` and add them to the `test` script in `front/package.json` so they run in the suite. Run `npm test` before submitting changes; individual checks can be run from `front/` with `node tests/<feature>.test.cjs` after building. No coverage threshold is configured.

## Commits and Pull Requests

Use conventional prefixes (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`) with a concise imperative subject, as described in `docs/GUIA_EQUIPO.md`. Pull requests should explain the change and its verification, link the relevant issue when available, and include screenshots for visible UI changes. Deployment to GitHub Pages runs on pushes to `main` (`withastro/action` with `path: ./front`); `pruebas.yml` runs the test suite. For Hostinger, run `npm run build:hostinger` and upload the contents of `front/dist/` (including `.htaccess`) to `public_html`.

## Configuration

Copy `front/.env.example` to `front/.env` for local overrides; never commit secrets. Local `/api` requests default to the published ERP, so forms can reach the live service. Set `TUPLUS_API_PROXY_TARGET` to a local ERP when needed and restart Astro.
