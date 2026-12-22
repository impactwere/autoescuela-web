// Autoescuela Rotonda: la portada es una rotonda y cada salida es un carnet. El coche de prácticas da vueltas hasta que se
// elige una; entonces pone el intermitente y sale por ella. El suelo es el azul de la página: solo se dibuja la carretera.
import { BoxGeometry, CanvasTexture, CircleGeometry, CubicBezierCurve3, CylinderGeometry, ExtrudeGeometry, Group, IcosahedronGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, RingGeometry, SRGBColorSpace, ShadowMaterial, Shape, ShapeGeometry, Vector3 } from 'three';
import { escenario } from './comun/tres.js';
import { $, $$, limita, mezcla, quieto } from './comun/pieza.js';

const RAD = Math.PI / 180, SALIDAS = [2, 50, 98, 149], R = 3.62; // ángulo de cada salida y radio por el que circula el coche
const mat = (color, mas) => new MeshStandardMaterial({ color, roughness: 0.9, envMapIntensity: 0.5, ...mas });
const ASFALTO = mat('#2b2f35'), BLANCO = mat('#f4f6f8', { roughness: 0.7 });
const plano = (geo, m, y, p) => { const x = new Mesh(geo, m); x.rotation.x = -Math.PI / 2; x.position.y = y; x.receiveShadow = true; p.add(x); return x; };

function carretera() {
  const g = new Group(); plano(new RingGeometry(2.45, 4.72, 120), ASFALTO, 0.012, g); plano(new RingGeometry(2.6, 2.68, 120), BLANCO, 0.022, g);
  for (const a of [-90, ...SALIDAS]) {
    const v = new Group(); v.rotation.y = a * RAD; g.add(v); // en cada vía, x va hacia fuera y z hacia la derecha del que sale
    const s = new Shape(); s.moveTo(4.1, -2.25); s.quadraticCurveTo(5, -1.24, 6.5, -1.18); s.lineTo(26, -1.18); s.lineTo(26, 1.18); s.lineTo(6.5, 1.18); s.quadraticCurveTo(5, 1.24, 4.1, 2.25); plano(new ShapeGeometry(s, 16), ASFALTO, 0.01, v);
    const raya = (x, z, l, w) => { const m = plano(new PlaneGeometry(l, w), BLANCO, 0.022, v); m.position.x = x; m.position.z = z; };
    for (let i = 0; i < 6; i++) raya(6.35, -0.95 + i * 0.38, 0.8, 0.2); // paso de peatones
    raya(5.55, 0, 0.55, 0.07); raya(7.6, 0, 1.2, 0.07); for (let x = 9; x < 25; x += 1.5) raya(x, 0, 0.8, 0.07); for (const z of [-1.08, 1.08]) raya(16.2, z, 18.4, 0.05); for (let i = 0; i < 4; i++) raya(5.02, -1.2 + i * 0.32, 0.12, 0.2); // ceda el paso
  }
  // la isleta: bordillo a franjas, césped azul y la señal de rotonda
  const isla = new Mesh(new CylinderGeometry(2.36, 2.36, 0.2, 96), mat('#1b63c6')); isla.position.y = 0.1; isla.receiveShadow = true; g.add(isla); for (let i = 0; i < 32; i++) { const q = (i / 32) * Math.PI * 2, b = new Mesh(new BoxGeometry(0.2, 0.24, 0.47), i % 2 ? BLANCO : mat('#0a2f66')); b.position.set(Math.cos(q) * 2.38, 0.12, Math.sin(q) * 2.38); b.rotation.y = -q; b.castShadow = b.receiveShadow = true; g.add(b); }
  return g;
}

function dibujo(lado, f) { const c = document.createElement('canvas'); c.width = c.height = lado; f(c.getContext('2d'), lado); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; }
const pintaL = (x, n) => { x.fillStyle = '#0a4da2'; x.fillRect(0, 0, n, n); x.strokeStyle = '#fff'; x.lineWidth = n * 0.05; x.strokeRect(n * 0.06, n * 0.06, n * 0.88, n * 0.88); x.fillStyle = '#fff'; x.fillRect(n * 0.32, n * 0.2, n * 0.14, n * 0.6); x.fillRect(n * 0.32, n * 0.67, n * 0.4, n * 0.13); };
// tres flechas que giran: la señal de sentido giratorio obligatorio
const pintaRotonda = (x, n) => { const c = n / 2; x.fillStyle = '#0a4da2'; x.fillRect(0, 0, n, n); x.strokeStyle = '#fff'; x.lineWidth = n * 0.025; x.beginPath(); x.arc(c, c, c * 0.93, 0, 7); x.stroke(); x.lineWidth = n * 0.085; x.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { x.save(); x.translate(c, c); x.rotate((i * Math.PI * 2) / 3 - 0.3); x.beginPath(); x.arc(0, 0, n * 0.27, 0.05, -1.25, true); x.stroke(); x.rotate(-1.25); x.beginPath(); x.moveTo(n * 0.15, 0.02 * n); x.lineTo(n * 0.39, 0.02 * n); x.lineTo(n * 0.27, -n * 0.17); x.fill(); x.restore(); } };

