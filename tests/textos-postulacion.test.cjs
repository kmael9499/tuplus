// La postulación se envía directo a la API de TUPLUS Partners: los textos no deben
// decir que se prepara un mensaje en WhatsApp ni mencionar al AdminPanel como destino.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const { parseHTML } = require('linkedom');

const locales = ['es', 'en', 'zh', 'ru', 'pt', 'fr', 'ja', 'de'];
const normalize = (text) => text.trim().replace(/\s+/g, ' ');
const load = (files) => {
  const context = vm.createContext({ window: {} });
  context.window.window = context.window;
  for (const file of files) vm.runInContext('var window = this.window;' + fs.readFileSync('public/js/' + file, 'utf8'), context);
  return context.window.TUPLUS_TRANSLATIONS;
};
const textsOf = (document) => {
  const texts = [];
  const walker = document.createTreeWalker(document.body, 4);
  let node;
  while ((node = walker.nextNode())) {
    if (node.parentElement?.closest('script,style,svg,noscript,[translate="no"],a[href^="https://wa.me/"]')) continue;
    const text = normalize(node.nodeValue || '');
    if (text) texts.push(text);
  }
  return texts;
};
let checks = 0;

// Socios Comerciales
const socios = parseHTML(fs.readFileSync('dist/socios-comerciales.html', 'utf8')).document;
const sociosTexts = textsOf(socios);
assert.deepEqual(sociosTexts.filter((t) => /whatsapp|mensaje/i.test(t)), [], 'La página de socios todavía habla de un mensaje o de WhatsApp');
checks++;

const dictionaries = load(['i18n-data.js', 'socios-translations.js', 'site-translations.js']);
for (const locale of locales.slice(1)) {
  const translated = sociosTexts.map((t) => dictionaries[locale]?.[t]).filter(Boolean);
  assert.deepEqual(translated.filter((t) => /whatsapp/i.test(t)), [], `Traducción con WhatsApp (${locale})`);
  checks++;
}

const floating = socios.querySelector('a.pm-wa');
assert.ok(floating && floating.getAttribute('href').startsWith('https://wa.me/'), 'Falta el botón flotante de WhatsApp');
checks++;

const faq = [...socios.querySelectorAll('details')].find((d) => normalize(d.querySelector('summary').textContent) === '¿Mi postulación se envía automáticamente?');
assert.ok(faq, 'Falta la pregunta sobre el envío');
assert.match(faq.querySelector('p').textContent, /Enviar postulación/);
checks += 2;

// Partner
const partner = parseHTML(fs.readFileSync('dist/partner.html', 'utf8')).document;
assert.deepEqual(textsOf(partner).filter((t) => /adminpanel/i.test(t)), [], 'partner.html todavía menciona al AdminPanel');
checks++;

const partnerDictionaries = load(['i18n-data.js', 'partner-translations.js', 'partner-application-translations.js']);
for (const locale of locales) {
  for (const key of ['partner.a4', 'application.privacySubmission', 'application.49']) {
    const text = partnerDictionaries[locale]?.[key];
    assert.ok(text, `Falta ${key} (${locale})`);
    assert.doesNotMatch(text, /adminpanel/i, `${key} (${locale}) menciona al AdminPanel`);
    assert.match(text, key === 'partner.a4' ? /API/ : /TUPLUS/, `${key} (${locale})`);
    checks += 3;
  }
}

// El texto sin JavaScript debe coincidir con el que muestra la página traducida al español
for (const element of partner.querySelectorAll('[data-i18n="partner.a4"], [data-i18n="application.privacySubmission"]')) {
  assert.equal(normalize(element.textContent), partnerDictionaries.es[element.getAttribute('data-i18n')]);
  checks++;
}
// El resto del aviso legal se conserva
assert.equal(partnerDictionaries.es['application.privacySubmission'],
  'Al enviar, tus respuestas se transmiten a TUPLUS y se almacenan para evaluar la postulación. Los plazos de conservación y demás condiciones están pendientes de revisión antes de publicar.');
checks++;

console.log(`OK: textos de postulación — ${checks} comprobaciones.`);
