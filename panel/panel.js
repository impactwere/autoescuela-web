// generado por fuente/construir.mjs a partir de Bot/public/index.html: no editar aquí
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (s) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
const hora = (ts) => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
const euro = (n) => `${Number(n).toFixed(Number.isInteger(Number(n)) ? 0 : 2).replace('.', ',')} €`;
const iniciales = (n) => n.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase();
const telBonito = (t) => `+${t.slice(0, 2)} ${t.slice(2, 5)} ${t.slice(5, 8)} ${t.slice(8)}`;
const cuandoCorto = (ts) => { const d = new Date(ts); return d.toDateString() === new Date().toDateString() ? hora(ts) : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', ''); };
const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fechaBonita = (iso) => { const [y, m, d] = iso.split('-').map(Number); return mayus(new Date(y, m - 1, d).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'numeric' })); };
const isoDe = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

let tel = localStorage.getItem('tel') || '';
let soloVer = false; let pestana = 'hoy'; let datos = null;
let huellaChat = '', huellaContactos = '', huellaPanel = '', huellaEstado = '';
let previa = null, resultado = null, busca = '', filtroAl = 'todos', diaAgenda = '', filtroOp = '';

async function api(ruta, cuerpo) {
  const r = await fetch(ruta, cuerpo === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Quien': encodeURIComponent(soy()) }, body: JSON.stringify(cuerpo) });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || 'Error');
  return d;
}
let versionTel = 0;
async function refrescar() {
  const v = versionTel; let nuevos;
  try { nuevos = await api(`/api/estado?tel=${encodeURIComponent(tel)}`); } catch { return; }
  if (v !== versionTel) return;
  datos = nuevos;
  if (!tel || !datos.contactos.some((c) => c.tel === tel)) { tel = datos.contactos[0]?.tel || ''; if (tel) return refrescar(); }
  if (!diaAgenda || diaAgenda < datos.hoy) diaAgenda = datos.hoy;
  pintarEstado(); pintarContactos(); pintarChat(); pintarPestanas(); pintarPanel();
}

function pintarEstado() {
  const ap = datos.apertura || {};
  const h = JSON.stringify([ap, datos.whatsappReal, datos.nombre]);
  if (h === huellaEstado) return; huellaEstado = h;
  $('nombreNegocio').textContent = datos.nombre; $('nombreChat').textContent = datos.nombre; document.title = `${datos.nombre} · panel de oficina`;
  $('estado').innerHTML = `<span class="est ${ap.abierto ? 'ok' : 'off'}"><i></i><b>${ap.abierto ? 'Oficina abierta' : 'Oficina cerrada'}</b></span>
    <span class="est ${datos.whatsappReal ? 'ok' : ''}"><i></i>${datos.whatsappReal ? '<b>WhatsApp conectado</b>' : 'Solo simulador'}</span>`;
}

function pintarContactos() {
  const h = JSON.stringify([datos.contactos, tel]);
  if (h === huellaContactos) return; huellaContactos = h;
  const fila = (c) => `<button class="contacto ${c.tel === tel ? 'sel' : ''}" data-tel="${esc(c.tel)}">
      <div class="avatar">${esc(c.alumno || c.canal === 'whatsapp' ? iniciales(c.nombre) || '?' : '?')}</div>
      <div class="txt"><div class="fila1"><div class="n">${esc(c.nombre)}</div>${c.ts ? `<span class="cuando">${esc(cuandoCorto(c.ts))}</span>` : ''}</div><div class="e">${esc(c.ultimo || c.etiqueta || telBonito(c.tel))}</div></div>
      ${c.derivado ? '<span class="punto" title="Atendido por la oficina"></span>' : ''}</button>`;
  const reales = datos.contactos.filter((c) => c.canal === 'whatsapp');
  const prueba = datos.contactos.filter((c) => c.canal !== 'whatsapp');
  $('contactos').innerHTML = `<div class="grupo">Pruebas en el simulador</div>${prueba.map(fila).join('')}` + (reales.length ? `<div class="grupo">WhatsApp real · ${reales.length}</div>${reales.map(fila).join('')}` : '');
  const yo = datos.contactos.find((c) => c.tel === tel);
  soloVer = yo?.canal === 'whatsapp';
  $('quien').textContent = yo ? (soloVer ? `WhatsApp real · ${telBonito(yo.tel)} · solo lectura` : `Escribes como ${yo.nombre} · ${telBonito(yo.tel)}`) : '';
  $('form').hidden = soloVer; $('lectura').hidden = !soloVer; $('pausa').hidden = !yo?.derivado;
}
$('contactos').onclick = (e) => { const b = e.target.closest('[data-tel]'); if (!b) return; versionTel++; tel = b.dataset.tel; localStorage.setItem('tel', tel); huellaChat = ''; refrescar(); };
$('nuevo').onclick = async () => { const r = await api('/api/contacto', {}); versionTel++; tel = r.tel; localStorage.setItem('tel', tel); huellaChat = ''; refrescar(); };

const SUGERENCIAS = ['Hola', '¿Cuánto cuesta el carnet de coche?', '¿Qué documentación necesito?', 'Quiero matricularme', 'Reservar práctica', '¿Cuántas prácticas me quedan?', '¿Cuándo es mi examen?', 'Mi estado'];
function burbuja(m) {
  const msg = m.msg; const mio = m.dir === 'in';
  const etiqueta = m.autor === 'staff' ? '<div class="tag">Oficina</div>' : '';
  let extra = '';
  if (msg.type === 'buttons') extra = (msg.buttons || []).map((b) => `<button class="acc" data-id="${esc(b.id)}" data-titulo="${esc(b.title)}" ${soloVer ? 'disabled' : ''}>${esc(b.title)}</button>`).join('');
  else if (msg.type === 'list') extra = `<button class="acc" data-lista="${esc(m.id)}" ${soloVer ? 'disabled' : ''}>☰ ${esc(msg.button)}</button>`;
  const fallo = m.fallo ? `<div class="fallo">⚠ No entregado: ${esc(m.fallo)}<button class="btn" data-reintentar="${esc(m.id)}">Reintentar</button></div>` : '';
  return `<div class="m ${mio ? 'in' : 'out'}"><div class="b">${etiqueta}${fmt(msg.text)}<div class="h">${hora(m.ts)}</div>${fallo}</div>${extra}</div>`;
}
function pintarChat() {
  const h = `${tel}:${datos.chat.length}:${soloVer}:${datos.chat.filter((x) => x.fallo).length}`;
  if (h === huellaChat) return; huellaChat = h;
  const chat = $('chat');
  chat.innerHTML = datos.chat.length ? datos.chat.map(burbuja).join('') : (soloVer ? '<div class="vacio">Todavía no hay mensajes.</div>' : `<div class="vacio">Escribe algo o prueba una de estas frases:<div class="sugerencias">${SUGERENCIAS.map((s) => `<button class="sug">${esc(s)}</button>`).join('')}</div></div>`);
  chat.scrollTop = chat.scrollHeight;
}
async function enviar(cuerpo) { if (!tel || soloVer) return; try { await api('/api/mensaje', { tel, ...cuerpo }); } catch (e) { console.error(e); } refrescar(); }
$('form').onsubmit = (e) => { e.preventDefault(); const t = $('texto').value.trim(); if (!t) return; $('texto').value = ''; enviar({ texto: t }); };
$('chat').onclick = async (e) => {
  const re = e.target.closest('[data-reintentar]');
  if (re) { re.disabled = true; try { await api('/api/kit', { accion: 'reintentar_mensaje', tel, id: re.dataset.reintentar }); toast('Mensaje entregado'); } catch (x) { toast(x.message, 'mal'); } huellaChat = ''; return refrescar(); }
  if (soloVer) return;
  const sug = e.target.closest('.sug'); if (sug) return enviar({ texto: sug.textContent });
  const lista = e.target.closest('[data-lista]'); if (lista) return abrirLista(lista.dataset.lista);
  const b = e.target.closest('[data-id]'); if (b) enviar({ id: b.dataset.id, titulo: b.dataset.titulo });
};
function abrirLista(idMsg) {
  const m = datos.chat.find((x) => x.id === idMsg); if (!m) return;
  const filas = m.msg.sections.flatMap((s) => s.rows);
  const f = document.createElement('div'); f.className = 'hoja-fondo';
  f.innerHTML = `<div class="hoja" role="dialog" aria-label="${esc(m.msg.button)}"><h3>${esc(m.msg.sections[0].title)}</h3>${filas.map((r) => `<button class="fila" data-id="${esc(r.id)}" data-titulo="${esc(r.title)}"><div class="t1">${esc(r.title)}</div><div class="t2">${esc(r.description || '')}</div></button>`).join('')}</div>`;
  f.onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) enviar({ id: b.dataset.id, titulo: b.dataset.titulo }); if (b || e.target === f) f.remove(); };
  document.querySelector('.tel').appendChild(f); f.querySelector('.fila')?.focus();
}