function senal() {
  const g = new Group(), gris = mat('#c9d1d9', { metalness: 0.8, roughness: 0.35 }); const palo = new Mesh(new CylinderGeometry(0.06, 0.06, 2.3, 16), gris); palo.position.y = 1.2; g.add(palo); const disco = new Mesh(new CylinderGeometry(1.06, 1.06, 0.07, 72), gris); disco.rotation.x = Math.PI / 2; disco.position.y = 2.75; g.add(disco); const cara = new Mesh(new CircleGeometry(1.04, 72), new MeshStandardMaterial({ map: dibujo(512, pintaRotonda), roughness: 0.45, emissive: '#ffffff', emissiveMap: dibujo(512, pintaRotonda), emissiveIntensity: 0.18 })); cara.position.set(0, 2.75, 0.04); g.add(cara);
  g.traverse((o) => { o.castShadow = true; }); return g;
}

const perfil = (f, fondo, bisel, m) => { const s = new Shape(); f(s); const e = new ExtrudeGeometry(s, { depth: fondo - bisel * 2, bevelEnabled: true, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 4, curveSegments: 10 }); e.translate(0, 0, -(fondo - bisel * 2) / 2); const x = new Mesh(e, m); x.castShadow = x.receiveShadow = true; return x; };
function coche(color, practicas) {
  const g = new Group(), chapa = new MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.9 }), vidrio = new MeshPhysicalMaterial({ color: '#14283c', roughness: 0.08, clearcoat: 1, envMapIntensity: 1.3 }), goma = mat('#15171a'), llanta = mat('#c4cad0', { metalness: 0.7, roughness: 0.35 });
  g.add(perfil((s) => { s.moveTo(-0.74, 0.17); s.lineTo(-0.77, 0.4); s.quadraticCurveTo(-0.76, 0.47, -0.66, 0.48); s.lineTo(0.3, 0.48); s.quadraticCurveTo(0.66, 0.45, 0.74, 0.36); s.quadraticCurveTo(0.78, 0.3, 0.76, 0.17); s.closePath(); }, 0.74, 0.045, chapa));
  g.add(perfil((s) => { s.moveTo(-0.68, 0.46); s.lineTo(-0.58, 0.74); s.quadraticCurveTo(-0.54, 0.79, -0.44, 0.79); s.lineTo(0.0, 0.79); s.quadraticCurveTo(0.08, 0.79, 0.14, 0.73); s.lineTo(0.38, 0.46); s.closePath(); }, 0.62, 0.035, vidrio)); const techo = perfil((s) => { s.moveTo(-0.57, 0.8); s.lineTo(0.04, 0.8); s.lineTo(0.0, 0.835); s.lineTo(-0.5, 0.835); s.closePath(); }, 0.6, 0.02, chapa); g.add(techo);
  const ruedas = []; for (const x of [-0.46, 0.48]) for (const z of [-0.34, 0.34]) { const r = new Group(); r.position.set(x, 0.17, z); const n = new Mesh(new CylinderGeometry(0.165, 0.165, 0.13, 28), goma); n.rotation.x = Math.PI / 2; const l = new Mesh(new CylinderGeometry(0.1, 0.1, 0.14, 6), llanta); l.rotation.x = Math.PI / 2; n.castShadow = true; r.add(n, l); g.add(r); ruedas.push(r); }
  const luz = (c, x, z, e) => { const m = new Mesh(new BoxGeometry(0.05, 0.09, 0.16), new MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: e })); m.position.set(x, 0.37, z); g.add(m); return m; }; for (const z of [-0.25, 0.25]) { luz('#fff3d0', 0.785, z, 0.9); luz('#d3121b', -0.8, z, 0.5); } const inter = [luz('#ff9a00', 0.76, 0.345, 0), luz('#ff9a00', -0.77, 0.345, 0)]; for (const i of inter) i.scale.set(1.5, 1.2, 0.5);
  if (practicas) { const t = dibujo(256, pintaL), l = new Mesh(new PlaneGeometry(0.44, 0.44), new MeshStandardMaterial({ map: t, roughness: 0.5, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.25 })); l.rotation.set(-Math.PI / 2, 0, 0); l.rotation.z = -Math.PI / 2; l.position.set(-0.26, 0.862, 0); g.add(l); }
  g.scale.setScalar(1.22); return { g, ruedas, inter };
}

