import * as THREE from 'three';

const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(() => r()));

// ---------- layout (compact city: character is ~1.8 m, blocks 44 m) ----------
const BLOCKS_X = 4, BLOCKS_Z = 4, BLOCK = 44, ROAD = 12, SIDEWALK = 2.5;
const PITCH = BLOCK + ROAD;
const TOTAL_X = BLOCKS_X * PITCH + ROAD, TOTAL_Z = BLOCKS_Z * PITCH + ROAD;
const X0 = -TOTAL_X / 2 + ROAD / 2, Z0 = -TOTAL_Z / 2 + ROAD / 2;
const NS = ['Bagel City Ave', 'Bagel Mer City St', 'Golden Bagel Blvd', 'Sesame Way', 'Cream Cheese Lane'];
const EW = ['Bagel Mer City Blvd', 'Bagel City Road', 'Lox Street', 'Poppy Seed Ave', "Baker's Row"];
const GOLD = 0xd4af37;

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rand = rng(1337);

// ---------- loading screen ----------
const TIPS = ['טיפ: לחץ E ליד חנות הבייגל כדי לקנות ולהחזיר חיים', 'Tip: collect the gold coins in the park', 'טיפ: Shift לספרינט, Ctrl להליכה', 'Tip: every street in BAGEL CITY has its own name'];
let tipI = 0; const tipTimer = setInterval(() => { $('ltip').textContent = TIPS[tipI++ % TIPS.length]; }, 1800); $('ltip').textContent = TIPS[0];
const loadStart = performance.now();
function progress(p) { const v = Math.round(Math.min(1, p) * 100); $('lfill').style.width = v + '%'; $('lpct').textContent = v + '%'; }
progress(0.03);

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x9bb7d4, 70, 330);
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 800);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

const sun = new THREE.DirectionalLight(0xffffff, 1.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 450 });
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x333333, 0.6);
scene.add(hemi);

// ---------- materials ----------
function windowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = rand() > 0.35 ? '#ffe9a8' : '#202833'; g.fillRect(x * 32 + 6, y * 32 + 6, 20, 20); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const winTex = windowTexture();
const M = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
const mats = {
  asphalt: M(0x1f1f21), sidewalk: M(0x8c8c90), grass: M(0x2f7a2c), line: M(0xf2f2e6),
  trunk: M(0x4d3319), foliage: M(0x1f6124), gold: M(GOLD, { metalness: .6, roughness: .35 }),
  glass: M(0x5a8cb3, { metalness: .5, roughness: .1 }), black: M(0x121214),
};
const buildingColors = [0x6b707a, 0xada085, 0x80453a, 0x4d668c, 0x2a2a30];
const nightMats = [];