// ---------------- Panel ----------------
let pestPintada = '';

// ===================================================================================================
// Plantilla nueva (de Hecsport): «Soy», avisos breves, solo panel, secciones agrupadas, cola de trabajo,
// bandeja asignable, respuestas aprendidas, pausa del bot y reintento de mensajes.
// ===================================================================================================
/** Quién está en el panel. Se recuerda en este navegador y va con cada orden (cabecera X-Quien). */
const soy = () => $('soy').value.trim() || '';
$('soy').value = localStorage.getItem('soy') || '';
$('soy').onchange = () => localStorage.setItem('soy', $('soy').value.trim());
function toast(texto, tipo = 'ok') {
  const t = document.createElement('div'); t.className = `toast ${tipo}`; t.textContent = texto;
  $('toast').appendChild(t); setTimeout(() => t.remove(), tipo === 'mal' ? 7000 : 3500);
}
if (localStorage.getItem('soloPanel') === '1') document.body.classList.add('solo-panel');
const textoSolo = () => { $('vistaPanel').textContent = document.body.classList.contains('solo-panel') ? 'Ver simulador' : 'Solo panel'; };
$('vistaPanel').onclick = () => { localStorage.setItem('soloPanel', document.body.classList.toggle('solo-panel') ? '1' : '0'); textoSolo(); };
textoSolo();

const GRUPOS = [["hoy","Hoy",[["hoy","Hoy"]]],["practicas","Prácticas",[["agenda","Agenda de prácticas"],["examenes","Exámenes"]]],["alumnos","Alumnos",[["alumnos","Alumnos"],["teorico","Teórico"]]],["atencion","Atención",[["avisos","Avisos"],["sinentender","No entendidos"],["recordatorios","Recordatorios"]]],["gestion","Gestión",[["tarifas","Tarifas"],["operaciones","Operaciones"]]],["estadisticas","Estadísticas",[["estadisticas","Estadísticas"]]]];
const grupoDe = (p) => (GRUPOS.find((g) => g[2].some(([id]) => id === p)) || GRUPOS[0])[0];
const ultimaDe = {};
function cuentaDe(id) {
  if (id === 'avisos') return datos.avisos.filter((a) => !a.resuelto).length;
  if (id === 'sinentender') return -(datos.sinEntender || []).length; // en gris
  return 0;
}
let huellaPest = '';
function pintarPestanas() {
  const grupo = grupoDe(pestana);
  const h = JSON.stringify([pestana, datos.avisos.filter((a) => !a.resuelto).length, (datos.sinEntender || []).length]);
  if (h === huellaPest) return; huellaPest = h;
  const cifra = (v) => (v > 0 ? `<span class="cuenta">${v}</span>` : v < 0 ? `<span class="cuenta gris">${-v}</span>` : '');
  $('pestanas').innerHTML = `<div class="grupos" role="tablist" aria-label="Secciones">${GRUPOS.map(([id, nom, subs]) => `<button class="gr-b ${id === grupo ? 'sel' : ''}" role="tab" aria-selected="${id === grupo}" data-g="${id}">${nom}${cifra(subs.reduce((n, [s]) => n + Math.max(0, cuentaDe(s)), 0))}</button>`).join('')}</div>
    <div class="subs">${GRUPOS.flatMap(([gid, , subs]) => subs.map(([id, nom]) => `<button class="pest ${id === pestana ? 'sel' : ''}" data-p="${id}" ${gid !== grupo || subs.length < 2 ? 'hidden' : ''}>${nom}${cifra(cuentaDe(id))}</button>`)).join('')}</div>`;
}
function irA(p) { pestana = p; ultimaDe[grupoDe(p)] = p; localStorage.setItem('pestana', p); huellaPanel = ''; huellaPest = ''; pintarPestanas(); pintarPanel(); $('cont').scrollTop = 0; }
$('pestanas').onclick = (e) => {
  const b = e.target.closest('[data-p],[data-g]'); if (!b) return;
  if (b.dataset.g) { const g = GRUPOS.find((x) => x[0] === b.dataset.g); irA(ultimaDe[g[0]] || g[2][0][0]); } else irA(b.dataset.p);
};
{ const guardada = localStorage.getItem('pestana'); if (guardada && GRUPOS.some((g) => g[2].some(([id]) => id === guardada))) pestana = guardada; }