const enAnillo = (a, r = R) => new Vector3(Math.cos(a) * r, 0, -Math.sin(a) * r), rumbo = (a) => new Vector3(-Math.sin(a), 0, -Math.cos(a));
// de un punto y su dirección a otro, en curva suave; devuelve puntos a distancias iguales
function tramo(piezas) { const p = []; for (const [a, da, b, db] of piezas) { const k = a.distanceTo(b) * 0.38, c = new CubicBezierCurve3(a, a.clone().addScaledVector(da, k), b.clone().addScaledVector(db, -k), b), n = Math.ceil(c.getLength() / 0.05); for (let i = p.length ? 1 : 0; i <= n; i++) p.push(c.getPointAt(i / n)); } return p; }
const ENTRA = -58 * RAD; const NORTE = new Vector3(0, 0, -1);
const entrada = tramo([[new Vector3(0.6, 0, 17), NORTE, new Vector3(0.6, 0, 6.4), NORTE], [new Vector3(0.6, 0, 6.4), NORTE, enAnillo(ENTRA), rumbo(ENTRA)]]);
const salidas = SALIDAS.map((g) => { const a = g * RAD, d = new Vector3(Math.cos(a), 0, -Math.sin(a)), der = new Vector3(-d.z, 0, d.x), en = (r) => d.clone().multiplyScalar(r).addScaledVector(der, 0.6), s = a - 34 * RAD; return { desde: s, pts: tramo([[enAnillo(s), rumbo(s), en(6.3), d], [en(6.3), d, en(24), d]]) }; });

