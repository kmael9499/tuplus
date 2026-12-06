/* Secciones inferiores de la portada (ver secciones-v2.css):
   - Cómo trabajamos: los pasos avanzan solos mientras la sección está a la vista; clic o teclado eligen uno.
   - Contacto: la vista previa del mensaje se llena con lo que se escribe en el formulario. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  // -- Cómo trabajamos --
  const stage = document.querySelector('.pr2-stage');
  if (stage) {
    const steps = [...stage.querySelectorAll('.pr2-steps > li')];
    const scenes = [...stage.querySelectorAll('[data-scene]')];
    let current = 0;
    function show(index) {
      current = (index + steps.length) % steps.length;
      stage.dataset.step = String(current);
      steps.forEach((step, i) => {
        const on = i === current;
        step.classList.toggle('is-active', on);
        step.querySelector('.pr2-tab').setAttribute('aria-expanded', String(on));
      });
      scenes.forEach(scene => scene.classList.toggle('is-active', Number(scene.dataset.scene) === current));
      schedule();
    }
    // Cada paso dura STEP_MS; solo avanza mientras la sección se ve y nadie tiene el ratón encima.
    const STEP_MS = 3500;
    let timer = 0, visible = false, hovering = false;
    function schedule() {
      clearTimeout(timer);
      if (reduce.matches || !visible || hovering || document.hidden) return;
      timer = setTimeout(() => show(current + 1), STEP_MS);
    }
    steps.forEach((step, i) => {
      step.querySelector('.pr2-tab').addEventListener('click', () => show(i));
    });
    stage.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') { hovering = true; schedule(); } });
    stage.addEventListener('pointerleave', () => { hovering = false; schedule(); });
    // En pantallas táctiles, deslizar la foto cambia de paso.
    const visual = stage.querySelector('.pr2-visual');
    let startX = null;
    visual.addEventListener('pointerdown', event => { startX = event.pointerType === 'mouse' ? null : event.clientX; });
    visual.addEventListener('pointerup', event => {
      if (startX === null) return;
      const moved = event.clientX - startX;
      startX = null;
      if (Math.abs(moved) > 40) show(current + (moved < 0 ? 1 : -1));
    });
    visual.addEventListener('pointercancel', () => { startX = null; });
    document.addEventListener('visibilitychange', schedule);
    reduce.addEventListener?.('change', schedule);
    if ('IntersectionObserver' in window) {
      let first = true;
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && first) { first = false; show(0); } else schedule();
      }, {threshold: .35}).observe(stage);
    } else visible = true;
    show(0);
  }

  // -- Somos TUPLUS: radar. Un solo reloj mueve el barrido y enciende cada logo justo cuando le pasa por encima. --
  const radar = document.querySelector('.ns-radar');
  if (radar) {
    const sweep = radar.querySelector('.ns-sweep');
    const blips = [...radar.querySelectorAll('.ns-blips li')];
    const PERIOD = 6000;
    let angle = 330, last = 0, frame = 0, onScreen = false;
    const still = () => reduce.matches || document.documentElement.dataset.motion === 'off';
    function paint() {
      sweep.style.transform = `rotate(${angle - 306}deg)`;
      blips.forEach((blip, i) => {
        // Grados recorridos desde que el borde del barrido tocó este logo (van cada 360 / total).
        const past = (angle - i * 360 / blips.length + 360) % 360;
        const light = past > 354 ? (past - 354) / 6 : past < 38 ? 1 : past < 88 ? 1 - (past - 38) / 50 : 0;
        blip.style.opacity = light.toFixed(3);
        blip.style.scale = (0.82 + light * 0.18).toFixed(3);
        blip.classList.toggle('is-hit', past < 55);
      });
    }
    function tick(now) {
      if (last) angle = (angle + Math.min(100, now - last) / PERIOD * 360) % 360;
      last = now;
      paint();
      frame = requestAnimationFrame(tick);
    }
    function run() {
      cancelAnimationFrame(frame);
      last = 0;
      const moving = !still();
      radar.classList.toggle('is-scanning', moving);
      if (!moving) {
        sweep.style.removeProperty('transform');
        blips.forEach(blip => { blip.removeAttribute('style'); blip.classList.remove('is-hit'); });
        return;
      }
      paint();
      if (onScreen && !document.hidden) frame = requestAnimationFrame(tick);
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; run(); }).observe(radar);
    else onScreen = true;
    document.addEventListener('visibilitychange', run);
    document.addEventListener('tuplus:motion', run);
    reduce.addEventListener?.('change', run);
    run();
  }

})();
