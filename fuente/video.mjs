// Vídeo de la web de ejemplo: la web y el asistente de WhatsApp funcionando de verdad, sin narración.
//   Portada → la web (tarifas y calculadora) → el asistente dentro de la web (precio y matrícula completa,
//   y una alumna que reserva su práctica) → el panel de la oficina con la alumna nueva → cierre con la oferta.
// Graba un Chrome de verdad con puppeteer (el de hyperframes), pone la música y los sonidos del vídeo del bot
// (../BOT_autoescuela-bot/scripts/video/audio4.py y su carpeta video/sfx) y lo monta con ffmpeg.
//   node fuente/video.mjs [--salida x.mp4] [--conservar]   → video/web-y-asistente.mp4
import fs from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import path from 'node:path';
import { execSync, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BOT = path.resolve(RAIZ, '..', 'BOT_autoescuela-bot');
const arg = (n) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : null);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'autoescuela-web-video-'));

// ---------- la web en local (igual que la prueba)
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.jpg': 'image/jpeg' };
const servidor = http.createServer((q, r) => {
  let f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
const U = `http://127.0.0.1:${servidor.address().port}/`;

// ---------- el navegador
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json'));
const puppeteer = require('puppeteer-core');
const CHROMES = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].filter(Boolean);
const exe = CHROMES.find((c) => fs.existsSync(c));
const ANCHO = 1440; const ALTO = 810;
const nav = await puppeteer.launch({ executablePath: exe, headless: true, args: ['--font-render-hinting=none', '--hide-scrollbars'] });
process.on('exit', () => { try { nav.process()?.kill(); } catch { /* ya cerrado */ } try { servidor.close(); } catch { /* ya cerrado */ } });
const p = await nav.newPage();
await p.setViewport({ width: ANCHO, height: ALTO, deviceScaleFactor: 1920 / ANCHO });
const errores = []; p.on('pageerror', (e) => errores.push(e.message));

const ESTILO = `
  html{scroll-behavior:auto!important}
  .chat-flotante .aviso{display:none!important}
  /* ---- capa del vídeo ---- */
  #v-velo{position:fixed;inset:0;z-index:65;background:radial-gradient(1100px 700px at 72% 40%,#145040 0,#0b2a21 60%,#06180f 100%);opacity:0;transition:opacity .35s;pointer-events:none}
  body.v-chat #v-velo{opacity:1}
  body.v-chat .chat{top:34px!important;bottom:auto!important;right:110px!important;height:592px!important;width:420px!important;zoom:1.25}
  body.v-chat .chat-caja{box-shadow:0 40px 90px -20px #000,0 0 0 1px #ffffff22,0 0 70px #25d36622!important}
  #v-lado{position:fixed;left:84px;width:560px;top:0;bottom:0;z-index:72;display:flex;flex-direction:column;justify-content:center;pointer-events:none;opacity:0;transition:opacity .3s}
  body.v-chat #v-lado{opacity:1}
  #v-lado .et{align-self:flex-start;font:700 16px/1 Barlow,sans-serif;color:#13201b;background:#f2b33d;padding:9px 14px;border-radius:6px;text-transform:uppercase;letter-spacing:.06em}
  #v-lado h2{margin:20px 0 0;font:800 italic 64px/1 "Barlow Condensed",sans-serif;text-transform:uppercase;color:#fff}
  #v-lado p{margin:18px 0 0;font:400 25px/1.4 Barlow,sans-serif;color:#d7e6df}
  #v-lado .raya{width:110px;height:6px;margin-top:24px;background:#f2b33d;transform:skewX(-20deg);transform-origin:left}
  @keyframes vSube{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
  @keyframes vRaya{from{transform:skewX(-20deg) scaleX(0)}to{transform:skewX(-20deg) scaleX(1)}}
  #v-lado .et{animation:vSube .4s both}#v-lado h2{animation:vSube .5s .08s both}#v-lado p{animation:vSube .5s .2s both}#v-lado .raya{animation:vRaya .55s .3s both}
  #v-lado .guarda{align-self:flex-start;margin-top:28px;display:flex;align-items:center;gap:12px;font:600 20px/1.25 Barlow,sans-serif;color:#fff;background:#f2b33d22;border:1px solid #f2b33d99;border-radius:10px;padding:12px 16px;animation:vSube .45s both}
  #v-lado .guarda i{width:26px;height:26px;border-radius:50%;background:#f2b33d;color:#13201b;display:grid;place-items:center;font:800 15px/1 Barlow,sans-serif;font-style:normal;flex:none}
  /* rótulo de la web: caja abajo a la izquierda */
  #v-rot{position:fixed;left:36px;bottom:34px;z-index:72;max-width:640px;background:#0f3b2ef2;border-left:6px solid #f2b33d;border-radius:10px;padding:16px 22px 18px;box-shadow:0 20px 50px -10px #000a;opacity:0;transform:translateY(16px);transition:opacity .3s,transform .3s;pointer-events:none}
  #v-rot.on{opacity:1;transform:none}
  #v-rot b{display:block;font:800 italic 34px/1.05 "Barlow Condensed",sans-serif;text-transform:uppercase;color:#fff}
  #v-rot span{display:block;margin-top:6px;font:400 19px/1.35 Barlow,sans-serif;color:#d7e6df}
  /* cursor */
  #v-cur{position:fixed;z-index:95;width:28px;height:28px;left:1500px;top:900px;pointer-events:none;transition:left .45s cubic-bezier(.4,0,.2,1),top .45s cubic-bezier(.4,0,.2,1);filter:drop-shadow(0 2px 5px #000c)}
  #v-cur.clic::after{content:"";position:absolute;left:-12px;top:-12px;width:36px;height:36px;border-radius:50%;border:3px solid #f2b33d;animation:vclic .4s ease-out forwards}
  @keyframes vclic{from{transform:scale(.3);opacity:1}to{transform:scale(1.6);opacity:0}}
  @keyframes vPulso{0%{box-shadow:0 0 0 0 #f2b33daa}100%{box-shadow:0 0 0 18px #f2b33d00}}
  .v-pulso{animation:vPulso .7s ease-out 2}
  @keyframes vNuevo{0%{box-shadow:inset 0 0 0 2px #f2b33d;background-color:#f2b33d40}100%{box-shadow:inset 0 0 0 2px #f2b33d00;background-color:transparent}}
  .v-nuevo,.v-nuevo td{animation:vNuevo 1.1s ease-out 3!important}
  /* tarjetas (portada, cierre) */
  #v-tar{position:fixed;inset:0;z-index:99;background:#0b2a21;display:flex;align-items:center;justify-content:center;opacity:0;pointer-events:none;transition:opacity .3s;overflow:hidden}
  #v-tar.on{opacity:1}
  @keyframes vBarre{from{transform:skewX(-14deg) translateY(110%)}to{transform:skewX(-14deg) translateY(0)}}
  @keyframes vLogo{0%{opacity:0;transform:scale(.6) rotate(-8deg)}60%{opacity:1;transform:scale(1.06)}100%{transform:none}}
  @keyframes vIzq{from{opacity:0;transform:translateX(50px)}to{opacity:1;transform:none}}
  #v-tar .franja{position:absolute;top:-80px;bottom:-80px;width:80px;transform:skewX(-14deg);background:linear-gradient(90deg,#25d366 0 30%,transparent 30% 45%,#f2b33d 45% 100%);animation:vBarre .55s cubic-bezier(.2,.8,.2,1) both}
  #v-tar .vcaja{position:relative;display:flex;gap:56px;align-items:center;max-width:1240px;background:#0b2a21;padding:36px 52px}
  #v-tar .logo{width:210px;height:210px;flex:none;animation:vLogo .6s cubic-bezier(.2,.9,.3,1.1) .1s both}
  #v-tar .eti{display:inline-block;font:700 16px/1 Barlow,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#13201b;background:#f2b33d;padding:8px 12px;border-radius:6px;animation:vIzq .4s both}
  #v-tar h1{margin:16px 0 0;font:800 italic 72px/0.98 "Barlow Condensed",sans-serif;text-transform:uppercase;color:#fff}
  #v-tar h1 span{display:block;animation:vIzq .45s both}
  #v-tar h1 span:nth-child(2){animation-delay:.14s}#v-tar h1 span:nth-child(3){animation-delay:.28s}
  #v-tar h1 em{color:#f2b33d}
  #v-tar p{margin:18px 0 0;font:400 26px/1.4 Barlow,sans-serif;color:#d7e6df;animation:vIzq .45s .4s both}
  #v-tar ul{margin:20px 0 0;padding:0;list-style:none;font:500 26px/1.55 Barlow,sans-serif;color:#fff}
  #v-tar li{animation:vIzq .4s both}
  ${[1, 2, 3, 4].map((i) => `#v-tar li:nth-child(${i}){animation-delay:${0.3 + i * 0.15}s}`).join('')}
  #v-tar li::before{content:"";display:inline-block;width:12px;height:12px;border-radius:50%;background:#25d366;margin-right:14px;vertical-align:2px}
  #v-tar .web{display:inline-block;margin-top:24px;font:700 24px/1 Barlow,sans-serif;color:#13201b;background:#f2b33d;padding:14px 20px;border-radius:10px;animation:vIzq .45s 1s both}
`;
const ICONO = `data:image/svg+xml;base64,${fs.readFileSync(path.join(RAIZ, 'assets', 'marca', 'icono.svg')).toString('base64')}`;

/** Pone la capa del vídeo en la página que esté abierta (web o panel). */
async function prepara() {
  await p.evaluate(() => document.fonts.ready);
  await p.addStyleTag({ content: ESTILO });
  await p.evaluate(() => {
    const el = (id, html = '') => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; document.body.appendChild(d); return d; };
    el('v-velo'); el('v-lado'); el('v-rot', '<b></b><span></span>'); el('v-tar');
    el('v-cur', '<svg viewBox="0 0 24 24" width="28" height="28"><path d="M4 2l15 9-6.5 1.6L9.6 19z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>');
    const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    window.__v = {
      modo(m) { document.body.classList.toggle('v-chat', m === 'chat'); },
      lado(e) { document.getElementById('v-lado').innerHTML = e ? `<span class="et">${esc(e[0])}</span><h2>${esc(e[1])}</h2><p>${esc(e[2])}</p><div class="raya"></div>` : ''; },
      guarda(t) { const l = document.getElementById('v-lado'); l.querySelector('.guarda')?.remove(); l.insertAdjacentHTML('beforeend', `<div class="guarda"><i>✓</i><span>${esc(t)}</span></div>`); },
      rotulo(t, s) { const r = document.getElementById('v-rot'); r.classList.remove('on'); if (t) { setTimeout(() => { r.querySelector('b').textContent = t; r.querySelector('span').textContent = s || ''; r.classList.add('on'); }, 260); } },
      cursor(x, y) { const c = document.getElementById('v-cur'); c.style.left = `${x}px`; c.style.top = `${y}px`; },
      clic() { const c = document.getElementById('v-cur'); c.classList.remove('clic'); void c.offsetWidth; c.classList.add('clic'); },
      tarjeta(html) { const t = document.getElementById('v-tar'); if (html) { t.innerHTML = html; t.classList.add('on'); } else t.classList.remove('on'); },
      /** desplazamiento suave hasta una sección, con su propio reloj (para que se vea igual siempre) */
      baja(sel, ms, margen = 70) {
        const e = document.querySelector(sel); if (!e) return;
        const y0 = scrollY; const y1 = Math.max(0, e.getBoundingClientRect().top + scrollY - margen); const t0 = performance.now();
        const paso = (t) => { const k = Math.min(1, (t - t0) / ms); const s = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; scrollTo(0, y0 + (y1 - y0) * s); if (k < 1) requestAnimationFrame(paso); };
        requestAnimationFrame(paso);
      },
      pulso(sel) { const e = document.querySelector(sel); if (!e) return; e.classList.remove('v-pulso'); void e.offsetWidth; e.classList.add('v-pulso'); },
      resalta(texto, zona) {
        const filas = [...document.querySelectorAll(`${zona || '#cont'} tr, ${zona || '#cont'} .caja, ${zona || '#cont'} .aviso, ${zona || '#cont'} li, ${zona || '#cont'} .fila, ${zona || '#cont'} .hueco-p, ${zona || '#cont'} .mov`)];
        const f = filas.filter((x) => x.textContent.includes(texto)).sort((a, b) => a.textContent.length - b.textContent.length)[0]; if (!f) return false;
        f.scrollIntoView({ block: 'center', behavior: 'smooth' }); f.classList.remove('v-nuevo'); void f.offsetWidth; f.classList.add('v-nuevo'); return true;
      },
    };
  });
}

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const v = (fn, ...a) => p.evaluate((f, args) => window.__v[f](...args), fn, a);
const sonidos = []; let T0 = 0;
const ahora = () => Math.round(performance.now() - T0);
const suena = (k, dt = 0) => sonidos.push({ k, t: ahora() + dt });
const centro = (sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }, sel);
/** Mueve el cursor hasta un elemento (coordenadas de pantalla; el chat va con zoom) y hace clic de verdad. */
async function clic(sel, { pausa = 260, zoom = 1 } = {}) {
  const r = await centro(sel); if (!r) throw new Error(`No encuentro ${sel}`);
  await v('cursor', r.x * zoom, r.y * zoom); await espera(480);
  await v('clic'); suena('envio');
  await p.evaluate((s) => document.querySelector(s).click(), sel);
  await espera(pausa);
}
const marca = (fn, ...a) => p.evaluate(`(${fn})(...${JSON.stringify(a)})`);
/* cuántos mensajes ha mandado el usuario: la respuesta ha llegado cuando hay uno más y detrás ya contesta el bot */
const nMsgs = () => p.evaluate(() => document.querySelectorAll('#chatMsgs .cm.yo').length);
async function respuesta(antes, leer) {
  await p.waitForFunction((n) => { const t = [...document.querySelectorAll('#chatMsgs .cm')]; const yo = t.filter((x) => x.classList.contains('yo')); return yo.length > n && t.at(-1).classList.contains('el') && !document.querySelector('#chatMsgs .escribiendo'); }, { timeout: 20000 }, antes);
  suena('recibe'); await espera(leer);
}
const Z = 1.25;
/** Escribe en el chat de la web letra a letra y envía. */
async function escribe(texto, { leer = 1200 } = {}) {
  const antes = await nMsgs();
  const r = await centro('#chatTexto'); await v('cursor', r.x * Z + 60, r.y * Z);
  await p.focus('#chatTexto');
  const paso = 30; for (let i = 0; i < texto.length; i++) suena('tecla', i * paso);
  await p.type('#chatTexto', texto, { delay: paso });
  await espera(180); suena('envio');
  await p.evaluate(() => document.getElementById('chatForm').requestSubmit());
  await respuesta(antes, leer);
}
/** Toca un botón de la última respuesta del bot (o una fila de la lista abierta). */
async function toca(texto, { leer = 1200 } = {}) {
  const antes = await nMsgs();
  const ok = await marca((t) => { document.querySelectorAll('[data-v]').forEach((x) => x.removeAttribute('data-v')); const b = [...document.querySelectorAll('#chatMsgs .cm-acc button:not([disabled]), .hoja button[data-id]')].find((x) => x.textContent.includes(t)); if (b) b.setAttribute('data-v', '1'); return !!b; }, texto);
  if (!ok) throw new Error(`No encuentro el botón «${texto}». Hay: ${await p.evaluate(() => [...document.querySelectorAll('#chatMsgs .cm-acc button:not([disabled]), .hoja button[data-id]')].map((x) => x.textContent).join(' | '))}`);
  await clic('[data-v="1"]', { pausa: 60, zoom: Z });
  await respuesta(antes, leer);
}
async function abreLista() {
  await marca(() => { document.querySelectorAll('[data-v]').forEach((x) => x.removeAttribute('data-v')); const b = [...document.querySelectorAll('#chatMsgs [data-lista]:not([disabled])')].at(-1); if (b) b.setAttribute('data-v', '1'); });
  await clic('[data-v="1"]', { pausa: 650, zoom: Z });
}
const tarjeta = async (html, ms) => { await v('tarjeta', html); suena('escena', 120); await espera(ms); };
const lado = async (e) => { suena('escena'); await v('lado', e); await espera(500); };
const guarda = async (t) => { await v('guarda', t); suena('dato', 380); };
const rotulo = async (t, s) => { suena('escena'); await v('rotulo', t, s); };

// ================================================================= la grabación
await p.goto(U, { waitUntil: 'networkidle0' });
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await p.goto(U, { waitUntil: 'networkidle0' });
await prepara();
await p.evaluate(() => { window.__botListo = (async () => { const s = document.createElement('script'); s.src = 'js/bot.js'; document.head.appendChild(s); await new Promise((ok) => { s.onload = ok; }); await window.BOT.listo; })(); });
await p.evaluate(() => window.__botListo);

/* Grabación con la hora de cada fotograma: Chrome solo manda fotograma cuando la pantalla cambia (y a veces menos
   de 30 por segundo), así que cada uno se guarda con su hora y al montar dura lo que duró de verdad. */
const FOTOS = path.join(tmp, 'fotos'); fs.mkdirSync(FOTOS);
const fotos = []; let grabando = true;
const cdpS = await p.createCDPSession();
cdpS.on('Page.screencastFrame', async (f) => {
  if (grabando) { const n = fotos.length; fs.writeFileSync(path.join(FOTOS, `f${String(n).padStart(5, '0')}.jpg`), Buffer.from(f.data, 'base64')); fotos.push(f.metadata.timestamp * 1000); }
  try { await cdpS.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch { /* la página ya se cerró */ }
});
await v('tarjeta', `<div></div>`);
await cdpS.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
T0 = performance.now(); const T0reloj = Date.now();
await espera(200);

// ---- portada
await tarjeta(`<span class="franja" style="left:33%"></span><div class="vcaja"><img class="logo" src="${ICONO}" alt=""><div><span class="eti">Web de ejemplo · ImpactWere</span><h1><span>Así puede ser</span><span>la web de</span><span><em>tu autoescuela</em></span></h1><p>Con tus precios, tu asistente de WhatsApp y tu panel de oficina.</p></div></div>`, 3400);
await v('tarjeta', null); await espera(500);

// ---- la web
await rotulo('Tu web, clara y rápida', 'Se ve perfecta en el móvil y en el ordenador.');
await espera(2600);
await v('baja', '#tarifas', 1300); await espera(1400);
await rotulo('Todas tus tarifas', 'Matrícula, prácticas y bonos de cada permiso, sin letra pequeña.');
await espera(900);
await clic('#selector button:nth-child(2)', { pausa: 1500 });
await clic('#selector button:nth-child(1)', { pausa: 1200 });
await v('baja', '#calculadora', 1200); await espera(1300);
await rotulo('Calculadora del carnet', 'El alumno sabe lo que va a pagar antes de llamar.');
const rr = await centro('#calcPracticas'); await v('cursor', rr.x, rr.y); await espera(600);
for (const n of [18, 15, 12, 10, 12, 15]) { await p.evaluate((x) => { const r = document.getElementById('calcPracticas'); r.value = x; r.dispatchEvent(new Event('input', { bubbles: true })); }, n); suena('tecla'); await espera(260); }
await v('pulso', '#calcTotal'); suena('dato'); await espera(2000);
await v('baja', '#asistente', 1200); await espera(1300);
await rotulo('Y un asistente de WhatsApp', 'Contesta, matricula y reserva prácticas a cualquier hora.');
await espera(2600);
await v('baja', '.hero', 1000); await v('rotulo', ''); await espera(1100);

// ---- el asistente dentro de la web
await clic('.hero [data-chat]', { pausa: 200 });
await p.waitForFunction(() => !document.getElementById('chat').hidden && /nombre/i.test(document.getElementById('chatMsgs').innerText) && !document.querySelector('#chatMsgs .escribiendo'), { timeout: 20000 });
await v('modo', 'chat');
await lado(['Alguien se interesa', 'Se matricula solo', 'Desde el botón de la web, sin llamar y a cualquier hora.']);
suena('recibe'); await espera(1600);
await escribe('Nuria Campos Vega', { leer: 900 });
await escribe('12/03/2004', { leer: 1000 });
await abreLista();
await toca('Coche (B)', { leer: 1100 });
await toca('10 prácticas', { leer: 1500 });
await toca('Confirmar', { leer: 1500 });
await guarda('Matrícula en el panel de la oficina'); await espera(2600);

await lado(['Dudas de siempre', 'Responde al momento', 'Precios, papeles, intensivos, horarios… sin repetirlo cien veces.']);
await escribe('y qué papeles tengo que llevar?', { leer: 3000 });
await escribe('hacéis intensivos?', { leer: 2600 });

// una alumna reserva su práctica
await p.evaluate(() => document.getElementById('chatCambia').click()); await espera(900);
await lado(['Tus alumnos', 'Reservan sus prácticas', 'Ven los huecos libres de su profesor y eligen. Sin llamadas.']);
await escribe('quiero reservar una práctica', { leer: 1100 });
if (await p.evaluate(() => !!document.querySelector('#chatMsgs [data-lista]:not([disabled])'))) {
  await abreLista();
  const fila = await p.evaluate(() => document.querySelector('.hoja button[data-id]')?.textContent || '');
  await toca(fila.slice(0, 12), { leer: 1000 });
  if (await p.evaluate(() => !!document.querySelector('#chatMsgs [data-lista]:not([disabled])'))) {
    await abreLista();
    const h = await p.evaluate(() => document.querySelector('.hoja button[data-id]')?.textContent || '');
    await toca(h.slice(0, 8), { leer: 1000 });
  }
}
const confirma = await p.evaluate(() => [...document.querySelectorAll('#chatMsgs .cm-acc button:not([disabled])')].map((x) => x.textContent).find((x) => /sí|confirm|reserv/i.test(x)) || '');
if (confirma) await toca(confirma, { leer: 1400 });
await guarda('En la agenda de su profesora'); await espera(2400);
await escribe('cuántas prácticas me quedan?', { leer: 3000 });

// ---- el panel de la oficina
await tarjeta(`<span class="franja" style="left:14%"></span><div class="vcaja"><div><span class="eti">Y la oficina</span><h1><span>Todo llega</span><span><em>a tu panel</em></span></h1><p>Alumnos, pagos, agenda de prácticas y exámenes, en una sola web.</p></div></div>`, 600);
await p.goto(`${U}panel/`, { waitUntil: 'networkidle0' });
await prepara();
await v('tarjeta', `<span class="franja" style="left:14%"></span><div class="vcaja"><div><span class="eti">Y la oficina</span><h1><span>Todo llega</span><span><em>a tu panel</em></span></h1><p>Alumnos, pagos, agenda de prácticas y exámenes, en una sola web.</p></div></div>`);
await p.evaluate(() => document.querySelector('.acceso form')?.requestSubmit());
await espera(2200);
await v('tarjeta', null); await espera(500);
await rotulo('La matrícula, al momento', 'Nuria aparece en avisos: la oficina confirma el pago.');
await clic('[data-g="atencion"]', { pausa: 900 });
await v('resalta', 'Nuria'); suena('dato'); await espera(3000);
await rotulo('Tus alumnos y sus prácticas', 'Ficha de cada alumno, bonos y prácticas que le quedan.');
await clic('[data-g="alumnos"]', { pausa: 900 });
await v('resalta', 'Nuria'); suena('dato'); await espera(2800);
await rotulo('La agenda de cada profesor', 'La práctica que reservó Sara ya está apuntada.');
await clic('[data-g="practicas"]', { pausa: 900 });
await v('resalta', 'Sara'); suena('dato'); await espera(3000);
await v('rotulo', '');

// ---- cierre
await tarjeta(`<span class="franja" style="left:31%"></span><div class="vcaja"><img class="logo" src="${ICONO}" alt="" style="width:180px;height:180px"><div><span class="eti">ImpactWere · Guadalajara</span><h1><span>Menos teléfono,</span><span><em>más alumnos</em></span></h1><ul><li>Web con tus tarifas y tu calculadora</li><li>Asistente de WhatsApp 24 horas</li><li>Matrículas y prácticas sin llamadas</li><li>Panel de oficina incluido</li></ul><span class="web">Demo gratis con tus datos · impactwere.github.io</span></div></div>`, 6200);
const total = ahora();
grabando = false; await cdpS.send('Page.stopScreencast');
await nav.close(); servidor.close();
sonidos.sort((a, b) => a.t - b.t);
fs.writeFileSync(path.join(tmp, 'sonidos.json'), JSON.stringify({ duracion: total, sonidos }));
if (errores.length) console.log('Errores de la página:', [...new Set(errores)].join(' | '));
console.log(`Grabado: ${(total / 1000).toFixed(1)} s · ${sonidos.length} sonidos`);

// ---------- sonido y vídeo final
const banda = path.join(tmp, 'banda.wav');
execFileSync('python', [path.join(BOT, 'scripts', 'video', 'audio4.py'), path.join(tmp, 'sonidos.json'), path.join(BOT, 'video', 'sfx'), banda], { stdio: 'inherit' });
const salida = arg('--salida') || path.join(RAIZ, 'video', 'web-y-asistente.mp4');
fs.mkdirSync(path.dirname(salida), { recursive: true });
// la lista de fotogramas con lo que dura cada uno (hasta el siguiente; el último, hasta el final)
const SALTO = String.fromCharCode(10);
const archivo = (i) => path.join(FOTOS, `f${String(i).padStart(5, '0')}.jpg`).split(path.sep).join('/');
const lista = [];
fotos.forEach((t, i) => {
  const fin = i + 1 < fotos.length ? fotos[i + 1] : T0reloj + total;
  lista.push(`file '${archivo(i)}'`, `duration ${Math.max(0.001, (fin - Math.max(t, T0reloj)) / 1000).toFixed(4)}`);
});
lista.push(`file '${archivo(fotos.length - 1)}'`);
const listaTxt = path.join(tmp, 'fotos.txt'); fs.writeFileSync(listaTxt, lista.join(SALTO));
console.log(`${fotos.length} fotogramas`);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listaTxt, '-i', banda,
  '-vf', 'scale=1920:1080:flags=lanczos,fps=30', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p',
  '-filter:a', 'loudnorm=I=-21:TP=-3:LRA=9', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-shortest', '-movflags', '+faststart', salida], { stdio: 'inherit' });
if (!process.argv.includes('--conservar')) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('Temporales en', tmp);
console.log(`Vídeo listo en ${salida}`);
process.exit(0);
