// Mô hình 3D: góc làm việc sau khi trang trí lại (đơn vị: mét)
// Hệ trục: x = dọc tường TV (trái -> phải), y = chiều cao, z = từ tường TV ra phía cửa.
// Bàn làm việc chạy dọc tường bên phải (x = W).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const ROOM = { W: 3.8, D: 4.2, H: 2.85 };
const { W, D, H } = ROOM;
const L = 1.9;            // chiều dài bàn dọc tường phải
const DY = 0.78;          // cao mặt bàn
const XF = W - 0.6;       // mép trước bàn
const MZ = 0.98;          // tâm màn hình theo z
const WZ0 = L, WZ1 = 2.9; // tủ quần áo
export const DOWNLIGHTS = [[1.3, 1.35], [2.55, 1.35], [1.9, 3.0]];

const V3 = THREE.Vector3;

// Các góc nhìn dùng chung cho trình xem 3D và ảnh render
export const VIEWS = {
  goc: { label: 'Góc làm việc', pos: [1.5, 1.5, 2.6], target: [3.6, 0.98, 0.84], fov: 55 },
  rong: { label: 'Góc rộng', pos: [0.85, 1.6, 3.75], target: [3.4, 0.95, 0.8], fov: 56 },
  ngoi: { label: 'Ngồi tại bàn', pos: [2.62, 1.2, 1.02], target: [3.6, 1.06, 0.92], fov: 62 },
  toancanh: { label: 'Toàn cảnh', pos: [-1.9, 4.6, 7.0], target: [2.1, 0.7, 1.5], fov: 38 },
  tren: { label: 'Nhìn từ trên', pos: [1.9, 7.6, 2.12], target: [1.9, 0, 2.1], fov: 40 },
};

// Các điểm chú thích (số thứ tự khớp với bảng mua sắm)
export const MARKERS = [
  { id: 1, label: 'Đèn LED dưới tủ 4000K', pos: [W - 0.33, 1.38, 1.55] },
  { id: 2, label: 'Đèn treo màn hình', pos: [3.46, 1.31, MZ + 0.12] },
  { id: 3, label: 'Tay đỡ màn hình', pos: [3.62, 1.09, MZ + 0.2] },
  { id: 4, label: 'Ghế công thái học', pos: [2.5, 1.1, 1.06] },
  { id: 5, label: 'Giá đỡ laptop', pos: [3.48, 0.98, 1.56] },
  { id: 6, label: 'Thảm bàn xanh navy', pos: [3.28, 0.79, 0.72] },
  { id: 7, label: 'Pegboard + cây trầu bà', pos: [W - 0.02, 1.12, 0.2] },
  { id: 8, label: 'Đế sạc tay cầm', pos: [3.56, 0.93, 0.36] },
  { id: 9, label: 'LED tủ kính trưng bày', pos: [3.43, 1.92, 0.85] },
  { id: 10, label: 'Kê chân + khay đi dây', pos: [3.44, 0.13, 0.98] },
  { id: 11, label: 'Nẹp dây sát chân tường', pos: [2.95, 0.02, 0.03] },
  { id: 12, label: 'Kệ TV thấp (PS5 + loa)', pos: [1.7, 0.45, 0.36] },
  { id: 13, label: 'Thảm tròn cho bé chơi', pos: [1.55, 0.01, 1.7] },
];

// ---------- tiện ích ----------
function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const RB = (w, h, d, r, s = 3) => new RoundedBoxGeometry(w, h, d, s, r);
const C = (rt, rb, h, seg = 32) => new THREE.CylinderGeometry(rt, rb, h, seg);
function add(parent, geo, mat, x = 0, y = 0, z = 0, name) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  if (name) m.name = name;
  parent.add(m);
  return m;
}
function grp(parent, name, x = 0, y = 0, z = 0) {
  const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); parent.add(g); return g;
}
function scaleUV(geo, su, sv) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geo;
}
function bendZ(geo, amount, half) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setX(i, p.getX(i) + amount * (z / half) ** 2); }
  geo.computeVertexNormals();
  return geo;
}
function orient(dir, roll = 0) {
  const y = dir.clone().normalize();
  let ref = new V3(0, 1, 0);
  if (Math.abs(y.dot(ref)) > 0.97) ref = new V3(1, 0, 0);
  const x = new V3().crossVectors(y, ref).normalize();
  const z = new V3().crossVectors(x, y).normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  return q.multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), roll));
}

// ---------- texture vẽ bằng canvas ----------
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(canvas, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function rr(g, x, y, w, h, r, fill) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fillStyle = fill; g.fill();
}

