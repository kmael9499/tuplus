// La música de fondo debe arrancar con el gesto que el navegador acepta: en pantallas táctiles
// no sirven pointerdown ni touchstart, solo el final del toque (pointerup, touchend o click).
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path'), assert = require('node:assert/strict');
const { parseHTML } = require('linkedom');

const source = [...parseHTML(fs.readFileSync('dist/index.html', 'utf8')).document.querySelectorAll('script')]
  .map((s) => s.textContent).find((t) => t.includes('tuplus-global-audio-time'));
assert.ok(source, 'Falta el script de la música en index.html');

const tick = () => new Promise((resolve) => setImmediate(resolve));
function page() {
  const element = () => Object.assign(new EventTarget(), { dataset: {}, style: { setProperty() {} }, hidden: true, setAttribute() {}, focus() {}, contains: () => false });
  const elements = {};
  const state = { allowed: false, attempts: 0 };
  const audio = Object.assign(element(), { paused: true, currentTime: 0, duration: 60, volume: 1, muted: false });
  // Igual que el navegador: play() se rechaza mientras no esté permitido
  audio.play = () => {
    state.attempts++;
    audio.paused = false;
    if (state.allowed) return Promise.resolve();
    return Promise.resolve().then(() => { audio.paused = true; throw new Error('NotAllowedError'); });
  };
  elements['tuplus-global-audio'] = audio;
  const window = new EventTarget();
  const document = Object.assign(new EventTarget(), { getElementById: (id) => (elements[id] ||= element()) });
  const storage = { getItem: () => null, setItem() {} };
  vm.runInContext(source, vm.createContext({ window, document, localStorage: storage, sessionStorage: storage }));
  return { window, audio, state };
}

(async () => {
  let checks = 0;
  for (const type of ['pointerup', 'touchend', 'click', 'pointerdown', 'keydown', 'scroll']) {
    const { window, audio, state } = page();
    await tick();
    assert.ok(audio.paused, 'sin permiso no debe sonar al cargar');
    state.allowed = true;
    window.dispatchEvent(new Event(type));
    await tick();
    assert.equal(audio.paused, false, `la música no arranca con "${type}"`);
    const attempts = state.attempts;
    for (const other of ['pointerup', 'touchend', 'click', 'scroll']) window.dispatchEvent(new Event(other));
    assert.equal(state.attempts, attempts, 'una vez sonando no debe volver a intentarlo');
    checks += 3;
  }
  // Si el navegador rechaza el intento al bajar la pantalla, el siguiente toque todavía funciona
  const { window, audio, state } = page();
  await tick();
  window.dispatchEvent(new Event('scroll'));
  await tick();
  assert.ok(audio.paused);
  state.allowed = true;
  window.dispatchEvent(new Event('touchend'));
  await tick();
  assert.equal(audio.paused, false);
  checks += 2;
  // Todas las páginas llevan un solo reproductor, con una ruta que apunta al archivo de música
  const pages = fs.readdirSync('dist', { recursive: true }).filter((file) => file.endsWith('.html'));
  assert.ok(pages.length >= 12, 'faltan páginas en dist');
  for (const file of pages) {
    const players = parseHTML(fs.readFileSync(path.join('dist', file), 'utf8')).document.querySelectorAll('audio#tuplus-global-audio');
    assert.equal(players.length, 1, `${file} no tiene la música (o la tiene repetida)`);
    const source = players[0].getAttribute('src').split('?')[0];
    assert.ok(fs.existsSync(path.join('dist', path.dirname(file), source)), `${file}: no existe ${source}`);
    checks += 2;
  }
  console.log(`OK: música de fondo — ${checks} comprobaciones en ${pages.length} páginas.`);
})().catch((error) => { console.error(error); process.exit(1); });
