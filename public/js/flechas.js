/* Flechas flotantes: subir al inicio y bajar al final. Algunas páginas ya crean la de subir
   (home-extras.js, cotizador-extras.js); aquí se completa la que falte. Estilos en site-footer.css. */
(() => {
  'use strict';
  const TEXT = {
    es: ['Subir', 'Bajar'], en: ['Back to top', 'Go to bottom'], zh: ['回到顶部', '到底部'], ru: ['Наверх', 'Вниз'],
    pt: ['Voltar ao topo', 'Ir para o fim'], fr: ['Haut de page', 'Bas de page'], ja: ['トップへ', '一番下へ'], de: ['Nach oben', 'Nach unten']
  };
  const text = () => TEXT[(document.documentElement.lang || 'es').slice(0, 2).toLowerCase()] || TEXT.es;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  const create = (className, path) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
    document.body.appendChild(button);
    return button;
  };

  const init = () => {
    const existing = document.querySelector('.xd-top');
    const up = existing || create('xd-top', 'm6 14 6-6 6 6');
    const down = create('xd-down', 'm6 10 6 6 6-6');
    if (!existing) up.addEventListener('click', () => scrollTo({top: 0, behavior: reduce.matches ? 'instant' : 'smooth'}));
    // Con la escena de proyectos (avanza sola y corta el recorrido animado) se salta directo.
    down.addEventListener('click', () => scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: reduce.matches || document.querySelector('.tp-film') ? 'instant' : 'smooth'
    }));

    const label = () => {
      up.setAttribute('aria-label', text()[0]);
      down.setAttribute('aria-label', text()[1]);
    };
    const update = () => {
      const rest = document.documentElement.scrollHeight - innerHeight - scrollY;
      if (!existing) up.classList.toggle('on', scrollY > 500);
      down.classList.toggle('on', rest > 300);
    };
    addEventListener('scroll', update, {passive: true});
    addEventListener('resize', update);
    addEventListener('load', update);
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(document.body);
    new MutationObserver(label).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
    label();
    update();
  };

  // Tras los demás scripts diferidos, para no duplicar la flecha de subir.
  if (document.readyState === 'complete') init();
  else document.addEventListener('DOMContentLoaded', init);
})();