function marbleTexture() {
  const S = 1024, c = makeCanvas(S, S), g = c.getContext('2d'), r = rng(7);
  g.fillStyle = '#e6e8e9'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 280; i++) {
    const x = r() * S, y = r() * S, rad = 40 + r() * 170;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const v = r() < 0.55 ? '255,255,255' : '200,205,209';
    gr.addColorStop(0, `rgba(${v},${0.08 + r() * 0.12})`); gr.addColorStop(1, `rgba(${v},0)`);
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 16; i++) {
    let x = r() * S, y = r() * S, a = r() * Math.PI * 2;
    g.beginPath(); g.moveTo(x, y);
    const n = 50 + r() * 90;
    for (let k = 0; k < n; k++) { a += (r() - 0.5) * 0.5; x += Math.cos(a) * 6; y += Math.sin(a) * 6; g.lineTo(x, y); }
    g.strokeStyle = `rgba(140,147,154,${0.1 + r() * 0.2})`; g.lineWidth = 0.6 + r() * 2; g.stroke();
  }
  g.fillStyle = 'rgba(178,184,189,1)';
  g.fillRect(0, 0, 1, S); g.fillRect(S - 1, 0, 1, S); g.fillRect(S / 2 - 1, 0, 2, S);
  g.fillRect(0, 0, S, 1); g.fillRect(0, S - 1, S, 1); g.fillRect(0, S / 2 - 1, S, 2);
  return tex(c);
}
function pegboardTexture() {
  const w = 520, h = 480, c = makeCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = '#222427'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#060607';
  for (let x = 22; x < w; x += 25) for (let y = 15; y < h; y += 25) { g.beginPath(); g.arc(x, y, 4.5, 0, Math.PI * 2); g.fill(); }
  return tex(c);
}
function meshTexture() {
  const S = 256, c = makeCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = '#18191c'; g.fillRect(0, 0, S, S);
  g.strokeStyle = '#3b3e44'; g.lineWidth = 1;
  for (let i = 0; i < S; i += 4) {
    g.beginPath(); g.moveTo(i + 0.5, 0); g.lineTo(i + 0.5, S); g.stroke();
    g.beginPath(); g.moveTo(0, i + 0.5); g.lineTo(S, i + 0.5); g.stroke();
  }
  return tex(c);
}
function monitorScreen() {
  const w = 1280, h = 720, c = makeCanvas(w, h), g = c.getContext('2d'), r = rng(3);
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#121a33'); bg.addColorStop(0.55, '#22305c'); bg.addColorStop(1, '#3a2a5e');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const gl = g.createRadialGradient(w * 0.78, h * 0.25, 0, w * 0.78, h * 0.25, w * 0.5);
  gl.addColorStop(0, 'rgba(120,160,255,0.35)'); gl.addColorStop(1, 'rgba(120,160,255,0)');
  g.fillStyle = gl; g.fillRect(0, 0, w, h);
  // cửa sổ soạn thảo code
  rr(g, 70, 60, 780, 560, 14, '#1a1d26');
  rr(g, 70, 60, 780, 40, 14, '#252a36'); g.fillStyle = '#252a36'; g.fillRect(70, 84, 780, 16);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(98 + i * 22, 80, 7, 0, 7); g.fill(); });
  g.fillStyle = '#20242f'; g.fillRect(70, 100, 170, 520);
  for (let i = 0; i < 14; i++) rr(g, 88, 122 + i * 30, 60 + r() * 90, 10, 4, 'rgba(200,210,235,0.25)');
  const cols = ['#7aa2f7', '#9ece6a', '#e0af68', '#bb9af7', '#c0caf5', '#7dcfff', '#565f89'];
  for (let i = 0; i < 24; i++) {
    let x = 270 + (r() < 0.5 ? 0 : 28 * Math.floor(1 + r() * 3)); const y = 124 + i * 20;
    const parts = 1 + Math.floor(r() * 4);
    for (let k = 0; k < parts; k++) { const ww = 30 + r() * 120; rr(g, x, y, ww, 9, 3, cols[Math.floor(r() * cols.length)]); x += ww + 10; if (x > 820) break; }
  }
  // tiện ích bên phải
  rr(g, 900, 60, 310, 250, 16, 'rgba(255,255,255,0.10)');
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = 'bold 64px sans-serif'; g.fillText('21:30', 930, 150);
  for (let i = 0; i < 7; i++) rr(g, 930 + i * 38, 260 - (20 + r() * 70), 22, 20 + r() * 70, 5, 'rgba(160,190,255,0.7)');
  rr(g, 900, 340, 310, 280, 16, 'rgba(255,255,255,0.08)');
  for (let i = 0; i < 6; i++) rr(g, 930, 380 + i * 38, 120 + r() * 120, 14, 6, 'rgba(255,255,255,0.35)');
  g.fillStyle = 'rgba(8,10,18,0.8)'; g.fillRect(0, h - 44, w, 44);
  for (let i = 0; i < 8; i++) rr(g, w / 2 - 170 + i * 44, h - 36, 28, 28, 7, ['#4f7cff', '#ff9a3c', '#43c46b', '#a06bff', '#e6e6e6', '#ff5f7e', '#2bc0d6', '#ffd24c'][i]);
  return tex(c);
}
function laptopScreen() {
  const w = 800, h = 520, c = makeCanvas(w, h), g = c.getContext('2d'), r = rng(11);
  g.fillStyle = '#eef1f5'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1f2b46'; g.fillRect(0, 0, w, 46);
  g.fillStyle = '#ffffff'; g.fillRect(30, 70, w - 60, h - 100);
  g.fillStyle = '#1f2b46'; g.font = 'bold 26px sans-serif'; g.fillText('Kế hoạch tuần', 56, 112);
  for (let i = 0; i < 6; i++) rr(g, 56, 140 + i * 30, 200 + r() * 200, 12, 5, '#c9d1dc');
  for (let i = 0; i < 6; i++) rr(g, 520 + i * 36, 420 - (40 + r() * 170), 24, 40 + r() * 170, 5, i % 2 ? '#7f9bd6' : '#1f2b46');
  return tex(c);
}
function tvScreen() {
  const w = 1280, h = 720, c = makeCanvas(w, h), g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0d0f2a'); bg.addColorStop(0.5, '#2c1f5a'); bg.addColorStop(1, '#120f2e');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const gl = g.createRadialGradient(w * 0.35, h * 0.1, 0, w * 0.35, h * 0.1, h * 0.95);
  gl.addColorStop(0, 'rgba(190,160,255,0.55)'); gl.addColorStop(1, 'rgba(190,160,255,0)');
  g.fillStyle = gl; g.fillRect(0, 0, w, h);
  return tex(c);
}
function snakeTexture() {
  const w = 128, h = 1024, c = makeCanvas(w, h), g = c.getContext('2d'), r = rng(5);
  g.fillStyle = '#2b5531'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 14 + r() * 18) {
    g.strokeStyle = `rgba(120,165,110,${0.25 + r() * 0.3})`; g.lineWidth = 3 + r() * 5;
    g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.08 + y) * 6); g.stroke();
  }
  g.fillStyle = '#cdbb52'; g.fillRect(0, 0, 9, h); g.fillRect(w - 9, 0, 9, h);
  return tex(c);
}
function rugTexture() {
  const S = 512, c = makeCanvas(S, S), g = c.getContext('2d'), r = rng(9);
  g.fillStyle = '#d6cbb8'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(120,100,70,0.08)'; g.fillRect(r() * S, r() * S, 2, 2); }
  g.strokeStyle = 'rgba(150,130,100,0.35)'; g.lineWidth = 6;
  g.beginPath(); g.arc(S / 2, S / 2, S * 0.43, 0, Math.PI * 2); g.stroke();
  return tex(c);
}
function artTexture() {
  const w = 256, h = 320, c = makeCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = '#efe7da'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#c96f4a'; g.beginPath(); g.arc(150, 120, 60, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1f2b46'; g.fillRect(40, 190, 170, 70);
  g.fillStyle = '#9fbfae'; g.beginPath(); g.arc(80, 190, 45, Math.PI, 0); g.fill();
  return tex(c);
}

