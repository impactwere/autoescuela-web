// Un escenario de three.js con luz de estudio, a la medida de su caja y que solo dibuja cuando se ve.
import {
  WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, ACESFilmicToneMapping, NeutralToneMapping, SRGBColorSpace, PCFShadowMap,
  DirectionalLight, Mesh, PlaneGeometry, ShadowMaterial, MeshBasicMaterial, BoxGeometry, Color, BackSide, Group,
} from 'three';
import { alMedir, bucle } from './pieza.js';

// Estudio de luz: una caja con paneles luminosos (como los difusores de una foto de producto). «paneles»: [x,y,z, ancho, alto, fuerza]
function estudio(renderer, { base = '#9a9a9a', paneles } = {}) {
  const s = new Scene(); const caja = new BoxGeometry(1, 1, 1);
  const sala = new Mesh(caja, new MeshBasicMaterial({ color: new Color(base), side: BackSide })); sala.scale.set(20, 20, 20); s.add(sala);
  const g = new Group(); s.add(g);
  for (const [x, y, z, w, h, f, c] of paneles || [[-7, 6, 5, 6, 6, 9], [7, 3, 4, 3, 8, 5], [0, 9.5, -2, 12, 6, 7], [0, 1, -9, 14, 3, 3]]) {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c || '#ffffff').multiplyScalar(f), side: 2 }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); g.add(m);
  }
  const pm = new PMREMGenerator(renderer); const rt = pm.fromScene(s, 0.03); pm.dispose();
  return rt.texture;
}

export function escenario(caja, { campo = 32, camara = [0, 0, 10], mira = [0, 0, 0], luz, sol, tono = 'neutro', exposicion = 1, sombraSuelo, alPintar, alMedida } = {}) {
  let renderer;
  try { renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  if (!renderer.getContext()) return null;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, matchMedia('(max-width:720px)').matches ? 1.75 : 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = tono === 'cine' ? ACESFilmicToneMapping : NeutralToneMapping;
  renderer.toneMappingExposure = exposicion;
  renderer.setClearColor(0, 0);
  const lienzo = renderer.domElement; lienzo.setAttribute('aria-hidden', 'true'); caja.append(lienzo);
  const escena = new Scene(); escena.environment = estudio(renderer, luz);
  const cam = new PerspectiveCamera(campo, 1, 0.1, 200); cam.position.set(...camara); cam.lookAt(...mira);
  if (sol) {
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
    const d = new DirectionalLight(sol.color || '#fff', sol.fuerza ?? 2); d.position.set(...(sol.pos || [4, 8, 6])); d.castShadow = true;
    const e = sol.alcance || 6; Object.assign(d.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 0.5, far: 40 });
    d.shadow.mapSize.set(sol.mapa || 1024, sol.mapa || 1024); d.shadow.radius = sol.radio ?? 6; d.shadow.bias = -0.0006; d.shadow.normalBias = 0.03; escena.add(d, d.target);
    if (sombraSuelo) { const s = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ opacity: sombraSuelo.fuerza ?? 0.22, color: sombraSuelo.color || '#000' })); s.rotation.x = -Math.PI / 2; s.position.y = sombraSuelo.y ?? 0; s.receiveShadow = true; escena.add(s); }
  }
  const E = { renderer, escena, cam, lienzo, ancho: 1, alto: 1, pinta: () => {} };
  let lista = false;
  const b = bucle(caja, (dt, t) => { alPintar?.(dt, t, E); renderer.render(escena, cam); if (!lista) { lista = true; caja.classList.add('viva'); } });
  E.pinta = b.pinta;
  alMedir(caja, (w, h) => { E.ancho = w; E.alto = h; renderer.setSize(w, h, false); cam.aspect = w / h; alMedida?.(w, h, E); cam.updateProjectionMatrix(); b.pinta(); });
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); caja.classList.remove('viva'); });
  return E;
}