const haceKit = (ts) => { const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'ahora' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`; };
/** «Hoy» como cola de trabajo: lo que hay que hacer, de más a menos urgente. */
function colaTrabajo() {
  const t = [];
  if (datos.botPausado) t.push({ u: 0, tipo: 'Bot en pausa', txt: `Todas las conversaciones pasan a una persona desde ${haceKit(datos.botPausado.ts)}.`, acc: '<button class="btn mini p" data-a="kit-pausa" data-v="0">Reactivar el bot</button>' });
  for (const a of datos.avisos.filter((x) => !x.resuelto)) {
    const u = a.tipo === 'humano' || a.tipo === 'envio' ? 1 : 2;
    t.push({ u, ts: a.ts, tipo: (TIPO_AV[a.tipo] || ['Aviso'])[0], txt: esc(a.texto.length > 220 ? `${a.texto.slice(0, 220)}…` : a.texto), quien: a.responsable,
      acc: `${a.responsable ? '' : `<button class="btn mini p" data-a="kit-asumir" data-id="${esc(a.id)}">Lo atiendo yo</button>`}${a.tel ? `<button class="btn mini" data-a="abrir" data-tel="${esc(a.tel)}">Ver chat</button>` : ''}<button class="btn mini" data-a="kit-ir" data-p="avisos">Ir a avisos</button>` });
  }
  // tareas del mismo tipo: si son muchas, una sola con los primeros nombres (lo urgente no queda enterrado)
  const propias = colaPropia(); const porTipo = {};
  for (const x of propias) (porTipo[x.tipo] ||= []).push(x);
  for (const [tipo, l] of Object.entries(porTipo)) {
    if (l.length <= 2) { t.push(...l); continue; }
    const nombres = l.slice(0, 3).map((x) => (x.txt.match(/<b>([^<]+)<\/b>/) || [])[1]).filter(Boolean);
    t.push({ u: l[0].u, ts: l[0].ts, tipo: `${tipo} (${l.length})`, txt: `${nombres.map((n) => `<b>${n}</b>`).join(', ')} y ${l.length - nombres.length} más están sin marcar.`, acc: `<button class="btn mini p" data-a="kit-ir" data-p="${IR_PROPIAS[0]}">${IR_PROPIAS[1]}</button>` });
  }
  const sin = (datos.sinEntender || []).length;
  if (sin) t.push({ u: 4, tipo: 'Preguntas sin respuesta', txt: `El bot no supo contestar ${sin} ${sin === 1 ? 'pregunta' : 'preguntas'}. Enséñale la respuesta y la próxima vez contestará solo.`, acc: '<button class="btn mini" data-a="kit-ir" data-p="sinentender">Revisar</button>' });
  t.sort((a, b) => a.u - b.u || (a.ts || 0) - (b.ts || 0));
  const URG = ['urg', 'urg', 'alta', 'media', 'baja'];
  return `<div class="cola"><div class="cola-cab"><b>Para hacer ahora</b><span>${t.length ? `${t.length} ${t.length === 1 ? 'tarea' : 'tareas'}, de más a menos urgente` : 'al día'}</span></div>
    ${t.length ? t.slice(0, 10).map((x) => `<div class="tarea ${URG[x.u] || 'baja'}"><div class="tt"><span class="tipo">${esc(x.tipo)}</span>${x.ts ? `<span class="sec">${haceKit(x.ts)}</span>` : ''}${x.quien ? `<span class="quien">Lo atiende ${esc(x.quien)}</span>` : ''}</div><div class="tx">${x.txt}</div>${x.acc ? `<div class="acciones">${x.acc}</div>` : ''}</div>`).join('') + (t.length > 10 ? `<div class="tarea"><div class="tx">Y ${t.length - 10} más.</div></div>` : '')
      : '<div class="cola-vacia">Nada pendiente. Cuando alguien pida hablar con vosotros o haya algo que revisar, aparecerá aquí.</div>'}</div>`;
}
/** Ajustes al final de «Hoy»: pausar el bot. */
function ajustesKit() {
  return `<div class="caja ajuste"><p><b>Pausar el bot</b> · si algo falla, en pausa todas las conversaciones pasan a una persona por el mismo chat. No se pierde nada.</p>${datos.botPausado ? '<button class="btn p" data-a="kit-pausa" data-v="0">Reactivar el bot</button>' : '<button class="btn r" data-a="kit-pausa" data-v="1">Poner el bot en pausa</button>'}</div>`;
}

// ---- respuestas aprendidas (en «No entendidos»)
let ensenar = null;
const borradoresKit = {};
function formEnsenar() {
  if (!ensenar) return '';
  return `<div class="caja form"><h4>Enseñar una respuesta al bot</h4>
    <label>Preguntas de ejemplo <span class="sec">(una por línea; cuantas más formas distintas, mejor)</span><textarea class="campo" id="ens-ej" rows="3">${esc(borradoresKit.ej ?? ensenar.ej)}</textarea></label>
    <label>Respuesta que dará el bot<textarea class="campo" id="ens-tx" rows="3" placeholder="Tal y como la leerá el cliente">${esc(borradoresKit.tx ?? '')}</textarea></label>
    <label>Probar con otras frases <span class="sec">(opcional)</span><textarea class="campo" id="ens-pr" rows="2">${esc(borradoresKit.pr ?? '')}</textarea></label>
    ${ensenar.resultados ? ensenar.resultados.map((r) => `<div class="lin"><span class="pill ${r.encaja ? 'bien' : 'av'}">${r.encaja ? 'Usaría esta respuesta' : 'No la usaría'}</span> «${esc(r.frase)}»</div>`).join('') : ''}
    <div class="acciones"><button class="btn mini" data-a="kit-probar">Probar</button><button class="btn mini p" data-a="kit-publicar">Publicar respuesta</button><button class="btn mini" data-a="kit-descartar">Descartar</button></div></div>`;
}
function listaAprendidas() {
  const l = datos.aprendidas || [];
  return `<div class="titulo">Respuestas que ya ha aprendido (${l.length})</div>${l.length ? l.map((a) => `<div class="caja"><b>${a.ejemplos.map((e) => `«${esc(e)}»`).join(' · ')}</b><p style="margin:6px 0">${fmt(a.texto)}</p><div class="sec">Añadida ${haceKit(a.ts)}${a.quien && a.quien !== 'panel' ? ` por ${esc(a.quien)}` : ''} · usada ${a.usos || 0} ${a.usos === 1 ? 'vez' : 'veces'}</div><div class="acciones"><button class="btn mini r" data-a="kit-olvidar" data-id="${esc(a.id)}">Retirar</button></div></div>`).join('') : '<div class="sin">Todavía ninguna. Con «Enseñar respuesta» en una pregunta de arriba, el bot aprende a contestarla.</div>'}`;
}
const guardarBorradoresKit = () => { for (const [k, id] of [['ej', 'ens-ej'], ['tx', 'ens-tx'], ['pr', 'ens-pr']]) if ($(id)) borradoresKit[k] = $(id).value; };

/** Acciones de la plantilla. Devuelve true si la ha atendido. */
async function accionKit(a, b) {
  const kit = (accion, d = {}) => api('/api/kit', { accion, ...d });
  switch (a) {
    case 'kit-ir': irA(b.dataset.p); return 'sin-refresco';
    case 'kit-asumir': await kit('asumir', { id: b.dataset.id }); toast('Aviso asignado a ti'); return true;
    case 'kit-forzar': await kit('forzar', { id: b.dataset.id }); toast('Te lo quedas tú'); return true;
    case 'kit-soltar': await kit('soltar', { id: b.dataset.id }); return true;
    case 'kit-ensenar': { const x = datos.sinEntender.find((s) => s.id === b.dataset.id); ensenar = { ids: x ? [x.id] : [], ej: x ? x.texto : '' }; for (const k in borradoresKit) delete borradoresKit[k]; return true; }
    case 'kit-descartar': ensenar = null; for (const k in borradoresKit) delete borradoresKit[k]; return true;
    case 'kit-probar': guardarBorradoresKit(); { const r = await kit('probar_aprendida', { ejemplos: $('ens-ej').value.split('\n'), pruebas: $('ens-pr').value.split('\n') }); ensenar.resultados = r.resultados; } return true;
    case 'kit-publicar': guardarBorradoresKit(); await kit('aprender', { texto: $('ens-tx').value, ejemplos: $('ens-ej').value.split('\n'), ids: ensenar?.ids || [] }); ensenar = null; for (const k in borradoresKit) delete borradoresKit[k]; toast('Respuesta publicada: el bot ya la usa'); return true;
    case 'kit-olvidar': await kit('aprendida_borrar', { id: b.dataset.id }); toast('Respuesta retirada'); return true;
    case 'kit-pausa': if (b.dataset.v === '1' && !confirm('Con el bot en pausa, una persona tendrá que contestar todas las conversaciones. ¿Pausar el bot?')) return 'sin-refresco'; await kit('pausar_bot', { pausado: b.dataset.v === '1' }); toast(b.dataset.v === '1' ? 'Bot en pausa' : 'Bot reactivado'); return true;
    default: return false;
  }
}
const IR_PROPIAS = ["agenda","Marcar en la agenda"];
function colaPropia() {
  const ahoraHm = new Date().toTimeString().slice(0, 5);
  return datos.practicas.filter((p) => p.fecha === datos.hoy && p.estado === 'reservada' && p.hora <= ahoraHm).map((p) => ({ u: 3, tipo: '¿Se hizo la práctica?', txt: `<b>${esc(p.nombre)}</b> · práctica de las ${esc(p.hora)}`, acc: `<button class="btn mini v" data-a="hecha" data-id="${esc(p.id)}">Hecha</button><button class="btn mini r" data-a="falta" data-id="${esc(p.id)}">Faltó</button>` }));
}

const profe = (id) => datos.profesores.find((p) => p.id === id) || { nombre: id };
const alumno = (n) => datos.alumnos.find((a) => a.numero === n);
const permisoCorto = (id) => datos.permisos.find((p) => p.id === id)?.corto || id;
function pintarPanel() {
  const base = { estadisticas: datos.estadisticas, hoy: [datos.practicas, datos.avisos, datos.operaciones.slice(0, 8), datos.examenes, datos.pagosPendientes, datos.alumnos.length], agenda: [datos.practicas, diaAgenda], alumnos: [datos.alumnos, filtroAl], teorico: datos.teoricas, examenes: [datos.examenes, datos.avisos.filter((a) => a.tipo === 'examen')], tarifas: datos.permisos, recordatorios: [previa, resultado], avisos: [datos.avisos, datos.derivados], sinentender: [datos.sinEntender, datos.aprendidas, ensenar], operaciones: [datos.operaciones, filtroOp] }[pestana];
  const h = pestana + JSON.stringify(base);
  if (h === huellaPanel) return;
  if (pestPintada === pestana && document.activeElement?.closest?.('.resp, .formex, .form')) return;
  pestPintada = pestana; // no molestar mientras alguien escribe
  huellaPanel = h;
  const enfocado = document.activeElement?.id === 'buscar';
  $('cont').innerHTML = { estadisticas: vistaEstadisticas, hoy: vistaHoy, agenda: vistaAgenda, alumnos: vistaAlumnos, teorico: vistaTeorico, examenes: vistaExamenes, tarifas: vistaTarifas, recordatorios: vistaRecordatorios, avisos: vistaAvisos, sinentender: vistaSinEntender, operaciones: vistaOperaciones }[pestana]();
  if (pestana === 'alumnos') { aplicarBusqueda(); if (enfocado) { const b = $('buscar'); b.focus(); b.setSelectionRange(b.value.length, b.value.length); } }
}

const ESTADO_P = { reservada: ['Reservada', 'az'], hecha: ['Hecha', 'bien'], falta: ['No vino', 'mal'] };
function filaPractica(p, conAcciones = true, marca = '') {
  const a = alumno(p.numero); const [n, c] = ESTADO_P[p.estado] || [p.estado, ''];
  return `<tr class="fila-p${marca ? ' siguiente' : ''}"><td class="num"><b>${esc(p.hora)}</b>${marca === 'ahora' ? '<span class="chip-sig ahora">En curso</span>' : marca === 'sig' ? '<span class="chip-sig">Siguiente</span>' : ''}</td><td><b>${esc(p.nombre)}</b> <span class="sec">nº ${p.numero}${a ? ` · ${esc(permisoCorto(a.permiso))}` : ''}</span></td><td>${esc(profe(p.profesor).nombre)}</td><td><span class="pill ${c}">${n}</span></td>
    <td>${conAcciones && p.estado === 'reservada' ? `<div class="acciones"><button class="btn mini v" data-a="hecha" data-id="${esc(p.id)}">Hecha</button><button class="btn mini r" data-a="falta" data-id="${esc(p.id)}">No vino</button><button class="btn mini" data-a="abrir" data-tel="${esc(p.tel)}">Chat</button></div>` : ''}</td></tr>`;
}

// ---- Estadísticas de la autoescuela: aprobados, prácticas, profesores, el camino del alumno y a quién llamar
const MES_E = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIA_E = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const fCorta = (iso) => `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}${iso.slice(0, 4) !== String(new Date().getFullYear()) ? `/${iso.slice(2, 4)}` : ''}`;
function grafExamenes(meses) {
  const W = 520, H = 190, ab = 22, ar = 18, n = meses.length, paso = (W - 10) / n;
  const max = Math.max(1, ...meses.map((m) => Math.max(m.teoApto + m.teoNo, m.pracApto + m.pracNo)));
  let g = '';
  meses.forEach((m, i) => {
    const alto = H - ab - ar; const w = paso * 0.3; const x1 = 5 + i * paso + paso * 0.16; const x2 = x1 + w + 4;
    const pila = (x, ap, no, c) => { const ha = (ap / max) * alto, hn = (no / max) * alto;
      return `<rect x="${x}" y="${H - ab - ha}" width="${w}" height="${ha}" rx="2" fill="${c}"/><rect x="${x}" y="${H - ab - ha - hn}" width="${w}" height="${hn}" rx="2" fill="var(--rojo)"/>${ap + no ? `<text class="val" x="${x + w / 2}" y="${H - ab - ha - hn - 4}" text-anchor="middle">${ap}/${ap + no}</text>` : ''}`; };
    g += pila(x1, m.teoApto, m.teoNo, 'var(--amarillo)') + pila(x2, m.pracApto, m.pracNo, 'var(--azul)');
    g += `<text x="${x1 + w + 2}" y="${H - 6}" text-anchor="middle">${MES_E[Number(m.mes.slice(5)) - 1]}</text>`;
    g += `<rect class="hit" x="${5 + i * paso}" y="${ar - 8}" width="${paso}" height="${H - ab - ar + 8}" fill="transparent"><title>${MES_E[Number(m.mes.slice(5)) - 1]}