// ---------- vật liệu ----------
function std(name, color, rough = 0.6, metal = 0, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
  m.name = name; return m;
}
function glow(name, color, intensity) {
  const m = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity, roughness: 0.4 });
  m.name = name; return m;
}
function screen(name, map, intensity) {
  const m = new THREE.MeshStandardMaterial({ color: 0x030303, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: intensity, roughness: 0.2 });
  m.name = name; return m;
}
function makeMaterials() {
  const T = {
    floor: marbleTexture(), peg: pegboardTexture(), mesh: meshTexture(), mon: monitorScreen(),
    lap: laptopScreen(), tv: tvScreen(), snake: snakeTexture(), rug: rugTexture(), art: artTexture(),
  };
  return {
    wall: std('Tuong', 0xe2e5e6, 0.92),
    ceil: std('Tran', 0xf1f2f2, 0.95),
    floor: std('San_da_van_may', 0xffffff, 0.14, 0, { map: T.floor }),
    base: std('Chan_tuong', 0xb4b9bc, 0.6),
    mint: std('Phao_chi_xanh_mint', 0xa4cdc0, 0.7),
    cab: std('Tu_xam_nhat', 0xbcc1c4, 0.5),
    cabIn: std('Long_tu_den', 0x202225, 0.75),
    black: std('Khung_den', 0x1b1d20, 0.45, 0.15),
    deskTop: std('Mat_ban_xam_dam', 0x3a3d41, 0.45),
    apron: std('Hoc_ban_trang', 0xdcdfe0, 0.5),
    glass: std('Kinh_khoi', 0x2e3338, 0.05, 0, { transparent: true, opacity: 0.3, depthWrite: false }),
    ledN: glow('LED_trung_tinh_4000K', 0xfff0dc, 6),
    ledW: glow('LED_am_3000K', 0xffcf96, 5),
    ledB: glow('LED_hat_sau_man_hinh', 0x8fb0ff, 4),
    down: glow('Den_am_tran', 0xfff6ea, 8),
    navy: std('Tham_ban_navy', 0x1e2a45, 0.9),
    alu: std('Nhom', 0xb8bcc1, 0.3, 0.85),
    metalBlack: std('Kim_loai_den', 0x26282b, 0.38, 0.6),
    plastic: std('Nhua_den', 0x1f2124, 0.5),
    whitePl: std('Nhua_trang', 0xf0f1f1, 0.35),
    pot: std('Chau_gom_trang', 0xeceae4, 0.55),
    soil: std('Dat', 0x3a2c22, 1),
    leaf: std('La_cay_dam', 0x2c6a37, 0.5, 0, { side: THREE.DoubleSide }),
    leaf2: std('La_cay_non', 0x56a04b, 0.5, 0, { side: THREE.DoubleSide }),
    stem: std('Than_cay', 0x4a7a3a, 0.7),
    snake: std('La_luoi_ho', 0xffffff, 0.5, 0, { map: T.snake, side: THREE.DoubleSide }),
    peg: std('Pegboard_den', 0xffffff, 0.7, 0, { map: T.peg }),
    chairMesh: std('Luoi_ghe', 0xffffff, 0.85, 0, { map: T.mesh }),
    chairFab: std('Nem_ghe', 0x2a2c31, 0.92),
    tvBody: std('Vo_TV', 0x121314, 0.35, 0.2),
    monScreen: screen('Man_hinh_may_tinh', T.mon, 1.2),
    lapScreen: screen('Man_hinh_laptop', T.lap, 1.0),
    tvScreen: screen('Man_hinh_TV', T.tv, 0.9),
    laptopBody: std('Vo_laptop', 0x7c8086, 0.35, 0.7),
    rug: std('Tham_tron', 0xffffff, 0.98, 0, { map: T.rug }),
    console: std('Ke_TV_xam_trang', 0xd8dad8, 0.55),
    tolex: std('Vo_loa', 0x1a1918, 0.8),
    grille: std('Luoi_loa', 0x2e2b27, 0.95),
    brass: std('Dong', 0xb99a5b, 0.35, 0.85),
    caseBlue: std('Hop_game_xanh', 0x2457b8, 0.45),
    caseWhite: std('Hop_trang', 0xeeeeee, 0.45),
    cap: std('Mu_be', 0xd8cdb8, 0.9),
    art: std('Tranh_nho', 0xffffff, 0.8, 0, { map: T.art }),
    wood: std('Go_soi', 0xa47d55, 0.6),
    doorFrame: std('Khung_cua_nau', 0x3b3733, 0.45, 0.3),
    doorGlass: std('Kinh_cua_mo', 0x96a3a6, 0.3),
    white: std('Trang', 0xf4f4f2, 0.5),
    fan: std('Quat_xam', 0x43464b, 0.5, 0.2),
    book1: std('Sach_navy', 0x22304f, 0.7),
    book2: std('Sach_be', 0xd9cbb0, 0.7),
  };
}

// ---------- chi tiết đồ nội thất ----------
// Cánh tủ kiểu "shaker" quay mặt về phía -x
function shakerDoor(g, mat, xBack, yc, zc, h, w, t = 0.02) {
  const xf = xBack - t;
  add(g, B(t, h, w), mat, xBack - t / 2, yc, zc);
  const s = 0.055, d = 0.006;
  add(g, B(d, h, s), mat, xf - d / 2, yc, zc - w / 2 + s / 2);
  add(g, B(d, h, s), mat, xf - d / 2, yc, zc + w / 2 - s / 2);
  add(g, B(d, s, w - 2 * s), mat, xf - d / 2, yc - h / 2 + s / 2, zc);
  add(g, B(d, s, w - 2 * s), mat, xf - d / 2, yc + h / 2 - s / 2, zc);
}
function glassDoor(g, M, xBack, yc, zc, h, w, handleSide) {
  const t = 0.022, xc = xBack - t / 2, f = 0.024;
  add(g, B(t, h, f), M.black, xc, yc, zc - w / 2 + f / 2);
  add(g, B(t, h, f), M.black, xc, yc, zc + w / 2 - f / 2);
  add(g, B(t, f, w - 2 * f), M.black, xc, yc - h / 2 + f / 2, zc);
  add(g, B(t, f, w - 2 * f), M.black, xc, yc + h / 2 - f / 2, zc);
  const gl = add(g, B(0.005, h - 2 * f, w - 2 * f), M.glass, xc, yc, zc); gl.castShadow = false;
  add(g, B(0.012, 0.14, 0.01), M.black, xBack - t - 0.008, yc - h / 2 + 0.11, zc + handleSide * (w / 2 - 0.035));
}
function archBead(g, mat, x, y0, y1, zc, r) {
  const pts = [], yA = y1 - r, N = 10;
  const P = (y, z) => pts.push(new V3(x, y, z));
  for (let i = 0; i <= N; i++) P(y0 + (yA - y0) * i / N, zc - r);
  for (let i = 1; i < 24; i++) { const a = Math.PI - Math.PI * i / 24; P(yA + Math.sin(a) * r, zc + Math.cos(a) * r); }
  for (let i = 0; i <= N; i++) P(yA - (yA - y0) * i / N, zc + r);
  for (let i = 1; i < N; i++) P(y0, zc + r - 2 * r * i / N);
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  add(g, new THREE.TubeGeometry(curve, 400, 0.006, 6, true), mat);
}
function leafGeo(len, wid, curl = 0.25, fold = 0.25) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(wid * 0.75, len * 0.08, wid * 0.6, len * 0.7, 0, len);
  s.bezierCurveTo(-wid * 0.6, len * 0.7, -wid * 0.75, len * 0.08, 0, 0);
  const geo = new THREE.ShapeGeometry(s, 8);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, -curl * (y / len) ** 2 * len + Math.abs(x) * fold);
  }
  geo.deleteAttribute('uv');
  geo.computeVertexNormals();
  return geo;
}
function bush(g, mat, cx, cy, cz, { n = 16, seed = 1, len = [0.07, 0.11], elev = [0.25, 1.2], spread = 0.03, wid = 0.55, name }) {
  const r = rng(seed), geos = [];
  for (let i = 0; i < n; i++) {
    const az = r() * Math.PI * 2, el = elev[0] + r() * (elev[1] - elev[0]);
    const dir = new V3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const l = len[0] + r() * (len[1] - len[0]);
    const geo = leafGeo(l, l * wid);
    geo.applyQuaternion(orient(dir, (r() - 0.5) * 0.8));
    const sr = spread * r();
    geo.translate(cx + Math.cos(az) * sr, cy + r() * 0.03, cz + Math.sin(az) * sr);
    geos.push(geo);
  }
  return add(g, mergeGeometries(geos), mat, 0, 0, 0, name);
}
function pothos(g, M, x, y, z, seed, outDir = Math.PI) {
  add(g, C(0.038, 0.03, 0.065, 24), M.pot, x, y + 0.0325, z, 'Chau_trau_ba');
  bush(g, M.leaf, x, y + 0.06, z, { n: 12, seed, len: [0.035, 0.05], elev: [0.1, 1.0], spread: 0.02, wid: 0.7 });
  const r = rng(seed + 50), leaves = [], stems = [];
  for (let s = 0; s < 5; s++) {
    const az = outDir + (r() - 0.5) * 1.7;
    const out = new V3(Math.cos(az), 0, Math.sin(az));
    const side = new V3(-out.z, 0, out.x);
    const start = new V3(x, y + 0.062, z).addScaledVector(out, 0.025);
    const len = 0.12 + r() * 0.26, steps = 8, pts = [];
    for (let k = 0; k < steps; k++) {
      const t = k / (steps - 1);
      const p = start.clone().addScaledVector(out, 0.05 * Math.min(t * 3, 1) + 0.015 * t)
        .addScaledVector(side, Math.sin(t * 5 + s) * 0.012)
        .add(new V3(0, 0.012 * Math.max(0, 1 - t * 4) - len * Math.max(0, (t - 0.18) / 0.82), 0));
      pts.push(p);
      if (k > 0) {
        const sd = k % 2 ? 1 : -1;
        const dir = out.clone().multiplyScalar(0.7).addScaledVector(side, sd * 0.8).add(new V3(0, -0.25, 0));
        const lg = leafGeo(0.03 + r() * 0.015, (0.03 + r() * 0.015) * 0.75, 0.15, 0.2);
        lg.applyQuaternion(orient(dir, sd * 0.6));
        lg.translate(p.x, p.y, p.z);
        leaves.push(lg);
      }
    }
    stems.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0016, 4, false));
  }
  add(g, mergeGeometries(leaves), M.leaf2, 0, 0, 0, 'Cay_trau_ba_ru');
  add(g, mergeGeometries(stems), M.stem);
}
function controller(M) {
  const g = new THREE.Group(); g.name = 'Tay_cam';
  add(g, RB(0.115, 0.038, 0.068, 0.016), M.whitePl);
  for (const s of [-1, 1]) {
    const cap = new THREE.CapsuleGeometry(0.022, 0.055, 6, 16); cap.rotateX(Math.PI / 2);
    const m = add(g, cap, M.whitePl, s * 0.05, -0.004, 0.03); m.rotation.y = s * 0.38;
  }
  add(g, RB(0.07, 0.008, 0.045, 0.003), M.plastic, 0, 0.017, 0.012);
  add(g, RB(0.06, 0.006, 0.03, 0.003), M.whitePl, 0, 0.0195, -0.016);
  for (const s of [-1, 1]) add(g, C(0.009, 0.011, 0.012, 16), M.plastic, s * 0.022, 0.026, 0.02);
  for (const [dx, dz] of [[0, -0.011], [0, 0.011], [-0.011, 0], [0.011, 0]])
    add(g, new THREE.SphereGeometry(0.0045, 10, 8), M.plastic, 0.047 + dx, 0.018, -0.004 + dz);
  add(g, B(0.02, 0.005, 0.006), M.plastic, -0.047, 0.019, -0.004);
  add(g, B(0.006, 0.005, 0.02), M.plastic, -0.047, 0.019, -0.004);
  return g;
}
function headphones(M) {
  const g = new THREE.Group(); g.name = 'Tai_nghe';
  const band = new THREE.TorusGeometry(0.085, 0.011, 10, 40, Math.PI);
  add(g, band, M.plastic, 0, 0, 0);
  for (const s of [-1, 1]) {
    const cup = C(0.045, 0.045, 0.03, 32); cup.rotateZ(Math.PI / 2);
    add(g, cup, M.plastic, s * 0.085, -0.04, 0);
    const pad = new THREE.TorusGeometry(0.036, 0.012, 10, 28); pad.rotateY(Math.PI / 2);
    add(g, pad, M.chairFab, s * 0.068, -0.04, 0);
    add(g, B(0.012, 0.05, 0.012), M.alu, s * 0.085, -0.008, 0);
  }
  return g;
}

