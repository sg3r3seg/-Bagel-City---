import * as THREE from 'three';

// ---------- layout (mirrors the Unity CityGenerator) ----------
const BLOCKS_X = 4, BLOCKS_Z = 4, BLOCK = 70, ROAD = 16, SIDEWALK = 3;
const PITCH = BLOCK + ROAD;
const TOTAL_X = BLOCKS_X * PITCH + ROAD, TOTAL_Z = BLOCKS_Z * PITCH + ROAD;
const X0 = -TOTAL_X / 2 + ROAD / 2, Z0 = -TOTAL_Z / 2 + ROAD / 2;
const NS = ['Bagel City Ave', 'Bagel Mer City St', 'Golden Bagel Blvd', 'Sesame Way', 'Cream Cheese Lane'];
const EW = ['Bagel Mer City Blvd', 'Bagel City Road', 'Lox Street', "Poppy Seed Ave", "Baker's Row"];
const GOLD = 0xd4af37;

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rand = rng(1337);

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x9bb7d4, 80, 420);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 900);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

const sun = new THREE.DirectionalLight(0xffffff, 1.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 500 });
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x333333, 0.6);
scene.add(hemi);

// ---------- materials ----------
function windowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.fillStyle = rand() > 0.35 ? '#ffe9a8' : '#202833'; g.fillRect(x * 32 + 6, y * 32 + 6, 20, 20);
  }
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

// ---------- world ----------
const colliders = [];        // {minX,maxX,minZ,maxZ,top}
const solidMeshes = [];      // for camera collision
const interactables = [];    // {pos, radius, prompt(), use(), update?}
const blocks = [];           // for ground height

function addCollider(m, w, h, d) {
  const p = m.position;
  colliders.push({ minX: p.x - w / 2, maxX: p.x + w / 2, minZ: p.z - d / 2, maxZ: p.z + d / 2, top: p.y + h / 2 });
  solidMeshes.push(m);
}

box(TOTAL_X + 60, 0.2, TOTAL_Z + 60, mats.asphalt, 0, -0.1, 0, scene, false);

// lane marks (instanced)
{
  const dashes = [];
  for (let i = 0; i <= BLOCKS_X; i++) for (let z = -TOTAL_Z / 2 + 4; z < TOTAL_Z / 2 - 2; z += 9) dashes.push([X0 + i * PITCH, z, 0.3, 4]);
  for (let j = 0; j <= BLOCKS_Z; j++) for (let x = -TOTAL_X / 2 + 4; x < TOTAL_X / 2 - 2; x += 9) dashes.push([x, Z0 + j * PITCH, 4, 0.3]);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.04, 1), mats.line, dashes.length);
  const d = new THREE.Object3D();
  dashes.forEach(([x, z, w, l], i) => { d.position.set(x, 0.02, z); d.scale.set(w, 1, l); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
  scene.add(im);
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
  const bx = cx + dx * (BLOCK / 2 - 0.8), bz = cz + dz * (BLOCK / 2 - 0.8);
  box(0.15, 3, 0.15, mats.black, bx, 1.7, bz);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.8), new THREE.MeshBasicMaterial({ map: signTexture(text) }));
  plate.position.set(bx + dx * 0.1, 3.2, bz + dz * 0.1);
  plate.lookAt(plate.position.x + dx, 3.2, plate.position.z + dz);
  scene.add(plate);
}

const parkIndex = (BLOCKS_Z >> 1) * BLOCKS_X + (BLOCKS_X >> 1), shopIndex = parkIndex - 1;
let spawn = new THREE.Vector3();