function box(w, h, d, mat, x, y, z, parent = scene, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- state / HUD ----------
const state = { cash: 2500, health: 100 };
function refreshHud() { $('cash').textContent = '$' + state.cash.toLocaleString('en-US'); $('healthbar').style.width = state.health + '%'; $('healthtxt').textContent = `HP ${state.health} / 100`; }
function addCash(n) { state.cash += n; refreshHud(); }
function spend(n) { if (n < 0 || state.cash < n) return false; state.cash -= n; refreshHud(); return true; }
function heal(n) { state.health = Math.min(100, state.health + n); refreshHud(); }
function note(t) { const d = document.createElement('div'); d.textContent = t; $('notes').appendChild(d); setTimeout(() => d.remove(), 3000); }

// ---------- character (humanoid, ~1.85 m) ----------
const SKINS = ['#f6d3b3', '#e8b98d', '#c68642', '#a0673c', '#7a4a2b', '#4a2c1a'];
const HAIRC = ['#1a1208', '#4a2c15', '#a0642a', '#e0b040', '#b02a2a', '#d9d9d9', '#2a4fd0'];
const SHIRTS = ['#ffffff', '#111111', '#d4af37', '#c0392b', '#2c6bd1', '#2e9e5a', '#8e44ad', '#f08a24'];
const PANTS = ['#1b2a4a', '#111111', '#4a4a50', '#7a5a3a', '#d9d0b8', '#c0392b'];
const SHOES = ['#ffffff', '#111111', '#d4af37', '#c0392b'];
const HAIRS = [['short', 'קצר'], ['long', 'ארוך'], ['afro', 'אפרו'], ['cap', 'כובע'], ['bald', 'קירח']];
const ACCS = [['none', 'ללא'], ['shades', 'משקפי שמש'], ['chain', 'שרשרת זהב']];
const DEFAULT_CFG = { name: 'Player', gender: 'm', skin: SKINS[1], hair: 'short', hairColor: HAIRC[0], shirt: SHIRTS[2], pants: PANTS[0], shoes: SHOES[1], acc: 'none' };
let cfg = { ...DEFAULT_CFG };
try { const s = localStorage.getItem('bagelCityChar'); if (s) cfg = { ...DEFAULT_CFG, ...JSON.parse(s) }; } catch (e) {}
function saveCfg() { try { localStorage.setItem('bagelCityChar', JSON.stringify(cfg)); } catch (e) {} }

function buildCharacter(c) {
  const g = new THREE.Group();
  const mk = (geo, col, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 })); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  const female = c.gender === 'f', tw = female ? 0.38 : 0.46, td = 0.25;
  const legs = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(s * 0.11, 0.86, 0); g.add(p);
    mk(new THREE.BoxGeometry(0.17, 0.76, 0.2), c.pants, 0, -0.38, 0, p);
    mk(new THREE.BoxGeometry(0.19, 0.1, 0.3), c.shoes, 0, -0.81, 0.05, p);
    return p;
  });
  mk(new THREE.BoxGeometry(tw, 0.16, td), c.pants, 0, 0.88, 0);
  mk(new THREE.BoxGeometry(tw, 0.6, td), c.shirt, 0, 1.2, 0);
  const arms = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(s * (tw / 2 + 0.07), 1.45, 0); g.add(p);
    mk(new THREE.BoxGeometry(0.13, 0.34, 0.15), c.shirt, 0, -0.15, 0, p);
    mk(new THREE.BoxGeometry(0.11, 0.28, 0.13), c.skin, 0, -0.46, 0, p);
    return p;
  });
  mk(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 10), c.skin, 0, 1.53, 0);
  mk(new THREE.SphereGeometry(0.17, 20, 16), c.skin, 0, 1.68, 0);
  for (const s of [-1, 1]) mk(new THREE.SphereGeometry(0.025, 8, 6), '#101010', s * 0.06, 1.66, 0.155);
  if (female) mk(new THREE.BoxGeometry(0.05, 0.012, 0.01), '#a03030', 0, 1.6, 0.165);

  const cap = (r, th) => new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI * th);
  if (c.hair === 'short' || c.hair === 'long') {
    const h = mk(cap(0.18, 0.47), c.hairColor, 0, 1.68, -0.005);
    if (c.hair === 'long') mk(new THREE.BoxGeometry(0.34, female ? 0.46 : 0.3, 0.07), c.hairColor, 0, 1.56, -0.14);
  } else if (c.hair === 'afro') {
    const a = mk(new THREE.SphereGeometry(0.25, 16, 12), c.hairColor, 0, 1.8, -0.06); a.scale.y = 0.9;
  } else if (c.hair === 'cap') {
    mk(cap(0.19, 0.46), c.hairColor, 0, 1.68, 0);
    mk(new THREE.BoxGeometry(0.22, 0.02, 0.16), c.hairColor, 0, 1.755, 0.2);
  }
  if (c.acc === 'shades') mk(new THREE.BoxGeometry(0.3, 0.05, 0.04), '#050505', 0, 1.67, 0.165);
  if (c.acc === 'chain') { const t = mk(new THREE.TorusGeometry(0.15, 0.014, 8, 20), GOLD, 0, 1.46, 0.05); t.rotation.x = Math.PI / 2.3; t.material.metalness = .8; }
  return { group: g, legs, arms };
}

