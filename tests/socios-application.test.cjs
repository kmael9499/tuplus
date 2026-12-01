const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { parseHTML } = require('linkedom');
const tick = () => new Promise(resolve => setImmediate(resolve));
(async () => {
  const { document, window } = parseHTML(fs.readFileSync('dist/socios-comerciales.html', 'utf8'));
  const form = document.querySelector('#sc-form');
  const field = name => form.querySelector(`[name="${name}"]`);
  for (const el of form.querySelectorAll('[name]')) Object.defineProperty(el, 'value', { value: '', writable: true });
  form.reportValidity = () => true;
  form.reset = () => {};
  const requests = [];
  // La API responde { datos: [...] }
  let reply = { status: 200, data: { datos: [{ id: 1, nombre: 'Lima', estado: 'abierta' }, { id: 2, nombre: 'Cusco', estado: 'cerrada' }] } };
  let fail = false;
  const plazos = [];
  const espiarPlazo = (fn, ms) => { plazos.push(ms); return setTimeout(fn, ms); };
  const context = vm.createContext({ document, AbortController, setTimeout: espiarPlazo, clearTimeout,
    fetch: async (url, options) => {
      requests.push({ url, options });
      if (fail) throw new TypeError('offline');
      return { status: reply.status, ok: reply.status < 300, json: async () => reply.data };
    }
  });
  vm.runInContext(fs.readFileSync('public/js/socios-application.js', 'utf8'), context);
  await tick();
  assert.equal(requests[0].url, 'https://tuplus-partners-api.onrender.com/api/territorios');
  assert.ok(plazos.includes(90000), 'el plazo debe cubrir el arranque del plan gratuito');
  const politica = document.querySelector('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  assert.match(politica, /connect-src[^;]*https:\/\/tuplus-partners-api\.onrender\.com/);
  assert.doesNotMatch(politica, /railway/);
  const opciones = name => [...field(name).querySelectorAll('option')].map(o => o.getAttribute('value'));
  assert.deepEqual(opciones('experiencia'), ['', 'sin_experiencia', 'menos_1', '1_3', 'mas_3']);
  assert.deepEqual(opciones('disponibilidad'), ['', 'hasta_5', '5_10', '10_20', 'mas_20']);
  for (const name of ['experiencia', 'disponibilidad', 'privacidad', 'terminos']) assert.ok(field(name).hasAttribute('required'), name);
  for (const name of ['privacidad', 'terminos']) assert.ok(!field(name).hasAttribute('checked'), `${name} no viene marcado`);
  assert.equal(field('mensaje').getAttribute('maxlength'), '500');
  assert.match(field('territorio_id').textContent, /Lima/);
  assert.doesNotMatch(field('territorio_id').textContent, /Cusco/);
  for (const [name, value] of Object.entries({ nombre: 'Prueba', correo: 'test@example.com', telefono: '(999) 999-999', territorio_id: '1', experiencia: '1_3', disponibilidad: '5_10', mensaje: ' Quiero participar ' })) field(name).value = value;
  field('privacidad').checked = field('terminos').checked = true;
  const send = () => form.dispatchEvent(new window.Event('submit', { cancelable: true }));
  reply = { status: 202, data: { mensaje: 'Recibimos tu postulación.' } };
  send(); send();
  assert.equal(form.querySelector('[type="submit"]').disabled, true);
  await tick();
  assert.equal(requests.length, 2);
  assert.match(requests[1].url, /\/api\/postulaciones$/);
  assert.deepEqual(JSON.parse(requests[1].options.body), {
    nombre: 'Prueba', correo: 'test@example.com', telefono: '999999999', territorioId: 1,
    experiencia: '1_3', disponibilidad: '5_10', motivo: 'Quiero participar',
    consentimiento: { privacidad: true, terminos: true, version: 'v1.0' }
  });
  assert.equal(document.querySelector('#sc-msg').hidden, false);
  assert.match(document.querySelector('#sc-msg').textContent, /no garantiza.*ni te autoriza/);
  for (const status of [400, 422]) {
    reply = { status, data: { errores: { correo: ['Correo inválido'] }, error: 'Revisa tus datos' } };
    send(); await tick();
    assert.match(document.querySelector('#sc-error').textContent, /Correo inválido/);
    assert.match(document.querySelector('#sc-error').textContent, /Revisa tus datos/);
    assert.equal(document.querySelector('#sc-msg').hidden, true);
  }
  reply = { status: 400, data: { error: 'Revisa los campos marcados.', detalles: { telefono: 'Escribe solo números, con 9 a 15 dígitos.' } } };
  send(); await tick();
  assert.match(document.querySelector('#sc-error').textContent, /Revisa los campos marcados/);
  assert.match(document.querySelector('#sc-error').textContent, /9 a 15 dígitos/);
  reply = { status: 409, data: { error: 'La convocatoria no está abierta.', detalles: { campo: 'territorioId' } } };
  send(); await tick();
  assert.equal(document.querySelector('#sc-error').textContent, 'La convocatoria no está abierta.');
  field('terminos').checked = false; reply = { status: 400, data: { error: 'Revisa los campos marcados.' } };
  send(); await tick();
  assert.equal(JSON.parse(requests.at(-1).options.body).consentimiento.terminos, false, 'se envía lo que marcó la persona');
  field('terminos').checked = true;
  fail = true; send(); await tick();
  assert.match(document.querySelector('#sc-error').textContent, /Intenta de nuevo en unos minutos/);
  assert.equal(form.querySelector('[type="submit"]').disabled, false);
  document.querySelector('#sc-retry').click(); await tick();
  assert.equal(field('territorio_id').disabled, true);
  assert.equal(document.querySelector('#sc-retry').hidden, false);
  fail = false; reply = { status: 200, data: { datos: [] } };
  document.querySelector('#sc-retry').click(); await tick();
  assert.match(document.querySelector('#sc-territorios-status').textContent, /No hay territorios/);
  assert.equal(form.querySelector('[type="submit"]').disabled, true);
  console.log('OK: territorios abiertos, JSON, envío único, confirmación, 400/422, red y convocatoria vacía.');
})().catch(error => { console.error(error); process.exitCode = 1; });
