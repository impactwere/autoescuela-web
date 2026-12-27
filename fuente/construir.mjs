// Construye lo que publica GitHub Pages a partir del bot de la autoescuela:
//   js/bot.js                 el motor del bot (mismo código que ../BOT_autoescuela-bot/src) para el navegador
//   js/datos-autoescuela.js   permisos, tarifas, bonos, horarios y preguntas de negocio.json (la web y el bot dicen lo mismo)
//   panel/index.html          el panel del bot (Bot/public/index.html) con acceso, vuelta a la web y el motor dentro
//   assets/fuentes/           la letra del panel
// Uso:  npm run construir        (BOT_DIR=<carpeta del bot> para construirla con la ficha de otra autoescuela)
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '..');
const BOT = path.resolve(process.env.BOT_DIR || path.join(RAIZ, '..', 'BOT_autoescuela-bot'));
if (!fs.existsSync(path.join(BOT, 'src', 'app.js'))) { console.error(`No encuentro el bot en ${BOT} (pon BOT_DIR=...)`); process.exit(1); }

const ADAPT = path.join(AQUI, 'adaptadores');
const nodo = {
  'node:fs': path.join(ADAPT, 'fs.js'),
  'node:path': path.join(ADAPT, 'path.js'),
  'node:async_hooks': path.join(ADAPT, 'async_hooks.js'),
  'node:crypto': path.join(ADAPT, 'crypto.js'),
  'node:url': path.join(ADAPT, 'url.js'),
  'node:os': path.join(ADAPT, 'os.js'),
};
// varios.js lleva todos los sustitutos; cada módulo de Node lee la parte que le toca
const reexporta = {
  'path.js': "import { path } from './varios.js'; export default path; export const { join, resolve, dirname, basename, extname, sep } = path;",
  'async_hooks.js': "export { AsyncLocalStorage } from './varios.js';",
  'crypto.js': "import { crypto } from './varios.js'; export default crypto;",
  'url.js': "export { fileURLToPath } from './varios.js';",
  'os.js': "export default { tmpdir: () => '/tmp' };",
};
for (const [f, c] of Object.entries(reexporta)) fs.writeFileSync(path.join(ADAPT, f), `// generado por construir.mjs\n${c}\n`);

