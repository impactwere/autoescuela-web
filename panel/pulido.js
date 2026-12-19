// generado por fuente/construir.mjs a partir de Bot/public/index.html: no editar aquí
/* pulido-v1 · capa común de los paneles: entrada al cambiar de pestaña, cifras que cuentan, gráficas que crecen
   y una etiqueta con el valor al pasar por encima (en vez del «title» del navegador, que tarda y no se ve en táctil). */
(() => {
  const cont = document.getElementById('cont');
  if (!cont) return;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tip = document.createElement('div'); tip.id = 'tip'; tip.setAttribute('aria-hidden', 'true'); document.body.appendChild(tip);
  let ultima = '';
  const pestanaActual = () => [...document.querySelectorAll('#pestanas .sel, #pestanas [aria-selected="true"]')].map((b) => b.dataset.p || b.dataset.g || b.textContent).join('|');

  // los «title» de las gráficas, el mapa de calor y la agenda pasan a ser etiquetas propias
  function etiquetas(raiz) {
    for (const t of raiz.querySelectorAll('svg title')) { const p = t.parentElement; if (p && !p.dataset.tip) { p.dataset.tip = t.textContent; p.setAttribute('aria-label', t.textContent); } t.remove(); }
    for (const e of raiz.querySelectorAll('.graf [title], .calor-g [title], .tl [title], .mapa [title], .calor [title], [data-tipable][title]')) { e.dataset.tip = e.getAttribute('title'); e.setAttribute('aria-label', e.getAttribute('title')); e.removeAttribute('title'); }
  }
  function contar(raiz) {
    for (const b of raiz.querySelectorAll('.cifra b, .cifra .v, .kpi b, .cifra strong')) {
      const n = b.firstChild; if (!n || n.nodeType !== 3) continue;
      const m = n.textContent.match(/^(\s*)(\d[\d.]*)(,\d+)?(.*)$/s); if (!m) continue;
      const fin = Number(m[2].replace(/\./g, '')); if (!fin || fin > 1e7) continue;
      const miles = m[2].includes('.'); const t0 = performance.now(); const dur = 650;
      const pinta = (v) => { n.textContent = m[1] + (miles ? v.toLocaleString('es-ES') : String(v)) + (m[3] || '') + m[4]; };
      pinta(0);
      const paso = (t) => { const k = Math.min(1, (t - t0) / dur); pinta(Math.round(fin * (1 - Math.pow(1 - k, 4)))); if (k < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
    }
  }
  function animar(raiz) {
    raiz.classList.remove('entra'); void raiz.offsetWidth; raiz.classList.add('entra');
    let i = 0;
    for (const el of raiz.querySelectorAll('.graf rect, .graf circle')) { if (el.getAttribute('fill') === 'none' || el.getAttribute('fill') === 'transparent') continue; el.classList.add('crece'); el.style.animationDelay = `${Math.min(i++, 40) * 14}ms`; }
    for (const el of raiz.querySelectorAll('.graf path, .graf polyline, .graf line:not(.eje)')) {
      const f = el.getAttribute('fill'); if (f && f !== 'none') { el.classList.add('aparece'); continue; }
      if (el.getAttribute('stroke-dasharray') || el.closest('[class*="rej"]')) continue;
      el.setAttribute('pathLength', '1'); el.classList.add('traza');
    }
    if (!reducido) contar(raiz);
  }
  new MutationObserver(() => {
    etiquetas(cont);
    const p = pestanaActual();
    if (p !== ultima) { ultima = p; if (!reducido) animar(cont); }
  }).observe(cont, { childList: true });
  etiquetas(cont); ultima = pestanaActual();

  // etiqueta flotante
  let actual = null;
  const coloca = (x, y) => {
    const r = tip.getBoundingClientRect(); let L = x + 14, T = y - r.height - 12;
    if (L + r.width > innerWidth - 8) L = x - r.width - 14; if (T < 8) T = y + 18;
    tip.style.transform = `translate(${Math.round(L)}px,${Math.round(T)}px)`;
  };
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest?.('[data-tip]'); if (el === actual) return;
    actual?.classList.remove('tip-on'); actual = el;
    if (!el) { tip.classList.remove('ver'); return; }
    el.classList.add('tip-on'); tip.textContent = el.dataset.tip; tip.classList.add('ver'); coloca(e.clientX, e.clientY);
  });
  document.addEventListener('pointermove', (e) => { if (actual) coloca(e.clientX, e.clientY); }, { passive: true });
  document.addEventListener('scroll', () => { actual?.classList.remove('tip-on'); actual = null; tip.classList.remove('ver'); }, true);
})();
