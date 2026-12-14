// Trình xem 3D tương tác cho góc làm việc
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { USDZExporter } from 'three/addons/exporters/USDZExporter.js';
import { buildScene, makeLights, VIEWS, MARKERS, ROOM } from './scene.js';

const params = new URLSearchParams(location.search);
const showUI = params.get('ui') !== '0';
const fixedW = +params.get('w') || 0, fixedH = +params.get('h') || 0;

RectAreaLightUniformsLib.init();
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(fixedW ? 1 : Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.78;
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe9ecef);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.22;

const built = buildScene();
scene.add(built.root);
const lights = makeLights();
scene.add(lights.group);

const camera = new THREE.PerspectiveCamera(58, 1, 0.02, 80);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxDistance = 14;
controls.minDistance = 0.3;

function size() {
  const w = fixedW || innerWidth, h = fixedH || innerHeight;
  renderer.setSize(w, h, !fixedW);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', size);
size();

let anim = null;
function setView(name, animate = true) {
  const v = VIEWS[name];
  const to = { pos: new THREE.Vector3(...v.pos), target: new THREE.Vector3(...v.target), fov: v.fov };
  if (!animate) {
    camera.position.copy(to.pos); controls.target.copy(to.target); camera.fov = to.fov;
    camera.updateProjectionMatrix(); controls.update(); return;
  }
  anim = { t0: performance.now(), from: { pos: camera.position.clone(), target: controls.target.clone(), fov: camera.fov }, to };
  document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === name));
}

// đèn LED bật/tắt
const ledMats = Object.values(built.M).filter((m) => m.name.startsWith('LED_'));
const ledBase = ledMats.map((m) => m.emissiveIntensity);
const ledLightBase = lights.led.map((l) => l.intensity);
let ledOn = true;
function setLED(on) {
  ledOn = on;
  ledMats.forEach((m, i) => (m.emissiveIntensity = on ? ledBase[i] : 0));
  lights.led.forEach((l, i) => (l.intensity = on ? ledLightBase[i] : 0));
  const b = document.getElementById('btn-led'); if (b) b.classList.toggle('on', on);
}

// chú thích
const labelsEl = document.getElementById('labels');
const pins = MARKERS.map((m) => {
  const el = document.createElement('div');
  el.className = 'pin';
  el.innerHTML = `<b>${m.id}</b><span>${m.label}</span>`;
  labelsEl.appendChild(el);
  return { m, el, p: new THREE.Vector3(...m.pos) };
});
let labelsOn = showUI;
function setLabels(on) {
  labelsOn = on; labelsEl.style.display = on ? '' : 'none';
  const b = document.getElementById('btn-labels'); if (b) b.classList.toggle('on', on);
}
const tmp = new THREE.Vector3();
const ray = new THREE.Raycaster();
let frame = 0;
function updatePins() {
  if (!labelsOn) return;
  const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
  const checkHidden = frame++ % 12 === 0;
  for (const pin of pins) {
    const { el, p } = pin;
    tmp.copy(p).project(camera);
    const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05;
    el.style.display = vis ? '' : 'none';
    if (!vis) continue;
    el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px, ${(-tmp.y * 0.5 + 0.5) * h}px)`;
    if (checkHidden) {
      const dir = p.clone().sub(camera.position); const dist = dir.length();
      ray.set(camera.position, dir.normalize()); ray.far = dist - 0.08;
      const hit = ray.intersectObject(built.root, true).find((i) => i.object.visible && i.object.material && !i.object.material.transparent);
      el.classList.toggle('behind', !!hit);
    }
  }
}

const { W, D, H } = ROOM;
function loop(now) {
  if (anim) {
    let t = Math.min(1, (now - anim.t0) / 900); const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    camera.position.lerpVectors(anim.from.pos, anim.to.pos, e);
    controls.target.lerpVectors(anim.from.target, anim.to.target, e);
    camera.fov = anim.from.fov + (anim.to.fov - anim.from.fov) * e; camera.updateProjectionMatrix();
    if (t >= 1) anim = null;
  }
  controls.update();
  const c = camera.position;
  built.outside.visible = c.x > 0 && c.x < W && c.z > 0 && c.z < D && c.y < H;
  renderer.render(scene, camera);
  updatePins();
  requestAnimationFrame(loop);
}

if (showUI) {
  const bar = document.getElementById('views');
  for (const [k, v] of Object.entries(VIEWS)) {
    const b = document.createElement('button'); b.textContent = v.label; b.dataset.view = k;
    b.onclick = () => setView(k); bar.appendChild(b);
  }
  document.getElementById('btn-led').onclick = () => setLED(!ledOn);
  document.getElementById('btn-labels').onclick = () => setLabels(!labelsOn);
} else {
  document.getElementById('ui').style.display = 'none';
}
setLabels(labelsOn);
setView(params.get('view') || 'goc', false);
document.querySelector(`[data-view="${params.get('view') || 'goc'}"]`)?.classList.add('on');
requestAnimationFrame(loop);

// Dùng cho bước xuất file (không hiện trên giao diện)
function b64(buf) {
  const u8 = new Uint8Array(buf); let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
window.APP = {
  ready: true, setView, setLED,
  async exportGLB() {
    built.outside.visible = true;
    const buf = await new GLTFExporter().parseAsync(built.root, { binary: true });
    return b64(buf);
  },
  async exportUSDZ() {
    const hide = ['Tran', 'Tuong_truoc', 'Tuong_trai'].map((n) => built.root.getObjectByName(n));
    hide.forEach((o) => (o.visible = false)); built.outside.visible = false;
    const u8 = await new USDZExporter().parseAsync(built.root);
    hide.forEach((o) => (o.visible = true));
    return b64(u8);
  },
  project(view, w, h) {
    const v = VIEWS[view];
    const cam = new THREE.PerspectiveCamera(v.fov, w / h, 0.02, 80);
    cam.position.set(...v.pos); cam.lookAt(new THREE.Vector3(...v.target)); cam.updateMatrixWorld();
    return MARKERS.map((m) => {
      const world = new THREE.Vector3(...m.pos);
      const p = world.clone().project(cam);
      const dir = world.clone().sub(cam.position); const dist = dir.length();
      const rc = new THREE.Raycaster(cam.position.clone(), dir.normalize(), 0, dist - 0.08);
      const hidden = rc.intersectObject(built.root, true).some((i) => i.object.material && !i.object.material.transparent);
      return { id: m.id, label: m.label, x: (p.x * 0.5 + 0.5) * w, y: (-p.y * 0.5 + 0.5) * h, hidden };
    });
  },
};