for (let iz = 0; iz < BLOCKS_Z; iz++) for (let ix = 0; ix < BLOCKS_X; ix++) {
  const index = iz * BLOCKS_X + ix;
  const cx = -TOTAL_X / 2 + ROAD + BLOCK / 2 + ix * PITCH, cz = -TOTAL_Z / 2 + ROAD + BLOCK / 2 + iz * PITCH;
  box(BLOCK, 0.2, BLOCK, mats.sidewalk, cx, 0.1, cz, scene, false);
  blocks.push({ cx, cz, h: index === parkIndex ? 0.3 : 0.2 });
  addSign(cx, cz, -1, 0, NS[ix]); addSign(cx, cz, 1, 0, NS[ix + 1]);
  addSign(cx, cz, 0, -1, EW[iz]); addSign(cx, cz, 0, 1, EW[iz + 1]);

  if (index === parkIndex) {
    box(BLOCK - 2, 0.1, BLOCK - 2, mats.grass, cx, 0.25, cz, scene, false);
    spawn.set(cx, 0.4, cz - BLOCK / 2 + 6);
    for (let i = 0; i < 18; i++) {
      const x = cx + (rand() - .5) * (BLOCK - 10), z = cz + (rand() - .5) * (BLOCK - 10);
      if (Math.abs(x - cx) < 4 && z < cz - BLOCK / 2 + 14) continue;
      const t = box(0.6, 4, 0.6, mats.trunk, x, 2.2, z);
      addCollider(t, 0.8, 4.4, 0.8);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), mats.foliage);
      crown.scale.setScalar(1.75 + rand() * .75); crown.position.set(x, 5.5, z); crown.castShadow = true; scene.add(crown);
    }
    for (let i = 0; i < 6; i++) {
      const x = cx + (rand() - .5) * (BLOCK - 16), z = cz + (rand() - .5) * (BLOCK - 16);
      const amount = 25 + 25 * Math.floor(rand() * 3);
      const mesh = box(0.6, 0.9, 0.12, mats.gold, x, 1.2, z, scene, false);
      const it = { pos: mesh.position, radius: 3, ready: 0,
        prompt: () => performance.now() > it.ready ? `[E] Pick up $${amount}` : '',
        use: () => { if (performance.now() < it.ready) return; addCash(amount); note(`+$${amount}`); it.ready = performance.now() + 120000; mesh.visible = false; },
        update: dt => { mesh.rotation.y += 1.6 * dt; if (!mesh.visible && performance.now() > it.ready) mesh.visible = true; } };
      interactables.push(it);
    }
  } else if (index === shopIndex) {
    const body = box(26, 8, 18, mats.gold, cx, 4.2, cz); addCollider(body, 26, 8, 18);
    box(22, 4, 0.2, mats.glass, cx, 2.5, cz - 9.05, scene, false);
    box(16, 2.4, 0.6, mats.black, cx, 9.2, cz - 9, scene, false);
    const counter = box(6, 1, 1.5, mats.black, cx, 1.2, cz - 12); addCollider(counter, 6, 1, 1.5);
    interactables.push({ pos: new THREE.Vector3(cx, 1, cz - 12), radius: 4.5,
      prompt: () => 'Buy bagel - $5',
      use: () => { if (state.health >= 100) return note("You're not hungry."); if (!spend(5)) return note('Not enough cash.'); heal(15); note('Bagel eaten: +15 HP, -$5'); } });
  } else {
    const inner = BLOCK - SIDEWALK * 2, lot = inner / 2;
    const gx = ix - (BLOCKS_X - 1) / 2, gz = iz - (BLOCKS_Z - 1) / 2;
    const centrality = 1 - Math.min(1, Math.hypot(gx, gz) / 2.5);
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      const margin = 1.5 + rand() * 2, w = lot - margin * 2;
      const h = 10 + rand() * 20 + centrality * (20 + rand() * 45);
      const t = winTex.clone(); t.needsUpdate = true; t.repeat.set(Math.round(w / 4), Math.round(h / 4));
      const side = new THREE.MeshStandardMaterial({ color: buildingColors[Math.floor(rand() * 5)], map: t, emissiveMap: t, emissive: 0xffd98a, emissiveIntensity: 0, roughness: .7 });
      nightMats.push(side);
      const top = M(0x333338);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), [side, side, top, top, side, side]);
      m.position.set(cx + (a - .5) * lot, 0.2 + h / 2, cz + (b - .5) * lot);
      m.castShadow = m.receiveShadow = true; scene.add(m); addCollider(m, w, h, w);
    }
  }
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
  const dx = Math.abs(x - (X0 + i * PITCH)), dz = Math.abs(z - (Z0 + j * PITCH)), reach = ROAD / 2 + SIDEWALK + 2;
  if (dx > reach && dz > reach) return '';
  return dx <= dz ? NS[i] : EW[j];
}

