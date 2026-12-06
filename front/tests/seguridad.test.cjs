// La CSP no admite estilos en línea arbitrarios (solo los del propio sitio, por huella) y Hostinger recibe los avisos.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), assert = require('node:assert/strict');
const { parseHTML } = require('linkedom');
const dist = path.resolve(__dirname, '..', 'dist');
const hash = (text) => "'sha256-" + crypto.createHash('sha256').update(text, 'utf8').digest('base64') + "'";
const styleSrc = (policy) => policy.split(';').map((d) => d.trim()).find((d) => d.startsWith('style-src '));

const htaccess = fs.readFileSync(path.join(dist, '.htaccess'), 'utf8');
const header = /Header always set Content-Security-Policy "([^"]+)"/.exec(htaccess)[1];
let checks = 0;
for (const file of fs.readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('.html'))) {
  const { document } = parseHTML(fs.readFileSync(path.join(dist, file), 'utf8'));
  const meta = document.querySelector('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  assert.doesNotMatch(meta, /unsafe-inline/, file);
  assert.doesNotMatch(meta, /report-uri/, `${file}: report-uri no funciona en <meta>`);
  const styles = [
    ...[...document.querySelectorAll('style')].map((node) => node.textContent),
    ...[...document.querySelectorAll('[style]')].map((node) => node.getAttribute('style')),
  ];
  // El navegador lee los saltos de línea de Windows como saltos simples
  for (const text of styles.map((s) => s.split(String.fromCharCode(13)).join(''))) for (const policy of [meta, header]) {
    assert.ok(styleSrc(policy).includes(hash(text)), `${file}: estilo sin autorizar: ${text.slice(0, 60)}`); checks++;
  }
}
// Ningún script puede crear estilos en línea desde texto: la CSP los bloquearía
for (const file of fs.readdirSync(path.join(dist, '..', 'public', 'js'), { recursive: true }).filter((f) => f.endsWith('.js') && !f.startsWith('vendor'))) {
  const code = fs.readFileSync(path.join(dist, '..', 'public', 'js', file), 'utf8');
  assert.doesNotMatch(code, /<style|[\s"'`]style=\?["'$]|setAttribute\(\s*["']style["']/, `${file}: estilo en línea creado desde un script`); checks++;
}
assert.doesNotMatch(header, /unsafe-inline/);
assert.match(header, /report-uri \/(tuplus\/)?csp-report\.php/);
assert.ok(fs.existsSync(path.join(dist, 'csp-report.php')), 'falta el receptor de avisos');
// Apache rechaza líneas de configuración de más de 8190 bytes
for (const line of htaccess.split('\n')) assert.ok(Buffer.byteLength(line) < 8000, `línea de .htaccess demasiado larga: ${Buffer.byteLength(line)} bytes`);
console.log(`OK: CSP sin estilos libres — ${checks} comprobaciones; avisos hacia csp-report.php.`);
