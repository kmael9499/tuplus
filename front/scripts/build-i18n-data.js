'use strict';

import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
// La fuente vive fuera de public/ para no publicarla (solo se publica el resultado, js/i18n-data.js).
const sourcePath = path.resolve(frontend, '..', 'src', 'i18n', 'i18n-translations.json');
const outputPath = path.join(frontend, 'js', 'i18n-data.js');
const translations = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));

// Cada idioma va en su propio archivo (js/i18n/xx.js) y solo se descarga el que se usa.
// i18n-data.js lleva el español y la lista de paquetes con su huella (para no usar una copia vieja en caché).
const packsDir = path.join(frontend, 'js', 'i18n');
fs.rmSync(packsDir, { recursive: true, force: true });
fs.mkdirSync(packsDir, { recursive: true });

const base = {};
const packs = {};
for (const [locale, entries] of Object.entries(translations)) {
  if (locale === 'es') { base.es = entries; continue; }
  const id = JSON.stringify(locale);
  // Lo que otros archivos ya hayan añadido a ese idioma tiene prioridad sobre el paquete.
  const code = `(()=>{const all=window.TUPLUS_TRANSLATIONS||(window.TUPLUS_TRANSLATIONS={});all[${id}]=Object.assign(${JSON.stringify(entries)},all[${id}]);if(window.TUPLUS_I18N_PACKS)delete window.TUPLUS_I18N_PACKS[${id}];})();
`;
  fs.writeFileSync(path.join(packsDir, `${locale}.js`), code, 'utf8');
  base[locale] = {};
  packs[locale] = createHash('sha256').update(code).digest('hex').slice(0, 10);
}

fs.writeFileSync(
  outputPath,
  `window.TUPLUS_TRANSLATIONS = ${JSON.stringify(base)};
window.TUPLUS_I18N_PACKS = ${JSON.stringify(packs)};
`,
  'utf8'
);
