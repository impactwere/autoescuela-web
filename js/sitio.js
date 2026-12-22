/* Plantilla de web para autoescuelas (ImpactWere): salidas de la rotonda, tarifas, calculadora, camino, test de señales,
   horarios, profesores y preguntas. Los datos salen de window.AE (js/datos-autoescuela.js), generado a partir de la ficha del
   bot: si cambia un precio en Bot/negocio.json y se ejecuta «npm run construir», cambian a la vez la web y el asistente. */
(() => {
  const A = window.AE;
  if (!A) return;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const euros = (n) => `${Number(n).toLocaleString('es-ES', { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })}\u00a0€`;
  const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const permiso = (id) => A.permisos.find((p) => p.id === id);
  const bonos = A.bonos.filter((b) => b.practicas > 0);
  const precioBono = (p, b) => Math.round(b.practicas * p.practica * (1 - b.descuento / 100) * 100) / 100;
  const sin0 = (h) => h.replace(/^0/, '');
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- cabecera y menú
  const menu = $('menu'); const boton = $('menuBoton');
  const ponMenu = (abrir) => { menu.classList.toggle('abierto', abrir); document.body.classList.toggle('menu-abierto', abrir); document.body.style.overflow = abrir ? 'hidden' : ''; boton.setAttribute('aria-expanded', String(abrir)); boton.setAttribute('aria-label', abrir ? 'Cerrar el menú' : 'Abrir el menú'); };
  boton.onclick = () => ponMenu(!menu.classList.contains('abierto'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) ponMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('abierto')) { ponMenu(false); boton.focus(); } });
  window.SITIO = { cerrarMenu: () => ponMenu(false) };
  new IntersectionObserver(([e]) => document.body.classList.toggle('en-portada', e.isIntersecting && e.boundingClientRect.bottom > innerHeight * 0.55), { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] }).observe(document.querySelector('.hero'));

  // ---------------------------------------------------------------- permisos: las salidas y la tarifa van juntas
  const orden = ['B', 'A2', 'A1', 'AM', 'BA2'];
  const lista = [...A.permisos].sort((x, y) => (orden.indexOf(x.id) + 99) % 99 - (orden.indexOf(y.id) + 99) % 99);
  const corto = (p) => p.corto.replace(/\s*\(.*\)/, '');
  let actual = lista[0]?.id;
  $('salidas').innerHTML = lista.slice(0, 4).map((p, i) => `<button type="button" class="salida" data-salida="${i}" data-p="${esc(p.id)}" aria-pressed="false"><b>${esc(corto(p))}</b><span>${euros(p.matricula)}</span></button>`).join('');
  $('salidas').onclick = (e) => {
    const b = e.target.closest('[data-salida]'); if (!b) return; const p = permiso(b.dataset.p);
    for (const x of $('salidas').children) x.setAttribute('aria-pressed', String(x === b));
    $('heroDice').textContent = `${p.nombre}: la matrícula cuesta ${euros(p.matricula)} y cada práctica, ${euros(p.practica)}. Desde los ${p.edad} años.`;
    $('heroMatricula').querySelector('[data-rotulo]').textContent = `Matricularme ${p.combinado ? 'de los dos' : /^moto/i.test(p.corto) ? 'de la moto' : `del ${corto(p).toLowerCase()}`}`; $('heroMatricula').dataset.texto = `Quiero matricularme del ${p.corto}`;
    actual = p.id; pintarTarifa(); $('calcPermiso').value = p.id; calcular(); document.dispatchEvent(new CustomEvent('salida', { detail: Number(b.dataset.salida) }));
  };
  const estrellas = Array.from({ length: 12 }, (_, i) => `<circle cx="${(20 + Math.sin(i * Math.PI / 6) * 12).toFixed(1)}" cy="${(20 - Math.cos(i * Math.PI / 6) * 12).toFixed(1)}" r="1.9"/>`).join('');
  const placa = (texto, clase = '') => `<span class="placa ${clase}"><span class="placa-e" aria-hidden="true"><svg viewBox="0 0 40 40">${estrellas}</svg>E</span><span class="placa-n">${texto}</span></span>`;
  function pintarTarifa() {
    const p = permiso(actual); if (!p) return;
    $('selector').innerHTML = lista.map((x) => `<button type="button" aria-pressed="${x.id === actual}" data-p="${esc(x.id)}">${esc(corto(x))}</button>`).join('');
    const filas = [
      [`Cada práctica de ${A.duracionPractica} minutos`, `${euros(p.practica)}${p.practicaMoto ? ` · moto ${euros(p.practicaMoto)}` : ''}`],
      ...(!p.combinado ? bonos.map((b) => [`${b.nombre} (${b.descuento}\u00a0% menos)`, euros(precioBono(p, b))]) : []),
      ['Tasa de Tráfico, una sola vez', euros(A.tasaDGT)],
      ['Edad mínima', `${p.edad} años${p.id === 'B' ? ', teórico desde los 17' : ''}`],
    ];
    $('tarifa').innerHTML = `${placa(euros(p.matricula), 'placa-grande')}
      <div class="tarifa-txt"><h3>${esc(p.nombre)}</h3><p>${esc(p.nota)}</p><button class="btn" type="button" data-chat data-texto="${esc(`Quiero matricularme del ${p.corto}`)}">Matricularme</button></div>
      <ul class="lineas">${filas.map(([a, b]) => `<li><span>${esc(a)}</span><b>${b}</b></li>`).join('')}</ul>`;
  }
  $('selector').onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) { actual = b.dataset.p; pintarTarifa(); $('selector').querySelector(`[data-p="${actual}"]`)?.focus(); $('calcPermiso').value = actual; calcular(); } };
  pintarTarifa();
  // tabla con todos los permisos (los bonos con su precio calculado igual que en la tarifa)
  const b10 = bonos.find((b) => b.practicas === 10) || bonos[0]; const b20 = bonos.find((b) => b.practicas === 20) || bonos[1];
  $('tablaPrecios').querySelector('tbody').innerHTML = lista.map((p) => `<tr><th scope="row">${esc(p.corto)}</th><td>${euros(p.matricula)}</td><td>${euros(p.practica)}${p.practicaMoto ? ` · moto ${euros(p.practicaMoto)}` : ''}</td><td>${!p.combinado && b10 ? euros(precioBono(p, b10)) : '—'}</td><td>${!p.combinado && b20 ? euros(precioBono(p, b20)) : '—'}</td><td>${p.edad} años</td></tr>`).join('');
  $('avisoPrecios').innerHTML = `Incluye ${esc(A.matriculaIncluye)}.${A.preciosNota ? ` <b>Precios ${esc(A.preciosNota)}</b>: confírmalos en la oficina o por WhatsApp.` : ''}`;

  // ---------------------------------------------------------------- calculadora
  const MEDIA = { B: [15, 25], BA2: [20, 32], A2: [8, 14], A1: [8, 12], AM: [3, 6] };
  $('calcForm').addEventListener('submit', (e) => e.preventDefault());
  $('calcPermiso').innerHTML = lista.map((p) => `<option value="${esc(p.id)}">${esc(p.nombre)}</option>`).join('');
  /** El coste de n prácticas con la mejor combinación de bonos y sueltas. */
  function mejorPrecio(p, n) {
    let mejor = { total: n * p.practica, partes: n ? [[`${n} práctica${n > 1 ? 's' : ''} suelta${n > 1 ? 's' : ''}`, n * p.practica]] : [] };
    const prueba = (resto, usados) => {
      const sueltas = resto * p.practica;
      const total = usados.reduce((s, b) => s + precioBono(p, b), 0) + sueltas;
      if (total < mejor.total - 0.001) mejor = { total, partes: [...usados.map((b) => [b.nombre, precioBono(p, b)]), ...(resto ? [[`${resto} práctica${resto > 1 ? 's' : ''} suelta${resto > 1 ? 's' : ''}`, sueltas]] : [])] };
      for (const b of bonos) if (b.practicas <= resto && usados.length < 3) prueba(resto - b.practicas, [...usados, b]);
    };
    prueba(n, []);
    return mejor;
  }
  function calcular() {
    const p = permiso($('calcPermiso').value) || lista[0];
    const n = Number($('calcPracticas').value);
    $('calcPracticasN').textContent = n;
    const m = MEDIA[p.id];
    $('calcMedia').textContent = m ? `Para ${/^moto/i.test(p.corto) ? 'la' : 'el'} ${p.corto.replace(/^./, (c) => c.toLowerCase())} lo normal son entre ${m[0]} y ${m[1]} prácticas.` : '';
    const pr = p.combinado ? { total: n * p.practica, partes: n ? [[`${n} prácticas de coche`, n * p.practica]] : [] } : mejorPrecio(p, n);
    const lineas = [['Matrícula', p.matricula], ...pr.partes, ...($('calcTasa').checked ? [['Tasa de Tráfico', A.tasaDGT]] : [])];
    $('calcLineas').innerHTML = lineas.map(([a, b]) => `<div class="linea"><span>${esc(a)}</span><span>${euros(b)}</span></div>`).join('');
    $('calcTotal').textContent = euros(lineas.reduce((s, [, b]) => s + b, 0));
    $('calcNota').textContent = `${p.combinado ? `Las prácticas de moto van aparte, a ${euros(p.practicaMoto)}. ` : ''}Es orientativo. Cuántas prácticas haces lo decides con tu profesor: no hay un mínimo obligatorio.`;
    $('calcMatricula').dataset.texto = `Quiero matricularme del ${p.corto}`;
  }
  for (const id of ['calcPermiso', 'calcPracticas', 'calcTasa']) $(id).addEventListener('input', calcular);
  calcular();

  // ---------------------------------------------------------------- el camino: cuatro etapas y una carretera que las une
  // textos de la web (más concretos que los del bot, que los dice en una línea); si la ficha tiene otro proceso, se usa el suyo
  const ETAPAS = [
    ['Hoy', 'Te matriculas', 'Por WhatsApp, en cuatro preguntas, o en la oficina. Desde ese día tienes el teórico online.'],
    ['3 a 5 semanas', 'Apruebas el teórico', 'Tests ilimitados en el móvil y clases en el aula. Cuando vas preparado, te presentamos en Tráfico.'],
    ['15 a 25 prácticas', 'Conduces', 'Con tu profesor de siempre, por las calles donde te examinarás. Las reservas tú por WhatsApp.'],
    ['Cuando estés', 'Te examinas', 'Cuando tu profesor te ve listo. Si no sale a la primera, la tasa incluye una segunda convocatoria.'],
  ];
  const etapas = (A.proceso || []).length === 4 ? ETAPAS : (A.proceso || []).map((t, i) => [`Paso ${i + 1}`, t, '']);
  $('pasos').innerHTML = etapas.map(([k, h, t]) => `<li class="etapa"><span class="hito">${esc(k)}</span><h3>${esc(h)}</h3><p>${esc(t)}</p></li>`).join('');
  const via = $('via'); const trazos = [...via.querySelectorAll('path')]; const movil = via.querySelector('.via-coche'); let largo = 0;
  function trazar() {
    const s = $('como-funciona').getBoundingClientRect(); const w = s.width; const h = s.height; via.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const estrecho = w < 761; const pts = [[estrecho ? 52 : w * 0.72, -60]];
    [...$('pasos').children].forEach((li, i) => { const r = li.getBoundingClientRect(); pts.push([estrecho ? (i % 2 ? 66 : 40) : w * (i % 2 ? 0.27 : 0.73), r.top - s.top + r.height / 2]); });
    pts.push([estrecho ? 52 : w * 0.5, h + 60]);
    let d = `M${pts[0]}`; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1]; const [x, y] = pts[i]; const m = (y - b) * 0.55; d += `C${a} ${b + m} ${x} ${y - m} ${x} ${y}`; }
    for (const p of trazos) p.setAttribute('d', d); largo = trazos[0].getTotalLength(); conducir();
  }
  function conducir() {
    if (!largo) return; const s = $('como-funciona').getBoundingClientRect(); const y = reducido ? s.height * 0.8 : Math.min(s.height + 40, Math.max(-40, innerHeight * 0.56 - s.top));
    let a = 0; let b = largo; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (trazos[0].getPointAtLength(m).y < y) a = m; else b = m; }
    const p = trazos[0].getPointAtLength(a); const q = trazos[0].getPointAtLength(Math.min(largo, a + 4)); const g = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
    movil.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${g.toFixed(1)})`);
    [...$('pasos').children].forEach((li) => { const r = li.getBoundingClientRect(); li.classList.toggle('pasada', reducido || r.top + r.height * 0.35 < innerHeight * 0.62); });
  }
  new ResizeObserver(trazar).observe($('como-funciona')); let cuadro = 0;
  addEventListener('scroll', () => { cuadro ||= requestAnimationFrame(() => { cuadro = 0; const r = $('como-funciona').getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) conducir(); }); }, { passive: true });

  // ---------------------------------------------------------------- test de señales (dibujadas aquí)
  const flecha = [0, 120, 240].map((g) => `<g transform="rotate(${g} 100 100)"><path d="M100 48a52 52 0 0 1 43 23" fill="none" stroke="#fff" stroke-width="16"/><path fill="#fff" d="M158 60l-2 38-32-19z"/></g>`).join('');
  const TEST = [
    ['Un triángulo boca abajo, blanco, con el borde rojo', '<path d="M12 28h176L100 182z" fill="#fff" stroke="#c8102e" stroke-width="22" stroke-linejoin="round"/>', '¿Qué te pide esta señal?', ['Ceder el paso', 'Parar siempre', 'No pasar'], 'Cedes el paso y, si no viene nadie, sigues sin parar.'],
    ['Un círculo azul con el borde rojo y dos barras rojas en aspa', '<circle cx="100" cy="100" r="86" fill="#0a4da2" stroke="#c8102e" stroke-width="20"/><path d="M42 42l116 116M158 42L42 158" stroke="#c8102e" stroke-width="18"/>', '¿Puedes parar un momento aquí?', ['No, ni parar', 'Sí, pero sin aparcar', 'Solo de noche'], 'Con aspa no puedes parar ni aparcar. Con una sola barra, parar sí.'],
    ['Un círculo azul con tres flechas blancas que giran', `<circle cx="100" cy="100" r="96" fill="#fff"/><circle cx="100" cy="100" r="90" fill="#0a4da2"/>${flecha}`, 'Entras en una rotonda. ¿Quién tiene prioridad?', ['El que ya está dentro', 'El que entra', 'El que viene más deprisa'], 'El que ya circula por la rotonda pasa primero.'],
    ['Un rombo amarillo con el borde blanco', '<rect x="37" y="37" width="126" height="126" rx="9" transform="rotate(45 100 100)" fill="#fff" stroke="#1a1c1f" stroke-width="4"/><rect x="55" y="55" width="90" height="90" rx="5" transform="rotate(45 100 100)" fill="#ffc21a" stroke="#1a1c1f" stroke-width="3"/>', '¿Qué te dice este rombo?', ['Que tienes prioridad', 'Que hay obras', 'Que hay peligro'], 'Vas por una calzada con prioridad en los cruces.'],
    ['Un círculo rojo con una barra blanca horizontal', '<circle cx="100" cy="100" r="96" fill="#fff"/><circle cx="100" cy="100" r="89" fill="#c8102e"/><rect x="34" y="80" width="132" height="40" rx="3" fill="#fff"/>', '¿Puedes entrar en esta calle?', ['No, está prohibido', 'Sí, si no viene nadie', 'Solo si vives en ella'], 'Es entrada prohibida: nadie entra por ese lado.'],
  ];
  let n = 0; let bien = 0; const chapa = $('chapa'); const mezcla = [[0, 1, 2], [1, 0, 2], [2, 1, 0], [1, 2, 0], [2, 0, 1]];
  function pregunta() {
    const [alt, svg, q, op] = TEST[n]; chapa.setAttribute('aria-label', alt); chapa.innerHTML = `<svg viewBox="0 0 200 200">${svg}</svg>`; $('testPregunta').textContent = q; $('testDice').textContent = `Señal ${n + 1} de ${TEST.length}`;
    $('testOpciones').innerHTML = mezcla[n].map((i) => `<button type="button" data-o="${i}">${esc(op[i])}</button>`).join('');
  }
  function acaba() {
    chapa.setAttribute('aria-label', `${bien} de ${TEST.length}`); chapa.innerHTML = `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="96" fill="#fff"/><circle cx="100" cy="100" r="82" fill="none" stroke="#c8102e" stroke-width="20"/><text x="100" y="134" text-anchor="middle" font-size="96" font-weight="800" fill="#1a1c1f">${bien}</text></svg>`;
    $('testPregunta').textContent = bien === TEST.length ? 'Todas bien. Ya puedes ir a por el de verdad.' : bien >= 3 ? `${bien} de ${TEST.length}. Vas encaminado.` : `${bien} de ${TEST.length}. Para eso están las clases.`;
    $('testDice').textContent = 'El examen del permiso B tiene 30 preguntas y puedes fallar 3.';
    $('testOpciones').innerHTML = '<button type="button" class="lleno" data-chat data-texto="Quiero matricularme">Empezar el teórico</button><button type="button" data-otra>Repetir el test</button>';
  }
  $('testOpciones').onclick = (e) => {
    if (e.target.closest('[data-otra]')) { n = 0; bien = 0; pregunta(); $('testOpciones').querySelector('button').focus(); return; }
    const b = e.target.closest('[data-o]'); if (!b || b.disabled) return; const si = b.dataset.o === '0'; if (si) bien++;
    for (const x of $('testOpciones').children) { x.disabled = true; if (x.dataset.o === '0') x.classList.add('si'); } if (!si) b.classList.add('no');
    chapa.classList.remove('gira', 'tiembla'); void chapa.offsetWidth; chapa.classList.add(si ? 'gira' : 'tiembla'); $('testDice').innerHTML = `<b>${si ? 'Correcto.' : 'No.'}</b> ${esc(TEST[n][4])}`;
    $('testOpciones').insertAdjacentHTML('beforeend', `<button type="button" class="lleno" data-sigue>${n < TEST.length - 1 ? 'Siguiente señal' : 'Ver el resultado'}</button>`); const s = $('testOpciones').querySelector('[data-sigue]'); s.focus({ preventScroll: true });
    s.onclick = () => { n++; if (n < TEST.length) pregunta(); else acaba(); $('testOpciones').querySelector('button').focus({ preventScroll: true }); };
  };
  pregunta();

  // ---------------------------------------------------------------- teórico, prácticas y profesores
  const diaHoy = new Date().getDay();
  $('horarioAula').querySelector('tbody').innerHTML = (A.teorico?.horario || []).map((c) => `<tr${c.dia === diaHoy ? ' class="hoy"' : ''}><th scope="row">${DIAS[c.dia]}${c.dia === diaHoy ? ', hoy' : ''}</th><td>${sin0(c.hora)}–${sin0(c.fin)}</td><td>${esc(c.tema)}</td></tr>`).join('');
  const P = A.practicas;
  const fin = (h) => { const [a, b] = h.split(':').map(Number); const t = a * 60 + b + A.duracionPractica; return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  $('textoPracticas').textContent = `De lunes a viernes de ${sin0(P.horas[0])} a ${fin(P.horas.at(-1))}${P.dias.includes(6) && P.horasSabado?.length ? ` y los sábados de ${sin0(P.horasSabado[0])} a ${fin(P.horasSabado.at(-1))}` : ''}. Salen de la autoescuela y pasan por las calles y rotondas donde te examinarás.`;
  $('flota').innerHTML = (A.profesores || []).map((pr) => `<div class="profe">${placa(esc(pr.nombre.toUpperCase()))}<p><b>${esc(pr.coche.replace(/\s*\(.*\)/, ''))}</b>${/\(([^)]+)\)/.test(pr.coche) ? `, ${esc(pr.coche.match(/\(([^)]+)\)/)[1])}` : ''}</p></div>`).join('');
  if ($('pro')) $('pro').innerHTML = (A.otrosPermisos || []).map((o) => `<button type="button" data-chat data-texto="${esc(`Información sobre el ${o.nombre}`)}">${esc(o.corto || o.nombre)}</button>`).join('');

  // ---------------------------------------------------------------- el asistente: un panel de mensajes de carretera, punto a punto
  const pB = permiso('B') || A.permisos[0]; const leds = $('leds'); const x = leds.getContext('2d');
  const MENSAJES = [['¿CUÁNTO CUESTA', 'EL DE COCHE?', 1], [`MATRÍCULA ${pB.matricula} €`, `PRÁCTICA ${pB.practica} €`], ['QUIERO CAMBIAR', 'MI PRÁCTICA', 1], ['DIME QUÉ DÍA', 'TE VIENE BIEN'], ['SON LAS 23:40', '¿SEGUÍS AHÍ?', 1], ['AQUÍ ESTAMOS', 'CUÉNTANOS']];
  const COL = 128; const FIL = 32; const paso = 1200 / COL; const dibujo = document.createElement('canvas'); dibujo.width = COL; dibujo.height = FIL; const z = dibujo.getContext('2d', { willReadFrequently: true });
  function puntos(k) {
    z.clearRect(0, 0, COL, FIL); z.fillStyle = '#fff'; z.textAlign = 'center'; z.textBaseline = 'alphabetic';
    MENSAJES[k].slice(0, 2).forEach((t, i) => { let s = 15; do z.font = `800 ${s}px Overpass, sans-serif`; while (z.measureText(t).width > COL - 6 && --s > 7); z.fillText(t, COL / 2, 14 + i * 15); });
    return z.getImageData(0, 0, COL, FIL).data;
  }
  function pintaLeds(k, avance) {
    const d = puntos(k); x.fillStyle = '#0c0e10'; x.fillRect(0, 0, 1200, 300); const on = new Path2D(); const off = new Path2D(); const lim = avance * (COL + 8);
    for (let j = 0; j < FIL; j++) for (let i = 0; i < COL; i++) { const e = d[(j * COL + i) * 4 + 3] > 118 && i < lim; const p = e ? on : off; const cx = (i + 0.5) * paso; const cy = (j + 0.5) * paso; p.moveTo(cx + 4, cy); p.arc(cx, cy, e ? 4.1 : 2.4, 0, 7); }
    x.fillStyle = '#24272a'; x.fill(off); x.fillStyle = MENSAJES[k][2] ? '#ffffff' : '#ffb21a'; x.fill(on);
  }
  let k = reducido ? 1 : 0; let reloj = 0; let t0 = 0; let visto = -1;
  const late = (t) => { t0 ||= t; const q = (t - t0) / 1000; const av = Math.min(1, Math.round(Math.min(1, q / 0.7) * 24) / 24); if (av !== visto) { pintaLeds(k, av); visto = av; } if (q > 2.9) { k = (k + 1) % MENSAJES.length; t0 = 0; visto = -1; } reloj = requestAnimationFrame(late); };
  document.fonts.load('800 15px Overpass').finally(() => { pintaLeds(k, 1); if (!reducido) new IntersectionObserver(([e]) => { cancelAnimationFrame(reloj); if (e.isIntersecting) { t0 = 0; reloj = requestAnimationFrame(late); } }).observe(leds); });

  // ---------------------------------------------------------------- documentación y preguntas
  const fmt = (s) => esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>');
  const limpio = (s) => String(s).replace(/\s*\p{Extended_Pictographic}\uFE0F?/gu, '').replaceAll('{tasa}', euros(A.tasaDGT)).replaceAll('{examenExtra}', euros(A.examenExtra));
  $('docs').innerHTML = (A.documentacion || []).map((d) => `<li>${esc(d)}</li>`).join('');
  const PREG = [
    ['cuanto_tarda', '¿Cuánto se tarda en sacar el carnet?'], ['intensivo', '¿Hacéis cursos intensivos?'], ['cuantas_practicas', '¿Cuántas prácticas necesito?'],
    ['psicotecnico', '¿Necesito el psicotécnico?'], ['suspenso', '¿Y si suspendo?'], ['automatico', '¿Tenéis coche automático?'],
    ['recoger', '¿Me recogéis para las prácticas?'], ['lugar_examen', '¿Dónde son los exámenes?'], ['traslado', 'Vengo de otra autoescuela'],
    ['teorico_aprobado', 'Ya tengo el teórico aprobado'], ['pago_metodo', '¿Cómo se paga?'], ['idioma', '¿Puedo examinarme en otro idioma?'],
  ];
  $('acordeon').innerHTML = PREG.map(([id, q]) => { const f = A.faqs.find((y) => y.id === id); return f ? `<details><summary>${esc(q)}</summary><p>${fmt(limpio(f.texto))}</p></details>` : ''; }).join('');

  // ---------------------------------------------------------------- horario de la oficina (con el día de hoy marcado)
  // Días seguidos con el mismo horario van en una fila («Lunes a viernes»); encima, si está abierta ahora.
  const ahora = new Date(); const hoy = ahora.getDay();
  const tramos = (d) => A.horarioOficina[d] || [];
  const txtTramos = (t) => (t.length ? t.map(([a, b]) => `${sin0(a)} a ${sin0(b)}`).join(' y ') : 'Cerrado');
  const grupos = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) { const c = txtTramos(tramos(d)); const g = grupos.at(-1); if (g && g.c === c) g.dias.push(d); else grupos.push({ c, dias: [d] }); }
  const nombreGrupo = (ds) => (ds.length === 1 ? DIAS[ds[0]] : ds.length === 2 && ds[0] === 6 ? 'Sábados y domingos' : `${DIAS[ds[0]]} a ${DIAS[ds.at(-1)].toLowerCase()}`);
  const min = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
  const m = ahora.getHours() * 60 + ahora.getMinutes();
  const abierta = tramos(hoy).some(([a, b]) => m >= min(a) && m < min(b));
  let proxima = '';
  if (!abierta) {
    for (let i = 0; i < 8 && !proxima; i++) {
      const d = (hoy + i) % 7; const t = tramos(d).find(([a]) => i > 0 || min(a) > m);
      if (t) proxima = `abre ${i === 0 ? 'hoy' : i === 1 ? 'mañana' : `el ${DIAS[d].toLowerCase()}`} a las ${sin0(t[0])}`;
    }
  }
  const cierra = abierta ? tramos(hoy).find(([a, b]) => m >= min(a) && m < min(b))[1] : '';
  $('horas').innerHTML = `<p class="estado-oficina ${abierta ? 'si' : 'no'}"><i aria-hidden="true"></i>${abierta ? `Abierta ahora: cierra a las ${sin0(cierra)}` : `Cerrada ahora${proxima ? `: ${proxima}` : ''}`}</p>`
    + grupos.map((g) => `<div${g.dias.includes(hoy) ? ' class="hoy"' : ''}><span>${nombreGrupo(g.dias)}</span><span>${g.c}</span></div>`).join('');

  // ---------------------------------------------------------------- mapa y opiniones (enlaces de la ficha)
  // El mapa de Google solo se carga al pulsar (antes no se pide nada a Google). La nota de Google solo
  // aparece si la ficha trae una real (valoracion.nota): nunca se inventa.
  if (A.mapa) $('comoLlegar').href = A.mapa;
  const resenas = A.resenas || A.mapa;
  if (resenas) for (const id of ['opLeer', 'opEscribir']) $(id).href = resenas;
  if (A.valoracion && A.valoracion.nota) $('opNota').textContent = `${String(A.valoracion.nota).replace('.', ',')} de 5 en Google${A.valoracion.total ? `, con ${A.valoracion.total} opiniones` : ''}:`;
  $('verMapa').addEventListener('click', () => {
    const q = $('mapa');
    q.innerHTML = `<iframe src="${A.mapaEmbed}" title="Mapa de Google con la oficina de ${esc(A.nombre)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>`;
    q.classList.add('abierto');
  });
})();
