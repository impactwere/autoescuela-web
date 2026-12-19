/* Plantilla de web para autoescuelas (ImpactWere): tarifas, calculadora, horarios, flota, permisos profesionales y preguntas.
   Todo sale de window.AE (js/datos-autoescuela.js), generado a partir de la ficha del bot: si cambia un precio
   en Bot/negocio.json y se ejecuta «npm run construir», cambian a la vez la web y lo que contesta el asistente. */
(() => {
  const A = window.AE;
  if (!A) return;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const euros = (n) => `${Number(n).toLocaleString('es-ES', { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })} €`;
  const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const permiso = (id) => A.permisos.find((p) => p.id === id);
  const bonos = A.bonos.filter((b) => b.practicas > 0);
  const precioBono = (p, b) => Math.round(b.practicas * p.practica * (1 - b.descuento / 100) * 100) / 100;
  const sin0 = (h) => h.replace(/^0/, '');
  const wa = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-wa"/></svg>';

  // ---------------------------------------------------------------- cabecera y menú
  const cab = $('cab');
  const borde = () => cab.classList.toggle('con-borde', scrollY > 8);
  addEventListener('scroll', borde, { passive: true }); borde();
  const boton = $('menuBoton');
  const cerrarMenu = () => { document.body.classList.remove('menu-abierto'); boton.setAttribute('aria-expanded', 'false'); boton.setAttribute('aria-label', 'Abrir el menú'); };
  boton.onclick = () => {
    const abierto = document.body.classList.toggle('menu-abierto');
    boton.setAttribute('aria-expanded', String(abierto)); boton.setAttribute('aria-label', abierto ? 'Cerrar el menú' : 'Abrir el menú');
  };
  $('nav').addEventListener('click', (e) => { if (e.target.closest('a')) cerrarMenu(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-abierto')) { cerrarMenu(); boton.focus(); } });
  window.SITIO = { cerrarMenu };

  // precios sueltos del texto (portada): siempre los de la ficha
  for (const el of document.querySelectorAll('[data-precio]')) {
    const [id, que] = el.dataset.precio.split('-'); const p = permiso(id);
    if (p && p[que] !== undefined) el.textContent = euros(p[que]);
  }

  // ---------------------------------------------------------------- tarifas
  const FOTOS = {
    B: ['assets/img/photo-f147385625-960.webp', 'Manos al volante de un coche, en la posición de las diez y diez'],
    BA2: ['assets/img/photo-f33631978-960.webp', 'Volante y salpicadero de un coche de prácticas'],
    A2: ['assets/img/photo-f171930075-960.webp', 'Alumnos con casco junto a sus motos en una pista de prácticas con conos'],
    A1: ['assets/img/photo-f171930075-960.webp', 'Alumnos con casco junto a sus motos en una pista de prácticas con conos'],
    AM: ['assets/img/photo-f171930075-960.webp', 'Alumnos con casco junto a sus motos en una pista de prácticas con conos'],
  };
  const orden = ['B', 'A2', 'A1', 'AM', 'BA2'];
  const lista = [...A.permisos].sort((x, y) => (orden.indexOf(x.id) + 99) % 99 - (orden.indexOf(y.id) + 99) % 99);
  let actual = lista[0]?.id;
  function pintarTarifa() {
    const p = permiso(actual); if (!p) return;
    $('selector').innerHTML = lista.map((x) => `<button type="button" aria-pressed="${x.id === actual}" data-p="${esc(x.id)}">${esc(x.corto)}</button>`).join('');
    const [foto, alt] = FOTOS[p.id] || FOTOS.B;
    const filas = [
      [`Práctica de ${A.duracionPractica} minutos`, `${euros(p.practica)}${p.practicaMoto ? ` · moto ${euros(p.practicaMoto)}` : ''}`],
      ...(!p.combinado ? bonos.map((b) => [`${b.nombre}`, `${euros(precioBono(p, b))}<span class="ahorro">−${b.descuento} %</span>`]) : []),
      ['Tasa de Tráfico (aparte, una vez)', euros(A.tasaDGT)],
      ['Edad mínima', `${p.edad} años${p.id === 'B' ? ' (teórico desde los 17)' : ''}`],
    ];
    $('tarifa').innerHTML = `<div class="tarifa-foto"><img src="${foto}" srcset="${foto.replace('-960', '-500')} 500w, ${foto} 960w" sizes="(max-width: 980px) 100vw, 50vw" alt="${esc(alt)}" width="960" height="640" loading="lazy"></div>
      <div class="tarifa-txt">
        <h3>${esc(p.nombre)}</h3>
        <p class="nota">${esc(p.nota)}</p>
        <p class="precio-grande"><b>${euros(p.matricula)}</b><span>matrícula</span></p>
        <ul class="lineas">${filas.map(([a, b]) => `<li><span>${esc(a)}</span><b>${b}</b></li>`).join('')}</ul>
        <div class="tarifa-acc">
          <button class="btn" type="button" data-chat data-texto="${esc(`Quiero matricularme del ${p.corto}`)}">${wa}Matricularme del ${esc(p.id === 'BA2' ? 'B + A2' : p.id)}</button>
          <button class="btn btn-linea" type="button" data-calc="${esc(p.id)}">Calcular el total</button>
        </div>
      </div>`;
  }
  $('selector').onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) { actual = b.dataset.p; pintarTarifa(); $('selector').querySelector(`[data-p="${actual}"]`)?.focus(); } };
  $('tarifa').addEventListener('click', (e) => {
    const b = e.target.closest('[data-calc]'); if (!b) return;
    $('calcPermiso').value = b.dataset.calc; calcular();
    document.getElementById('calculadora').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  pintarTarifa();
  // tabla con todos los permisos (los bonos con su precio calculado igual que en la tarjeta)
  const b10 = bonos.find((b) => b.practicas === 10) || bonos[0]; const b20 = bonos.find((b) => b.practicas === 20) || bonos[1];
  $('tablaPrecios').querySelector('tbody').innerHTML = lista.map((p) => `<tr><th scope="row">${esc(p.corto)}</th><td>${euros(p.matricula)}</td><td>${euros(p.practica)}${p.practicaMoto ? ` · moto ${euros(p.practicaMoto)}` : ''}</td><td>${!p.combinado && b10 ? euros(precioBono(p, b10)) : '—'}</td><td>${!p.combinado && b20 ? euros(precioBono(p, b20)) : '—'}</td><td>${p.edad} años</td></tr>`).join('');
  $('avisoPrecios').innerHTML = `La matrícula incluye ${esc(A.matriculaIncluye)}.${A.preciosNota ? ` <b>Precios ${esc(A.preciosNota)}</b>: confírmalos en la oficina o por WhatsApp.` : ''}`;

  // ---------------------------------------------------------------- calculadora
  const MEDIA = { B: [15, 25], BA2: [20, 32], A2: [8, 14], A1: [8, 12], AM: [3, 6] };
  $('calcForm').addEventListener('submit', (e) => e.preventDefault()); // antes onsubmit="return false" en el HTML (la CSP no deja on*=)
  $('calcPermiso').innerHTML = lista.map((p) => `<option value="${esc(p.id)}">${esc(p.nombre)}</option>`).join('');
  /** El coste de n prácticas con la mejor combinación de bonos y sueltas. */
  function mejorPrecio(p, n) {
    let mejor = { total: n * p.practica, partes: n ? [[`${n} práctica${n > 1 ? 's' : ''} sueltas`, n * p.practica]] : [] };
    const prueba = (resto, usados) => {
      const sueltas = resto * p.practica;
      const total = usados.reduce((s, b) => s + precioBono(p, b), 0) + sueltas;
      if (total < mejor.total - 0.001) mejor = { total, partes: [...usados.map((b) => [b.nombre, precioBono(p, b)]), ...(resto ? [[`${resto} práctica${resto > 1 ? 's' : ''} sueltas`, sueltas]] : [])] };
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
    $('calcMedia').textContent = m ? `Lo normal para el ${p.corto.replace(/^./, (c) => c.toLowerCase())} son entre ${m[0]} y ${m[1]} prácticas, según tu experiencia.` : '';
    const pr = p.combinado ? { total: n * p.practica, partes: n ? [[`${n} prácticas de coche`, n * p.practica]] : [] } : mejorPrecio(p, n);
    const lineas = [['Matrícula', p.matricula], ...pr.partes, ...($('calcTasa').checked ? [['Tasa de Tráfico', A.tasaDGT]] : [])];
    $('calcLineas').innerHTML = lineas.map(([a, b]) => `<div class="linea"><span>${esc(a)}</span><span>${euros(b)}</span></div>`).join('');
    $('calcTotal').textContent = euros(lineas.reduce((s, [, b]) => s + b, 0));
    $('calcNota').textContent = `${p.combinado ? `Las prácticas de moto van aparte, a ${euros(p.practicaMoto)}. ` : ''}Cálculo orientativo: el número de prácticas lo decides tú con tu profesor, y no hay mínimo obligatorio.`;
    $('calcMatricula').dataset.texto = `Quiero matricularme del ${p.corto}`;
  }
  for (const id of ['calcPermiso', 'calcPracticas', 'calcTasa']) $(id).addEventListener('input', calcular);
  calcular();

  // ---------------------------------------------------------------- cómo funciona
  const TITULOS = ['Te matriculas', 'Apruebas el teórico', 'Haces las prácticas', 'Te presentamos al examen'];
  // textos de la web (más concretos que los del bot, que los dice en una línea); si la ficha tiene otro proceso, se usa el suyo
  const PASOS = [
    'Por WhatsApp en cuatro preguntas o en la oficina. Desde ese día tienes el teórico online.',
    'Tests ilimitados en el móvil y clases en el aula. Cuando vas preparado, te presentamos en Tráfico.',
    'Con tu profesor de siempre, por las calles donde te examinarás. Las reservas tú por WhatsApp.',
    'Cuando tu profesor te ve listo. Si no sale a la primera, la tasa incluye una segunda convocatoria.',
  ];
  const textos = (A.proceso || []).length === 4 ? PASOS : (A.proceso || []).map((t) => `${t}.`);
  $('pasos').innerHTML = textos.map((t, i) => `<li class="paso"><h3>${esc(TITULOS[i] || `Paso ${i + 1}`)}</h3><p>${esc(t)}</p></li>`).join('');

  // ---------------------------------------------------------------- teórico
  $('horarioAula').querySelector('tbody').innerHTML = (A.teorico?.horario || []).map((c) => `<tr${c.dia === new Date().getDay() ? ' class="hoy"' : ''}><td>${DIAS[c.dia]}${c.dia === new Date().getDay() ? ' <span class="pastilla-hoy">Hoy</span>' : ''}</td><td>${sin0(c.hora)} – ${sin0(c.fin)}</td><td>${esc(c.tema)}</td></tr>`).join('');

  // ---------------------------------------------------------------- prácticas y flota
  const P = A.practicas;
  const fin = (h) => { const [a, b] = h.split(':').map(Number); const t = a * 60 + b + A.duracionPractica; return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  const horasTxt = `De lunes a viernes de ${sin0(P.horas[0])} a ${fin(P.horas.at(-1))}${P.dias.includes(6) && P.horasSabado?.length ? ` y los sábados de ${sin0(P.horasSabado[0])} a ${fin(P.horasSabado.at(-1))}` : ''}.`;
  $('textoPracticas').textContent = `${horasTxt} Las prácticas salen de la autoescuela y recorren la ciudad, incluidas las calles y rotondas donde te examinarás.`;
  const FOTO_PROFE = (pr) => (/moto|ciclomotor/i.test(pr.coche) ? ['assets/img/photo-f171930075-960.webp', 'Motos de prácticas en una pista con conos'] : /autom/i.test(pr.coche) ? ['assets/img/photo-f73624008-960.webp', 'Palanca de un cambio automático'] : ['assets/img/photo-f33631978-960.webp', 'Volante y salpicadero de un coche de prácticas']);
  const nombreP = (id) => permiso(id)?.corto || id;
  $('flota').innerHTML = (A.profesores || []).map((pr) => {
    const [f, alt] = FOTO_PROFE(pr);
    return `<article class="vehiculo"><div class="foto"><img src="${f}" srcset="${f.replace('-960', '-500')} 500w, ${f} 960w" sizes="(max-width: 620px) 100vw, (max-width: 980px) 50vw, 33vw" alt="${esc(alt)}" width="960" height="720" loading="lazy"></div><div class="txt"><h3>${esc(pr.coche.replace(/\s*\(.*\)/, ''))}</h3><p>${/\(([^)]+)\)/.test(pr.coche) ? `Cambio ${esc(pr.coche.match(/\(([^)]+)\)/)[1])}. ` : ''}Con ${esc(pr.nombre)}.</p><div class="chips">${pr.permisos.filter((x) => permiso(x) && !permiso(x).combinado).map((x) => `<span class="chip">${esc(nombreP(x))}</span>`).join('')}</div></div></article>`;
  }).join('');

  // ---------------------------------------------------------------- profesionales
  if ($('pro')) $('pro').innerHTML = (A.otrosPermisos || []).map((o) => `<button class="pro-tarjeta" type="button" data-chat data-texto="${esc(`Información sobre el ${o.nombre}`)}"><span class="cod">${esc(o.id)}</span><h3>${esc(o.corto || o.nombre)}</h3><p>${esc(o.texto.split('. ')[0].replace(/\.+$/, ''))}.</p>${o.edad ? `<p>Desde los ${o.edad} años.</p>` : ''}<span class="mas">Pedir precio y fechas →</span></button>`).join('');

  // ---------------------------------------------------------------- el móvil del asistente (una conversación de ejemplo que se repite)
  const pB = permiso('B') || A.permisos[0];
  const guion = [
    ['yo', 'Hola! cuánto cuesta sacarse el carnet de coche?'],
    ['el', `💶 Permiso B: matrícula ${euros(pB.matricula)} y práctica de ${A.duracionPractica} min a ${euros(pB.practica)}. Con el bono de 20 prácticas, ${euros(precioBono(pB, bonos.at(-1) || { practicas: 0, descuento: 0 }))}.`],
    ['bt', ['Matricularme', 'Documentación', 'Cómo funciona']],
    ['yo', 'vale, quiero matricularme'],
    ['el', '¡Genial! Son 4 preguntas 🚗 Escríbeme tu *nombre y apellidos*.'],
    ['yo', 'Lucía Martín Gil'],
    ['el', 'Gracias, Lucía. ¿Cuál es tu *fecha de nacimiento*?'],
  ];
  const fmt = (s) => esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>');
  const movil = $('movilMsgs');
  let paso = 0; let temporizador = null;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // la primera pregunta y su respuesta ya están a la vista (el móvil nunca se ve vacío); el resto se va escribiendo
  const pinta = ([q, t]) => (q === 'bt' ? `<div class="bt">${t.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : `<p class="cm ${q === 'yo' ? 'yo' : 'el'}">${fmt(t)}</p>`);
  const INICIO = 3;
  const reinicia = () => { movil.innerHTML = guion.slice(0, INICIO).map(pinta).join(''); paso = INICIO; };
  if (!reducido) reinicia();
  function siguiente() {
    if (paso >= guion.length) { temporizador = setTimeout(() => { reinicia(); temporizador = setTimeout(siguiente, 1700); }, 3500); return; }
    const [quien, t] = guion[paso++];
    movil.insertAdjacentHTML('beforeend', quien === 'bt' ? `<div class="bt">${t.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : `<p class="cm ${quien === 'yo' ? 'yo' : 'el'}">${fmt(t)}</p>`);
    temporizador = setTimeout(siguiente, quien === 'yo' ? 900 : 1700);
  }
  if (reducido) movil.innerHTML = guion.map(([q, t]) => (q === 'bt' ? `<div class="bt">${t.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : `<p class="cm ${q === 'yo' ? 'yo' : 'el'}">${fmt(t)}</p>`)).join('');
  else new IntersectionObserver((es) => { for (const e of es) { if (e.isIntersecting && !temporizador) siguiente(); else if (!e.isIntersecting) { clearTimeout(temporizador); temporizador = null; } } }, { threshold: 0.3 }).observe(movil);

  // ---------------------------------------------------------------- documentación y preguntas
  $('docs').innerHTML = (A.documentacion || []).map((d) => `<li>${esc(d)}</li>`).join('');
  const PREG = [
    ['cuanto_tarda', '¿Cuánto se tarda en sacar el carnet?'], ['intensivo', '¿Hacéis cursos intensivos?'], ['cuantas_practicas', '¿Cuántas prácticas necesito?'],
    ['psicotecnico', '¿Necesito el psicotécnico?'], ['suspenso', '¿Y si suspendo?'], ['automatico', '¿Tenéis coche automático?'],
    ['recoger', '¿Me recogéis para las prácticas?'], ['lugar_examen', '¿Dónde son los exámenes?'], ['traslado', 'Vengo de otra autoescuela'],
    ['teorico_aprobado', 'Ya tengo el teórico aprobado'], ['pago_metodo', '¿Cómo se paga?'], ['idioma', '¿Puedo examinarme en otro idioma?'],
    ['cita_oficina', '¿Hace falta cita para ir a la oficina?'],
  ];
  $('acordeon').innerHTML = PREG.map(([id, q]) => { const f = A.faqs.find((x) => x.id === id); return f ? `<details><summary>${esc(q)}</summary><p class="resp">${fmt(f.texto)}</p></details>` : ''; }).join('');

  // ---------------------------------------------------------------- horario de la oficina (con el día de hoy marcado)
  // Días seguidos con el mismo horario van en una fila («Lunes a viernes»); encima, si está abierta ahora.
  const ahora = new Date(); const hoy = ahora.getDay();
  const tramos = (d) => A.horarioOficina[d] || [];
  const txtTramos = (t) => (t.length ? t.map(([a, b]) => `${sin0(a)} a ${sin0(b)}`).join(' y ') : 'Cerrado');
  const grupos = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) { const k = txtTramos(tramos(d)); const g = grupos.at(-1); if (g && g.k === k) g.dias.push(d); else grupos.push({ k, dias: [d] }); }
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
  $('horas').innerHTML = `<p class="estado-oficina ${abierta ? 'si' : 'no'}"><i aria-hidden="true"></i>${abierta ? `Abierta ahora · cierra a las ${sin0(cierra)}` : `Cerrada ahora${proxima ? ` · ${proxima}` : ''}`}</p>`
    + grupos.map((g) => `<div${g.dias.includes(hoy) ? ' class="hoy"' : ''}><span>${nombreGrupo(g.dias)}</span><span>${g.k}</span></div>`).join('');

  // ---------------------------------------------------------------- mapa y opiniones (enlaces de la ficha)
  // El mapa de Google solo se carga al pulsar (antes no se pide nada a Google). La nota de Google solo
  // aparece si la ficha trae una real (valoracion.nota): nunca se inventa.
  if (A.mapa) for (const id of ['comoLlegar', 'pieMapa']) $(id).href = A.mapa;
  const resenas = A.resenas || A.mapa;
  if (resenas) for (const id of ['opLeer', 'opEscribir', 'pieOpiniones']) $(id).href = resenas;
  if (A.valoracion && A.valoracion.nota) {
    const n = Number(A.valoracion.nota);
    $('opNota').innerHTML = `<span class="estrellas" style="--nota:${(n / 5) * 100}%" aria-hidden="true">★★★★★</span> <b>${String(n).replace('.', ',')}</b> de 5${A.valoracion.total ? ` · ${A.valoracion.total} opiniones` : ''}`;
  }
  $('verMapa').addEventListener('click', () => {
    const m = $('mapa');
    m.innerHTML = `<iframe src="${A.mapaEmbed}" title="Mapa de Google con la oficina de ${esc(A.nombre)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe><a class="mapa-abrir" href="${A.mapa}" target="_blank" rel="noopener">Abrir en Google Maps ↗</a>`;
    m.classList.add('abierto');
  });

  // ---------------------------------------------------------------- pie
  $('pieHorario').textContent = (A.apertura || [])[0] || '';
  $('piePermisos').innerHTML = [...lista.filter((p) => !p.combinado).map((p) => [p.corto, '#tarifas']), ...(A.otrosPermisos || []).map((o) => [o.corto || o.nombre, '#profesionales'])].map(([x, h]) => `<li><a href="${h}">${esc(x)}</a></li>`).join('');
})();
