import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ================= basis
const $ = (id) => document.getElementById(id);
const canvas = $('c');
const R = new T.WebGLRenderer({ canvas, antialias: true });
R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .9; R.outputColorSpace = T.SRGBColorSpace;
const pm = new T.PMREMGenerator(R);
const envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
const cam = new T.PerspectiveCamera(65, 1, 0.02, 120);
cam.rotation.order = 'YXZ';

let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const V = (x, y, z) => new T.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const std = (o) => new T.MeshStandardMaterial(o);
let curScene;
function mesh(geo, mat, p, parent, sh = true) {
  const m = new T.Mesh(geo, mat); if (p) m.position.copy(p);
  m.castShadow = sh; m.receiveShadow = true; (parent || curScene).add(m); return m;
}
function ctex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function noise(g, w, h, n, col, a, rmax) { for (let i = 0; i < n; i++) { g.globalAlpha = a * rnd(); g.fillStyle = col; g.beginPath(); g.arc(rnd() * w, rnd() * h, rnd() * rmax, 0, 7); g.fill(); } g.globalAlpha = 1; }
const woodTex = (base, dark, rep) => ctex(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let p = 0; p < 8; p++) { const y = p * h / 8; g.fillStyle = dark; g.globalAlpha = .3; g.fillRect(0, y, w, 2); g.globalAlpha = 1;
    for (let i = 0; i < 24; i++) { g.strokeStyle = dark; g.globalAlpha = .08 + rnd() * .12; g.lineWidth = 1 + rnd() * 2; g.beginPath(); const yy = y + rnd() * h / 8; g.moveTo(0, yy); g.bezierCurveTo(w * .3, yy + rnd() * 6 - 3, w * .6, yy + rnd() * 6 - 3, w, yy + rnd() * 4 - 2); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = `rgba(0,0,0,${rnd() * .12})`; g.fillRect(0, y, w, h / 8); }
}, rep);
const sandTex = (c1, c2, rep = [3, 3]) => ctex(256, 256, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); noise(g, w, h, 3000, c2, .5, 1.4); noise(g, w, h, 900, '#fff', .2, 1); }, rep);
const leafTex = (c1, c2) => ctex(128, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, c2); gr.addColorStop(.5, c1); gr.addColorStop(1, c2);
  g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, h * .02); g.bezierCurveTo(w * 1.05, h * .3, w * .9, h * .8, w / 2, h * .99); g.bezierCurveTo(w * .1, h * .8, -w * .05, h * .3, w / 2, h * .02); g.fill();
  g.strokeStyle = 'rgba(255,255,220,.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, h * .05); g.lineTo(w / 2, h * .97); g.stroke();
});
function signTex(text, bg, fg, w = 512, h = 160, f = 64) { return ctex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `700 ${f}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2); }); }

// ================= gekko-soorten
const SPECIES = {
  luipaard: { name: 'Luipaardgekko', base: '#e9b93c', belly: '#f4e7c8', spot: '#2a2116', spots: 260, sz: 9, eye: '#1a1a12', diff: 1, price: 0, food: 'krekels', zone: .30, pickStress: 22, decay: 1, thick: 1.3, desc: 'Makkelijk · goed om mee te beginnen', sell: 80 },
  wimper: { name: 'Wimpergekko', base: '#d9893a', belly: '#f0c890', spot: '#8a4a1a', spots: 90, sz: 12, band: '#f2d6a0', eye: '#c29a3a', diff: 2, price: 300, food: 'fruitpap', zone: .24, pickStress: 28, decay: 1.3, thick: 1, desc: 'Iets moeilijker · eet fruitpap', sell: 150 },
  kroon: { name: 'Kroongekko', base: '#8a6a4a', belly: '#c9b090', spot: '#4a3020', spots: 200, sz: 10, band: '#a88a6a', eye: '#a8803a', diff: 3, price: 450, food: 'fruitpap', zone: .2, pickStress: 33, decay: 1.6, thick: 1, desc: 'Gemiddeld · schrikt snel', sell: 220 },
  dag: { name: 'Daggekko', base: '#3dbb3a', belly: '#c9e6a0', spot: '#d43a22', spots: 70, sz: 7, eye: '#2a2a10', diff: 4, price: 600, food: 'krekels', zone: .15, pickStress: 40, decay: 2, thick: 1, desc: 'Moeilijk · houdt niet van oppakken', sell: 300 },
  tokeh: { name: 'Tokeh', base: '#6f86a6', belly: '#c6cdd6', spot: '#e8833a', spots: 220, sz: 7, eye: '#d6a43a', diff: 5, price: 1000, food: 'krekels', zone: .1, pickStress: 55, decay: 2.5, thick: 1.1, desc: 'Heel moeilijk · bijt hard', sell: 500 },
};
const FOOD = { krekels: { name: 'Krekels', price: 20, amount: 5, desc: 'Voor luipaardgekko, daggekko en tokeh' }, fruitpap: { name: 'Fruitpap', price: 20, amount: 5, desc: 'Voor wimpergekko en kroongekko' } };
const NAMES = ['Luna', 'Sol', 'Pip', 'Kiwi', 'Mango', 'Bliksem', 'Noor', 'Tijger', 'Kees', 'Saar'];

function limb(parent, a, b, r1, r2, mat) {
  const d = b.clone().sub(a); const L = d.length();
  const m = mesh(new T.CylinderGeometry(r2, r1, L, 10), mat, a.clone().add(b).multiplyScalar(.5), parent);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  mesh(new T.SphereGeometry(r2, 10, 8), mat, b, parent);
}
function geckoMesh(kind, curl = 1) {
  const sp = SPECIES[kind]; const grp = new T.Group();
  const tex = ctex(256, 512, (g, w, h) => {
    g.fillStyle = sp.base; g.fillRect(0, 0, w, h);
    if (sp.band) for (let i = 0; i < 7; i++) { g.fillStyle = sp.band; g.globalAlpha = .5; g.fillRect(0, h * (.15 + i * .1), w, h * .03); }
    g.globalAlpha = 1;
    for (let i = 0; i < sp.spots; i++) { g.fillStyle = sp.spot; g.globalAlpha = .75 + rnd() * .25; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 1 + rnd() * sp.sz * .4, 1 + rnd() * sp.sz * .4, rnd() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 1; noise(g, w, h, 3000, '#000', .14, 1); noise(g, w, h, 1500, '#fff', .18, 1);
  });
  const mat = std({ map: tex, roughness: .5, envMapIntensity: .7 });
  const th = sp.thick;
  const prof = [[-.27, 0], [-.26, .004], [-.22, .009], [-.18, .015 * th], [-.14, .021 * th], [-.11, .025 * th], [-.085, .024], [-.065, .028], [-.03, .036], [.01, .038], [.045, .033], [.07, .024], [.085, .023], [.1, .029], [.12, .031], [.14, .025], [.158, .016], [.168, .007], [.171, 0]];
  const geo = new T.LatheGeometry(prof.map(([x, r]) => new T.Vector2(r, x)), 32); geo.rotateZ(-Math.PI / 2); geo.scale(1, .62, 1);
  const pa = geo.attributes.position;
  for (let i = 0; i < pa.count; i++) { const x = pa.getX(i); if (x < -.07) { const t = (-.07 - x) / .2; pa.setZ(i, pa.getZ(i) + Math.sin(t * 2.4) * .06 * curl * t); pa.setY(i, pa.getY(i) - t * .012); } }
  geo.computeVertexNormals();
  mesh(geo, mat, V(0, .03, 0), grp);
  const eyeM = new T.MeshPhysicalMaterial({ color: sp.eye, roughness: .05, clearcoat: 1 });
  for (const s of [-1, 1]) {
    mesh(new T.SphereGeometry(.0105, 16, 12), eyeM, V(.125, .041, s * .022), grp).scale.set(1, .9, .75);
    mesh(new T.BoxGeometry(.002, .012, .002), std({ color: 0x050505 }), V(.127, .041, s * .0298), grp);
  }
  for (const [x, s, fw] of [[.05, 1, 1], [.05, -1, 1], [-.06, 1, -1], [-.06, -1, -1]]) {
    const sh = V(x, .03, s * .025), el = V(x + fw * .008, .034, s * .062), wr = V(x + fw * .02, .006, s * .07);
    limb(grp, sh, el, .011, .008, mat); limb(grp, el, wr, .008, .006, mat);
    for (let k = 0; k < 5; k++) {
      const a = (k - 2) * .42 + (fw > 0 ? .5 : -.4) * s; const dir = V(Math.cos(a) * fw, 0, Math.sin(a) * s * .9 + s * .4).normalize();
      const tip = wr.clone().add(dir.multiplyScalar(.017)); tip.y = .003; limb(grp, wr, tip, .0035, .0026, mat);
    }
  }
  grp.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return grp;
}

// ================= props
function leafPlant(parent, p, n, size, c1 = '#3f8a2e', c2 = '#1f4d18', narrow = false) {
  const m = std({ map: leafTex(c1, c2), alphaTest: .5, side: T.DoubleSide, roughness: .5 });
  const g = new T.Group(); g.position.copy(p); parent.add(g);
  for (let i = 0; i < n; i++) {
    const pg = new T.PlaneGeometry(size * (narrow ? .22 : .5), size, 1, 6); pg.translate(0, size / 2, 0);
    const q = pg.attributes.position; for (let j = 0; j < q.count; j++) { const yy = q.getY(j) / size; q.setZ(j, yy * yy * size * .45); } pg.computeVertexNormals();
    const l = mesh(pg, m, null, g); const a = rnd() * 7, tilt = .3 + rnd() * .9;
    l.position.set(Math.cos(a) * size * .05, 0, Math.sin(a) * size * .05); l.rotation.set(0, -a + Math.PI / 2, 0); l.rotateX(-(tilt * .7));
  }
  return g;
}
function rock(parent, p, s, col = 0x8a8178) {
  const geo = new T.DodecahedronGeometry(1, 1); const pa = geo.attributes.position;
  for (let i = 0; i < pa.count; i++) { const v = V(pa.getX(i), pa.getY(i), pa.getZ(i)).multiplyScalar(.85 + rnd() * .25); pa.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals(); const m = mesh(geo, std({ color: col, roughness: .95 }), p, parent); m.scale.set(s, s * .6, s * .9); return m;
}
const COLLIDERS = []; // {x1,z1,x2,z2}
function addCol(x, z, w, d) { COLLIDERS.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2, scene: curScene === shopScene ? 'shop' : 'home' }); }
function cabinet(parent, p, w, h, d, col = '#7a5232', rotY = 0) {
  const g = new T.Group(); g.position.copy(p); g.rotation.y = rotY; parent.add(g);
  const m = std({ map: woodTex(col, '#2a170a'), roughness: .6 });
  mesh(new RoundedBoxGeometry(w, h, d, 3, .015), m, V(0, h / 2, 0), g);
  const n = w > .8 ? 2 : 1;
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n;
    mesh(new RoundedBoxGeometry(w / n - .03, h - .08, .02, 2, .006), m, V(x, h / 2, d / 2 + .005), g);
    mesh(new T.CylinderGeometry(.008, .008, .06, 8), std({ color: 0xb08d3a, metalness: 1, roughness: .3 }), V(x + (i ? -1 : 1) * (w / n / 2 - .06), h / 2, d / 2 + .03), g); }
  return g;
}
function terrariumMesh(parent, pos, rotY, o = {}) {
  const g = new T.Group(); g.position.copy(pos); g.rotation.y = rotY; parent.add(g);
  const w = o.w || 1.2, h = o.h || .6, d = o.d || .55;
  const frame = std({ color: 0x1b1b1b, roughness: .4, metalness: .6 });
  for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) mesh(new T.BoxGeometry(.02, h, .02), frame, V(x, h / 2, z), g);
  for (const y of [0, h]) for (const z of [-d / 2, d / 2]) mesh(new T.BoxGeometry(w, .025, .02), frame, V(0, y, z), g);
  for (const y of [0, h]) for (const x of [-w / 2, w / 2]) mesh(new T.BoxGeometry(.02, .025, d), frame, V(x, y, 0), g);
  const lid = mesh(new T.BoxGeometry(w, .012, d), std({ color: 0x2b2b2b, roughness: .5, transparent: true, opacity: .55 }), V(0, h, 0), g);
  mesh(new T.PlaneGeometry(w, h), std({ map: sandTex(o.back || '#6b4f34', '#2d1e10'), roughness: 1 }), V(0, h / 2, -d / 2 + .012), g);
  const glass = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .02, transparent: true, opacity: .13, envMapIntensity: 1.5, clearcoat: 1, side: T.DoubleSide });
  mesh(new T.PlaneGeometry(d, h), glass, V(-w / 2, h / 2, 0), g, false).rotation.y = Math.PI / 2;
  mesh(new T.PlaneGeometry(d, h), glass, V(w / 2, h / 2, 0), g, false).rotation.y = -Math.PI / 2;
  // deur (scharnier links)
  const hinge = new T.Group(); hinge.position.set(-w / 2, 0, d / 2); g.add(hinge);
  const door = mesh(new T.PlaneGeometry(w, h - .03), glass, V(w / 2, h / 2, 0), hinge, false);
  const handle = mesh(new T.BoxGeometry(.05, .03, .02), std({ color: 0xc9a23a, metalness: 1, roughness: .25 }), V(w - .06, h * .5, .015), hinge);
  mesh(new T.BoxGeometry(.012, h - .03, .012), frame, V(w, h / 2, 0), hinge);
  mesh(new T.BoxGeometry(w - .03, .06, d - .03), std({ map: sandTex(o.sand || '#c9a26b', '#7a5a33'), roughness: 1 }), V(0, .04, 0), g);
  for (let i = 0; i < 4; i++) rock(g, V(-w / 2 + .1 + rnd() * (w - .2), .08, -d / 2 + .08 + rnd() * .12), .04 + rnd() * .05);
  const hide = mesh(new T.CylinderGeometry(.11, .11, .16, 24, 1, true, 0, Math.PI), std({ color: 0x5a3e28, roughness: .9, side: T.DoubleSide }), V(-w * .32, .07, -.08), g); hide.rotation.z = Math.PI / 2; hide.rotation.y = .3;
  mesh(new T.CylinderGeometry(.07, .06, .035, 24), std({ color: 0x9a948a, roughness: .7 }), V(w * .3, .085, .06), g);
  const water = mesh(new T.CircleGeometry(.06, 24), std({ color: 0x3f6c80, roughness: .05, metalness: .2 }), V(w * .3, .101, .06), g); water.rotation.x = -Math.PI / 2;
  const br = mesh(new T.CylinderGeometry(.018, .028, w * .85, 10), std({ map: woodTex('#5a412b', '#1d120a'), roughness: .9 }), V(0, h * .45, -.1), g); br.rotation.z = Math.PI / 2 - .45;
  leafPlant(g, V(-w * .42, .07, -d * .3), 7, .3); leafPlant(g, V(w * .42, .07, -d * .3), 6, .25, '#4f9a36');
  mesh(new T.CylinderGeometry(.05, .09, .08, 24, 1, true), std({ color: 0x222222, metalness: .8, roughness: .3, side: T.DoubleSide }), V(w * .25, h + .05, 0), g);
  mesh(new T.SphereGeometry(.035, 16, 12), std({ color: 0xffd9a0, emissive: 0xff9a40, emissiveIntensity: 4 }), V(w * .25, h + .03, 0), g, false);
  const L = new T.PointLight(0xff9a40, o.lampI ?? 1.8, 1.6, 1.5); L.position.set(w * .25, h - .05, 0); L.castShadow = !!o.shadow; if (o.shadow) L.shadow.mapSize.set(512, 512); g.add(L);
  return { g, w, h, d, hinge, door, handle, water, floorY: .07 };
}
function hands() {
  const g = new T.Group(); const m = std({ color: '#d9a07c', roughness: .55 }); const sl = std({ color: '#2d3a4a', roughness: .9 });
  for (const side of [-1, 1]) {
    const h = new T.Group(); h.position.set(side * .08, -.2, -.3); h.rotation.set(-.15, -side * .3, -side * .12); g.add(h);
    const arm = mesh(new T.CylinderGeometry(.045, .05, .35, 16), sl, V(0, 0, .2), h, false); arm.rotation.x = Math.PI / 2;
    mesh(new RoundedBoxGeometry(.09, .03, .1, 3, .014), m, V(0, 0, -.08), h, false);
    for (let i = 0; i < 4; i++) { const f = mesh(new T.CapsuleGeometry(.0095, .06, 4, 8), m, V(-.033 + i * .022, .01, -.165 + Math.abs(i - 1.5) * .01), h, false); f.rotation.x = Math.PI / 2 - .18; }
    const th = mesh(new T.CapsuleGeometry(.011, .04, 4, 8), m, V(side * .055, .008, -.07), h, false); th.rotation.set(Math.PI / 2, 0, side * .8);
  }
  return g;
}

// ================= opslaan
const SAVE_KEY = 'nachtgekko-v1';
function freshState() {
  return { coins: 0, bites: 0, minutes: 22 * 60, tut: 0, hasKey: false, food: { krekels: 5, fruitpap: 0 },
    geckos: [{ id: 1, kind: 'luipaard', name: 'Luna', hunger: 55, water: 60, clean: 90, stress: 0, slot: 0, poops: 1 }] };
}
let S = freshState();
function load() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.geckos) { S = Object.assign(freshState(), s); return true; } } catch (e) {} return false; }
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }

// ================= werelden
const homeScene = new T.Scene(); const shopScene = new T.Scene();
for (const sc of [homeScene, shopScene]) { sc.environment = envTex; sc.background = new T.Color(0x05070c); }
const ACT = []; // interactieve objecten: {obj, scene, info()}
function act(obj, scene, fn) { obj.traverse((o) => { o.userData.act = fn; }); ACT.push({ obj, scene }); }

const SLOTS = [ { p: V(0, 0, -1.75), r: 0 }, { p: V(-2.0, 0, -1.75), r: 0 }, { p: V(2.25, 0, -1.75), r: 0 }, { p: V(-2.62, 0, .3), r: Math.PI / 2 } ];
const terra = []; // per slot: {t, open, gecko}
let keyObj;
function buildRoom(sc, o) {
  curScene = sc;
  const fl = mesh(new T.PlaneGeometry(6, 4.4), std({ map: woodTex(o.floor, '#3a2414', [3, 3]), roughness: .55 }), null, sc, false); fl.rotation.x = -Math.PI / 2;
  const wm = std({ color: o.wall, roughness: .95, map: sandTex('#ffffff', '#cfcfcf') });
  const walls = [[V(0, 1.6, -2.2), 0, 6], [V(0, 1.6, 2.2), Math.PI, 6], [V(-3, 1.6, 0), Math.PI / 2, 4.4], [V(3, 1.6, 0), -Math.PI / 2, 4.4]];
  for (const [p, r, w] of walls) mesh(new T.PlaneGeometry(w, 3.2), wm, p, sc, false).rotation.y = r;
  const ce = mesh(new T.PlaneGeometry(6, 4.4), std({ color: o.wall, roughness: 1 }), V(0, 3.2, 0), sc, false); ce.rotation.x = Math.PI / 2;
  mesh(new T.BoxGeometry(6, .1, .02), std({ color: 0xd8d2c4 }), V(0, .05, -2.19), sc, false);
  const rug = mesh(new T.PlaneGeometry(2.4, 1.6), std({ map: ctex(256, 170, (g, w, h) => { g.fillStyle = o.rug; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 5; g.strokeRect(12, 12, w - 24, h - 24); noise(g, w, h, 5000, '#000', .12, 1); }), roughness: 1 }), V(0, .003, .2), sc, false); rug.rotation.x = -Math.PI / 2;
}
function door(sc, p, rotY, label, fn) {
  curScene = sc;
  const g = new T.Group(); g.position.copy(p); g.rotation.y = rotY; sc.add(g);
  mesh(new T.BoxGeometry(.95, 2.1, .05), std({ map: woodTex('#4a3020', '#1a0d05'), roughness: .6 }), V(0, 1.05, 0), g);
  mesh(new T.SphereGeometry(.035, 12, 8), std({ color: 0xc9a23a, metalness: 1, roughness: .3 }), V(.35, 1.0, .05), g);
  const s = mesh(new T.PlaneGeometry(.8, .22), std({ map: signTex(label, '#1a0d04', '#ffb866', 512, 140, 56), emissive: 0xffffff, emissiveMap: signTex(label, '#1a0d04', '#ffb866', 512, 140, 56), emissiveIntensity: .5 }), V(0, 2.3, .03), g, false);
  act(g, sc, fn);
}
function buildHome() {
  buildRoom(homeScene, { floor: '#6a4a30', wall: 0x5a6170, rug: '#2c3d55' });
  homeScene.add(new T.HemisphereLight(0x4a62a0, 0x0a0806, .2)); homeScene.environmentIntensity = .35;
  const moon = new T.DirectionalLight(0x6f8fd8, .45); moon.position.set(-3, 4, 2); homeScene.add(moon);
  const desk = new T.PointLight(0xffa860, 1.6, 5, 2); desk.position.set(1.3, 1.5, -1.2); homeScene.add(desk);
  const ceil = new T.PointLight(0xffc890, .55, 6, 2); ceil.position.set(0, 2.9, .6); ceil.castShadow = true; ceil.shadow.mapSize.set(1024, 1024); homeScene.add(ceil);
  // raam + schilderij
  mesh(new T.PlaneGeometry(1.1, 1.2), new T.MeshBasicMaterial({ color: 0x152544 }), V(-1.0, 1.9, -2.18), homeScene, false);
  const fr = std({ color: 0xd8d2c4 });
  for (const x of [-.55, 0, .55]) mesh(new T.BoxGeometry(.05, 1.2, .06), fr, V(-1.0 + x, 1.9, -2.16), homeScene);
  for (const y of [-.6, 0, .6]) mesh(new T.BoxGeometry(1.1, .05, .06), fr, V(-1.0, 1.9 + y, -2.16), homeScene);
  leafPlant(homeScene, V(2.6, .3, 1.6), 14, .9, '#4c8a37', '#1e4a19');
  mesh(new T.CylinderGeometry(.16, .12, .3, 20), std({ color: 0xd9d2c4, roughness: .6 }), V(2.6, .15, 1.6), homeScene); addCol(2.6, 1.6, .4, .4);
  // sleutelkastje naast terrarium 0
  cabinet(homeScene, V(1.0, 0, -1.8), .45, .75, .42, '#5f3f26'); addCol(1.0, -1.8, .5, .45);
  const kg = new T.Group(); kg.position.set(.98, .757, -1.68); kg.rotation.y = .6; homeScene.add(kg);
  const km = std({ color: 0xd8b04a, metalness: 1, roughness: .22, emissive: 0x402800, emissiveIntensity: .6 });
  const ring = mesh(new T.TorusGeometry(.022, .006, 12, 24), km, V(0, .006, 0), kg); ring.rotation.x = Math.PI / 2;
  mesh(new T.BoxGeometry(.07, .006, .012), km, V(.055, .006, 0), kg); mesh(new T.BoxGeometry(.012, .006, .02), km, V(.08, .006, .012), kg);
  const hit = mesh(new T.BoxGeometry(.2, .08, .16), new T.MeshBasicMaterial({ visible: false }), V(.03, .03, 0), kg, false);
  keyObj = kg; act(kg, homeScene, () => S.hasKey ? null : { text: 'Sleutel pakken', go: takeKey });
  mesh(new T.BoxGeometry(.12, .08, .08), std({ map: signTex('VOER', '#d9472b', '#fff', 256, 160, 60) }), V(1.08, .79, -1.88), homeScene);
  // deur naar de shop
  door(homeScene, V(2.97, 0, .9), -Math.PI / 2, 'Naar de shop', () => ({ text: 'Naar de gekko shop', go: () => travel('shop') }));
  // jeep-deur (binnenkort)
  door(homeScene, V(-1.2, 0, 2.17), Math.PI, 'Jungle', () => ({ text: 'Naar de jungle', sub: 'komt in de volgende versie', go: () => toast('De jungle komt in de volgende versie!') }));
  buildSlots();
}
function buildSlots() {
  for (let i = 0; i < SLOTS.length; i++) {
    if (terra[i]) continue;
    const owner = S.geckos.find((g) => g.slot === i); if (!owner) continue;
    curScene = homeScene;
    const { p, r } = SLOTS[i];
    const cab = cabinet(homeScene, p, 1.3, .78, .6, '#7a5232', r);
    if (r) addCol(p.x, p.z, .62, 1.32); else addCol(p.x, p.z, 1.32, .62);
    const t = terrariumMesh(homeScene, V(p.x, .78, p.z), r, { w: 1.2, h: .62, d: .56, shadow: i === 0 });
    const slot = { t, open: false, openAmt: 0, gecko: null, poopMeshes: [] };
    terra[i] = slot;
    act(t.g, homeScene, () => terraAction(i));
  }
  for (const g of S.geckos) spawnGecko(g);
}
const geckoObjs = new Map();
function spawnGecko(g) {
  if (geckoObjs.has(g.id)) return;
  const slot = terra[g.slot]; const m = geckoMesh(g.kind); m.scale.setScalar(.9);
  m.position.set(0, slot.t.floorY, .02); slot.t.g.add(m);
  const o = { data: g, m, target: V(0, 0, 0), wait: 0 };
  geckoObjs.set(g.id, o); slot.gecko = o;
  act(m, homeScene, () => geckoAction(o));
  syncPoops(g.slot);
}
function syncPoops(i) {
  const slot = terra[i]; const g = slot.gecko?.data; if (!g) return;
  while (slot.poopMeshes.length < g.poops) {
    curScene = homeScene;
    const pm = mesh(new T.SphereGeometry(.017, 8, 6), std({ color: 0x24180e, roughness: 1 }), V((rnd() - .5) * .8, .075, (rnd() - .3) * .3), slot.t.g); pm.scale.set(1.6, .7, 1);
    act(pm, homeScene, () => slot.open ? { text: 'Poep opruimen', go: () => cleanPoop(i, pm) } : { text: 'Terrarium is dicht', sub: 'open eerst de deur' });
    slot.poopMeshes.push(pm);
  }
}
function buildShop() {
  buildRoom(shopScene, { floor: '#8a6a4a', wall: 0x6a6a62, rug: '#7a3b2a' });
  curScene = shopScene;
  shopScene.add(new T.HemisphereLight(0x6070a0, 0x2a2018, .4));
  for (const x of [-1.6, 0, 1.6]) { const p = new T.PointLight(0xffb070, 2, 5, 2); p.position.set(x, 2.8, -.6); shopScene.add(p); mesh(new T.BoxGeometry(1, .04, .2), std({ color: 0xffffff, emissive: 0xfff0d8, emissiveIntensity: 2 }), V(x, 3.15, -.6), shopScene, false); }
  const kinds = ['wimper', 'kroon', 'dag', 'tokeh'];
  for (let i = 0; i < 4; i++) {
    const x = -2.1 + i * 1.4; cabinet(shopScene, V(x, 0, -1.8), 1.2, .85, .55, '#3d3d3d'); addCol(x, -1.8, 1.22, .58);
    const t = terrariumMesh(shopScene, V(x, .85, -1.8), 0, { w: 1.05, h: .5, d: .48, lampI: 1.6 });
    const gm = geckoMesh(kinds[i]); gm.scale.setScalar(.85); gm.position.set(0, .07, .04); gm.rotation.y = -.4 + i * .25; t.g.add(gm);
    const sp = SPECIES[kinds[i]];
    mesh(new T.PlaneGeometry(.5, .14), std({ map: signTex(`${sp.name} · ${sp.price}`, '#fdfbf3', '#1d2b1f', 640, 180, 58), roughness: .7 }), V(x, .7, -1.51), shopScene, false);
    act(t.g, shopScene, () => ({ text: `${sp.name} bekijken`, sub: `${sp.price} munten`, go: () => openShop('g') }));
  }
  const counter = cabinet(shopScene, V(1.9, 0, .4), 1.4, .95, .6, '#6b4a2c', -Math.PI / 2); addCol(1.9, .4, .62, 1.42);
  for (let i = 0; i < 5; i++) mesh(new T.CylinderGeometry(.05, .05, .13, 16), std({ color: [0xd9472b, 0x3f8a5a, 0xe2b13c, 0x3a6aa8, 0xd9472b][i], roughness: .4 }), V(1.85, 1.02, -.1 + i * .22), shopScene);
  act(counter, shopScene, () => ({ text: 'Shop openen', sub: 'eten en gekko\'s kopen', go: () => openShop('g') }));
  mesh(new T.PlaneGeometry(2.4, .5), std({ map: signTex('GEKKO SHOP', '#1f3b2a', '#f3e9c8', 1024, 210, 130), emissive: 0x223322 }), V(0, 2.45, -2.18), shopScene, false);
  door(shopScene, V(-.2, 0, 2.17), Math.PI, 'Naar huis', () => ({ text: 'Terug naar huis', go: () => travel('home') }));
}

// ================= speler
const player = { pos: V(.3, 1.6, .9), yaw: 0, pitch: -.15, place: 'home' };
const keys = {};
let locked = false, dragging = false, paused = true, menuOpen = false;
const handsObj = hands(); cam.add(handsObj); handsObj.visible = false;
let holding = null; // gecko obj
function travel(place) {
  if (holding) { toast('Zet je gekko eerst terug in het terrarium', true); return; }
  player.place = place;
  if (place === 'shop') { player.pos.set(-.2, 1.6, 1.4); player.yaw = 0; }
  else { player.pos.set(2.3, 1.6, .9); player.yaw = Math.PI / 2; }
  player.pitch = -.1;
  $('place').textContent = place === 'shop' ? 'Gekko shop · open tot 23:00' : 'Thuis · ' + (isNight() ? 'nacht' : 'dag');
  if (S.tut === 9 && place === 'shop') setTut(10);
}
const scene = () => (player.place === 'shop' ? shopScene : homeScene);
scene().add(cam);
function collide(p) {
  p.x = clamp(p.x, -2.75, 2.75); p.z = clamp(p.z, -1.95, 1.95);
  const r = .3;
  for (const c of COLLIDERS) {
    if (c.scene !== player.place) continue;
    const cx = clamp(p.x, c.x1, c.x2), cz = clamp(p.z, c.z1, c.z2); const dx = p.x - cx, dz = p.z - cz; const d = Math.hypot(dx, dz);
    if (d < r) { if (d > 1e-4) { p.x = cx + dx / d * r; p.z = cz + dz / d * r; } else p.z = c.z2 + r; }
  }
}

// ================= HUD
function toast(text, bad = false, big = false) {
  const d = document.createElement('div'); d.className = 'msg panel' + (bad ? ' bad' : '') + (big ? ' big' : ''); d.textContent = text;
  $('toast').appendChild(d); setTimeout(() => d.remove(), 2700);
}
const TUT = [
  'Kijk rond met je muis en loop met W A S D naar het terrarium.',
  'Pak de sleutel van het kastje naast het terrarium.',
  'Open het terrarium met de sleutel.',
  'Pak Luna op. Druk op E als het streepje in het oranje vak is.',
  'Voer Luna met F. Dan verdien je 50 munten!',
  'Zet Luna terug in het terrarium (E).',
  'Ververs het water in de waterbak.',
  'Ruim de poep op in het terrarium.',
  'Doe het terrarium weer dicht.',
  'Goed gedaan! Loop door de deur rechts naar de gekko shop.',
  'Koop eten bij de toonbank. Spaar munten voor een nieuwe gekko!',
];
function setTut(n) {
  if (S.tut !== n) { S.tut = n; save(); if (n > 0 && n < TUT.length) toast('Gelukt!'); }
  if (n === 7) { const g = S.geckos[0]; if (g && g.poops < 1) { g.poops = 1; syncPoops(g.slot); } }
  if (n >= TUT.length) { $('tut').style.display = 'none'; return; }
  $('tut').style.display = 'block';
  $('tutN').textContent = `Stap ${n + 1} van ${TUT.length}`; $('tutM').textContent = TUT[n];
  $('tutBar').innerHTML = TUT.map((_, i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('');
}
function isNight() { const h = Math.floor(S.minutes / 60) % 24; return h >= 20 || h < 7; }
function renderHUD(lookG) {
  const m = Math.floor(S.minutes) % 1440; $('time').textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  $('coins').textContent = S.coins;
  document.querySelectorAll('#bites .bite').forEach((b, i) => b.classList.toggle('on', i < S.bites)); $('bitesN').textContent = `${S.bites}/3`;
  const g = (holding && holding.data) || (lookG && lookG.data) || S.geckos[0];
  if (g) {
    const sp = SPECIES[g.kind]; const row = (l, v, txt) => `<div class="st"><span>${l}</span><div class="tr"><div class="f ${v < 35 ? 'low' : ''}" style="width:${v}%"></div></div><em>${txt ?? Math.round(v) + '%'}</em></div>`;
    $('stats').style.display = 'flex';
    $('stats').innerHTML = `<div class="n">${esc(g.name)} <span>· ${sp.name}</span></div>${row('Verzadigd', g.hunger)}${row('Water', g.water)}${row('Schoon', g.clean)}${row('Rustig', 100 - g.stress)}`;
  }
  const slot = (n, b, on = true) => `<div class="slot panel ${on ? '' : 'off'}"><div><b>${b}</b>${n}</div></div>`;
  $('inv').innerHTML = slot('Sleutel', S.hasKey ? '1' : '0', S.hasKey) + slot('Krekels', S.food.krekels, S.food.krekels > 0) + slot('Fruitpap', S.food.fruitpap, S.food.fruitpap > 0);
  $('stress').style.display = holding ? 'flex' : 'none';
  if (holding) $('sm').style.top = `${100 - holding.data.stress}%`;
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function showPrompt(info) {
  const p = $('prompt');
  if (!info) { p.style.display = 'none'; $('cross').classList.remove('hit'); return; }
  $('cross').classList.add('hit'); p.style.display = 'flex';
  const rows = [[info.go ? 'E' : '', info.text, info.sub]]; if (info.f) rows.push(['F', info.f.text, info.f.sub]);
  p.innerHTML = rows.map(([k, t, s]) => `<div class="row">${k ? `<span class="key">${k}</span>` : ''}<span class="t">${esc(t)}</span>${s ? `<span class="s">${esc(s)}</span>` : ''}</div>`).join('');
  p.style.flexDirection = rows.length > 1 ? 'column' : 'row'; p.style.alignItems = rows.length > 1 ? 'flex-start' : 'center';
}

// ================= acties
function takeKey() { S.hasKey = true; keyObj.visible = false; toast('Je hebt de sleutel!'); if (S.tut === 1) setTut(2); save(); }
function terraAction(i) {
  const slot = terra[i];
  if (holding) {
    if (holding.data.slot !== i) return { text: 'Dit is niet het terrarium van ' + holding.data.name };
    return slot.open ? { text: `${holding.data.name} terugzetten`, go: putBack, f: { text: 'Voeren' } } : null;
  }
  if (!slot.open) return S.hasKey ? { text: 'Terrarium openen', sub: 'met de sleutel', go: () => setOpen(i, true) } : { text: 'Op slot', sub: 'de sleutel ligt op het kastje' };
  const g = slot.gecko?.data;
  // kijkt naar waterbak?
  if (g && (g.water < 98 || S.tut === 6) && lookingAtWater(i)) return { text: 'Water verversen', go: () => { g.water = 100; toast('Vers water!'); if (S.tut === 6) setTut(7); save(); } };
  return { text: 'Terrarium sluiten', go: () => setOpen(i, false) };
}
function lookingAtWater(i) { const wp = new T.Vector3(); terra[i].t.water.getWorldPosition(wp); return hitPoint && hitPoint.distanceTo(wp) < .18; }
function setOpen(i, v) {
  terra[i].open = v; save();
  if (v && S.tut === 2) setTut(3);
  if (!v && S.tut === 8) setTut(9);
}
function geckoAction(o) {
  const slot = terra[o.data.slot];
  if (holding) return null;
  if (!slot.open) return { text: o.data.name, sub: 'open eerst het terrarium' };
  return { text: `${o.data.name} oppakken`, sub: SPECIES[o.data.kind].name, go: () => startTiming(o), f: { text: 'Voeren', sub: foodName(o.data) } };
}
const foodName = (g) => FOOD[SPECIES[g.kind].food].name.toLowerCase();
function feed(o) {
  const g = o.data; const f = SPECIES[g.kind].food;
  if (S.food[f] <= 0) { toast(`Je hebt geen ${FOOD[f].name.toLowerCase()} meer. Koop ze in de shop.`, true); return; }
  if (g.hunger > 80) { toast(`${g.name} heeft nog geen honger`); return; }
  S.food[f]--; g.hunger = Math.min(100, g.hunger + 50); S.coins += 50;
  toast('+50', false, true); toast(`${g.name} heeft gegeten`);
  if (S.tut === 4) setTut(5); save();
}
let timing = null;
function startTiming(o) {
  const sp = SPECIES[o.data.kind]; const z = sp.zone;
  const start = .15 + rnd() * (.7 - z);
  timing = { o, t: 0, z0: start, z1: start + z, speed: .9 + sp.diff * .25 };
  $('tz').style.left = start * 100 + '%'; $('tz').style.width = z * 100 + '%'; $('timing').style.display = 'block';
}
function resolveTiming() {
  const tm = timing; timing = null; $('timing').style.display = 'none';
  const x = pingpong(tm.t);
  const o = tm.o; const g = o.data; const sp = SPECIES[g.kind];
  if (x >= tm.z0 && x <= tm.z1) {
    g.stress = Math.min(100, g.stress + sp.pickStress);
    if (g.stress >= 100) return bite(o, `${g.name} is te vaak opgepakt`);
    holding = o; o.m.parent.remove(o.m); cam.add(o.m); o.m.position.set(0, -.17, -.42); o.m.rotation.set(0, Math.PI / 2, 0); o.m.scale.setScalar(.8);
    handsObj.visible = true; toast(`Je houdt ${g.name} vast`);
    if (S.tut === 3) setTut(4);
  } else {
    g.stress = Math.min(100, g.stress + sp.pickStress * .8);
    if (rnd() < .45 + sp.diff * .12) bite(o, 'Verkeerd opgepakt!'); else toast(`${g.name} schrikt en rent weg`, true);
  }
}
const pingpong = (t) => { const k = t % 2; return k < 1 ? k : 2 - k; };
function putBack() {
  const o = holding; if (!o) return; holding = null; handsObj.visible = false;
  cam.remove(o.m); terra[o.data.slot].t.g.add(o.m); o.m.position.set(0, terra[o.data.slot].t.floorY, .05); o.m.rotation.set(0, rnd() * 6, 0); o.m.scale.setScalar(.9);
  if (S.tut === 5) setTut(6); save();
}
function bite(o, why) {
  if (holding === o) putBack();
  S.bites++; o.data.stress = 60; save();
  $('flash').style.opacity = 1; setTimeout(() => ($('flash').style.opacity = 0), 250);
  toast(`Au! ${o.data.name} bijt je. ${why}`, true);
  if (S.bites >= 3) { $('overText').textContent = `${o.data.name} heeft je de 3e keer gebeten. ${why}`; openScreen('overScreen'); }
}
function cleanPoop(i, pm) {
  const slot = terra[i]; const g = slot.gecko.data; pm.parent.remove(pm); slot.poopMeshes = slot.poopMeshes.filter((x) => x !== pm);
  g.poops = Math.max(0, g.poops - 1); g.clean = Math.min(100, g.clean + 30); toast('Opgeruimd!'); if (S.tut === 7) setTut(8); save();
}

// ================= shop
let shopTab = 'g';
function openShop(tab) { shopTab = tab; renderShop(); openScreen('shopScreen'); }
function renderShop() {
  $('shopCoins').textContent = S.coins;
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === shopTab));
  const dots = (n) => `<span class="dots">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
  let h = '';
  if (shopTab === 'g') {
    const free = SLOTS.length - S.geckos.length;
    for (const [k, sp] of Object.entries(SPECIES)) {
      if (!sp.price) { h += `<div class="item"><div class="nm">${sp.name} ${dots(sp.diff)}</div><span class="hint">je startgekko</span><div class="ds">${sp.desc}</div></div>`; continue; }
      const can = S.coins >= sp.price && free > 0;
      h += `<div class="item"><div class="nm">${sp.name} ${dots(sp.diff)}</div><button class="${can ? 'pri' : ''}" data-buy="${k}" ${can ? '' : 'disabled'}>Kopen · ${sp.price}</button><div class="ds">${sp.desc}${free ? '' : ' · geen plek meer in je huis'}</div></div>`;
    }
  } else if (shopTab === 'f') {
    for (const [k, f] of Object.entries(FOOD)) { const can = S.coins >= f.price;
      h += `<div class="item"><div class="nm">${f.name} x${f.amount}</div><button class="${can ? 'pri' : ''}" data-food="${k}" ${can ? '' : 'disabled'}>Kopen · ${f.price}</button><div class="ds">${f.desc} · je hebt er ${S.food[k]}</div></div>`; }
  } else {
    if (S.geckos.length < 2) h = '<p class="hint">Je kunt je enige gekko niet verkopen. In de volgende versie kun je fokken en baby\'s verkopen.</p>';
    else for (const g of S.geckos) { const sp = SPECIES[g.kind];
      h += `<div class="item"><div class="nm">${esc(g.name)} <span class="hint">${sp.name}</span></div><button data-sell="${g.id}">Verkopen · ${sp.sell}</button><div class="ds">Je krijgt ${sp.sell} munten</div></div>`; }
  }
  $('shopList').innerHTML = h;
}
$('shopList').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.buy) { const sp = SPECIES[b.dataset.buy]; const used = new Set(S.geckos.map((g) => g.slot)); const slot = [0, 1, 2, 3].find((i) => !used.has(i));
    if (slot == null || S.coins < sp.price) return; S.coins -= sp.price;
    const g = { id: Date.now(), kind: b.dataset.buy, name: NAMES.find((n) => !S.geckos.some((x) => x.name === n)) || 'Gekko', hunger: 70, water: 80, clean: 100, stress: 20, slot, poops: 0 };
    S.geckos.push(g); buildSlots(); toast(`${g.name} de ${sp.name.toLowerCase()} staat thuis in een nieuw terrarium!`); }
  if (b.dataset.food) { const f = FOOD[b.dataset.food]; if (S.coins < f.price) return; S.coins -= f.price; S.food[b.dataset.food] += f.amount; toast(`+${f.amount} ${f.name.toLowerCase()}`); }
  if (b.dataset.sell) { const g = S.geckos.find((x) => String(x.id) === b.dataset.sell); if (!g || S.geckos.length < 2) return;
    S.coins += SPECIES[g.kind].sell; removeGecko(g); toast(`${g.name} is verkocht`); }
  save(); renderShop();
});
function removeGecko(g) {
  S.geckos = S.geckos.filter((x) => x !== g); const o = geckoObjs.get(g.id); geckoObjs.delete(g.id);
  const slot = terra[g.slot]; if (slot) { homeScene.remove(slot.t.g); slot.poopMeshes = []; terra[g.slot] = null; }
  // kastje laten we staan als lege plek
}
document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => { shopTab = b.dataset.tab; renderShop(); }));
$('shopClose').onclick = () => closeScreens();

