// Datos de traducción completos para las pruebas: i18n-data.js y todos los paquetes de idioma.
const fs = require('node:fs'), path = require('node:path');
module.exports = (jsDir) => [
  fs.readFileSync(path.join(jsDir, 'i18n-data.js'), 'utf8'),
  ...fs.readdirSync(path.join(jsDir, 'i18n')).map((file) => fs.readFileSync(path.join(jsDir, 'i18n', file), 'utf8')),
].join(String.fromCharCode(10, 59, 10));