// ---------- state / HUD ----------
const $ = id => document.getElementById(id);
const state = { cash: 2500, health: 100 };
function refreshHud() { $('cash').textContent = '$' + state.cash.toLocaleString('en-US'); $('healthbar').style.width = state.health + '%'; $('healthtxt').textContent = `HP ${state.health} / 100`; }
function addCash(n) { state.cash += n; refreshHud(); }
function spend(n) { if (n < 0 || state.cash < n) return false; state.cash -= n; refreshHud(); return true; }
function heal(n) { state.health = Math.min(100, state.health + n); refreshHud(); }
function note(t) { const d = document.createElement('div'); d.textContent = t; $('notes').appendChild(d); setTimeout(() => d.remove(), 3000); }

// ---------- player ----------
const player = new THREE.Group();
const bodyMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.1, 4, 12), M(0xf2f2f2)); bodyMesh.position.y = 0.9; bodyMesh.castShadow = true;
const nose = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.15, 0.2), mats.gold); nose.position.set(0, 1.4, 0.32);
player.add(bodyMesh, nose); player.position.copy(spawn); scene.add(player);
const RADIUS = 0.4, vel = new THREE.Vector3();
let yaw = 0, pitch = 0.25, faceYaw = 0, onGround = true;

// ---------- input ----------
const keys = {}; let jumpQueued = false, interactQueued = false, locked = false;
const touch = { move: { x: 0, y: 0 }, sprint: false, active: false };
addEventListener('keydown', e => { if (e.repeat) return; keys[e.code] = true; if (e.code === 'Space') jumpQueued = true; if (e.code === 'KeyE') interactQueued = true; });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('mousemove', e => { if (locked) { yaw -= e.movementX * 0.0025; pitch = Math.min(1.1, Math.max(-0.25, pitch + e.movementY * 0.0025)); } });
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === renderer.domElement; if (!locked && !touch.active) $('start').style.display = 'flex'; });
function startGame() {
  $('start').style.display = 'none';
  if (!touch.active) renderer.domElement.requestPointerLock();
}
$('start').addEventListener('click', startGame);
renderer.domElement.addEventListener('click', () => { if (!locked && !touch.active) renderer.domElement.requestPointerLock(); });