function nameTag(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(0, 8, 256, 48);
  g.fillStyle = '#d4af37'; g.fillRect(0, 54, 256, 2);
  g.font = 'bold 28px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(text, 128, 31, 240);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(1.3, 0.325, 1); s.renderOrder = 10; return s;
}

// ---------- player ----------
const player = new THREE.Group(); scene.add(player);
let rig = null, tag = null;
function applyCharacter() {
  if (rig) player.remove(rig.group); if (tag) player.remove(tag);
  rig = buildCharacter(cfg); player.add(rig.group);
  tag = nameTag(cfg.name || 'Player'); tag.position.y = 2.2; player.add(tag);
}
const RADIUS = 0.35, vel = new THREE.Vector3();
let yaw = 0, pitch = 0.2, faceYaw = 0, onGround = true, walkPhase = 0;

// ---------- world ----------
const colliders = [], solidMeshes = [], interactables = [], blocks = [];
let spawn = new THREE.Vector3();

function addCollider(m, w, h, d) {
  const p = m.position;
  colliders.push({ minX: p.x - w / 2, maxX: p.x + w / 2, minZ: p.z - d / 2, maxZ: p.z + d / 2, top: p.y + h / 2 });
  solidMeshes.push(m);
}
const signCache = {};
function signTexture(text) {
  if (signCache[text]) return signCache[text];
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const g = c.getContext('2d'); g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, 512, 96);
  g.strokeStyle = '#d4af37'; g.lineWidth = 6; g.strokeRect(4, 4, 504, 88);
  g.fillStyle = '#d4af37'; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text.toUpperCase(), 256, 50, 480);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (signCache[text] = t);
}
function addSign(cx, cz, dx, dz, text) {
  const bx = cx + dx * (BLOCK / 2 - 0.7), bz = cz + dz * (BLOCK / 2 - 0.7);
  box(0.1, 2.8, 0.1, mats.black, bx, 1.5, bz);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshBasicMaterial({ map: signTexture(text) }));
  plate.position.set(bx + dx * 0.08, 2.9, bz + dz * 0.08);
  plate.lookAt(plate.position.x + dx, 2.9, plate.position.z + dz);
  scene.add(plate);
}