// ---------- phòng ----------
function buildRoom(g, M, outside) {
  const floorGeo = scaleUV(new THREE.PlaneGeometry(W, D), W / 1.6, D / 1.6); floorGeo.rotateX(-Math.PI / 2);
  add(g, floorGeo, M.floor, W / 2, 0, D / 2, 'San').castShadow = false;
  add(g, new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), M.ceil, W / 2, H, D / 2, 'Tran').castShadow = false;
  add(g, new THREE.PlaneGeometry(W, H), M.wall, W / 2, H / 2, 0, 'Tuong_TV').castShadow = false;
  add(g, new THREE.PlaneGeometry(D, H).rotateY(-Math.PI / 2), M.wall, W, H / 2, D / 2, 'Tuong_phai').castShadow = false;
  add(g, new THREE.PlaneGeometry(D, H).rotateY(Math.PI / 2), M.wall, 0, H / 2, D / 2, 'Tuong_trai').castShadow = false;
  add(g, new THREE.PlaneGeometry(W, H).rotateY(Math.PI), M.wall, W / 2, H / 2, D, 'Tuong_truoc').castShadow = false;
  // chân tường + phào xanh mint
  add(g, B(W, 0.08, 0.012), M.base, W / 2, 0.04, 0.006);
  add(g, B(0.012, 0.08, L), M.base, W - 0.006, 0.04, L / 2);
  add(g, B(0.012, 0.08, D - WZ1), M.base, W - 0.006, 0.04, (WZ1 + D) / 2);
  add(g, B(W - 0.42, 0.07, 0.025), M.mint, (W - 0.42) / 2, H - 0.035, 0.0125);
  add(g, B(0.025, 0.07, D - WZ1), M.mint, W - 0.0125, H - 0.035, (WZ1 + D) / 2);
  add(outside, B(0.012, 0.08, D), M.base, 0.006, 0.04, D / 2);
  add(outside, B(W, 0.08, 0.012), M.base, W / 2, 0.04, D - 0.006);
  add(outside, B(0.025, 0.07, D), M.mint, 0.0125, H - 0.035, D / 2);
  add(outside, B(W, 0.07, 0.025), M.mint, W / 2, H - 0.035, D - 0.0125);
  // đèn âm trần
  DOWNLIGHTS.forEach(([x, z], i) => {
    add(outside, C(0.068, 0.068, 0.006, 40), M.white, x, H - 0.003, z, 'Vien_den_' + (i + 1));
    add(outside, C(0.052, 0.052, 0.004, 40), M.down, x, H - 0.007, z, 'Den_am_tran_' + (i + 1));
  });
  // cửa kính bên trái
  const dz0 = 0.3, dz1 = 1.15, dh = 2.2;
  add(outside, B(0.05, dh, 0.05), M.doorFrame, 0.025, dh / 2, dz0);
  add(outside, B(0.05, dh, 0.05), M.doorFrame, 0.025, dh / 2, dz1);
  add(outside, B(0.05, 0.05, dz1 - dz0 + 0.05), M.doorFrame, 0.025, dh, (dz0 + dz1) / 2);
  add(outside, B(0.012, dh - 0.03, dz1 - dz0 - 0.05), M.doorGlass, 0.02, dh / 2, (dz0 + dz1) / 2);
  add(outside, B(0.03, 0.04, dz1 - dz0 - 0.05), M.doorFrame, 0.025, 1.05, (dz0 + dz1) / 2);
}