if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) {
  touch.active = true; document.body.classList.add('touch'); locked = true;
  const stick = $('stick'), knob = $('knob'); let sid = null, lid = null, lx = 0, ly = 0;
  addEventListener('touchstart', e => { for (const t of e.changedTouches) {
    const r = stick.getBoundingClientRect();
    if (sid === null && t.clientX > r.left - 30 && t.clientX < r.right + 30 && t.clientY > r.top - 30 && t.clientY < r.bottom + 30) sid = t.identifier;
    else if (lid === null && t.target.className.indexOf('btn') < 0 && t.clientX > innerWidth * 0.4) { lid = t.identifier; lx = t.clientX; ly = t.clientY; }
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
  sun.position.set(player.position.x + Math.cos(ang) * 150, Math.sin(ang) * 200 + 5, player.position.z + 60);
  sun.target.position.copy(player.position);
  sun.intensity = 1.3 * Math.min(1, h * 2); sun.color.copy(duskCol).lerp(new THREE.Color(0xffffff), Math.min(1, h * 2.5));
  hemi.intensity = 0.08 + 0.55 * h;
  const sky = nightCol.clone().lerp(dayCol, h); if (h > 0 && h < 0.25) sky.lerp(duskCol, 0.35 * (1 - h / 0.25));
  scene.background = sky; scene.fog.color.copy(sky);
  const night = 1 - Math.min(1, h * 3); nightMats.forEach(m => m.emissiveIntensity = night * 0.9);
  const hh = Math.floor(timeOfDay), mm = Math.floor((timeOfDay % 1) * 60);
  $('clock').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

// ---------- loop ----------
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
  if (ix || iz) { const t = Math.atan2(dx, dz); let d = t - faceYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); faceYaw += d * Math.min(1, dt * 14); player.rotation.y = faceYaw; }

  const p = player.position;
  p.x += dx * speed * dt; p.z += dz * speed * dt;
  const ground = blockHeightAt(p.x, p.z);
  if (onGround && jumpQueued && active) { vel.y = Math.sqrt(2 * 22 * 1.1); onGround = false; }
  vel.y -= 22 * dt; p.y += vel.y * dt;
  const floor = Math.max(ground, 0);
  if (p.y <= floor) { p.y = floor; vel.y = 0; onGround = true; } else if (p.y > floor + 0.35) onGround = false;
  jumpQueued = false;
  // collisions (push out of boxes the player is lower than)
  for (const c of colliders) {
    if (p.y >= c.top - 0.1) { if (p.x > c.minX - RADIUS && p.x < c.maxX + RADIUS && p.z > c.minZ - RADIUS && p.z < c.maxZ + RADIUS && p.y <= c.top + 0.05) { p.y = c.top; vel.y = 0; onGround = true; } continue; }
    const nx = Math.max(c.minX, Math.min(p.x, c.maxX)), nz = Math.max(c.minZ, Math.min(p.z, c.maxZ));
    const ox = p.x - nx, oz = p.z - nz, d2 = ox * ox + oz * oz;
    if (d2 < RADIUS * RADIUS) {
      if (d2 > 1e-6) { const d = Math.sqrt(d2), k = (RADIUS - d) / d; p.x += ox * k; p.z += oz * k; }
      else { const l = p.x - c.minX, r = c.maxX - p.x, t = p.z - c.minZ, b = c.maxZ - p.z, m = Math.min(l, r, t, b); if (m === l) p.x = c.minX - RADIUS; else if (m === r) p.x = c.maxX + RADIUS; else if (m === t) p.z = c.minZ - RADIUS; else p.z = c.maxZ + RADIUS; }
    }
  }
  const lim = TOTAL_X / 2 + 25; p.x = Math.max(-lim, Math.min(lim, p.x)); p.z = Math.max(-lim, Math.min(lim, p.z));

  // interactions
  let best = null, bd = 1e9;
  for (const it of interactables) { it.update?.(dt); const d = Math.hypot(it.pos.x - p.x, it.pos.z - p.z); if (d < it.radius && d < bd && it.prompt()) { best = it; bd = d; } }
  const pr = $('prompt');
  if (best) { pr.style.display = 'block'; pr.textContent = (touch.active ? '' : '[E] ') + best.prompt().replace('[E] ', ''); if (interactQueued && active) best.use(); } else pr.style.display = 'none';
  interactQueued = false;

  const street = streetAt(p.x, p.z);
  if (street !== lastStreet) { lastStreet = street; const s = $('street'); if (street) s.textContent = street; s.style.opacity = street ? 1 : 0; }

  // camera
  const pivot = new THREE.Vector3(p.x, p.y + 1.6, p.z);
  const back = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  let dist = 6; ray.set(pivot, back); ray.far = dist;
  const hit = ray.intersectObjects(solidMeshes, false)[0]; if (hit) dist = Math.max(0.8, hit.distance - 0.3);
  camera.position.copy(pivot).addScaledVector(back, dist); camera.lookAt(pivot);
}
function loop() {
  const dt = Math.min(clock.getDelta(), 0.05);
  step(dt); updateSky(dt); renderer.render(scene, camera); requestAnimationFrame(loop);
}
refreshHud(); loop();