// ================= schermen en input
function openScreen(id) { menuOpen = true; document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('show', s.id === id)); if (document.pointerLockElement) document.exitPointerLock(); }
function closeScreens() { menuOpen = false; paused = false; document.querySelectorAll('.screen').forEach((s) => s.classList.remove('show')); lockPointer(); }
function lockPointer() { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
$('playBtn').onclick = () => { closeScreens(); };
$('newBtn').onclick = () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} location.reload(); };
$('againBtn').onclick = () => { S.bites = 0; save(); closeScreens(); };
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; if (!locked && !menuOpen) { paused = true; openScreen('startScreen'); $('playBtn').textContent = 'Verder spelen'; } });
canvas.addEventListener('mousedown', () => { if (!locked && !menuOpen) { dragging = true; lockPointer(); } });
addEventListener('mouseup', () => (dragging = false));
addEventListener('mousemove', (e) => { if (paused || menuOpen) return; if (!locked && !dragging) return;
  player.yaw -= e.movementX * .0022; player.pitch = clamp(player.pitch - e.movementY * .0022, -1.4, 1.4); });
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Escape' && !menuOpen && !paused && !locked) { paused = true; openScreen('startScreen'); $('playBtn').textContent = 'Verder spelen'; return; }
  if (paused || menuOpen) return;
  if (e.code === 'KeyE') { if (timing) resolveTiming(); else if (curInfo?.go) curInfo.go(); }
  if (e.code === 'KeyF') { if (holding) feed(holding); else if (curInfo?.f && lookGecko) feed(lookGecko); }
});
addEventListener('keyup', (e) => (keys[e.code] = false));
addEventListener('resize', resize);
function resize() { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }

// ================= lus
const ray = new T.Raycaster(); ray.far = 2.3;
let curInfo = null, hitPoint = null, lookGecko = null;
const clock = new T.Clock(); let saveT = 0, hudT = 0;
function update(dt) {
  // bewegen
  const sp = (keys.ShiftLeft ? 3.2 : 2.0) * dt; const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); const s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
  player.pos.x += (fx * f - fz * s) * sp; player.pos.z += (fz * f + fx * s) * sp;
  colliders(); cam.position.copy(player.pos); cam.position.y = 1.6 + ((f || s) ? Math.sin(performance.now() / 140) * .012 : 0);
  cam.rotation.set(player.pitch, player.yaw, 0);
  if (S.tut === 0 && player.place === 'home' && player.pos.z < -.4) setTut(1);
  // tijd en verzorging
  S.minutes += dt * 2; // 1 echte seconde = 2 game-minuten
  for (const g of S.geckos) { const sp2 = SPECIES[g.kind]; const k = sp2.decay * dt;
    g.hunger = Math.max(0, g.hunger - k * .6); g.water = Math.max(0, g.water - k * .45);
    g.stress = Math.max(0, g.stress + (holding?.data === g ? 3 * sp2.diff * .5 : -4) * dt);
    if (rnd() < dt * .006 * sp2.decay && g.poops < 4) { g.poops++; g.clean = Math.max(0, g.clean - 20); syncPoops(g.slot); }
    if (holding?.data === g && g.stress >= 100) bite(holding, `${g.name} wil niet meer vastgehouden worden`);
  }
  // deuren open/dicht + gekko's lopen
  for (const slot of terra) { if (!slot) continue;
    slot.openAmt += ((slot.open ? 1 : 0) - slot.openAmt) * Math.min(1, dt * 6); slot.t.hinge.rotation.y = -slot.openAmt * 1.6;
    const o = slot.gecko; if (!o || holding === o || !o.m.parent || o.m.parent === cam) continue;
    const w = slot.t.w / 2 - .18;
    if ((o.wait -= dt) <= 0) { o.target.set((rnd() * 2 - 1) * w, 0, (rnd() - .5) * .25); o.wait = 3 + rnd() * 5; }
    const d = o.target.clone().sub(o.m.position); d.y = 0; const L = d.length();
    if (L > .02) { const a = Math.atan2(-d.z, d.x); let da = a - o.m.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); o.m.rotation.y += da * Math.min(1, dt * 3);
      if (Math.abs(da) < .6) o.m.position.addScaledVector(d.normalize(), Math.min(L, dt * .08 * (1 + SPECIES[o.data.kind].diff * .15))); }
    o.m.position.y = slot.t.floorY + Math.sin(performance.now() / 600 + o.data.id) * .001;
  }
  // timing-balk
  if (timing) { timing.t += dt * timing.speed; $('tm').style.left = pingpong(timing.t) * 100 + '%'; }
  // wat zie je?
  ray.setFromCamera({ x: 0, y: 0 }, cam);
  const objs = ACT.filter((a) => a.scene === scene() && a.obj.visible && a.obj.parent).map((a) => a.obj);
  const hits = ray.intersectObjects(objs, true).filter((h) => h.object.visible !== false && !(holding && isChildOf(h.object, holding.m)));
  curInfo = null; hitPoint = null; lookGecko = null;
  for (const h of hits) { const fn = h.object.userData.act; if (!fn) continue; hitPoint = h.point; const info = fn(); if (info) { curInfo = info; lookGecko = [...geckoObjs.values()].find((o) => isChildOf(h.object, o.m)) || null; break; } }
  if (!curInfo && holding) curInfo = { text: `${holding.data.name} vasthouden`, sub: 'kijk naar het terrarium om terug te zetten', f: { text: 'Voeren', sub: foodName(holding.data) } };
  showPrompt(timing ? null : curInfo);
  if ((hudT -= dt) <= 0) { hudT = .2; renderHUD(lookGecko); }
  if ((saveT -= dt) <= 0) { saveT = 5; save(); }
}
function colliders() { if (player.place === 'home') collide(player.pos); else collide(player.pos); }
const isChildOf = (o, p) => { while (o) { if (o === p) return true; o = o.parent; } return false; };
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), .05);
  const sc = scene(); if (cam.parent !== sc) sc.add(cam);
  if (!paused && !menuOpen) update(dt);
  R.render(sc, cam);
}

// shop-colliders horen bij de shop, huis-colliders bij het huis
const had = load();
buildHome();
buildShop();
if (S.hasKey) keyObj.visible = false;
for (const t of terra) if (t) t.open = false;
resize(); setTut(S.tut); renderHUD();
cam.position.copy(player.pos); cam.rotation.set(player.pitch, player.yaw, 0);
$('saveNote').textContent = had ? 'Je opgeslagen spel staat klaar.' : 'Je spel wordt in deze browser bewaard.';
$('loading').remove();
loop();