// ---------- tủ bếp/tủ âm tường + bàn ----------
function buildBuiltIns(g, M) {
  // bàn
  add(g, B(0.6, 0.04, L), M.deskTop, W - 0.3, DY - 0.02, L / 2, 'Mat_ban');
  add(g, B(0.58, 0.12, L), M.apron, W - 0.29, 0.68, L / 2, 'Hoc_keo_ban');
  for (const z of [L / 3, 2 * L / 3]) add(g, B(0.003, 0.12, 0.004), M.cabIn, W - 0.5815, 0.68, z);
  add(g, B(0.003, 0.01, L), M.cabIn, W - 0.5815, 0.733, L / 2);

  // tủ kính khung đen
  const cb0 = W - 0.35, cy0 = 1.40, cy1 = 2.10, cyc = (cy0 + cy1) / 2, ch = cy1 - cy0;
  add(g, B(0.35, 0.018, L), M.black, W - 0.175, cy0 + 0.009, L / 2, 'Tu_kinh');
  add(g, B(0.35, 0.018, L), M.black, W - 0.175, cy1 - 0.009, L / 2);
  add(g, B(0.01, ch, L), M.cabIn, W - 0.005, cyc, L / 2);
  add(g, B(0.35, ch, 0.018), M.black, W - 0.175, cyc, 0.009);
  add(g, B(0.35, ch, 0.018), M.black, W - 0.175, cyc, L - 0.009);
  const secs = [0, L / 4, L / 2, 3 * L / 4, L];
  for (let i = 1; i < 4; i++) add(g, B(0.34, ch - 0.036, 0.016), M.black, W - 0.175, cyc, secs[i]);
  add(g, B(0.33, 0.012, L * 3 / 4 - 0.02), M.black, W - 0.17, 1.76, (L / 4 + L) / 2);
  add(g, B(0.33, 0.012, L / 4 - 0.02), M.cabIn, W - 0.17, 1.76, L / 8);
  shakerDoor(g, M.cab, cb0, cyc, L / 8, ch - 0.006, L / 4 - 0.006);
  for (let i = 1; i < 4; i++) {
    const zc = (secs[i] + secs[i + 1]) / 2, w = L / 4 - 0.006;
    glassDoor(g, M, cb0, cyc, zc, ch - 0.006, w, i === 2 ? -1 : 1);
    add(g, B(0.012, 0.005, w - 0.06), M.ledW, W - 0.3, cy1 - 0.021, zc, 'LED_tu_kinh_tren_' + i).castShadow = false;
    add(g, B(0.012, 0.005, w - 0.06), M.ledW, W - 0.3, 1.7515, zc, 'LED_tu_kinh_duoi_' + i).castShadow = false;
  }
  // thanh LED dưới tủ
  add(g, B(0.022, 0.008, L - 0.06), M.alu, cb0 + 0.035, cy0 - 0.004, L / 2);
  add(g, B(0.014, 0.003, L - 0.07), M.ledN, cb0 + 0.035, cy0 - 0.0095, L / 2, 'LED_duoi_tu').castShadow = false;

  // đồ trưng bày trong tủ kính
  const s1 = (secs[1] + secs[2]) / 2, s2 = (secs[2] + secs[3]) / 2, s3 = (secs[3] + secs[4]) / 2;
  const mats = [M.caseBlue, M.caseWhite, M.plastic, M.caseBlue, M.caseWhite];
  mats.forEach((m, i) => add(g, B(0.135, 0.17, 0.014), m, W - 0.17, 1.418 + 0.085, s1 - 0.09 + i * 0.017));
  add(g, B(0.135, 0.014, 0.17), M.caseBlue, W - 0.17, 1.425, s1 + 0.1);
  add(g, B(0.135, 0.014, 0.17), M.caseWhite, W - 0.17, 1.439, s1 + 0.1);
  // tượng nhỏ
  add(g, C(0.035, 0.035, 0.012), M.black, W - 0.17, 1.772, s1);
  add(g, new THREE.CapsuleGeometry(0.022, 0.05, 6, 16), M.book1, W - 0.17, 1.83, s1);
  add(g, new THREE.SphereGeometry(0.026, 24, 16), M.whitePl, W - 0.17, 1.895, s1);
  // mũ
  const cap = new THREE.SphereGeometry(0.075, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  add(g, cap, M.cap, W - 0.18, 1.418, s2);
  add(g, C(0.06, 0.06, 0.004, 32).scale(1, 1, 1.4), M.cap, W - 0.18 - 0.07, 1.42, s2);
  // tranh nhỏ
  const fr = add(g, B(0.015, 0.2, 0.16), M.wood, W - 0.08, 1.772 + 0.1, s2);
  fr.rotation.z = -0.1;
  const art = add(g, new THREE.PlaneGeometry(0.13, 0.17).rotateY(-Math.PI / 2), M.art, W - 0.0885, 1.772 + 0.1, s2);
  art.rotation.z = -0.1; art.position.x -= 0.0005;
  // hộp đựng + chậu sen đá
  add(g, RB(0.2, 0.12, 0.17, 0.01), M.caseWhite, W - 0.15, 1.418 + 0.06, s3 + 0.1);
  add(g, RB(0.2, 0.08, 0.17, 0.01), M.book2, W - 0.15, 1.418 + 0.04, s3 - 0.1);
  add(g, C(0.045, 0.035, 0.07, 24), M.white, W - 0.16, 1.772 + 0.035, s3);
  bush(g, M.leaf2, W - 0.16, 1.772 + 0.07, s3, { n: 14, seed: 21, len: [0.03, 0.05], elev: [0.3, 1.3], spread: 0.015, wid: 0.6 });
  add(g, B(0.16, 0.03, 0.11), M.book1, W - 0.15, 1.787, s3 + 0.1 - 0.02);

  // tủ trên màu xám
  const uy0 = 2.12, uy1 = 2.80, uyc = (uy0 + uy1) / 2, uh = uy1 - uy0;
  add(g, B(0.39, uh, L), M.cab, W - 0.195, uyc, L / 2, 'Tu_tren');
  for (let i = 0; i < 4; i++) shakerDoor(g, M.cab, W - 0.39, uyc, (i + 0.5) * L / 4, uh - 0.006, L / 4 - 0.006);
  add(g, B(0.39, 0.02, L), M.black, W - 0.195, 2.11, L / 2);
  add(g, B(0.42, H - uy1, L), M.black, W - 0.21, (uy1 + H) / 2, L / 2);

  // tủ quần áo
  const wzc = (WZ0 + WZ1) / 2, ww = WZ1 - WZ0, wf = W - 0.58;
  add(g, B(0.58, 2.8, ww), M.cab, W - 0.29, 1.4, wzc, 'Tu_quan_ao');
  add(g, B(0.62, H - 2.8, ww), M.black, W - 0.31, (2.8 + H) / 2, wzc);
  add(g, B(0.004, 0.06, ww), M.black, wf - 0.002, 0.03, wzc);
  shakerDoor(g, M.cab, wf, 0.195, wzc, 0.268, ww - 0.006);
  shakerDoor(g, M.cab, wf, 0.475, wzc, 0.268, ww - 0.006);
  for (const zc of [WZ0 + ww / 4, WZ0 + 3 * ww / 4]) {
    add(g, B(0.02, 2.155, ww / 2 - 0.006), M.cab, wf - 0.01, 0.625 + 2.155 / 2, zc);
    archBead(g, M.cab, wf - 0.024, 0.78, 2.62, zc, ww / 4 - 0.08);
  }
  add(g, B(0.016, 0.22, 0.012), M.black, wf - 0.028, 1.2, wzc - 0.035);
  add(g, B(0.016, 0.22, 0.012), M.black, wf - 0.028, 1.2, wzc + 0.035);
  for (const y of [0.195, 0.475]) add(g, B(0.016, 0.012, 0.18), M.black, wf - 0.028, y + 0.09, wzc);
}

// ---------- đồ trên bàn ----------
function buildDeskItems(g, M) {
  const top = DY;
  // thảm bàn
  add(g, RB(0.4, 0.003, 0.86, 0.0015, 2), M.navy, 3.405, top + 0.0015, 1.02, 'Tham_ban').castShadow = false;
  const mt = top + 0.003;

  // màn hình trên tay đỡ
  const mon = grp(g, 'Man_hinh_27inch');
  add(mon, B(0.022, 0.372, 0.622), M.plastic, 3.47, 1.09, MZ);
  add(mon, new THREE.PlaneGeometry(0.6, 0.338).rotateY(-Math.PI / 2), M.monScreen, 3.4585, 1.096, MZ, 'Man_hinh').castShadow = false;
  add(mon, RB(0.05, 0.26, 0.4, 0.015), M.plastic, 3.5, 1.08, MZ);
  // đèn hắt sau màn hình
  for (const y of [0.945, 1.215]) add(mon, B(0.006, 0.008, 0.38), M.ledB, 3.527, y, MZ, 'LED_sau_man_hinh').castShadow = false;
  for (const dz of [-0.2, 0.2]) add(mon, B(0.006, 0.26, 0.008), M.ledB, 3.527, 1.08, MZ + dz).castShadow = false;
  // tay đỡ màn hình
  const arm = grp(g, 'Tay_do_man_hinh');
  add(arm, B(0.012, 0.1, 0.1), M.metalBlack, 3.531, 1.08, MZ);
  add(arm, RB(0.21, 0.035, 0.045, 0.01), M.metalBlack, 3.64, 1.08, MZ);
  add(arm, C(0.017, 0.017, 0.34), M.metalBlack, 3.745, top + 0.17, MZ);
  add(arm, RB(0.07, 0.05, 0.07, 0.008), M.metalBlack, 3.745, top + 0.025, MZ);
  // đèn treo màn hình
  const bar = grp(g, 'Den_treo_man_hinh');
  add(bar, C(0.012, 0.012, 0.46).rotateX(Math.PI / 2), M.metalBlack, 3.462, 1.3, MZ);
  add(bar, B(0.05, 0.02, 0.04), M.metalBlack, 3.485, 1.283, MZ);
  add(bar, B(0.008, 0.003, 0.42), M.ledN, 3.458, 1.2875, MZ, 'LED_thanh_den').castShadow = false;

  // bàn phím (keycap gộp thành 1 khối)
  const kb = grp(g, 'Ban_phim', 3.36, mt, 0.94);
  add(kb, RB(0.135, 0.022, 0.36, 0.006), M.plastic, 0, 0.011, 0);
  const caps = [];
  const rows = [[14, 0], [14, 0], [13, 0], [12, 0], [12, 0], [0, 1]];
  rows.forEach(([n], ri) => {
    const x = 0.05 - ri * 0.02;
    if (ri === 5) {
      caps.push(B(0.016, 0.009, 0.11).translate(x, 0.0265, -0.02));
      for (const z of [-0.15, -0.125, 0.06, 0.085, 0.11, 0.14]) caps.push(B(0.016, 0.009, 0.017).translate(x, 0.0265, z));
      return;
    }
    const n2 = rows[ri][0];
    for (let k = 0; k < n2; k++) caps.push(B(0.016, 0.009, 0.0165).translate(x, 0.0265, -0.16 + k * (0.32 / (n2 - 1))));
  });
  add(kb, mergeGeometries(caps), M.fan);
  // chuột
  add(g, new THREE.SphereGeometry(1, 32, 16).scale(0.06, 0.02, 0.033), M.plastic, 3.37, mt + 0.008, 1.31, 'Chuot');

  // giá đỡ + laptop
  const lap = grp(g, 'Laptop_tren_gia', 3.56, top, 1.58); lap.rotation.y = -0.45;
  for (const s of [-1, 1]) {
    add(lap, B(0.02, 0.1, 0.012), M.alu, 0.09, 0.05, s * 0.12);
    add(lap, B(0.2, 0.01, 0.012), M.alu, 0.0, 0.005, s * 0.12);
  }
  const plate = grp(lap, 'Gia_do', 0, 0.075, 0); plate.rotation.z = 0.28;
  add(plate, B(0.25, 0.008, 0.3), M.alu);
  add(plate, B(0.01, 0.02, 0.26), M.alu, -0.12, 0.012, 0);
  add(plate, B(0.235, 0.014, 0.325), M.laptopBody, 0, 0.011, 0);
  add(plate, B(0.11, 0.001, 0.28), M.plastic, -0.02, 0.0185, 0);
  const hinge = grp(plate, 'Ban_le', 0.1175, 0.018, 0); hinge.rotation.z = -0.52;
  add(hinge, B(0.008, 0.225, 0.325), M.plastic, 0.004, 0.1125, 0);
  add(hinge, B(0.002, 0.225, 0.325), M.laptopBody, 0.009, 0.1125, 0);
  add(hinge, new THREE.PlaneGeometry(0.305, 0.2).rotateY(-Math.PI / 2), M.lapScreen, -0.0005, 0.116, 0, 'Man_hinh_laptop').castShadow = false;

  // cây để bàn
  add(g, C(0.058, 0.046, 0.11, 32), M.pot, 3.71, top + 0.055, 1.84, 'Chau_cay_de_ban');
  add(g, C(0.052, 0.052, 0.006, 32), M.soil, 3.71, top + 0.105, 1.84);
  bush(g, M.leaf, 3.71, top + 0.11, 1.84, { n: 16, seed: 4, len: [0.08, 0.13], elev: [0.5, 1.35], spread: 0.025, wid: 0.45, name: 'Cay_de_ban' });

  // đế sạc + 2 tay cầm
  add(g, RB(0.09, 0.025, 0.34, 0.01), M.whitePl, 3.6, top + 0.0125, 0.36, 'De_sac_tay_cam');
  add(g, B(0.07, 0.003, 0.3), M.plastic, 3.6, top + 0.026, 0.36);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(0, 0, 1), new V3(-1, 0, 0), new V3(0, -1, 0)));
  for (const z of [0.278, 0.442]) {
    const c = controller(M); c.quaternion.copy(q);
    c.rotateOnWorldAxis(new V3(0, 0, 1), -0.15);
    c.position.set(3.6, top + 0.025 + 0.072, z);
    g.add(c);
  }

  // pegboard trên tường
  const pg = grp(g, 'Pegboard');
  add(pg, B(0.012, 0.48, 0.52), M.peg, W - 0.016, 1.12, 0.33);
  add(pg, B(0.1, 0.008, 0.28), M.metalBlack, W - 0.072, 1.215, 0.25);
  add(pg, B(0.004, 0.022, 0.28), M.metalBlack, W - 0.12, 1.226, 0.25);
  pothos(pg, M, W - 0.065, 1.219, 0.17, 8);
  add(pg, new THREE.CapsuleGeometry(0.014, 0.035, 6, 16), M.book1, W - 0.07, 1.219 + 0.034, 0.32);
  add(pg, new THREE.SphereGeometry(0.018, 20, 14), M.whitePl, W - 0.07, 1.219 + 0.077, 0.32);
  // móc + tai nghe
  add(pg, B(0.12, 0.008, 0.008), M.metalBlack, W - 0.082, 1.27, 0.5);
  add(pg, B(0.008, 0.02, 0.008), M.metalBlack, W - 0.142, 1.28, 0.5);
  const hp = headphones(M); hp.position.set(W - 0.125, 1.192, 0.5); pg.add(hp);
  // giỏ bút
  add(pg, B(0.07, 0.07, 0.12), M.metalBlack, W - 0.06, 0.99, 0.16);
  const r = rng(31);
  for (let i = 0; i < 5; i++) {
    const p = add(pg, C(0.004, 0.004, 0.14, 8), [M.caseBlue, M.white, M.plastic, M.brass, M.book1][i], W - 0.06 + (r() - 0.5) * 0.03, 1.03, 0.16 + (r() - 0.5) * 0.06);
    p.rotation.set((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3);
  }

  // dưới bàn: khay đi dây, ổ cắm, ống bọc dây, kê chân
  const ug = grp(g, 'Khay_di_day');
  add(ug, B(0.13, 0.004, 1.1), M.metalBlack, W - 0.09, 0.56, 0.95);
  add(ug, B(0.004, 0.05, 1.1), M.metalBlack, W - 0.155, 0.585, 0.95);
  add(ug, B(0.055, 0.035, 0.36), M.whitePl, W - 0.09, 0.58, 0.8);
  add(ug, C(0.012, 0.012, 0.56, 12), M.plastic, W - 0.05, 0.28, 0.04, 'Ong_boc_day');
  add(ug, B(W - 0.04 - 2.78, 0.016, 0.03), M.white, (W - 0.04 + 2.78) / 2, 0.008, 0.027, 'Nep_day_san');
  const fr = add(g, B(0.3, 0.025, 0.42), M.chairFab, 3.48, 0.08, 0.98, 'Ke_chan'); fr.rotation.z = 0.22;
  add(g, B(0.04, 0.06, 0.38), M.metalBlack, 3.58, 0.03, 0.98);
}