Teórico: ${m.teoApto} aptos de ${m.teoApto + m.teoNo}
Práctico: ${m.pracApto} aptos de ${m.pracApto + m.pracNo}</title></rect>`;
  });
  return `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Exámenes por mes">${g}</svg>`;
}
function grafPracticas(sem) {
  const W = 680, H = 180, ab = 22, ar = 18, n = sem.length, paso = (W - 16) / n, max = Math.max(1, ...sem.map((x) => x.hechas + x.faltas));
  let g = '';
  sem.forEach((x, i) => { const alto = H - ab - ar; const hh = (x.hechas / max) * alto, hf = (x.faltas / max) * alto; const X = 8 + i * paso + paso * 0.18; const w = paso * 0.64;
    g += `<rect x="${X}" y="${H - ab - hh}" width="${w}" height="${Math.max(hh, 1)}" rx="3" fill="var(--azul)" opacity="${i === n - 1 ? 0.5 : 0.85}"/>`;
    if (hf) g += `<rect x="${X}" y="${H - ab - hh - hf}" width="${w}" height="${hf}" rx="2" fill="var(--rojo)"/>`;
    if (i % 2 === 0 || i === n - 1) g += `<text x="${X + w / 2}" y="${H - 6}" text-anchor="middle">${fCorta(x.semana)}</text>`; });
  sem.forEach((x, i) => { g += `<rect class="hit" x="${8 + i * paso}" y="${ar - 8}" width="${paso}" height="${H - ab - ar + 8}" fill="transparent"><title>Semana del ${fCorta(x.semana)}${i === n - 1 ? ' (en curso)' : ''}
${x.hechas} prácticas dadas · ${x.faltas} ${x.faltas === 1 ? 'falta' : 'faltas'}</title></rect>`; });
  return `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Prácticas por semana">${g}</svg>`;
}
function calorWa(calor) {
  const max = Math.max(1, ...calor.flat());
  let h = `<div class="calor-g" style="grid-template-columns:34px repeat(24,1fr)"><span></span>${Array.from({ length: 24 }, (_, i) => `<span style="text-align:center">${i % 3 === 0 ? i : ''}</span>`).join('')}`;
  for (const d of [1, 2, 3, 4, 5, 6, 0]) h += `<span>${DIA_E[d]}</span>` + calor[d].map((v, hh) => `<div class="c" style="height:14px;${v ? `background:color-mix(in srgb,var(--azul) ${Math.round(15 + (v / max) * 85)}%,#fff)` : ''}" title="${DIA_E[d]} ${hh}:00 · ${v} mensajes"></div>`).join('');
  return `${h}</div>`;
}
// mini tendencia de las últimas semanas/meses cerrados para las cifras
function mini(vals, color, fmt = (x) => x, unidad = 'semanas') {
  if (!vals || vals.length < 3) return '';
  const W = 84, H = 26, max = Math.max(...vals), min = Math.min(...vals), r = max - min || 1;
  const pts = vals.map((v, i) => [(i / (vals.length - 1)) * (W - 4) + 2, H - 3 - ((v - min) / r) * (H - 6)]);
  const u = pts.at(-1);
  return `<svg class="graf mini" viewBox="0 0 ${W} ${H}"><title>Últimos ${vals.length} semanas: de ${fmt(vals[0])} a ${fmt(vals.at(-1))} (máximo ${fmt(max)})</title><polyline points="${pts.map((q) => q.map((n) => n.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${u[0]}" cy="${u[1]}" r="2.6" fill="${color}"/></svg>`;
}
function vistaEstadisticas() {
  const e = datos.estadisticas; if (!e) return '<div class="sin">Aún no hay datos.</div>';
  const k = e.kpi; const maxP = Math.max(1, ...e.porPermiso.map((x) => x[1])); const tope = e.embudo[0][1] || 1;
  return `<p class="sec" style="margin:0 0 12px">Cifras de los alumnos, las prácticas y los exámenes de Tráfico, más los mensajes de WhatsApp.</p>
  <div class="cifras est-cifras">
    <div class="cifra"><b>${k.enCurso}<small class="igual">${k.nuevosMes} nuevos este mes</small></b><span>Alumnos sacándose el carnet</span></div>
    <div class="cifra ve"><b>${k.aprobados90}</b><span>Carnets aprobados en 90 días</span></div>
    <div class="cifra ${k.primeraPractico >= 60 ? 've' : 'am'}"><b>${k.primeraPractico} %<small class="igual">teórico: ${k.primeraTeorico} %</small></b><span>Aprueban el práctico a la primera</span></div>
    <div class="cifra">${mini(e.semanas.slice(0, -1).map((x) => x.hechas), 'var(--azul)', (x) => `${x} prácticas`)}<b>${k.practicas30}<small class="igual">${k.mediaHasta} de media hasta aprobar</small></b><span>Prácticas dadas en 30 días</span></div>
    <div class="cifra ${k.faltasPct > 5 ? 'ro' : 'am'}"><b>${k.faltasPct} %</b><span>Faltas a prácticas (30 días)</span></div>
  </div>
  <div class="est-g">
    <div class="est-b"><h3>Exámenes por mes <span class="sec">aptos / presentados</span></h3><div class="ley"><span><i style="background:var(--amarillo)"></i>Teórico apto</span><span><i style="background:var(--azul)"></i>Práctico apto</span><span><i style="background:var(--rojo)"></i>No apto</span></div>${grafExamenes(e.meses)}</div>
    <div class="est-b"><h3>El camino del alumno</h3><div class="embudo-e">${e.embudo.map(([n, c], i) => `<div style="width:${Math.max(40, (c / tope) * 100)}%;opacity:${1 - i * 0.14}"><span>${esc(n)}</span><span>${c}${i ? ` · ${Math.round((c / tope) * 100)} %` : ''}</span></div>`).join('')}</div>
      <p class="sec" style="margin:8px 0 0">Alumnos del último año. Donde más se caen es donde más ayuda un mensaje a tiempo.</p></div>
  </div>
  <div class="est-b" style="margin-top:14px"><h3>Prácticas por semana <span class="sec">16 semanas · en rojo, faltas</span></h3>${grafPracticas(e.semanas)}</div>
  <p class="titulo-e">Profesores</p>
  <div class="est-g">
    <div class="est-b"><h3>Por profesor</h3>${e.porProf.map((p) => `<div class="fb"><span>${esc(p.nombre)} <span class="sec">· ${p.practicas30} prácticas · ${p.faltas30} faltas · ${p.aprobados} % aprueban (${p.examenes} exámenes)</span></span><b>${p.ocupacion}%</b><div class="bo ${p.ocupacion > 85 ? 'ro' : p.ocupacion > 60 ? 'am' : ''}"><span style="width:${p.ocupacion}%"></span></div></div>`).join('')}
      <p class="sec" style="margin:6px 0 0">El % es cuánto tiene reservado de sus horas de los próximos 7 días.</p></div>
    <div class="est-b"><h3>Alumnos por permiso</h3>${e.porPermiso.map(([pm, n]) => `<div class="fb"><span>Permiso ${esc(pm)}</span><b>${n}</b><div class="bo"><span style="width:${(n / maxP) * 100}%"></span></div></div>`).join('')}</div>
  </div>
  <p class="titulo-e">Para actuar</p>
  <div class="est-g">
    <div class="est-b"><h3>Bono casi agotado <span class="n-chip">${e.bonoAgotado.length}</span></h3><p class="sec" style="margin:0 0 8px">Les quedan 2 prácticas o menos: buen momento para ofrecer otro bono.</p>
      <div class="lista-e">${e.bonoAgotado.map((a) => `<div><b>${esc(a.nombre)}</b><span>quedan ${a.quedan} de ${a.bono}</span></div>`).join('') || '<p class="sec">Nadie.</p>'}</div></div>
    <div class="est-b"><h3>Teórico aprobado y sin prácticas <span class="n-chip">${e.parados.length}</span></h3><p class="sec" style="margin:0 0 8px">Dos semanas sin practicar: el teórico caduca a los 2 años.</p>
      <div class="lista-e">${e.parados.map((a) => `<div><b>${esc(a.nombre)}</b><span>${a.ultima ? `última ${fCorta(a.ultima)}` : 'aún ninguna'}</span></div>`).join('') || '<p class="sec">Nadie.</p>'}</div></div>
    <div class="est-b"><h3>Se están atascando <span class="n-chip">${e.atascados.length}</span></h3><p class="sec" style="margin:0 0 8px">Han suspendido el práctico o llevan muchas más prácticas de lo normal.</p>
      <div class="lista-e">${e.atascados.map((a) => `<div><b>${esc(a.nombre)}</b><span>${a.practicas} prácticas${a.suspensos ? ` · ${a.suspensos} suspenso${a.suspensos > 1 ? 's' : ''}` : ''}</span></div>`).join('') || '<p class="sec">Nadie.</p>'}</div></div>
    <div class="est-b"><h3>Cuándo escribe la gente <span class="sec">${e.whatsapp.mensajes} mensajes de ${e.whatsapp.personas} personas</span></h3>${calorWa(e.whatsapp.calor)}
      <p class="sec" style="margin:6px 0 0"><b>${e.whatsapp.mensajes ? Math.round((e.whatsapp.fuera / e.whatsapp.mensajes) * 100) : 0} %</b> llegan con la oficina cerrada: los atiende el bot.</p></div>
  </div>`;
}

function vistaHoy() {
  const hoy = datos.practicas.filter((p) => p.fecha === datos.hoy);
  const avisos = datos.avisos.filter((a) => !a.resuelto);
  const prox = datos.examenes.filter((e) => e.resultado === 'pendiente' && e.fecha >= datos.hoy).sort((a, b) => a.fecha.localeCompare(b.fecha));
  return `${colaTrabajo()}<div class="cifras">
      <div class="cifra"><b>${hoy.length}</b><span>Prácticas hoy</span></div>
      <div class="cifra ro"><b>${avisos.length}</b><span>Avisos sin atender</span></div>
      <div class="cifra am"><b>${datos.pagosPendientes}</b><span>Pagos por confirmar (Bizum u oficina)</span></div>
      <div class="cifra ve"><b>${datos.alumnos.length}</b><span>Alumnos · ${datos.hechasSemana} prácticas hechas en 7 días</span></div></div>
    <div class="titulo">Prácticas de hoy · ${esc(fechaBonita(datos.hoy))}</div>
    ${hoy.length ? `<table><thead><tr><th>Hora</th><th>Alumno</th><th>Profesor</th><th>Estado</th><th></th></tr></thead><tbody>${(() => { const ya = new Date().toTimeString().slice(0, 5); const fin = (h) => { const [x, y] = h.split(':').map(Number); const m = x * 60 + y + 45; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }; const sig = hoy.filter((p) => p.estado === 'reservada' && p.hora > ya).map((p) => p.hora).sort()[0]; return hoy.map((p) => filaPractica(p, true, p.estado !== 'reservada' ? '' : p.hora <= ya && fin(p.hora) > ya ? 'ahora' : p.hora === sig ? 'sig' : '')).join(''); })()}</tbody></table>` : '<div class="sin">Hoy no hay prácticas.</div>'}
    <div class="titulo">Próximos exámenes</div>
    ${prox.length ? `<table><tbody>${prox.slice(0, 5).map((e) => `<tr><td class="num">${esc(fechaBonita(e.fecha))} · ${esc(e.hora)}</td><td><b>${esc(e.nombre)}</b> <span class="sec">nº ${e.numero}</span></td><td><span class="pill az">${esc(mayus(e.tipo))}</span></td></tr>`).join('')}</tbody></table>` : '<div class="sin">Sin exámenes a la vista.</div>'}
    <div class="titulo">Últimos movimientos</div>
    <table><tbody>${datos.operaciones.slice(0, 6).map((o) => `<tr class="mov"><td class="num">${hora(o.ts)}</td><td><span class="pill ${(TIPO_OP[o.tipo] || ['', 'av'])[1]}">${esc((TIPO_OP[o.tipo] || [o.tipo])[0])}</span></td><td><b>${esc(o.nombre)}</b><div class="sec">${esc(o.detalle)}</div></td></tr>`).join('') || '<tr><td>Todavía no hay movimientos.</td></tr>'}</tbody></table>${ajustesKit()}`;
}
function vistaAgenda() {
  const dias = [...new Set([datos.hoy, ...datos.practicas.map((p) => p.fecha)])].sort().slice(0, 7);
  const del = datos.practicas.filter((p) => p.fecha === diaAgenda);
  const d = new Date(`${diaAgenda}T12:00`).getDay();
  const horas = d === 6 ? ['09:00', '10:00', '11:00', '12:00', '13:00'] : d === 0 ? [] : ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '16:00', '17:00', '18:00', '19:00', '20:00'];
  const columnas = datos.profesores.map((pr) => `<div class="prof"><h4>${esc(pr.nombre)} <span>· ${esc(pr.coche)}</span></h4>${horas.map((h) => {
    const p = del.find((x) => x.profesor === pr.id && x.hora === h);
    if (!p) return `<div class="hueco-p libre"><span class="hh">${h}</span>Libre</div>`;
    return `<div class="hueco-p ${p.estado}"><span class="hh">${h}</span><span style="flex:1"><b>${esc(p.nombre)}</b><br><span class="pill ${ESTADO_P[p.estado][1]}">${ESTADO_P[p.estado][0]}</span></span>${p.estado === 'reservada' ? `<span class="acciones" style="margin:0"><button class="btn mini v" data-a="hecha" data-id="${esc(p.id)}" title="Marcar como hecha">✓</button><button class="btn mini r" data-a="falta" data-id="${esc(p.id)}" title="No vino">✗</button></span>` : ''}</div>`;
  }).join('')}</div>`).join('');
  return `<div class="caja"><p>Las prácticas que reservan los alumnos por WhatsApp, por profesor. Al acabar cada clase, el profesor la marca como <b>hecha</b> o <b>no vino</b>: las dos gastan una práctica del bono del alumno.</p>
    <div class="acciones">${dias.map((x) => `<button class="btn mini ${x === diaAgenda ? 'p' : ''}" data-a="dia" data-d="${x}">${esc(fechaBonita(x))} (${datos.practicas.filter((p) => p.fecha === x).length})</button>`).join('')}</div></div>
    ${horas.length ? `<div class="agenda" style="--n:${datos.profesores.length}">${columnas}</div>` : '<div class="sin">Ese día no hay prácticas.</div>'}`;
}
function aplicarBusqueda() {
  const q = busca.trim().toLowerCase();
  let n = 0;
  for (const tr of $('cont').querySelectorAll('tbody tr[data-busca]')) { const v = !q || tr.dataset.busca.includes(q); tr.hidden = !v; if (v) n++; }
  const c = $('cuentaAl'); if (c) c.textContent = `${n} de ${datos.alumnos.length} alumnos`;
}
function vistaAlumnos() {
  const lista = datos.alumnos.filter((a) => filtroAl === 'todos' || (filtroAl === 'teorico' ? a.teorico !== 'apto' : filtroAl === 'practicas' ? a.teorico === 'apto' && a.practico !== 'apto' : a.libres <= 0));
  const F = [['todos', 'Todos'], ['teorico', 'Preparando teórico'], ['practicas', 'En prácticas'], ['sin', 'Sin prácticas libres']];
  return `<div class="filtros"><input class="buscar" id="buscar" type="search" placeholder="Buscar por nombre, nº o teléfono" value="${esc(busca)}" aria-label="Buscar alumno">
    ${F.map(([id, n]) => `<button class="btn mini ${filtroAl === id ? 'p' : ''}" data-a="fal" data-f="${id}">${n}</button>`).join('')}<span class="sec" id="cuentaAl"></span></div>
    <table><thead><tr><th>Nº</th><th>Alumno</th><th>Permiso</th><th>Profesor</th><th>Teórico</th><th>Prácticas</th><th></th></tr></thead><tbody>
    ${lista.map((a) => `<tr data-busca="${esc(`${a.numero} ${a.nombre} ${a.tel}`.toLowerCase())}"><td class="num">${a.numero}</td><td><b>${esc(a.nombre)}</b><div class="sec">${esc(telBonito(a.tel))}</div></td><td>${esc(permisoCorto(a.permiso))}</td><td>${esc(profe(a.profesor).nombre)}</td>
      <td>${a.practico === 'apto' ? '<span class="pill bien">Carnet ✓</span>' : a.teorico === 'apto' ? '<span class="pill bien">Aprobado</span>' : '<span class="pill av">Preparando</span>'}</td>
      <td class="num">${a.hechas} hechas · ${a.reservadas} reserv. · <b>${Math.max(0, a.libres)}</b> libres<div class="barrita"><i style="width:${Math.min(100, Math.round(100 * a.usadas / Math.max(1, a.compradas)))}%"></i></div></td>
      <td><button class="btn mini" data-a="abrir" data-tel="${esc(a.tel)}">Chat</button></td></tr>`).join('') || '<tr><td colspan="7">Nadie en este filtro.</td></tr>'}</tbody></table>`;
}
function vistaTeorico() {
  return `<div class="caja"><p>Clases de teórico en el aula de esta semana. Los alumnos se apuntan por WhatsApp; aquí ves quién viene (aforo ${datos.teoricas[0] ? 20 : ''}).</p></div>
    <table><thead><tr><th>Día y hora</th><th>Tema</th><th>Plazas</th><th>Apuntados</th></tr></thead><tbody>
    ${datos.teoricas.map((c) => `<tr><td class="num"><b>${esc(fechaBonita(c.fecha))}</b><div class="sec">${esc(c.hora)}–${esc(c.fin)}</div></td><td>${esc(c.tema)}</td><td class="num">${c.apuntados} / 20<div class="barrita"><i style="width:${Math.round(c.apuntados * 5)}%"></i></div></td><td>${c.nombres.map((n) => esc(n)).join(', ') || '<span class="sec">Nadie todavía</span>'}</td></tr>`).join('') || '<tr><td colspan="4">No hay clases esta semana.</td></tr>'}</tbody></table>`;
}
function vistaExamenes() {
  const pend = datos.examenes.filter((e) => e.resultado === 'pendiente');
  const hechos = datos.examenes.filter((e) => e.resultado !== 'pendiente');
  const piden = datos.avisos.filter((a) => a.tipo === 'examen' && !a.resuelto);
  const opciones = datos.alumnos.map((a) => `<option value="${a.numero}">${a.numero} · ${esc(a.nombre)}</option>`).join('');
  return `${piden.length ? `<div class="titulo">Piden fecha de examen</div>${piden.map((a) => `<div class="caja">${esc(a.texto)}</div>`).join('')}` : ''}
    <div class="caja"><p><b>Dar fecha de examen</b> (el alumno recibe un WhatsApp con la fecha)</p>
    <div class="formex"><select id="exAl">${opciones}</select><select id="exTipo"><option>teórico</option><option>práctico</option></select><input id="exFecha" type="date" value="${datos.hoy}"><input id="exHora" type="time" value="09:30"><button class="btn mini p" data-a="exfecha">Dar fecha</button></div></div>
    <div class="titulo">Próximos</div>
    <table><thead><tr><th>Fecha</th><th>Alumno</th><th>Examen</th><th>Resultado</th></tr></thead><tbody>
    ${pend.map((e) => `<tr><td class="num">${esc(fechaBonita(e.fecha))} · ${esc(e.hora)}</td><td><b>${esc(e.nombre)}</b> <span class="sec">nº ${e.numero}</span></td><td><span class="pill az">${esc(mayus(e.tipo))}</span></td>
      <td><div class="acciones"><button class="btn mini v" data-a="apto" data-id="${esc(e.id)}">Apto</button><button class="btn mini r" data-a="noapto" data-id="${esc(e.id)}">No apto</button></div></td></tr>`).join('') || '<tr><td colspan="4">Sin exámenes pendientes.</td></tr>'}</tbody></table>
    <div class="titulo">Resultados</div>
    <table><tbody>${hechos.map((e) => `<tr><td class="num">${esc(fechaBonita(e.fecha))}</td><td><b>${esc(e.nombre)}</b> <span class="sec">nº ${e.numero}</span></td><td>${esc(mayus(e.tipo))}</td><td>${e.resultado === 'apto' ? '<span class="pill bien">Apto</span>' : '<span class="pill mal">No apto</span>'}</td></tr>`).join('') || '<tr><td>Sin resultados todavía.</td></tr>'}</tbody></table>`;
}
function vistaTarifas() {
  return `<div class="caja"><p>Precios que usa el bot (se cambian en <b>negocio.json</b>). Prácticas de ${datos.duracion} minutos. Tasa de Tráfico aparte: ${euro(datos.tasaDGT)}.</p></div>
    <table><thead><tr><th>Permiso</th><th>Edad</th><th>Matrícula</th><th>Práctica</th>${datos.bonos.filter((b) => b.practicas).map((b) => `<th>${esc(b.nombre)}</th>`).join('')}</tr></thead><tbody>
    ${datos.permisos.map((p) => `<tr><td><b>${esc(p.nombre)}</b><div class="sec">${esc(p.nota)}</div></td><td>${p.edad}</td><td class="num">${euro(p.matricula)}</td><td class="num">${euro(p.practica)}</td>${datos.bonos.filter((b) => b.practicas).map((b) => `<td class="num">${euro(Math.round(b.practicas * p.practica * (1 - b.descuento / 100) * 100) / 100)}<div class="sec">−${b.descuento} %</div></td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function vistaRecordatorios() {
  let h = `<div class="caja"><p>El bot prepara el recordatorio de las <b>prácticas de mañana</b> para cada alumno. <b>No envía nada hasta que una persona lo aprueba.</b></p><button class="btn p" data-a="preparar">Preparar recordatorios de mañana</button></div>`;
  if (resultado) h += `<div class="caja"><p><b>${resultado.enviados.length} ${resultado.enviados.length === 1 ? 'recordatorio enviado' : 'recordatorios enviados'}.</b></p>${resultado.omitidos.map((o) => `<div class="sec">No enviado: ${esc(o.motivo)}</div>`).join('')}</div>`;
  if (previa) {
    h += `<div class="caja"><p><b>${previa.lista.length} prácticas mañana</b> (${esc(fechaBonita(previa.fecha))})</p>
      ${previa.lista.map((s) => `<label class="lin"><input type="checkbox" data-n="${esc(s.numero)}" ${s.enviado ? 'disabled' : 'checked'}><span style="flex:1"><b>${esc(s.hora)} · ${esc(s.nombre)}</b><br><span class="sec">con ${esc(profe(s.profesor).nombre)} · ${esc(telBonito(s.telefono))}</span></span>${s.enviado ? `<span class="pill bien">Enviado ${hora(s.enviado)}</span>` : ''}</label>`).join('') || '<div class="sin">Mañana no hay prácticas.</div>'}
      ${previa.lista.some((s) => !s.enviado) ? `<div class="previa"><b>Mensaje que recibirán</b><br>🚗 Recordatorio: mañana, <b>${esc(fechaBonita(previa.fecha).toLowerCase())} a las ${esc(previa.lista[0].hora)}</b>, tienes práctica con ${esc(profe(previa.lista[0].profesor).nombre)}. Trae el DNI. Si no puedes venir, avisa cuanto antes.<br><span class="sec">Botones: Mis prácticas · Hablar con oficina</span></div><button class="btn p" data-a="enviar">Aprobar y enviar</button>` : ''}</div>`;
  }
  return h;
}
const TIPO_AV = { humano: ['Pide una persona', 'av'], pago: ['Pendiente de pago', 'av'], cancelacion: ['Cancelación con menos de 24 h', 'mal'], examen: ['Pide fecha de examen', 'az'], envio: ['Mensaje no entregado', 'mal'], privacidad: ['Pide borrar sus datos', 'mal'] };
function cajaAviso(a) {
  const [nombre, clase] = TIPO_AV[a.tipo] || ['Aviso', 'av'];
  const enPausa = a.tipo === 'humano' && !a.resuelto && datos.derivados.some((d) => d.tel === a.tel);
  return `<div class="caja" style="${a.resuelto ? 'opacity:.55' : ''}"><div><span class="pill ${clase}">${nombre}</span> <span class="sec">${hora(a.ts)}</span>${a.responsable ? ` <span class="quien">Lo atiende ${esc(a.responsable)}</span>` : ''}</div><p style="margin:6px 0 0">${fmt(a.texto)}</p>
    ${enPausa ? `<div class="resp"><input placeholder="Responder como oficina…" data-resp="${esc(a.tel)}" aria-label="Respuesta de la oficina"><button class="btn mini p" data-a="responder" data-tel="${esc(a.tel)}">Enviar</button></div>` : ''}
    ${a.resuelto ? '' : `<div class="acciones">${!a.responsable ? `<button class="btn mini" data-a="kit-asumir" data-id="${esc(a.id)}">Lo atiendo yo</button>` : a.responsable === soy() ? `<button class="btn mini" data-a="kit-soltar" data-id="${esc(a.id)}">Soltar</button>` : `<button class="btn mini" data-a="kit-forzar" data-id="${esc(a.id)}">Quedármelo</button>`}<button class="btn mini" data-a="abrir" data-tel="${esc(a.tel)}">Ver chat</button>${enPausa ? `<button class="btn mini" data-a="devolver" data-tel="${esc(a.tel)}">Devolver al bot</button>` : `${a.pago ? `<button class="btn mini v" data-a="pagado" data-pago="${esc(a.pago)}">Pago recibido</button>` : ''}<button class="btn mini" data-a="resuelto" data-id="${esc(a.id)}">Marcar como hecho</button>`}</div>`}</div>`;
}
function vistaAvisos() { return datos.avisos.length ? datos.avisos.map(cajaAviso).join('') : '<div class="sin">Sin avisos. Aquí llegan las matrículas por pagar, quien pide una persona, cancelaciones de última hora y peticiones de examen.</div>'; }
function vistaSinEntender() {
  return `${formEnsenar()}<div class="caja"><p>Lo que los alumnos han escrito y <b>el bot no ha sabido contestar</b>, agrupado. Revísalo cada semana: con <b>Enseñar respuesta</b> el bot aprende a contestarlo; si no hace falta, márcalo como revisado.</p></div>
    <table><thead><tr><th>Veces</th><th>Mensaje</th><th>Última vez</th><th></th></tr></thead><tbody>
    ${datos.sinEntender.map((x) => `<tr><td class="num">${x.veces}×</td><td>«${esc(x.texto)}»${x.tipo !== 'texto' ? ` <span class="pill av">${esc(x.tipo)}</span>` : ''}</td><td class="num">${cuandoCorto(x.ts)}${new Date(x.ts).toDateString() === new Date().toDateString() ? '' : ` ${hora(x.ts)}`}</td><td><div class="acciones"><button class="btn mini" data-a="abrir" data-tel="${esc(x.tels[0])}">Ver chat</button><button class="btn mini p" data-a="kit-ensenar" data-id="${esc(x.id)}">Enseñar respuesta</button><button class="btn mini" data-a="revisado" data-id="${esc(x.id)}">Revisado</button></div></td></tr>`).join('') || '<tr><td colspan="4">Nada pendiente: el bot lo ha entendido todo.</td></tr>'}</tbody></table>${listaAprendidas()}`;
}
const TIPO_OP = { aprendida: ['Respuesta aprendida', 'bien'], traspaso: ['Traspaso', 'av'], alta: ['Matrícula', 'bien'], reserva: ['Práctica reservada', 'az'], cancelacion: ['Cancelación', 'av'], pago: ['Pago', 'av'], anulado: ['Anulada', 'mal'], practica: ['Práctica hecha', 'bien'], falta: ['No vino', 'mal'], teorico: ['Teórico', 'az'], examen: ['Examen', 'az'], recordatorio: ['Recordatorio', 'av'], sistema: ['Sistema', 'av'] };
function vistaOperaciones() {
  const todas = datos.operaciones; const ops = filtroOp ? todas.filter((o) => o.tipo === filtroOp) : todas;
  const porDia = {}; for (const o of ops) (porDia[isoDe(o.ts)] ||= []).push(o);
  const tipos = [...new Set(todas.map((o) => o.tipo))];
  return `<div class="caja"><p>Todo lo que <b>cambia los datos</b>, con día, hora y quién: matrículas, pagos, reservas, cancelaciones, prácticas marcadas, exámenes y recordatorios. Es un registro: solo se añade, nunca se borra.</p>
    <div class="acciones"><button class="btn mini ${filtroOp ? '' : 'p'}" data-a="fop" data-t="">Todas (${todas.length})</button>${tipos.map((t) => `<button class="btn mini ${filtroOp === t ? 'p' : ''}" data-a="fop" data-t="${esc(t)}">${esc((TIPO_OP[t] || [t])[0])} (${todas.filter((o) => o.tipo === t).length})</button>`).join('')}</div></div>
    <table><thead><tr><th>Hora</th><th>Operación</th><th>Quién y qué</th></tr></thead><tbody>
    ${Object.keys(porDia).sort().reverse().map((k) => `<tr class="dia"><th colspan="3">${esc(fechaBonita(k))} · ${porDia[k].length}</th></tr>` + porDia[k].map((o) => `<tr><td class="num">${new Date(o.ts).toLocaleTimeString('es-ES')}<div class="sec">${o.quien === 'bot' ? 'Chat' : o.quien === 'panel' ? 'Panel' : 'Oficina'}</div></td><td><span class="pill ${(TIPO_OP[o.tipo] || ['', 'av'])[1]}">${esc((TIPO_OP[o.tipo] || [o.tipo])[0])}</span></td><td><b>${esc(o.nombre || (o.tel ? telBonito(o.tel) : '—'))}</b><div>${esc(o.detalle)}</div></td></tr>`).join('')).join('') || '<tr><td colspan="3">Todavía no hay operaciones.</td></tr>'}</tbody></table>`;
}

$('cont').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-resp]')) e.target.parentElement.querySelector('button').click(); });
$('cont').oninput = (e) => { if (e.target.id === 'buscar') { busca = e.target.value; aplicarBusqueda(); } };
$('cont').onclick = async (e) => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  try {
    const nueva = await accionKit(a, b);
    if (nueva === 'sin-refresco') return;
    if (nueva) { huellaPanel = ''; huellaPest = ''; return refrescar(); }
    if (a === 'abrir') { versionTel++; tel = b.dataset.tel; localStorage.setItem('tel', tel); huellaChat = ''; }
    if (a === 'ir') { pestana = b.dataset.p; huellaPanel = ''; pintarPestanas(); }
    if (a === 'dia') diaAgenda = b.dataset.d;
    if (a === 'fal') filtroAl = b.dataset.f;
    if (a === 'fop') filtroOp = b.dataset.t || '';
    if (a === 'hecha' || a === 'falta') { b.disabled = true; await api(`/api/practica/${a}`, { id: b.dataset.id }); }
    if (a === 'apto' || a === 'noapto') { b.disabled = true; await api('/api/examen/resultado', { id: b.dataset.id, resultado: a === 'apto' ? 'apto' : 'no_apto' }); }
    if (a === 'exfecha') { if (!$('exFecha').value || !$('exHora').value) return; b.disabled = true; await api('/api/examen/fecha', { numero: $('exAl').value, tipo: $('exTipo').value, fecha: $('exFecha').value, hora: $('exHora').value }); b.blur(); }
    if (a === 'pagado') { b.disabled = true; await api('/api/pago/confirmar', { id: b.dataset.pago }); }
    if (a === 'resuelto') await api('/api/aviso/resolver', { id: b.dataset.id });
    if (a === 'revisado') await api('/api/sin-entender/revisado', { id: b.dataset.id });
    if (a === 'devolver') await api('/api/staff/devolver', { tel: b.dataset.tel });
    if (a === 'responder') { const i = b.parentElement.querySelector('input'); const t = i.value.trim(); if (!t) return; i.value = ''; i.blur(); await api('/api/staff/mensaje', { tel: b.dataset.tel, texto: t }); }
    if (a === 'preparar') { resultado = null; previa = await api('/api/recordatorios'); }
    if (a === 'enviar') { const numeros = [...$('cont').querySelectorAll('input[data-n]:checked')].map((i) => i.dataset.n); if (!numeros.length) return; b.disabled = true; resultado = await api('/api/recordatorios', { numeros }); previa = await api('/api/recordatorios'); }
  } catch (x) { toast(x.message, 'mal'); }
  huellaPanel = ''; refrescar();
};
$('reiniciar').onclick = async () => {
  if (!confirm('Se borran las conversaciones y se vuelven a generar los datos de demostración (antes se guarda una copia). ¿Continuar?')) return;
  try { await api('/api/reiniciar', {}); } catch (x) { toast(x.message, 'mal'); return; }
  previa = resultado = null; tel = ''; localStorage.removeItem('tel'); huellaChat = huellaPanel = huellaContactos = ''; refrescar();
};
refrescar();
setInterval(refrescar, 1200);