async function buildWorld() {
  const total = BLOCKS_X * BLOCKS_Z + 2; let done = 0;
  const tick = async () => { done++; progress(0.05 + 0.9 * done / total); await frame(); };

  box(TOTAL_X + 60, 0.2, TOTAL_Z + 60, mats.asphalt, 0, -0.1, 0, scene, false);
  const dashes = [];
  for (let i = 0; i <= BLOCKS_X; i++) for (let z = -TOTAL_Z / 2 + 3; z < TOTAL_Z / 2 - 2; z += 7) dashes.push([X0 + i * PITCH, z, 0.2, 3]);
  for (let j = 0; j <= BLOCKS_Z; j++) for (let x = -TOTAL_X / 2 + 3; x < TOTAL_X / 2 - 2; x += 7) dashes.push([x, Z0 + j * PITCH, 3, 0.2]);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.04, 1), mats.line, dashes.length);
  const o = new THREE.Object3D();
  dashes.forEach(([x, z, w, l], i) => { o.position.set(x, 0.02, z); o.scale.set(w, 1, l); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  scene.add(im);
  await tick();

  const parkIndex = (BLOCKS_Z >> 1) * BLOCKS_X + (BLOCKS_X >> 1), shopIndex = parkIndex - 1;
  for (let iz = 0; iz < BLOCKS_Z; iz++) for (let ix = 0; ix < BLOCKS_X; ix++) {
    const index = iz * BLOCKS_X + ix;
    const cx = -TOTAL_X / 2 + ROAD + BLOCK / 2 + ix * PITCH, cz = -TOTAL_Z / 2 + ROAD + BLOCK / 2 + iz * PITCH;
    box(BLOCK, 0.2, BLOCK, mats.sidewalk, cx, 0.1, cz, scene, false);
    blocks.push({ h: index === parkIndex ? 0.3 : 0.2 });
    addSign(cx, cz, -1, 0, NS[ix]); addSign(cx, cz, 1, 0, NS[ix + 1]);
    addSign(cx, cz, 0, -1, EW[iz]); addSign(cx, cz, 0, 1, EW[iz + 1]);

    if (index === parkIndex) {
      box(BLOCK - 2, 0.1, BLOCK - 2, mats.grass, cx, 0.25, cz, scene, false);
      spawn.set(cx, 0.4, cz - BLOCK / 2 + 5);
      for (let i = 0; i < 14; i++) {
        const x = cx + (rand() - .5) * (BLOCK - 8), z = cz + (rand() - .5) * (BLOCK - 8);
        if (Math.abs(x - cx) < 4 && z < cz - BLOCK / 2 + 11) continue;
        const t = box(0.4, 3, 0.4, mats.trunk, x, 1.6, z); addCollider(t, 0.6, 3.2, 0.6);
        const crown = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), mats.foliage);
        crown.scale.setScalar(1.3 + rand() * .6); crown.position.set(x, 4, z); crown.castShadow = true; scene.add(crown);
      }
      for (let i = 0; i < 6; i++) {
        const x = cx + (rand() - .5) * (BLOCK - 12), z = cz + (rand() - .5) * (BLOCK - 12);
        const amount = 25 + 25 * Math.floor(rand() * 3);
        const geo = new THREE.CylinderGeometry(0.35, 0.35, 0.08, 20); geo.rotateX(Math.PI / 2);
        const mesh = new THREE.Mesh(geo, mats.gold); mesh.position.set(x, 1.1, z); mesh.castShadow = true; scene.add(mesh);
        const it = { pos: mesh.position, radius: 2.2, ready: 0,
          prompt: () => performance.now() > it.ready ? `[E] Pick up $${amount}` : '',
          use: () => { if (performance.now() < it.ready) return; addCash(amount); note(`+$${amount}`); it.ready = performance.now() + 120000; mesh.visible = false; },
          update: dt => { mesh.rotation.y += 1.8 * dt; if (!mesh.visible && performance.now() > it.ready) mesh.visible = true; } };
        interactables.push(it);
      }
    } else if (index === shopIndex) {
      const body = box(20, 6, 13, mats.gold, cx, 3.2, cz); addCollider(body, 20, 6, 13);
      box(16, 3, 0.2, mats.glass, cx, 1.9, cz - 6.55, scene, false);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.9), new THREE.MeshBasicMaterial({ map: signTexture('Bagel Shop') }));
      sg.position.set(cx, 5.2, cz - 6.6); sg.rotation.y = Math.PI; scene.add(sg);
      const counter = box(4.5, 1, 1.2, mats.black, cx, 0.7, cz - 8.5); addCollider(counter, 4.5, 1, 1.2);
      interactables.push({ pos: new THREE.Vector3(cx, 1, cz - 8.5), radius: 3.6, prompt: () => '[E] Buy bagel - $5',
        use: () => { if (state.health >= 100) return note("You're not hungry."); if (!spend(5)) return note('Not enough cash.'); heal(15); note('Bagel eaten: +15 HP, -$5'); } });
    } else {
      const lot = (BLOCK - SIDEWALK * 2) / 2;
      const gx = ix - (BLOCKS_X - 1) / 2, gz = iz - (BLOCKS_Z - 1) / 2;
      const centrality = 1 - Math.min(1, Math.hypot(gx, gz) / 2.5);
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
        const margin = 1 + rand() * 1.5, w = lot - margin * 2;
        const h = 7 + rand() * 10 + centrality * (8 + rand() * 26);
        const t = winTex.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(w / 3.5)), Math.max(1, Math.round(h / 3.5)));
        const side = new THREE.MeshStandardMaterial({ color: buildingColors[Math.floor(rand() * 5)], map: t, emissiveMap: t, emissive: 0xffd98a, emissiveIntensity: 0, roughness: .7 });
        nightMats.push(side);
        const top = M(0x333338);
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), [side, side, top, top, side, side]);
        m.position.set(cx + (a - .5) * lot, 0.2 + h / 2, cz + (b - .5) * lot);
        m.castShadow = m.receiveShadow = true; scene.add(m); addCollider(m, w, h, w);
      }
    }
    await tick();
  }
  await tick();
}