// ---------- ghế công thái học ----------
function buildChair(parent, M) {
  const g = grp(parent, 'Ghe_cong_thai_hoc', 2.78, 0, 1.12);
  g.rotation.y = -0.5;
  for (let i = 0; i < 5; i++) {
    const a = (i * 72 + 18) * Math.PI / 180;
    const leg = add(g, B(0.3, 0.035, 0.045), M.metalBlack, Math.cos(a) * 0.15, 0.085, Math.sin(a) * 0.15);
    leg.rotation.y = -a;
    add(g, C(0.026, 0.026, 0.024, 20).rotateX(Math.PI / 2).rotateY(-a), M.plastic, Math.cos(a) * 0.29, 0.027, Math.sin(a) * 0.29);
    add(g, C(0.008, 0.008, 0.04, 8), M.metalBlack, Math.cos(a) * 0.29, 0.06, Math.sin(a) * 0.29);
  }
  add(g, C(0.045, 0.05, 0.07), M.metalBlack, 0, 0.09, 0);
  add(g, C(0.03, 0.03, 0.14), M.plastic, 0, 0.19, 0);
  add(g, C(0.02, 0.02, 0.2), M.alu, 0, 0.33, 0);
  add(g, RB(0.22, 0.05, 0.22, 0.01), M.plastic, 0, 0.43, 0);
  add(g, RB(0.48, 0.075, 0.5, 0.03), M.chairFab, 0.02, 0.49, 0, 'Dem_ngoi');
  for (const s of [-1, 1]) {
    add(g, B(0.035, 0.2, 0.045), M.plastic, 0.0, 0.57, s * 0.27);
    add(g, RB(0.25, 0.028, 0.075, 0.012), M.plastic, 0.02, 0.68, s * 0.27);
  }
  const back = add(g, bendZ(new THREE.BoxGeometry(0.03, 0.56, 0.47, 1, 1, 12), 0.06, 0.235), M.chairMesh, -0.26, 0.9, 0, 'Lung_ghe_luoi');
  back.rotation.z = 0.12;
  const frame = add(g, bendZ(new THREE.BoxGeometry(0.02, 0.58, 0.49, 1, 1, 12), 0.06, 0.245), M.plastic, -0.275, 0.9, 0);
  frame.rotation.z = 0.12;
  const lum = add(g, bendZ(new THREE.BoxGeometry(0.03, 0.08, 0.3, 1, 1, 8), 0.03, 0.15), M.plastic, -0.225, 0.74, 0);
  lum.rotation.z = 0.12;
  const sp = add(g, B(0.04, 0.3, 0.07), M.plastic, -0.2, 0.55, 0); sp.rotation.z = 0.55;
  add(g, B(0.03, 0.14, 0.05), M.plastic, -0.33, 1.2, 0).rotation.z = 0.12;
  const hr = add(g, RB(0.05, 0.13, 0.27, 0.02), M.chairFab, -0.34, 1.3, 0); hr.rotation.z = 0.18;
}

