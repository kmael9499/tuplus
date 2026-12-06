// Cada idioma viaja en su propio archivo: en español no se descarga ninguno y al cambiar se pide solo ese.
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path'), assert = require('node:assert/strict');
const { parseHTML } = require('linkedom');
const js = path.resolve(__dirname, '..', 'dist', 'js');
const read = (file) => fs.readFileSync(path.join(js, file), 'utf8');
const source = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'src', 'i18n', 'i18n-translations.json'), 'utf8'));
const locales = Object.keys(source).filter((locale) => locale !== 'es');
const [key, english] = Object.entries(source.en).find(([k, v]) => k !== v && k === k.trim().replace(/\s+/g, ' '));
const russian = source.ru[key];

assert.ok(fs.statSync(path.join(js, 'i18n-data.js')).size < 10000, 'i18n-data.js no debe llevar todos los idiomas');

function page(saved) {
  const { window, document } = parseHTML(`<html><body><p id="t">${key}</p><p id="own" data-i18n="prueba.propia"></p></body></html>`);
  const requested = [], store = new Map(saved ? [['tuplus-language', saved]] : []), events = [];
  const head = document.head || document.documentElement;
  head.appendChild = (node) => { requested.push(node); return node; };
  Object.defineProperty(document, 'currentScript', { configurable: true, value: { src: 'https://ejemplo.test/js/i18n.js?v=abc' } });
  document.addEventListener('tuplus:language-change', (e) => events.push(e.detail.locale));
  const context = vm.createContext({ window, document, URL, Node: window.Node, NodeFilter: { SHOW_TEXT: 4 }, MutationObserver: window.MutationObserver, CustomEvent: window.CustomEvent,
    localStorage: { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) } });
  vm.runInContext(read('i18n-data.js'), context);
  // Otro archivo de traducciones añade textos antes de que llegue el paquete: no se deben perder
  vm.runInContext("for (const l of ['en','ru']) window.TUPLUS_TRANSLATIONS[l]['prueba.propia'] = 'extra-' + l;", context);
  vm.runInContext(read('i18n.js'), context);
  const arrive = (node) => {
    const [, locale] = /i18n\/(\w+)\.js\?v=[0-9a-f]{10}$/.exec(node.src);
    vm.runInContext(read(`i18n/${locale}.js`), context);
    node.onload();
  };
  const text = (id) => document.getElementById(id).textContent;
  return { api: window.TUPLUS_I18N, requested, store, events, arrive, text };
}

// En español no se pide ningún paquete
let p = page();
assert.equal(p.requested.length, 0);
assert.equal(p.text('t'), key);

// Al elegir un idioma se pide solo el suyo y se aplica al llegar
p.api.setLocale('en');
assert.equal(p.requested.length, 1);
assert.equal(p.requested[0].src.split('?')[0], 'https://ejemplo.test/js/i18n/en.js');
p.arrive(p.requested[0]);
assert.equal(p.api.locale, 'en');
assert.equal(p.text('t'), english);
assert.equal(p.text('own'), 'extra-en');
assert.equal(p.store.get('tuplus-language'), 'en');
assert.equal(p.events.at(-1), 'en');
p.api.setLocale('es');
assert.equal(p.text('t'), key);
p.api.setLocale('en');
assert.equal(p.requested.length, 1, 'un paquete ya cargado no se vuelve a pedir');
assert.equal(p.text('t'), english);

// Idioma guardado: se pide al abrir la página
p = page('ru');
assert.equal(p.requested.length, 1);
assert.equal(p.store.get('tuplus-language'), 'ru', 'la preferencia no se pisa mientras carga');
p.arrive(p.requested[0]);
assert.equal(p.text('t'), russian);

// Dos cambios seguidos: gana el último, llegue en el orden que llegue
p = page();
p.api.setLocale('en');
p.api.setLocale('ru');
p.arrive(p.requested[1]);
p.arrive(p.requested[0]);
assert.equal(p.api.locale, 'ru');
assert.equal(p.text('t'), russian);

// Si falla la descarga, la página se queda como estaba y se puede reintentar
p = page();
p.api.setLocale('en');
p.requested[0].onerror();
assert.equal(p.api.locale, 'es');
assert.equal(p.text('t'), key);
p.api.setLocale('en');
assert.equal(p.requested.length, 2);

// Todos los paquetes existen y traen su idioma completo
for (const locale of locales) {
  const context = vm.createContext({ window: {} });
  vm.runInContext('var window = this.window;' + read(`i18n/${locale}.js`), context);
  assert.deepEqual({ ...context.window.TUPLUS_TRANSLATIONS[locale] }, source[locale], locale);
}
console.log(`OK: traducciones por idioma — ${locales.length} paquetes, carga bajo demanda, orden y fallo de red.`);
