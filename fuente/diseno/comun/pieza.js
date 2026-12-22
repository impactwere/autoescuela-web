// Lo que comparten las piezas interactivas: cuándo dibujar, a qué resolución y qué hacer si no se puede.
export const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const limita = (x, a, b) => Math.min(b, Math.max(a, x));
export const mezcla = (a, b, t) => a + (b - a) * t;
export const suave = (t) => t * t * (3 - 2 * t);
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Llama a dibuja(dt, t) solo mientras «caja» está en pantalla y la pestaña visible. Con «reducir movimiento» no hay bucle:
// se dibuja una vez y cada vez que alguien llama a pinta().
export function bucle(caja, dibuja) {
  let visible = false; let id = 0; let antes = 0; let t = 0;
  const paso = (ahora) => {
    const dt = Math.min(0.05, (ahora - antes) / 1000 || 0.016); antes = ahora; t += dt;
    dibuja(dt, t);
    id = visible && !document.hidden && !quieto ? requestAnimationFrame(paso) : 0;
  };
  const arranca = () => { if (!id && visible && !document.hidden) { antes = performance.now(); id = requestAnimationFrame(paso); } };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) arranca(); }, { rootMargin: '80px' }).observe(caja);
  document.addEventListener('visibilitychange', arranca);
  return { pinta() { if (quieto) { cancelAnimationFrame(id); id = requestAnimationFrame((a) => { antes = a - 16; paso(a); }); } else arranca(); } };
}

// Avisa cuando cambia el tamaño de una caja (y una vez al empezar)
export function alMedir(caja, f) {
  const mide = () => { const r = caja.getBoundingClientRect(); if (r.width && r.height) f(r.width, r.height); };
  new ResizeObserver(mide).observe(caja); mide();
}

// Avance de una sección alta con contenido fijo: 0 al empezar a fijarse, 1 al soltarse
export function avance(seccion) {
  const r = seccion.getBoundingClientRect(); const largo = r.height - innerHeight;
  return largo <= 0 ? 0 : limita(-r.top / largo, 0, 1);
}

// Hace una cosa la primera vez que un elemento entra en pantalla
export function alVer(el, f, umbral = 0.35) {
  if (!el) return;
  const o = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { o.disconnect(); f(e.target); } }, { threshold: umbral });
  o.observe(el);
}

// Pone un texto y un encargo en el botón que lleva al chat
export function encargo(boton, texto, frase) { if (!boton) return; const s = boton.querySelector('[data-rotulo]') || boton; s.textContent = texto; boton.dataset.texto = frase; }