const caja = $('#rotonda');
if (caja) {
  let ancho = true, listo = false, elegida = -1, fase = 'entra', dist = quieto ? 9e3 : 40, ang = ENTRA, vel = 3.4, vuelve = 0, ruta = null, coloca = null, pinta = null; const raton = { x: 0, y: 0, sx: 0, sy: 0 }, P = new Vector3(), Q = new Vector3(), carteles = $$('[data-salida]');
  const T = escenario(caja, { campo: 26, camara: [0, 21, 20], mira: [0, 0, 0], tono: 'neutro', exposicion: 1.02, luz: { base: '#7f9cc4', paneles: [[-8, 12, 6, 9, 7, 4.2, '#fff3dc'], [9, 8, -6, 6, 9, 1.8, '#cfe2ff'], [0, 14, 0, 10, 10, 1.2]] }, sol: { pos: [-11, 14, 5], fuerza: 2.5, color: '#fff0d6', alcance: 12, radio: 4, mapa: 2048 },
    alMedida: (w, h, E) => { ancho = w / h > 1.1; const util = ancho ? limita(24.6 / (w / h), 13.6, 19) : 9.9 / (w / h); const d = util / 2 / Math.tan(13 * RAD); E.cam.userData.d = d; E.cam.setViewOffset(w, h, ancho ? -w * 0.128 : 0, ancho ? -h * 0.045 : h * 0.2, w, h); if (listo) coloca(E); },
    alPintar: (dt, t, E) => { if (listo) pinta(dt, t, E); } });
  if (T) {
    const g = new Group(); g.add(carretera()); const s = senal(); s.position.y = 0.2; g.add(s); T.escena.add(g); const suelo = new Mesh(new PlaneGeometry(70, 70), new ShadowMaterial({ color: '#031c44', opacity: 0.42 })); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; g.add(suelo);
    const copa = mat('#0c3d83'), copa2 = mat('#1457b3'), tronco = mat('#08254f'); for (const [x, z, e] of [[6.4, 3.6, 1], [7.9, 4.8, 0.75], [6.9, -2.7, 0.8], [2.7, -7.4, 0.9], [-4.4, -8.2, 1.1], [-5.6, 4.4, 0.8], [4.3, 7, 0.85], [-3.9, 6.6, 0.95], [9.6, -4.9, 1.1], [4.9, -9.6, 1.1], [-1.6, 1.0, 0.42], [1.5, 1.2, 0.36], [-1.3, -1.2, 0.4]]) { const a = new Group(), b = new Mesh(new IcosahedronGeometry(0.62, 4), z * x > 0 ? copa : copa2), c = new Mesh(new CylinderGeometry(0.07, 0.09, 0.8, 10), tronco); b.position.y = 1.15; b.scale.set(1, 1.18, 1); c.position.y = 0.4; b.castShadow = c.castShadow = b.receiveShadow = true; a.add(b, c); a.position.set(x, 0, z); a.scale.setScalar(e); g.add(a); }
    const yo = coche('#ffffff', true), otro = coche('#ffc21a', false); g.add(yo.g, otro.g); let otroA = 2.6;
    const pone = (c, p, dx, dz, paso) => { c.g.position.set(p.x, 0.02, p.z); c.g.rotation.y = Math.atan2(-dz, dx); for (const r of c.ruedas) r.rotation.z -= paso / 0.2; };
    coloca = (E) => { const d = E.cam.userData.d || 30, el = (ancho ? 49 : 56) * RAD; E.cam.position.set(raton.sx * 1.2, Math.sin(el) * d, Math.cos(el) * d - raton.sy * 0.8); E.cam.lookAt(0, 0, 0); E.cam.updateMatrixWorld(); if (!ancho) { for (const c of carteles) c.style.transform = ''; return; } for (const c of carteles) { const a = SALIDAS[+c.dataset.salida] * RAD, r = [7.5, 7.7, 7.2, 7.9][+c.dataset.salida]; P.set(Math.cos(a) * r, 0, -Math.sin(a) * r).project(E.cam); c.style.transform = `translate(${((P.x + 1) / 2) * E.ancho}px,${((1 - P.y) / 2) * E.alto}px) translate(-50%,-50%)`; } };
    pinta = (dt, t, E) => {
      raton.sx = mezcla(raton.sx, raton.x, Math.min(1, dt * 3)); raton.sy = mezcla(raton.sy, raton.y, Math.min(1, dt * 3)); coloca(E); s.rotation.y = raton.sx * 0.35 + (quieto ? 0 : Math.sin(t * 0.6) * 0.06);
      const meta = fase === 'sale' ? 6.2 : fase === 'entra' && dist < entrada.length - 60 ? 5 : elegida >= 0 ? 4.4 : 3.1; vel = mezcla(vel, meta, Math.min(1, dt * 2)); const paso = quieto ? 0 : vel * dt;
      if (quieto) { if (elegida < 0) { P.copy(enAnillo(-0.6)); Q.copy(rumbo(-0.6)); } else { const p = salidas[elegida].pts; P.copy(p[110]); Q.subVectors(p[112], p[110]); } pone(yo, P, Q.x, Q.z, 0); }
      else if (fase === 'gira') { ang += paso / R; if (elegida >= 0) { let falta = (salidas[elegida].desde - ang) % (Math.PI * 2); if (falta < 0) falta += Math.PI * 2; if (falta < (paso / R) * 1.6 || falta > Math.PI * 2 - 0.02) { fase = 'sale'; ruta = salidas[elegida].pts; dist = 0; } } P.copy(enAnillo(ang)); Q.copy(rumbo(ang)); pone(yo, P, Q.x, Q.z, paso); }
      else { const p = fase === 'entra' ? entrada : ruta; dist += paso / 0.05; const i = Math.min(p.length - 2, Math.floor(dist)); P.copy(p[i]).lerp(p[i + 1], limita(dist - i, 0, 1)); Q.subVectors(p[Math.min(p.length - 1, i + 3)], p[Math.max(0, i - 1)]); pone(yo, P, Q.x, Q.z, paso); if (dist >= p.length - 2) { if (fase === 'entra') { fase = 'gira'; ang = ENTRA; } else { vuelve += dt; if (vuelve > 0.7) { vuelve = 0; fase = 'entra'; dist = 0; elegida = -1; } } } }
      const parpa = elegida >= 0 && (fase === 'sale' ? dist < 130 : true) && (quieto || Math.sin(t * 13) > 0); for (const i of yo.inter) i.material.emissiveIntensity = parpa ? 4 : 0;
      // el otro coche mantiene la distancia
      const mio = Math.atan2(-yo.g.position.z, yo.g.position.x), cerca = yo.g.position.length() < 5; let hueco = (mio - otroA) % (Math.PI * 2); if (hueco < 0) hueco += Math.PI * 2; const va = quieto ? 0 : cerca && hueco < 1 ? 1.2 : cerca && hueco > 5.2 ? 4.4 : 2.9; otroA += (va * dt) / 3.7; P.copy(enAnillo(otroA, 3.72)); Q.copy(rumbo(otroA)); pone(otro, P, Q.x, Q.z, va * dt);
    };
    document.addEventListener('salida', (e) => { const i = e.detail; if (fase === 'sale') { fase = 'entra'; dist = entrada.length * 0.55; vuelve = 0; } elegida = i; T.pinta(); });
    if (matchMedia('(hover:hover)').matches) caja.closest('section').addEventListener('pointermove', (e) => { raton.x = (e.clientX / innerWidth) * 2 - 1; raton.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
    listo = true; caja.closest('section').classList.add('con-rotonda'); coloca(T); T.pinta();
  }
}