// ---------- tường TV ----------
function buildTVWall(g, M) {
  const tx = 1.95;
  add(g, RB(1.115, 0.645, 0.028, 0.004), M.tvBody, tx, 1.25, 0.046, 'TV');
  add(g, new THREE.PlaneGeometry(1.095, 0.615), M.tvScreen, tx, 1.25, 0.0605, 'Man_hinh_TV').castShadow = false;
  add(g, B(0.3, 0.2, 0.03), M.plastic, tx, 1.25, 0.017);
  for (const x of [1.22, 2.72]) add(g, B(0.075, 0.075, 0.008), M.white, x, 1.18, 0.004);
  // kệ TV thấp (mặt trước soi rãnh)
  const cw = 1.6, cd = 0.36, cx = tx;
  const kt = grp(g, 'Ke_TV');
  add(kt, B(cw, 0.36, cd), M.console, cx, 0.3, cd / 2);
  const ribs = [], n = Math.floor((cw - 0.02) / 0.028);
  for (let i = 0; i < n; i++) {
    if (i === Math.floor(n / 3) || i === Math.floor(2 * n / 3)) continue;
    ribs.push(new THREE.CylinderGeometry(0.0135, 0.0135, 0.33, 10, 1, false, -Math.PI / 2, Math.PI).translate(cx - cw / 2 + 0.024 + i * 0.028, 0.3, cd));
  }
  add(kt, mergeGeometries(ribs), M.console);
  add(kt, B(cw + 0.02, 0.02, cd + 0.03), M.deskTop, cx, 0.49, cd / 2 + 0.005);
  for (const x of [cx - cw / 2 + 0.06, cx + cw / 2 - 0.06]) for (const z of [0.06, cd - 0.06]) add(kt, C(0.012, 0.009, 0.12, 12), M.metalBlack, x, 0.06, z);
  const top = 0.5;
  // máy chơi game (đặt đứng)
  const px = 2.52;
  add(kt, C(0.06, 0.06, 0.012), M.plastic, px, top + 0.006, 0.18);
  add(kt, B(0.06, 0.36, 0.22), M.plastic, px, top + 0.2, 0.18, 'May_choi_game');
  for (const s of [-1, 1]) add(kt, RB(0.022, 0.39, 0.26, 0.009), M.whitePl, px + s * 0.042, top + 0.207, 0.18);
  // loa
  add(kt, RB(0.3, 0.2, 0.16, 0.012), M.tolex, 1.4, top + 0.1, 0.17, 'Loa');
  add(kt, B(0.27, 0.13, 0.004), M.grille, 1.4, top + 0.085, 0.251);
  add(kt, B(0.28, 0.004, 0.004), M.brass, 1.4, top + 0.158, 0.252);
  for (let i = 0; i < 4; i++) add(kt, C(0.009, 0.009, 0.012, 16), M.brass, 1.32 + i * 0.05, top + 0.206, 0.215);
  // sách + bình
  add(kt, B(0.24, 0.03, 0.17), M.book1, 1.9, top + 0.015, 0.17);
  add(kt, B(0.22, 0.025, 0.16), M.book2, 1.9, top + 0.0425, 0.17);
  add(kt, C(0.04, 0.05, 0.14, 24), M.white, 2.12, top + 0.07, 0.16);
  bush(kt, M.leaf, 2.12, top + 0.14, 0.16, { n: 10, seed: 13, len: [0.06, 0.1], elev: [0.6, 1.4], spread: 0.01, wid: 0.4 });
  // cây lưỡi hổ
  const sx = 0.82, sz = 0.3;
  add(g, C(0.15, 0.12, 0.32, 40), M.pot, sx, 0.16, sz, 'Chau_luoi_ho');
  add(g, C(0.138, 0.138, 0.01, 40), M.soil, sx, 0.305, sz);
  const r = rng(17), geos = [];
  for (let i = 0; i < 12; i++) {
    const h = 0.42 + r() * 0.4, w = 0.05 + r() * 0.03;
    const geo = new THREE.PlaneGeometry(1, 1, 2, 14); geo.translate(0, 0.5, 0);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const t = p.getY(k), u = p.getX(k);
      const f = t < 0.8 ? 1 - 0.15 * t : ((1 - t) / 0.2) * 0.88;
      p.setXYZ(k, u * w * f, t * h, -Math.abs(u) * w * f * 0.5 + 0.05 * t * t * h);
    }
    geo.computeVertexNormals();
    geo.applyMatrix4(new THREE.Matrix4().compose(
      new V3(sx + (r() - 0.5) * 0.13, 0.3, sz + (r() - 0.5) * 0.13),
      new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.4, r() * Math.PI * 2, (r() - 0.5) * 0.4, 'YXZ')),
      new V3(1, 1, 1)));
    geos.push(geo);
  }
  add(g, mergeGeometries(geos), M.snake, 0, 0, 0, 'Cay_luoi_ho');
  // quạt treo tường
  const fan = grp(g, 'Quat_treo_tuong', 0.95, 2.15, 0);
  add(fan, B(0.08, 0.14, 0.03), M.fan, 0, 0, 0.015);
  add(fan, C(0.065, 0.06, 0.12).rotateX(Math.PI / 2), M.fan, 0, -0.02, 0.1);
  for (const rad of [0.2, 0.14, 0.08]) add(fan, new THREE.TorusGeometry(rad, 0.003, 6, 64), M.fan, 0, -0.02, 0.19);
  add(fan, new THREE.TorusGeometry(0.2, 0.006, 6, 64), M.fan, 0, -0.02, 0.17);
  for (let i = 0; i < 12; i++) { const s = add(fan, B(0.4, 0.003, 0.003), M.fan, 0, -0.02, 0.19); s.rotation.z = i * Math.PI / 12; }
  add(fan, C(0.035, 0.035, 0.02).rotateX(Math.PI / 2), M.fan, 0, -0.02, 0.2);
  // thảm tròn
  add(g, C(0.78, 0.78, 0.008, 72), M.rug, 1.55, 0.004, 1.65, 'Tham_tron').castShadow = false;
}

