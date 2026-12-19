// Prueba de la web en un Chrome sin ventana: el chat de la página habla con el bot, una matrícula completa
// llega al panel, el modo «alumna» reserva una práctica, y no hay errores en la consola.
//   node fuente/prueba-navegador.mjs        (sale con código 1 si algo falla)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const servidor = http.createServer((q, r) => {
  let f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
const BASE = `http://127.0.0.1:${servidor.address().port}/`;

const CHROMES = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean);
const exe = CHROMES.find((c) => fs.existsSync(c));
if (!exe) { console.error('No encuentro Chrome'); process.exit(1); }
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'rotonda-prueba-'));
const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--disable-gpu', '--window-size=1280,900', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((ok, mal) => {
  let t = ''; const to = setTimeout(() => mal(new Error('Chrome no arranca')), 180000);
  chrome.stderr.on('data', (d) => { t += d; const m = t.match(/ws:\/\/[^\s]+/); if (m) { clearTimeout(to); ok(m[0]); } });
});
const ver = await (await fetch(wsUrl.replace('ws://', 'http://').replace(/\/devtools\/.*/, '/json/list'))).json();
const ws = new WebSocket(ver.find((p) => p.type === 'page').webSocketDebuggerUrl);
await new Promise((ok) => ws.addEventListener('open', ok));
let n = 0; const esperas = new Map(); const errores = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && esperas.has(m.id)) { esperas.get(m.id)(m); esperas.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errores.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errores.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon/.test(m.params.entry.url || '')) errores.push(`${m.params.entry.text} ${m.params.entry.url || ''}`);
});
const cdp = (method, params = {}) => new Promise((ok) => { const id = ++n; esperas.set(id, ok); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'error en la página'); return r.result?.result?.value; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function hasta(expr, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { if (await js(expr)) return true; await espera(250); } return false; }
await cdp('Runtime.enable'); await cdp('Log.enable'); await cdp('Page.enable');
async function ir(url) { await cdp("Page.navigate", { url }); await hasta(`location.href === ${JSON.stringify(url)} && document.readyState === "complete"`, 120000); }

let fallos = 0; let bien = 0;
const ok = (c, txt) => { if (c) { bien++; console.log('  ✓', txt); } else { fallos++; console.log('  ✗', txt); } };
const ultimo = () => js(`(() => { const t = [...document.querySelectorAll('#chatMsgs .cm')]; const i = t.findLastIndex((x) => x.classList.contains('yo')); return t.slice(i + 1).map((x) => x.innerText).join(' | '); })()`);
async function decir(t) {
  const antes = await js(`document.querySelectorAll('#chatMsgs .cm').length`);
  await js(`(() => { const i = document.getElementById('chatTexto'); i.value = ${JSON.stringify(t)}; document.getElementById('chatForm').requestSubmit(); })()`);
  await hasta(`document.querySelectorAll('#chatMsgs .cm').length > ${antes} + 1 && !document.querySelector('#chatMsgs .escribiendo')`);
  return ultimo();
}
async function pulsar(texto) {
  const antes = await js(`document.querySelectorAll('#chatMsgs .cm').length`);
  const hecho = await js(`(() => { const b = [...document.querySelectorAll('#chatMsgs .cm-acc button:not([disabled]), .hoja button[data-id]')].find((x) => x.textContent.includes(${JSON.stringify(texto)})); if (!b) return false; b.click(); return true; })()`);
  if (!hecho) return `(no encuentro «${texto}»)`;
  await hasta(`document.querySelectorAll('#chatMsgs .cm').length > ${antes} + 1 && !document.querySelector('#chatMsgs .escribiendo')`);
  return ultimo();
}
async function lista(fila) { await js(`[...document.querySelectorAll('#chatMsgs [data-lista]:not([disabled])')].at(-1)?.click()`); await hasta(`!!document.querySelector('.hoja')`, 3000); return pulsar(fila); }

try {
  console.log('Web');
  await ir(BASE);
  await js('localStorage.clear(); sessionStorage.clear()'); await ir(BASE);
  ok(await js(`document.querySelectorAll('#selector button').length === AE.permisos.length`), 'el selector de tarifas tiene todos los permisos');
  ok(await js(`document.getElementById('tarifa').innerText.includes(String(AE.permisos.find((p) => p.id === 'B').matricula))`), 'la tarifa del B muestra la matrícula de la ficha');
  await js(`document.querySelector('#selector [data-p="A2"]').click()`);
  ok(/Moto|A2/.test(await js(`document.querySelector('#tarifa h3').innerText`)), 'el selector cambia de permiso');
  ok(/€/.test(await js(`document.getElementById('calcTotal').textContent`)), 'la calculadora da un total');
  const t20 = await js(`document.getElementById('calcTotal').textContent`);
  await js(`(() => { const r = document.getElementById('calcPracticas'); r.value = 5; r.dispatchEvent(new Event('input')); })()`);
  ok(t20 !== await js(`document.getElementById('calcTotal').textContent`), 'la calculadora cambia con las prácticas');
  ok(await js(`document.querySelectorAll('#acordeon details').length`) >= 8, 'hay preguntas frecuentes de la ficha');
  ok(await js(`document.querySelectorAll('#tablaPrecios tbody tr').length`) === await js(`document.querySelectorAll('#selector button').length`), 'la tabla compara todos los permisos');
  ok(!await js(`!!document.getElementById('profesionales')`), 'sin sección de permisos profesionales (la ficha de ejemplo no los tiene)');
  ok(await js(`!!document.querySelector('.aviso-demo') && /ejemplo|demostraci[oó]n/i.test(document.querySelector('.aviso-demo').innerText)`), 'el aviso de web de demostración se ve arriba');
  ok(!/trofeo|marchamalo/i.test(await js(`document.documentElement.outerHTML`)), 'no queda nada de Trofeo ni de Marchamalo');
  ok(/google\.com\/maps/.test(await js(`document.getElementById('comoLlegar').href + document.getElementById('opLeer').href`)), 'cómo llegar y opiniones enlazan a Google Maps');
  ok(/(Abierta|Cerrada) ahora/.test(await js(`document.getElementById('horas').innerText`)), 'el horario dice si la oficina está abierta ahora');
  ok(!await js(`!!document.querySelector('#mapa iframe')`), 'el mapa de Google no se carga hasta pulsar');
  await js(`document.getElementById('verMapa').click()`);
  ok(/google\.com\/maps.*output=embed/.test(await js(`(document.querySelector('#mapa iframe') || {}).src || ''`)), 'al pulsar «Ver el mapa aquí» aparece Google Maps');

  console.log('Chat como visitante');
  await js(`document.querySelector('.hero [data-chat]').click()`);
  ok(await hasta(`!document.getElementById('chat').hidden && !!window.BOT`, 30000), 'el chat se abre y carga el bot');
  await hasta(`document.querySelectorAll('#chatMsgs .cm.el').length >= 2 && !document.querySelector('#chatMsgs .escribiendo')`);
  let r = await ultimo();
  ok(/nombre/i.test(r), `«Quiero matricularme» empieza la matrícula → ${r.slice(0, 70)}`);
  r = await decir('Lucía Martín Gil');
  ok(/nacimiento/i.test(r), 'pide la fecha de nacimiento');
  r = await decir('14/03/2004');
  ok(/permiso/i.test(r), 'pide el permiso');
  r = await lista('Coche (B)');
  ok(/bono/i.test(r), 'ofrece los bonos');
  r = await pulsar('Sin bono');
  ok(/Revisa tus datos/i.test(r), 'resumen antes de confirmar');
  r = await pulsar('Confirmar');
  ok(/TR-?\d|código/i.test(r), `la matrícula termina con código → ${r.slice(0, 90).replace(/\n/g, ' ')}`);
  r = await decir('cuánto cuesta el carnet de moto');
  ok(/A2|moto/i.test(r) && /€/.test(r), 'precios de moto');
  r = await decir('hacéis intensivos?');
  ok(/intensiv/i.test(r), 'pregunta de intensivos');
  r = await decir('dónde estáis?');
  ok(/Calle Mayor/.test(r) && await js(`[...document.querySelectorAll('.enlace-chat')].some((a) => /Google Maps/.test(a.textContent) && /google\\.com\\/maps|maps\\.google\\.com/.test(a.href))`), 'la dirección trae un enlace «Abrir en Google Maps»');
  r = await decir('tenéis buenas opiniones?');
  ok(/opiniones/i.test(r) && !/\d,\d ★/.test(r), 'opiniones: enlace a Google y ninguna nota inventada');

  await js(`document.getElementById('chatNuevo').click()`);
  ok(await hasta(`document.querySelectorAll('#chatMsgs .cm').length === 1 && !localStorage.getItem('rotonda-web-tel')`, 4000), '«Empezar de nuevo» deja el chat limpio con un número nuevo');
  console.log('Chat como alumna');
  await js(`document.getElementById('chatCambia').click()`);
  await espera(600);
  r = await decir('quiero reservar una práctica');
  ok(/día|cuándo|hueco|práctica/i.test(r), `reservar → ${r.slice(0, 70)}`);
  if (await js(`!!document.querySelector('#chatMsgs [data-lista]:not([disabled])')`)) {
    await js(`[...document.querySelectorAll('#chatMsgs [data-lista]:not([disabled])')].at(-1).click()`); await hasta(`!!document.querySelector('.hoja')`, 3000);
    const fila = await js(`document.querySelector('.hoja button[data-id]')?.textContent || ''`); r = await pulsar(fila.slice(0, 12));
    if (await js(`!!document.querySelector('#chatMsgs [data-lista]:not([disabled])')`)) { await js(`[...document.querySelectorAll('#chatMsgs [data-lista]:not([disabled])')].at(-1).click()`); await hasta(`!!document.querySelector('.hoja')`, 3000); const h = await js(`document.querySelector('.hoja button[data-id]')?.textContent || ''`); r = await pulsar(h.slice(0, 5)); }
    if (await js(`!!document.querySelector('#chatMsgs .cm-acc button:not([disabled])')`)) { const b = await js(`[...document.querySelectorAll('#chatMsgs .cm-acc button:not([disabled])')].map((x) => x.textContent)`); const si = b.find((x) => /sí|confirm|reserv/i.test(x)); if (si) r = await pulsar(si); }
  }
  ok(/reservad|apuntad|✅/i.test(r), `la práctica queda reservada → ${r.slice(0, 90)}`);
  r = await decir('mis prácticas');
  ok(/Tus prácticas/i.test(r), 'mis prácticas');
  // CAPTURAS=carpeta guarda cómo se ven el chat y el panel (para revisar el diseño)
  const capturar = async (nombre) => { if (!process.env.CAPTURAS) return; fs.mkdirSync(process.env.CAPTURAS, { recursive: true }); const c = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(process.env.CAPTURAS, `${nombre}.png`), Buffer.from(c.result.data, 'base64')); };
  await capturar('chat-alumna');

  console.log('Panel');
  await ir(BASE + 'panel/');
  ok(await hasta(`!!document.querySelector('.acceso')`, 8000), 'pide quién entra');
  await js(`document.querySelector('.acceso form').requestSubmit()`);
  await hasta(`!document.querySelector('.acceso')`, 4000);
  ok(await hasta(`document.body.innerText.includes('Lucía')`, 15000), 'la alumna matriculada en la web aparece en el panel');
  ok(/Panel de oficina|Rotonda/.test(await js('document.title')), 'título del panel');
  await capturar('panel');
} catch (e) { fallos++; console.log('  ✗ excepción:', e.message); }

const malos = errores.filter((e) => !/favicon|ERR_ABORTED/.test(e));
ok(malos.length === 0, `sin errores en la consola${malos.length ? `: ${malos.slice(0, 3).join(' | ')}` : ''}`);
console.log(`\n${bien} bien, ${fallos} mal`);
ws.close(); chrome.kill(); servidor.close();
setTimeout(() => { try { fs.rmSync(perfil, { recursive: true, force: true }); } catch {} process.exit(fallos ? 1 : 0); }, 800);