function blockHeightAt(x, z) {
  const ix = Math.floor((x + TOTAL_X / 2 - ROAD) / PITCH), iz = Math.floor((z + TOTAL_Z / 2 - ROAD) / PITCH);
  if (ix < 0 || iz < 0 || ix >= BLOCKS_X || iz >= BLOCKS_Z) return 0;
  const lx = x + TOTAL_X / 2 - ROAD - ix * PITCH, lz = z + TOTAL_Z / 2 - ROAD - iz * PITCH;
  if (lx < 0 || lx > BLOCK || lz < 0 || lz > BLOCK) return 0;
  return blocks[iz * BLOCKS_X + ix].h;
}
function streetAt(x, z) {
  const i = Math.min(BLOCKS_X, Math.max(0, Math.round((x - X0) / PITCH))), j = Math.min(BLOCKS_Z, Math.max(0, Math.round((z - Z0) / PITCH)));
  const dx = Math.abs(x - (X0 + i * PITCH)), dz = Math.abs(z - (Z0 + j * PITCH)), reach = ROAD / 2 + SIDEWALK + 1.5;
  if (dx > reach && dz > reach) return '';
  return dx <= dz ? NS[i] : EW[j];
}

// ---------- input ----------
const keys = {}; let jumpQueued = false, interactQueued = false, locked = false, started = false, creatorOpen = false;
const touch = { move: { x: 0, y: 0 }, sprint: false, active: false };
addEventListener('keydown', e => { if (creatorOpen) return; if (e.repeat) return; keys[e.code] = true; if (e.code === 'Space') jumpQueued = true; if (e.code === 'KeyE') interactQueued = true; });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('mousemove', e => { if (locked) { yaw -= e.movementX * 0.0025; pitch = Math.min(1.1, Math.max(-0.25, pitch + e.movementY * 0.0025)); } });
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === renderer.domElement;
  if (locked) $('start').style.display = 'none';
  else if (started && !creatorOpen && !touch.active) $('start').style.display = 'flex';
});
const lock = () => { if (!touch.active) renderer.domElement.requestPointerLock(); };
$('resume').addEventListener('click', () => { $('start').style.display = 'none'; lock(); });
renderer.domElement.addEventListener('click', () => { if (started && !locked && !creatorOpen) lock(); });