export function buildScene() {
  const M = makeMaterials();
  const root = new THREE.Group(); root.name = 'Goc_lam_viec_de_xuat';
  const room = grp(root, 'Phong');
  const outside = grp(root, 'Chi_tiet_tuong_truoc_trai');
  const corner = grp(root, 'Goc_lam_viec');
  const tvw = grp(root, 'Tuong_TV');
  buildRoom(room, M, outside);
  buildBuiltIns(corner, M);
  buildDeskItems(corner, M);
  buildChair(corner, M);
  buildTVWall(tvw, M);
  return { root, room, outside, corner, tvw, M };
}

// Đèn cho trình xem 3D (WebGL). Bản render ảnh dùng đèn của Blender.
export function makeLights() {
  const g = new THREE.Group(); g.name = 'Den';
  const hemi = new THREE.HemisphereLight(0xf2f5ff, 0xd9d3c9, 0.3); g.add(hemi);
  const spots = DOWNLIGHTS.map(([x, z], i) => {
    const s = new THREE.SpotLight(0xfff1df, 9, 0, Math.PI * 0.42, 0.8, 2);
    s.position.set(x, H - 0.02, z); s.target.position.set(x, 0, z);
    if (i < 2) { s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0004; s.shadow.radius = 4; }
    g.add(s, s.target); return s;
  });
  const deskSpot = new THREE.SpotLight(0xfff1df, 4, 0, Math.PI * 0.4, 0.9, 2);
  deskSpot.position.set(2.7, H - 0.02, 0.95); deskSpot.target.position.set(3.4, 0.6, 0.95); g.add(deskSpot, deskSpot.target);
  const led = [];
  const under = new THREE.RectAreaLight(0xffeedd, 22, 0.03, L - 0.08);
  under.position.set(W - 0.315, 1.388, L / 2); under.rotation.x = -Math.PI / 2; g.add(under); led.push(under);
  const barL = new THREE.RectAreaLight(0xffeedd, 14, 0.01, 0.42);
  barL.position.set(3.458, 1.285, MZ); barL.rotation.x = -Math.PI / 2; g.add(barL); led.push(barL);
  const bias = new THREE.RectAreaLight(0x8fb0ff, 6, 0.4, 0.27);
  bias.position.set(3.53, 1.08, MZ); bias.rotation.y = -Math.PI / 2; g.add(bias); led.push(bias);
  for (let i = 1; i < 4; i++) {
    const zc = (i + 0.5) * L / 4;
    for (const y of [2.07, 1.745]) { const p = new THREE.PointLight(0xffc98a, 0.25, 0.6, 2); p.position.set(W - 0.2, y, zc); g.add(p); led.push(p); }
  }
  return { group: g, hemi, spots, deskSpot, led };
}
