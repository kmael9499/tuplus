// La postulación se envía directo a la API de TUPLUS Partners: los textos no deben
// decir que se prepara un mensaje en WhatsApp ni mencionar al AdminPanel como destino.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const { parseHTML } = require('linkedom');

const locales = ['es', 'en', 'zh', 'ru', 'pt', 'fr', 'ja', 'de'];
const normalize = (text) => text.trim().replace(/\s+/g, ' ');
const load = (files) => {
  const context = vm.createContext({ window: {} });
  context.window.window = context.window;
  for (const file of files) vm.runInContext('var window = this.window;' + (file === 'i18n-data.js' ? require('./helpers/i18n-data.cjs')('public/js') : fs.readFileSync('public/js/' + file, 'utf8')), context);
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

// Sin botón flotante: WhatsApp queda en el pie de página.
assert.equal(socios.querySelector('a.pm-wa'), null, 'Volvió el botón flotante de WhatsApp');
const footerWa = socios.querySelector('footer a.tf-social-whatsapp');
assert.ok(footerWa && footerWa.getAttribute('href').startsWith('https://wa.me/'), 'Falta WhatsApp en el pie');
checks += 2;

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

// Socios: los textos describen solo lo que pide el formulario
const fields = [...socios.querySelectorAll('#sc-form [name]')].map((f) => f.getAttribute('name'));
assert.deepEqual(fields, ['nombre', 'correo', 'telefono', 'territorio_id', 'experiencia', 'disponibilidad', 'mensaje', 'privacidad', 'terminos'], 'Cambiaron los campos del formulario');
checks++;
assert.deepEqual(sociosTexts.filter((t) => /país|región|ciudad|distrito|ubicación|tipo de socio|especialidad|por tu cuenta|agencia|llegarías|intereses|propuesta\b.*clientes|Cuéntanos tu propuesta|Tu propuesta|un medio de contacto/i.test(t)), [],
  'La página de socios pide datos que el formulario no tiene');
checks++;
const answerTo = (question) => {
  const item = [...socios.querySelectorAll('details')].find((d) => normalize(d.querySelector('summary').textContent) === question);
  assert.ok(item, 'Falta la pregunta: ' + question);
  return normalize(item.querySelector('p').textContent);
};
assert.match(answerTo('¿Tengo que tener una empresa?'), /^No necesariamente\..*no pide datos de una empresa/);
assert.match(answerTo('¿Desde dónde puedo postular?'), /territorios con convocatoria abierta/);
checks += 2;
for (const locale of locales.slice(1)) for (const text of sociosTexts.filter((t) => /\p{L}{3}/u.test(t) && !/^(TUPLUS|PARTNERS|\+ TUPLUS)$/.test(t))) {
  assert.ok(dictionaries[locale]?.[text], `Sin traducción (${locale}): ${text}`);
  checks++;
}

// Privacidad: se corrige solo la mención al AdminPanel
const privacy = parseHTML(fs.readFileSync('dist/privacidad.html', 'utf8')).document;
assert.deepEqual(textsOf(privacy).filter((t) => /adminpanel/i.test(t)), [], 'privacidad.html todavía menciona al AdminPanel');
checks++;
const paragraph = 'Al enviar el formulario de Red de Socios, y solo después de confirmar el consentimiento, las respuestas se transmiten a TUPLUS para evaluar la postulación y se almacenan allí. La ruta de recepción de la API de TUPLUS está desplegada. El formulario no guarda borradores en este navegador ni solicita documentos de identidad, fotografías o datos bancarios. No ingreses números de DNI, RUC ni cuentas bancarias; comparte referencias comerciales solo con autorización. Los plazos de conservación, la identidad y el canal del responsable, y las demás condiciones de tratamiento están pendientes de definición y revisión antes de publicar; no se establece aquí un plazo de conservación.';
assert.ok([...privacy.querySelectorAll('p')].some((p) => normalize(p.textContent) === paragraph), 'El párrafo de postulación no es el esperado');
checks++;
for (const locale of locales.slice(1)) {
  const text = dictionaries[locale]?.[paragraph];
  assert.ok(text, `Falta la traducción de privacidad (${locale})`);
  assert.doesNotMatch(text, /adminpanel/i, `Privacidad (${locale}) menciona al AdminPanel`);
  assert.match(text, /TUPLUS[\s\S]*API[\s\S]*DNI|TUPLUS[\s\S]*TUPLUS[\s\S]*API/, `Privacidad (${locale})`);
  checks += 3;
}

console.log(`OK: textos de postulación — ${checks} comprobaciones.`);