if (matchMedia('(pointer: coarse)').matches) {
  touch.active = true; document.body.classList.add('touch'); locked = true;
  const stick = $('stick'), knob = $('knob'); let sid = null, lid = null, lx = 0, ly = 0;
  addEventListener('touchstart', e => { if (creatorOpen) return; for (const t of e.changedTouches) {
    const r = stick.getBoundingClientRect();
    if (sid === null && t.clientX > r.left - 30 && t.clientX < r.right + 30 && t.clientY > r.top - 30 && t.clientY < r.bottom + 30) sid = t.identifier;
    else if (lid === null && String(t.target.className).indexOf('btn') < 0 && t.clientX > innerWidth * 0.4) { lid = t.identifier; lx = t.clientX; ly = t.clientY; }
  } }, { passive: true });
  addEventListener('touchmove', e => { for (const t of e.changedTouches) {
    if (t.identifier === sid) { const r = stick.getBoundingClientRect(); let dx = t.clientX - (r.left + 65), dy = t.clientY - (r.top + 65); const m = Math.hypot(dx, dy), k = Math.min(1, m / 55); if (m > 0) { dx = dx / m * k; dy = dy / m * k; } touch.move.x = dx; touch.move.y = -dy; knob.style.transform = `translate(${dx * 40}px,${dy * 40}px)`; }
    else if (t.identifier === lid) { yaw -= (t.clientX - lx) * 0.006; pitch = Math.min(1.1, Math.max(-0.25, pitch + (t.clientY - ly) * 0.006)); lx = t.clientX; ly = t.clientY; }
  } }, { passive: true });
  addEventListener('touchend', e => { for (const t of e.changedTouches) { if (t.identifier === sid) { sid = null; touch.move.x = touch.move.y = 0; knob.style.transform = ''; } if (t.identifier === lid) lid = null; } }, { passive: true });
  $('bJump').addEventListener('touchstart', () => { jumpQueued = true; }, { passive: true });
  $('bAct').addEventListener('touchstart', () => { interactQueued = true; }, { passive: true });
  $('bSprint').addEventListener('touchstart', () => { touch.sprint = !touch.sprint; $('bSprint').style.background = touch.sprint ? 'rgba(212,175,55,.6)' : ''; }, { passive: true });
}