const navegador = {
  name: 'bot-en-el-navegador',
  setup(b) {
    b.onResolve({ filter: /^node:/ }, (a) => (nodo[a.path] ? { path: nodo[a.path] } : { errors: [{ text: `Módulo de Node sin sustituto: ${a.path}` }] }));
    // la configuración del bot lee archivos y variables del servidor: en el navegador se usa la suya
    const CONFIG = path.join(AQUI, 'config-navegador.js');
    b.onResolve({ filter: /(^|\/)config\.js$/ }, (a) => (a.path.startsWith('bot/') || a.path.startsWith('.') ? { path: CONFIG } : undefined));
    b.onResolve({ filter: /^bot\// }, (a) => ({ path: path.join(BOT, 'src', a.path.slice(4)) }));
    b.onResolve({ filter: /^bot-ficha$/ }, () => ({ path: path.join(BOT, 'negocio.json') }));
  },
};

const N = JSON.parse(fs.readFileSync(path.join(BOT, 'negocio.json'), 'utf8'));
await build({
  entryPoints: [path.join(AQUI, 'entrada.js')],
  bundle: true, minify: true, format: 'iife', target: 'es2022', charset: 'utf8', legalComments: 'none',
  outfile: path.join(RAIZ, 'js', 'bot.js'),
  banner: { js: `/* Asistente de WhatsApp de ${N.nombre} (ImpactWere), demostración en el navegador. Alumnos y pagos de ejemplo inventados. */\nvar process={env:{},pid:1};var Buffer={from:(s)=>(typeof s==="string"?s:s instanceof ArrayBuffer?new Uint8Array(s):s),isBuffer:()=>false};var global=globalThis;` },
  plugins: [navegador], logLevel: 'warning',
});

// --- los datos de la web, sacados de la misma ficha que usa el bot ---------------------------------------
const web = {
  nombre: N.nombre, marca: N.marca, direccion: N.direccion, ciudad: N.ciudad, provincia: N.provincia || '', telefono: N.telefonoOficina,
  apertura: N.apertura, horarioOficina: N.horarioOficina, preciosNota: N.preciosNota || '',
  permisos: N.permisos, otrosPermisos: N.otrosPermisos || [], bonos: N.bonos, matriculaIncluye: N.matriculaIncluye,
  tasaDGT: N.tasaDGT, examenExtra: N.examenExtra, duracionPractica: N.duracionPractica, practicas: N.practicas,
  profesores: N.profesores, teorico: N.teorico, documentacion: N.documentacion, proceso: N.proceso,
  faqs: (N.faqs || []).map((f) => ({ id: f.id, texto: f.texto })),
  // Google Maps y opiniones: enlaces de la ficha; la nota solo si es real (valoracion.nota), nunca inventada
  mapa: N.mapa || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${N.nombre}, ${N.direccion}, ${N.ciudad || ''}`)}`,
  mapaEmbed: `https://www.google.com/maps?q=${encodeURIComponent(`${N.nombre}, ${N.direccion}, ${N.ciudad || ''}`)}&output=embed`,
  resenas: N.resenas || '', valoracion: N.valoracion && N.valoracion.nota ? N.valoracion : null,
};
fs.mkdirSync(path.join(RAIZ, 'js'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, 'js', 'datos-autoescuela.js'), `/* generado por fuente/construir.mjs a partir de Bot/negocio.json: no editar aquí */\nwindow.AE=${JSON.stringify(web)};\n`);


// --- la rotonda en 3D de la portada (fuente/diseno) ------------------------------------------------
await build({ entryPoints: [path.join(AQUI, 'diseno', 'rotonda.js')], bundle: true, minify: true, format: 'iife', target: 'es2022', charset: 'utf8', legalComments: 'none', outfile: path.join(RAIZ, 'js', 'rotonda.js'), logLevel: 'warning' });

// --- el panel ----------------------------------------------------------------------------------
let h = fs.readFileSync(path.join(BOT, 'public', 'index.html'), 'utf8').split('\r\n').join('\n');
const cambia = (de, a, que) => { if (!h.includes(de)) throw new Error(`El panel ha cambiado: no encuentro ${que}`); h = h.replace(de, a); };
h = h.replaceAll('url(/fuentes/', 'url(../assets/fuentes/');
// los colores de la plantilla (azul de señal y ámbar) desde el primer pintado
cambia('--azul:#0d4c92;--azul2:#0a3d76;--amarillo:#ffc400;', '--azul:#0a4da2;--azul2:#083b7c;--amarillo:#ffc21a;', 'los colores');
cambia('<title>Autoescuela · asistente de WhatsApp y panel de oficina</title>', `<title>Panel de oficina · ${N.nombre}</title>\n<link rel="icon" href="../assets/marca/icono.svg" type="image/svg+xml">\n<meta name="robots" content="noindex">\n<meta name="theme-color" content="#0a4da2">\n<link rel="stylesheet" href="../css/acceso.css">`, 'el título');
cambia('<header class="barra">', '<header class="barra">\n  <a class="volver" href="../" title="Volver a la web" aria-label="Volver a la web">←</a>', 'la cabecera');
h = h.replace(/<div class="senal" aria-hidden="true">[\s\S]*?<\/div>/, '<div class="senal" aria-hidden="true"><img src="../assets/marca/icono.svg" alt="" width="32" height="32"></div>');
// el avatar del chat del simulador: el icono de la marca, no la «A» de la plantilla
h = h.replace(/(<div class="tel-cab">[\s\S]*?<div class="avatar">)<svg[\s\S]*?<\/svg>(<\/div>)/, '$1<img src="../assets/marca/icono.svg" alt="" width="38" height="38" style="border-radius:50%">$2');
cambia('.tel-cab .avatar{width:38px;height:38px;border-radius:50%;background:#fff;', '.tel-cab .avatar{width:38px;height:38px;border-radius:50%;background:#fff;overflow:hidden;', 'el avatar del chat');
cambia('<span class="sub">Asistente de WhatsApp y panel de oficina</span>', '<span class="sub">Panel de oficina</span>', 'el subtítulo');
cambia('<span class="chip">Datos de demostración</span>', '<span class="chip" title="Los datos de esta demostración viven solo en este navegador">Demostración</span>', 'el aviso de demostración');
// el motor del bot va antes que el código del panel: sus fetch('/api/...') los atiende él
cambia('</main>\n\n<script>', '</main>\n\n<script src="../js/bot.js"></script>\n<script src="../js/acceso.js"></script>\n<script>', 'el código del panel');
// verde de «hecha» del panel base: sube a 5,2:1 con texto blanco (axe color-contrast)
cambia('--verde:#1f8a4c', '--verde:#1b7d45', 'el verde del panel');
// las horas libres de «Prácticas» van en un gris de 2,1:1; con este suben a 6:1
cambia('.hueco-p.libre{color:#aab2ba}', '.hueco-p.libre{color:#5b6570}', 'el gris de las horas libres');
// la burbuja de ayuda solo repite el aria-label de cada elemento (axe aria-tooltip-name)
if (h.includes("tip.setAttribute('role', 'tooltip');")) h = h.replace("tip.setAttribute('role', 'tooltip');", "tip.setAttribute('aria-hidden', 'true');");
// enlace legal en el pie del panel (lista de publicación L2)
// en el móvil, letra de 16 px al escribir (con menos, el iPhone amplía la página) y en tableta la cabecera entra entera
cambia('</head>', '<style>@media (max-width:1100px),(pointer:coarse){#soy,#texto{font-size:16px!important}.ver{min-height:32px}}@media (min-width:701px) and (max-width:1000px){.barra .chip,.barra .sub{display:none}}</style>\n</head>', 'el final de la cabecera');
cambia('</main>\n', '</main>\n<footer class="pie-panel">Demostración de ImpactWere · <a href="../privacidad.html">Aviso legal y privacidad</a> · <a href="../privacidad.html#almacenamiento">Qué se guarda en este navegador</a></footer>\n', 'el final del contenido');
// política de seguridad (CSP): los scripts en línea del panel pasan a archivos propios; los estilos en línea se quedan
// porque el panel base usa atributos style="" (riesgo bajo; scripts y conexiones siguen cerrados)
cambia('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'">\n<meta name="referrer" content="strict-origin-when-cross-origin">`, 'la cabecera charset');
fs.mkdirSync(path.join(RAIZ, 'panel'), { recursive: true });
let nScripts = 0;
h = h.replace(/<script( id="([a-z-]+)")?>\n?([\s\S]*?)<\/script>/g, (m, _a, id, codigo) => {
  const nombre = id ? `${id}.js` : 'panel.js'; nScripts++;
  fs.writeFileSync(path.join(RAIZ, 'panel', nombre), `// generado por fuente/construir.mjs a partir de Bot/public/index.html: no editar aquí\n${codigo}`);
  return `<script src="${nombre}"></script>`;
});
if (nScripts !== 2) throw new Error(`El panel ha cambiado: esperaba 2 scripts en línea y hay ${nScripts}`);
fs.mkdirSync(path.join(RAIZ, 'panel'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, 'panel', 'index.html'), `<!-- generado por fuente/construir.mjs a partir de Bot/public/index.html: no editar aquí -->\n${h}`);

fs.mkdirSync(path.join(RAIZ, 'assets', 'fuentes'), { recursive: true });
for (const f of fs.readdirSync(path.join(BOT, 'public', 'fuentes'))) fs.copyFileSync(path.join(BOT, 'public', 'fuentes', f), path.join(RAIZ, 'assets', 'fuentes', f));

console.log(`Listo: js/bot.js (${(fs.statSync(path.join(RAIZ, 'js', 'bot.js')).size / 1024).toFixed(0)} KB), js/datos-autoescuela.js y panel/index.html, desde ${BOT}`);
