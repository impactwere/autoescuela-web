/* Plantilla de web para autoescuelas (ImpactWere): el chat de WhatsApp.
   El chat habla con el bot real de la autoescuela, que se carga en esta misma página la primera vez que se abre
   (js/bot.js atiende las llamadas /api/...). Lo que se hace aquí aparece en el panel (panel/), y lo que la
   oficina escribe desde el panel llega aquí. Tarifas y horarios salen de la misma ficha que usa el bot. */
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (s) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, (u) => `<a class="enlace-chat" href="${u}" target="_blank" rel="noopener">${/maps\.google\.|google\.[a-z.]+\/maps/.test(u) ? '📍 Abrir en Google Maps' : u.replace(/^https?:\/\/(www\.)?/, '').split(/[/?#]/)[0]} ↗</a>`).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/_([^_\n]+)_/g, '<i>$1</i>').replace(/\n/g, '<br>');
  const hora = (ts) => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

  // ---------------------------------------------------------------- chat con el bot
  // El motor del bot solo se descarga cuando alguien abre el chat (y se adelanta en un momento tranquilo).
  let botCargado = null;
  const cargarBot = () => (botCargado ||= new Promise((ok, mal) => {
    if (window.BOT) return ok();
    const s = document.createElement('script'); s.src = 'js/bot.js'; s.onload = ok; s.onerror = mal; document.head.appendChild(s);
  }).then(() => window.BOT.listo));
  addEventListener('load', () => { (window.requestIdleCallback || setTimeout)(() => { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = 'js/bot.js'; document.head.appendChild(l); }); });

  const CLAVE_TEL = 'rotonda-web-tel';
  const SUG_VISITA = ['¿Cuánto cuesta el carnet en total?', 'Quiero matricularme', '¿Qué papeles necesito?', '¿Hacéis intensivos?', 'Carnet de moto', '¿Dónde estáis?'];
  const SUG_ALUMNA = ['Reservar práctica', 'Mis prácticas', 'Quiero cambiar mi práctica', 'Mi examen', 'Mi estado', 'Clases de teórico'];
  const ALUMNA = '34611000101'; // Sara, alumna de ejemplo con el teórico aprobado y prácticas (los mismos datos que ve el panel)
  let comoAlumna = sessionStorage.getItem('rotonda-como-alumna') === '1';
  let tel = comoAlumna ? ALUMNA : (localStorage.getItem(CLAVE_TEL) || '');
  const ponQuien = () => {
    $('chatQuien').textContent = comoAlumna ? 'Escribes como Sara, alumna con el teórico aprobado.' : 'Escribes como alguien que pregunta por primera vez.';
    $('chatCambia').textContent = comoAlumna ? 'Volver como visitante' : 'Probar como alumna';
  };
  ponQuien();
  let mensajes = []; let huella = ''; let ocupado = false; let sondeo = null; let pendiente = null; let cargando = false;

  async function api(ruta, cuerpo) {
    const r = await fetch(ruta, cuerpo === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
    const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Error'); return d;
  }
  async function miTel() {
    if (/^\d{8,15}$/.test(tel)) return tel;
    if (comoAlumna) return (tel = ALUMNA);
    tel = (await api('/api/contacto', {})).tel; localStorage.setItem(CLAVE_TEL, tel); return tel;
  }
  async function leer() {
    if (!tel) return;
    try { const d = await api(`/api/estado?tel=${encodeURIComponent(tel)}`); mensajes = d.chat || []; } catch { return; }
    pintar();
  }
  function burbuja(m, ultimoBot) {
    const msg = m.msg || {}; const yo = m.dir === 'in';
    const tag = m.autor === 'staff' ? '<b class="tag">Oficina</b><br>' : '';
    let acc = '';
    if (!yo && msg.type === 'buttons') acc = `<div class="cm-acc">${(msg.buttons || []).map((b) => `<button type="button" data-id="${esc(b.id)}" data-titulo="${esc(b.title)}" ${m === ultimoBot ? '' : 'disabled'}>${esc(b.title)}</button>`).join('')}</div>`;
    if (!yo && msg.type === 'list') acc = `<div class="cm-acc"><button type="button" data-lista="${esc(m.id)}" ${m === ultimoBot ? '' : 'disabled'}>☰ ${esc(msg.button || 'Ver opciones')}</button></div>`;
    return `<p class="cm ${yo ? 'yo' : 'el'}">${tag}${fmt(msg.text || msg.titulo || '')}<span class="h">${hora(m.ts)}${yo ? '<i class="vistos" aria-label="Leído">✓✓</i>' : ''}</span></p>${acc}`;
  }
  function pintar() {
    const ultimoBot = [...mensajes].reverse().find((m) => m.dir !== 'in');
    const h = `${mensajes.length}:${pendiente || ''}:${ocupado}:${cargando}:${comoAlumna}`;
    if (h === huella) return; huella = h;
    const caja = $('chatMsgs');
    let html = mensajes.length ? '' : (comoAlumna
      ? '<p class="cm el">Hola, Sara 👋 Puedes reservar, cambiar o cancelar prácticas, ver tu examen o apuntarte a una clase de teórico. Escríbelo como te salga.</p>'
      : '<p class="cm el">¡Hola! 👋 Soy el asistente de <b>Autoescuela Rotonda</b>. Te cuento precios, papeles y horarios, y te matriculo aquí mismo en 4 preguntas. ¿Qué necesitas?</p>');
    html += mensajes.map((m) => burbuja(m, ultimoBot)).join('');
    // en la demo nadie contesta cuando el asistente pasa el chat a una persona: se explica para que no parezca roto
    const ult = mensajes[mensajes.length - 1];
    if (!pendiente && !ocupado && !cargando && ult && ult.dir === 'in' && mensajes.some((m) => m.dir !== 'in')) html += '<p class="cm nota" role="status">Demostración: el asistente ha pasado esta conversación a una persona de la autoescuela, que la contestaría desde el <a href="panel/">panel</a> (en «Atención»).</p><div class="cm-acc"><button type="button" data-nuevo>Empezar de nuevo</button></div>';
    if (pendiente) html += `<p class="cm yo">${fmt(pendiente)}</p>`;
    if (ocupado || cargando) html += '<div class="escribiendo" role="status" aria-label="Escribiendo"><i></i><i></i><i></i></div>';
    caja.innerHTML = html;
    caja.scrollTop = caja.scrollHeight;
    $('chatSug').innerHTML = mensajes.length > 2 ? '' : (comoAlumna ? SUG_ALUMNA : SUG_VISITA).map((s) => `<button type="button">${esc(s)}</button>`).join('');
    $('chatEstado').textContent = ocupado || cargando ? 'escribiendo…' : 'en línea · contesta al momento';
  }
  async function enviar(cuerpo, visible) {
    if (ocupado) return;
    ocupado = true; pendiente = visible; pintar();
    const espera = new Promise((r) => setTimeout(r, 550 + Math.random() * 450)); // como en WhatsApp: «escribiendo…»
    try { await cargarBot(); await miTel(); await api('/api/mensaje', { tel, ...cuerpo }); } catch (e) { console.error(e); }
    await espera;
    ocupado = false; pendiente = null; huella = ''; await leer();
  }
  function abrirLista(id) {
    const m = mensajes.find((x) => x.id === id); if (!m) return;
    document.querySelector('.hoja')?.remove();
    const hoja = document.createElement('div'); hoja.className = 'hoja'; hoja.setAttribute('role', 'dialog'); hoja.setAttribute('aria-label', m.msg.button || 'Opciones');
    hoja.innerHTML = `<div class="hoja-cab"><b>${esc(m.msg.button || 'Opciones')}</b><button type="button" class="hoja-cerrar" aria-label="Cerrar la lista">✕</button></div>${(m.msg.sections || []).map((s) => `<h3>${esc(s.title || '')}</h3>${(s.rows || []).map((r) => `<button type="button" data-id="${esc(r.id)}" data-titulo="${esc(r.title)}">${esc(r.title)}${r.description ? `<small>${esc(r.description)}</small>` : ''}</button>`).join('')}`).join('')}`;
    hoja.onclick = (e) => {
      if (e.target.closest('.hoja-cerrar')) { hoja.remove(); $('chatTexto').focus(); return; }
      const b = e.target.closest('[data-id]'); if (b) { enviar({ id: b.dataset.id, titulo: b.dataset.titulo }, b.dataset.titulo); hoja.remove(); }
    };
    hoja.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); hoja.remove(); $('chatTexto').focus(); } };
    document.querySelector('.chat-caja').appendChild(hoja);
    hoja.querySelector('[data-id]')?.focus();
  }
  $('chatMsgs').onclick = (e) => {
    if (e.target.closest('[data-nuevo]')) { $('chatNuevo').click(); return; }
    const l = e.target.closest('[data-lista]'); if (l) return abrirLista(l.dataset.lista);
    const b = e.target.closest('button[data-id]'); if (b) enviar({ id: b.dataset.id, titulo: b.dataset.titulo }, b.dataset.titulo);
  };
  $('chatSug').onclick = (e) => { const b = e.target.closest('button'); if (b) enviar({ texto: b.textContent }, b.textContent); };
  $('chatForm').onsubmit = (e) => { e.preventDefault(); const t = $('chatTexto').value.trim(); if (!t) return; $('chatTexto').value = ''; enviar({ texto: t }, t); };

  let foco = null;
  async function abrir(texto, alumna) {
    foco = document.activeElement;
    window.SITIO?.cerrarMenu?.();
    if (typeof alumna === 'boolean' && alumna !== comoAlumna) await cambiar(alumna);
    $('chat').hidden = false; document.body.classList.add('chat-abierto');
    document.querySelector('.hoja')?.remove();
    huella = ''; cargando = !window.BOT; pintar();
    if (!texto) $('chatTexto').focus({ preventScroll: true });
    try { await cargarBot(); } catch { cargando = false; $('chatMsgs').insertAdjacentHTML('beforeend', '<p class="cm el">No he podido cargar el asistente. Prueba a recargar la página.</p>'); return; }
    cargando = false; huella = ''; await leer(); pintar();
    clearInterval(sondeo); sondeo = setInterval(() => { if (!ocupado && !document.hidden) leer(); }, 2000); // lo que conteste la oficina desde el panel
    if (texto) enviar({ texto }, texto);
  }
  function cerrar() {
    $('chat').hidden = true; document.body.classList.remove('chat-abierto'); clearInterval(sondeo);
    document.querySelector('.hoja')?.remove();
    (foco && document.contains(foco) ? foco : $('chatFlotante')).focus?.();
  }
  async function cambiar(alumna) {
    comoAlumna = alumna; sessionStorage.setItem('rotonda-como-alumna', comoAlumna ? '1' : '');
    tel = comoAlumna ? ALUMNA : (localStorage.getItem(CLAVE_TEL) || ''); mensajes = []; huella = ''; ponQuien(); pintar();
    if (window.BOT) await leer();
  }
  $('chatCerrar').onclick = cerrar;
  // empezar de nuevo: un número nuevo para el visitante (la alumna de prueba no se borra)
  $('chatNuevo').onclick = () => {
    if (comoAlumna) { cambiar(false); return; }
    localStorage.removeItem(CLAVE_TEL); tel = ''; mensajes = []; huella = ''; pintar(); $('chatTexto').focus();
  };
  $('chat').addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector('.hoja')) cerrar(); });
  $('chatCambia').onclick = () => cambiar(!comoAlumna);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-chat]'); if (!b) return;
    e.preventDefault();
    abrir(b.dataset.texto || '', b.dataset.alumna === undefined ? undefined : b.dataset.alumna === '1');
  });
  window.CHAT = { abrir };

  // un saludo junto al botón de WhatsApp, una vez por visita
  if (!sessionStorage.getItem('rotonda-saludo')) setTimeout(() => {
    if (!$('chat').hidden) return; const f = $('chatFlotante'); f.classList.add('saluda'); sessionStorage.setItem('rotonda-saludo', '1');
    setTimeout(() => f.classList.remove('saluda'), 6000);
  }, 5000);
})();