// ---------- day / night ----------
let timeOfDay = 10;
const dayCol = new THREE.Color(0x9bb7d4), nightCol = new THREE.Color(0x05070d), duskCol = new THREE.Color(0xe8955a);
function updateSky(dt) {
  timeOfDay = (timeOfDay + dt * 24 / (24 * 60)) % 24;
  const ang = (timeOfDay / 24) * Math.PI * 2 - Math.PI / 2, h = Math.max(0, Math.sin(ang));
  const c = player.position;
  sun.position.set(c.x + Math.cos(ang) * 150, Math.sin(ang) * 200 + 5, c.z + 60); sun.target.position.copy(c);
  sun.intensity = 1.3 * Math.min(1, h * 2); sun.color.copy(duskCol).lerp(new THREE.Color(0xffffff), Math.min(1, h * 2.5));
  hemi.intensity = 0.08 + 0.55 * h;
  const sky = nightCol.clone().lerp(dayCol, h); if (h > 0 && h < 0.25) sky.lerp(duskCol, 0.35 * (1 - h / 0.25));
  scene.background = sky; scene.fog.color.copy(sky);
  const night = 1 - Math.min(1, h * 3); nightMats.forEach(m => m.emissiveIntensity = night * 0.9);
  const hh = Math.floor(timeOfDay), mm = Math.floor((timeOfDay % 1) * 60);
  $('clock').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

// ---------- gameplay step ----------
const ray = new THREE.Raycaster(); const clock = new THREE.Clock();
let lastStreet = '';
function step(dt) {
  const active = locked;
  let ix = 0, iz = 0;
  if (active) {
    ix = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + touch.move.x; iz = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + touch.move.y;
    const m = Math.hypot(ix, iz); if (m > 1) { ix /= m; iz /= m; }
  }
  const sprint = keys.ShiftLeft || keys.ShiftRight || touch.sprint, walk = keys.ControlLeft || keys.AltLeft;
  const speed = walk ? 2.2 : sprint ? 8 : 5;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const dx = (rx * ix + fx * iz), dz = (rz * ix + fz * iz);
  const moving = !!(ix || iz);
  if (moving) { const t = Math.atan2(dx, dz); let d = t - faceYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); faceYaw += d * Math.min(1, dt * 14); player.rotation.y = faceYaw; }

  const p = player.position;
  p.x += dx * speed * dt; p.z += dz * speed * dt;
  const ground = blockHeightAt(p.x, p.z);
  if (onGround && jumpQueued && active) { vel.y = Math.sqrt(2 * 22 * 1.1); onGround = false; }
  vel.y -= 22 * dt; p.y += vel.y * dt;
  if (p.y <= ground) { p.y = ground; vel.y = 0; onGround = true; } else if (p.y > ground + 0.35) onGround = false;
  jumpQueued = false;
  for (const c of colliders) {
    if (p.y >= c.top - 0.1) { if (p.x > c.minX - RADIUS && p.x < c.maxX + RADIUS && p.z > c.minZ - RADIUS && p.z < c.maxZ + RADIUS && p.y <= c.top + 0.05) { p.y = c.top; vel.y = 0; onGround = true; } continue; }
    const nx = Math.max(c.minX, Math.min(p.x, c.maxX)), nz = Math.max(c.minZ, Math.min(p.z, c.maxZ));
    const ox = p.x - nx, oz = p.z - nz, d2 = ox * ox + oz * oz;
    if (d2 < RADIUS * RADIUS) {
      if (d2 > 1e-6) { const d = Math.sqrt(d2), k = (RADIUS - d) / d; p.x += ox * k; p.z += oz * k; }
      else { const l = p.x - c.minX, r = c.maxX - p.x, t = p.z - c.minZ, b = c.maxZ - p.z, m = Math.min(l, r, t, b); if (m === l) p.x = c.minX - RADIUS; else if (m === r) p.x = c.maxX + RADIUS; else if (m === t) p.z = c.minZ - RADIUS; else p.z = c.maxZ + RADIUS; }
    }
  }
  const lim = TOTAL_X / 2 + 20; p.x = Math.max(-lim, Math.min(lim, p.x)); p.z = Math.max(-lim, Math.min(lim, p.z));

  // walk animation
  if (rig) {
    const sp = moving ? speed : 0;
    walkPhase += sp * dt * 1.9;
    const swing = Math.sin(walkPhase) * 0.75 * Math.min(1, sp / 5) * (onGround ? 1 : 0.2);
    rig.legs[0].rotation.x = swing; rig.legs[1].rotation.x = -swing;
    rig.arms[0].rotation.x = -swing; rig.arms[1].rotation.x = swing;
    rig.group.position.y = onGround && moving ? Math.abs(Math.sin(walkPhase)) * 0.03 : 0;
  }

  let best = null, bd = 1e9;
  for (const it of interactables) { it.update?.(dt); const d = Math.hypot(it.pos.x - p.x, it.pos.z - p.z); if (d < it.radius && d < bd && it.prompt()) { best = it; bd = d; } }
  const pr = $('prompt');
  if (best) { pr.style.display = 'block'; pr.textContent = (touch.active ? best.prompt().replace('[E] ', '') : best.prompt()); if (interactQueued && active) best.use(); } else pr.style.display = 'none';
  interactQueued = false;

  const street = streetAt(p.x, p.z);
  if (street !== lastStreet) { lastStreet = street; const s = $('street'); if (street) s.textContent = street; s.style.opacity = street ? 1 : 0; }

  const pivot = new THREE.Vector3(p.x, p.y + 1.5, p.z);
  const back = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  let dist = 4.4; ray.set(pivot, back); ray.far = dist;
  const hit = ray.intersectObjects(solidMeshes, false)[0]; if (hit) dist = Math.max(0.7, hit.distance - 0.3);
  camera.position.copy(pivot).addScaledVector(back, dist); camera.lookAt(pivot);
}

// ---------- character creator ----------
const prev = $('preview');
const prevRenderer = new THREE.WebGLRenderer({ canvas: prev, antialias: true, alpha: true });
prevRenderer.setSize(300, 420, false); prevRenderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const prevScene = new THREE.Scene(), prevCam = new THREE.PerspectiveCamera(32, 300 / 420, 0.1, 50);
prevCam.position.set(0, 1.05, 4.6); prevCam.lookAt(0, 0.98, 0);
prevScene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.1));
const pl = new THREE.DirectionalLight(0xffffff, 1.4); pl.position.set(2, 3, 4); prevScene.add(pl);
const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.75, 0.05, 32), mats.gold); pedestal.position.y = -0.03; prevScene.add(pedestal);
let prevRig = null, prevYaw = 0.5, dragging = false;
function refreshPreview() { if (prevRig) prevScene.remove(prevRig.group); prevRig = buildCharacter(cfg); prevScene.add(prevRig.group); }
prev.addEventListener('pointerdown', e => { dragging = true; prev.setPointerCapture(e.pointerId); });
prev.addEventListener('pointerup', () => { dragging = false; });
prev.addEventListener('pointermove', e => { if (dragging) prevYaw += e.movementX * 0.012; });

function buildCreatorUI() {
  const rows = $('crows'); rows.innerHTML = '';
  const row = (label, build) => { const r = document.createElement('div'); r.className = 'crow'; r.innerHTML = `<label>${label}</label>`; const o = document.createElement('div'); o.className = 'opts'; r.appendChild(o); rows.appendChild(r); build(o); };
  const chips = (key, list) => o => list.forEach(([v, l]) => { const b = document.createElement('div'); b.className = 'chip' + (cfg[key] === v ? ' on' : ''); b.textContent = l; b.onclick = () => { cfg[key] = v; refreshPreview(); [...o.children].forEach(x => x.classList.remove('on')); b.classList.add('on'); }; o.appendChild(b); });
  const swatches = (key, list) => o => list.forEach(v => { const b = document.createElement('div'); b.className = 'sw' + (cfg[key] === v ? ' on' : ''); b.style.background = v; b.onclick = () => { cfg[key] = v; refreshPreview(); [...o.children].forEach(x => x.classList.remove('on')); b.classList.add('on'); }; o.appendChild(b); });
  row('מגדר', chips('gender', [['m', 'גבר'], ['f', 'אישה']]));
  row('צבע עור', swatches('skin', SKINS));
  row('תסרוקת', chips('hair', HAIRS));
  row('צבע שיער / כובע', swatches('hairColor', HAIRC));
  row('חולצה', swatches('shirt', SHIRTS));
  row('מכנסיים', swatches('pants', PANTS));
  row('נעליים', swatches('shoes', SHOES));
  row('אקססוריז', chips('acc', ACCS));
  $('cname').value = cfg.name === 'Player' ? '' : cfg.name;
}
function openCreator() {
  creatorOpen = true; $('start').style.display = 'none';
  if (document.pointerLockElement) document.exitPointerLock();
  buildCreatorUI(); refreshPreview(); $('creator').style.display = 'flex';
}
$('editChar').addEventListener('click', openCreator);
$('cname').addEventListener('input', e => { cfg.name = e.target.value.trim().slice(0, 14) || 'Player'; });
$('enter').addEventListener('click', () => {
  cfg.name = ($('cname').value.trim() || 'Player').slice(0, 14);
  saveCfg(); applyCharacter();
  $('creator').style.display = 'none'; creatorOpen = false;
  if (!started) { started = true; player.position.copy(spawn); yaw = 0; }
  lock();
});

// ---------- boot ----------
await buildWorld();
refreshHud(); applyCharacter(); player.position.copy(spawn);
const wait = 1800 - (performance.now() - loadStart); if (wait > 0) { progress(1); await sleep(wait); }
progress(1); clearInterval(tipTimer);
$('loading').style.opacity = 0; setTimeout(() => { $('loading').style.display = 'none'; }, 650);
openCreator();

let orbit = 0;
function loop() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (started) step(dt);
  else {   // cinematic orbit behind the creator
    orbit += dt * 0.12; const c = spawn;
    camera.position.set(c.x + Math.sin(orbit) * 38, 16, c.z + Math.cos(orbit) * 38); camera.lookAt(c.x, 5, c.z);
  }
  updateSky(dt); renderer.render(scene, camera);
  if (creatorOpen && prevRig) { if (!dragging) prevYaw += dt * 0.6; prevRig.group.rotation.y = prevYaw; prevRenderer.render(prevScene, prevCam); }
  requestAnimationFrame(loop);
}
loop();
