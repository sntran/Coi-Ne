// Flock Ahead: the game.
//
// The view is the view of the road from the car. It turns only when the real car turns,
// so that the eyes and the body of the child feel the same move (less car sickness).
// The child swipes the way the road will bend: left, right, or up for straight on. When
// the car really does that, a new bird joins the flock. A bump in the road makes the
// birds jump. A tap on a bird makes it jump and sing.
//
// No setup screen and no buttons. The first touch also asks for the sensors (on iPad the
// browser asks the player once).

import * as THREE from "./three/three.module.js";
import { makeGrade } from "./grade.js";
import { makeMotion, SPEED } from "./motion.js";
import { makeHeading } from "./heading.js";
import { makeSpeed } from "./speed.js";
import { startHands } from "./hands.js";
import { makeScript, makeSimSpeed } from "./drive.js";
import { makeFlock } from "./flock.js";
import { makeGuess, judge, swipeOf } from "./rules.js";
import * as sound from "./sound.js";
import { makeVoice, NUMBERS } from "./voice.js";
import { makeLaunch, HOLD } from "./launch.js";

const art = await (await fetch("./art.config.json")).json();
// Each colour of the palette is { hex, role }: here only the hex is needed.
for (const group of Object.values(art.palette)) {
  if (group && typeof group === "object" && !Array.isArray(group)) {
    for (const [k, v] of Object.entries(group)) if (v && v.hex) group[k] = v.hex;
  }
}
const P = art.palette;
// The colours of the screen (the count of birds, the hints) come from the config too.
for (const [k, v] of Object.entries(P.ui)) document.documentElement.style.setProperty(`--${k}`, String(v));
const params = new URLSearchParams(location.search);
const FPS = Number(params.get("fps")) || 30;
const WARP = Math.min(10, Number(params.get("warp")) || 1); // for the play-tests on a slow computer

// ---------------------------------------------------------------- the save

const SAVE = "flock-ahead";
function load() {
  try {
    return JSON.parse(localStorage.getItem(SAVE)) || {};
  } catch {
    return {};
  }
}
const saved = load();
function save() {
  try {
    localStorage.setItem(SAVE, JSON.stringify({ birds: flock.birds.length }));
  } catch {}
}

// ---------------------------------------------------------------- the renderer

const canvas = document.getElementById("view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "low-power" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = art.tone.exposure;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const grade = makeGrade(renderer, {
  saturation: art.grade.saturation,
  contrast: art.grade.contrast,
  warmHighlights: art.grade.warmHighlights,
  coolShadows: art.grade.coolShadows,
  vignette: art.grade.vignette,
  saturationKnee: art.grade.knee,
  saturationLimit: art.grade.limit,
}, { samples: 2 });

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(P.base.skyLow, art.light.fog.near, art.light.fog.far);
const camera = new THREE.PerspectiveCamera(58, 1, 0.3, 1600);
const EYE = 2.3; // metres over the road

// ---------------------------------------------------------------- the light

const sunDir = new THREE.Vector3().setFromSphericalCoords(
  1,
  THREE.MathUtils.degToRad(90 - art.light.sun.elevation),
  THREE.MathUtils.degToRad(art.light.sun.azimuth),
);
const hemi = new THREE.HemisphereLight(art.light.sky.sky, art.light.sky.ground, art.light.sky.intensity);
scene.add(hemi);
const sun = new THREE.DirectionalLight(art.light.sun.color, art.light.sun.intensity);
sun.castShadow = true;
sun.shadow.mapSize.set(art.rules3d.shadowMap.tablet, art.rules3d.shadowMap.tablet);
const sc = sun.shadow.camera;
sc.left = -90;
sc.right = 90;
sc.top = 90;
sc.bottom = -90;
sc.near = 10;
sc.far = 500;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.4;
scene.add(sun, sun.target);

// ---------------------------------------------------------------- the sky

const sky = new THREE.Mesh(
  new THREE.SphereGeometry(1400, 32, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(P.base.skyTop) },
      low: { value: new THREE.Color(P.base.skyLow) },
      horizon: { value: new THREE.Color(P.base.skyHorizon) },
      sun: { value: sunDir },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 top, low, horizon, sun;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, -0.1, 1.0);
        vec3 c = mix(low, top, smoothstep(0.02, 0.55, h));
        float toSun = max(dot(normalize(vec3(vDir.x, 0.0, vDir.z)), normalize(vec3(sun.x, 0.0, sun.z))), 0.0);
        float warm = pow(toSun, 3.0) * (1.0 - smoothstep(0.0, 0.32, h));
        c = mix(c, horizon, warm * 0.85);
        float disc = smoothstep(0.9985, 0.9993, dot(vDir, sun));
        c = mix(c, horizon * 1.18, disc);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }),
);
sky.renderOrder = -1;
scene.add(sky);

// ---------------------------------------------------------------- the land

// The fields: soft patches of two greens from noise on the ground, never a grid.
const groundUniforms = { offset: { value: new THREE.Vector2() } };
const groundMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: art.materials.field.roughness });
groundMat.onBeforeCompile = (shader) => {
  shader.uniforms.offset = groundUniforms.offset;
  shader.uniforms.fieldA = { value: new THREE.Color(P.base.field) };
  shader.uniforms.fieldB = { value: new THREE.Color(P.base.fieldDark) };
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec2 vWorld;")
    .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xz;");
  shader.fragmentShader = shader.fragmentShader
    .replace(
      "#include <common>",
      `#include <common>
      varying vec2 vWorld;
      uniform vec2 offset;
      uniform vec3 fieldA, fieldB;
      float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise2(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
      }`,
    )
    .replace(
      "vec4 diffuseColor = vec4( diffuse, opacity );",
      `vec2 w = vWorld + offset;
      float n = noise2(w / 140.0) * 0.6 + noise2(w / 37.0) * 0.3 + noise2(w / 9.0) * 0.1;
      vec3 field = mix(fieldA, fieldB, smoothstep(0.38, 0.62, n));
      vec4 diffuseColor = vec4(field, opacity);`,
    );
};
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// The road: one ribbon, made again each frame along the road ahead.
const ROAD_W = 10; // with the gravel at the sides
const LANE = 1.8; // the car keeps to the right lane
const STEP = 4;
const AHEAD = 360;
const BEHIND = 12;
const N = Math.round((AHEAD + BEHIND) / STEP) + 1;

function roadTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = P.neutral.roadEdge;
  g.fillRect(0, 0, 256, 512);
  const tar = 256 * 0.13;
  g.fillStyle = P.neutral.asphalt;
  g.fillRect(tar, 0, 256 - 2 * tar, 512);
  // Small grain in the tar and the gravel, so that the road is not a flat colour.
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 512;
    g.globalAlpha = 0.04 + Math.random() * 0.06;
    g.fillStyle = Math.random() < 0.5 ? P.neutral.bark : P.neutral.paint;
    g.fillRect(x, y, 2, 2);
  }
  g.fillStyle = P.neutral.paint;
  g.globalAlpha = 0.9;

  g.fillRect(tar + 6, 0, 6, 512);
  g.fillRect(256 - tar - 12, 0, 6, 512);
  g.fillRect(125, 0, 6, 200); // the centre dash: 9 m of each 24 m
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return t;
}
const roadGeo = new THREE.BufferGeometry();
const roadPos = new Float32Array(N * 2 * 3);
const roadUv = new Float32Array(N * 2 * 2);
const roadIndex = [];
for (let i = 0; i < N - 1; i++) {
  const a = i * 2;
  roadIndex.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
}
roadGeo.setIndex(roadIndex);
roadGeo.setAttribute("position", new THREE.BufferAttribute(roadPos, 3).setUsage(THREE.DynamicDrawUsage));
roadGeo.setAttribute("uv", new THREE.BufferAttribute(roadUv, 2).setUsage(THREE.DynamicDrawUsage));
const road = new THREE.Mesh(
  roadGeo,
  new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: art.materials.asphalt.roughness, polygonOffset: true, polygonOffsetFactor: -2 }),
);
road.receiveShadow = true;
road.frustumCulled = false;
scene.add(road);
const roadLine = new Float64Array(N * 3); // x, z, heading of each point of the middle of the road

// The hills: two rings far away. They follow the car but do not turn with it.
function hills(radius, low, high, color, seed) {
  const n = 160;
  const pos = [];
  const r = (i) => {
    const a = (i / n) * Math.PI * 2;
    return low + (high - low) * (0.5 + 0.25 * Math.sin(a * 3 + seed) + 0.15 * Math.sin(a * 7 + seed * 2) + 0.1 * Math.sin(a * 13 + seed * 3));
  };
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    const p0 = [Math.cos(a0) * radius, -4, Math.sin(a0) * radius];
    const p1 = [Math.cos(a1) * radius, -4, Math.sin(a1) * radius];
    const t0 = [Math.cos(a0) * (radius - 30), r(i), Math.sin(a0) * (radius - 30)];
    const t1 = [Math.cos(a1) * (radius - 30), r(i + 1), Math.sin(a1) * (radius - 30)];
    pos.push(...p0, ...t0, ...p1, ...p1, ...t0, ...t1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true, side: THREE.DoubleSide }));
  return m;
}
const hillRing = new THREE.Group();
hillRing.add(hills(470, 14, 46, P.base.hillNear, 1.3), hills(640, 30, 80, P.base.hillFar, 4.1));
scene.add(hillRing);

// ---------------------------------------------------------------- trees, bushes and stones

const KINDS = ["oak", "pine", "bush", "stone"];
const MAX_ITEMS = 1400;
function instanced(geo, material, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, MAX_ITEMS);
  m.castShadow = cast;
  m.receiveShadow = true;
  m.frustumCulled = false;
  m.count = 0;
  scene.add(m);
  return m;
}
const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: art.materials.leaf.roughness, flatShading: true });
const barkMat = new THREE.MeshStandardMaterial({ color: P.neutral.bark, roughness: art.materials.bark.roughness, flatShading: true });
const stoneMat = new THREE.MeshStandardMaterial({ color: P.neutral.stone, roughness: art.materials.stone.roughness, flatShading: true });
const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 2.6, 5).translate(0, 1.3, 0);
const oakGeo = new THREE.IcosahedronGeometry(1.9, 0).scale(1, 0.85, 1).translate(0, 3.6, 0);
const pineGeo = new THREE.ConeGeometry(1.5, 4.6, 6).translate(0, 3.6, 0);
const bushGeo = new THREE.IcosahedronGeometry(0.9, 0).scale(1.2, 0.7, 1).translate(0, 0.45, 0);
const stoneGeo = new THREE.DodecahedronGeometry(0.55, 0).scale(1.3, 0.6, 1).translate(0, 0.2, 0);
const trunks = instanced(trunkGeo, barkMat);
const crowns = instanced(oakGeo, leafMat);
const pines = instanced(pineGeo, leafMat);
const bushes = instanced(bushGeo, leafMat);
const stones = instanced(stoneGeo, stoneMat);

// The contact shadow: a soft dark disc under each thing.
function discTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgb(0 0 0 / 1)");
  r.addColorStop(0.45, "rgb(0 0 0 / 0.55)");
  r.addColorStop(1, "rgb(0 0 0 / 0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const discs = instanced(
  new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0.04, 0),
  new THREE.MeshBasicMaterial({ map: discTexture(), color: 0x000000, transparent: true, opacity: art.rules3d.contactShadow.strength, depthWrite: false }),
  false,
);
discs.receiveShadow = false;

const CELL = 30;
const RANGE = 460;
const hidden = new Set(); // things that the road went through
let items = []; // { id, kind, x, z, size, turn, tint }

function hash(a, b, c) {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// Some parts of the land are open fields, some are woods.
function wood(cx, cz) {
  const a = Math.sin(cx * 0.21 + 1.7) * Math.cos(cz * 0.17 - 0.4);
  const b = Math.sin(cx * 0.07 - cz * 0.05 + 2.1);
  return 0.5 + 0.35 * a + 0.25 * b;
}

// The car: its place in the world (metres), its heading (radians, positive to the left),
// and the distance it went.
const car = { x: 0, z: 0, heading: 0, dist: 0, offsetX: 0, offsetZ: 0 };
const fwd = (h) => [-Math.sin(h), -Math.cos(h)];
const rightOf = (h) => [Math.cos(h), -Math.sin(h)];

function placeItems() {
  // The cells are in the true world (with the offset of the moves of the origin), so a
  // tree stays where it is when the origin moves.
  const wx = car.x + car.offsetX;
  const wz = car.z + car.offsetZ;
  const c0x = Math.floor((wx - RANGE) / CELL);
  const c1x = Math.floor((wx + RANGE) / CELL);
  const c0z = Math.floor((wz - RANGE) / CELL);
  const c1z = Math.floor((wz + RANGE) / CELL);
  const next = [];
  const live = new Set();
  for (let cx = c0x; cx <= c1x; cx++) {
    for (let cz = c0z; cz <= c1z; cz++) {
      const ox = cx * CELL + CELL / 2 - wx;
      const oz = cz * CELL + CELL / 2 - wz;
      if (ox * ox + oz * oz > RANGE * RANGE) continue;
      const w = wood(cx, cz);
      const count = Math.floor(hash(cx, cz, 1) * 1.8 + w * 2.6 - 0.9);
      for (let k = 0; k < count; k++) {
        const id = `${cx},${cz},${k}`;
        live.add(id);
        if (hidden.has(id)) continue;
        const r = hash(cx, cz, 11 + k);
        const kind = r < 0.42 * w + 0.12 ? "oak" : r < 0.62 * w + 0.25 ? "pine" : r < 0.88 ? "bush" : "stone";
        next.push({
          id,
          kind,
          x: cx * CELL + hash(cx, cz, 21 + k) * CELL - car.offsetX,
          z: cz * CELL + hash(cx, cz, 31 + k) * CELL - car.offsetZ,
          size: 0.75 + hash(cx, cz, 41 + k) * 0.6,
          turn: hash(cx, cz, 51 + k) * Math.PI * 2,
          tint: hash(cx, cz, 61 + k),
        });
      }
    }
  }
  for (const id of hidden) if (!live.has(id)) hidden.delete(id);
  items = next;
  clearRoad();
}

// A thing on the road goes away. The road ahead is only a guess in a real car, so a
// thing that is near the road at any time goes away for good.
function clearRoad() {
  const keep = [];
  for (const it of items) {
    let near = false;
    for (let i = 0; i < N; i += 1) {
      const dx = it.x - roadLine[i * 3];
      const dz = it.z - roadLine[i * 3 + 1];
      if (dx * dx + dz * dz < 9.5 * 9.5) {
        near = true;
        break;
      }
    }
    if (near) hidden.add(it.id);
    else keep.push(it);
  }
  if (keep.length !== items.length || !itemsShown) showItems(keep);
  items = keep;
}

let itemsShown = false;
const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const v3 = new THREE.Vector3();
const s3 = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);
const leaf = new THREE.Color(P.neutral.leaf);
const leafLight = new THREE.Color(P.base.fieldDark);
const tintColor = new THREE.Color();
function showItems(list) {
  itemsShown = true;
  const n = { trunk: 0, oak: 0, pine: 0, bush: 0, stone: 0, disc: 0 };
  const put = (mesh, key, x, z, sx, sy, turn) => {
    if (n[key] >= MAX_ITEMS) return -1;
    q.setFromAxisAngle(up, turn);
    m4.compose(v3.set(x, 0, z), q, s3.set(sx, sy, sx));
    mesh.setMatrixAt(n[key], m4);
    return n[key]++;
  };
  for (const it of list) {
    const s = it.size;
    if (it.kind === "oak" || it.kind === "pine") {
      put(trunks, "trunk", it.x, it.z, s, s, it.turn);
      const i = put(it.kind === "oak" ? crowns : pines, it.kind, it.x, it.z, s, s * (0.9 + it.tint * 0.3), it.turn);
      if (i >= 0) (it.kind === "oak" ? crowns : pines).setColorAt(i, tintColor.copy(leaf).lerp(leafLight, it.tint * 0.45));
      put(discs, "disc", it.x, it.z, s * 2 * 1.9 * art.rules3d.contactShadow.radius * 0.75, 1, 0);
    } else if (it.kind === "bush") {
      const i = put(bushes, "bush", it.x, it.z, s, s, it.turn);
      if (i >= 0) bushes.setColorAt(i, tintColor.copy(leaf).lerp(leafLight, 0.2 + it.tint * 0.4));
      put(discs, "disc", it.x, it.z, s * 2 * 1.1 * art.rules3d.contactShadow.radius, 1, 0);
    } else {
      put(stones, "stone", it.x, it.z, s, s, it.turn);
      put(discs, "disc", it.x, it.z, s * 2 * 0.7 * art.rules3d.contactShadow.radius, 1, 0);
    }
  }
  for (const [mesh, key] of [[trunks, "trunk"], [crowns, "oak"], [pines, "pine"], [bushes, "bush"], [stones, "stone"], [discs, "disc"]]) {
    mesh.count = n[key];
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- the drive

// The speed of the car: from the GPS when the tablet has one and the player allows it,
// else SPEED (about 45 mph). The pretend drive has a speed of its own (drive.js).
const gps = makeSpeed();
let speedNow = SPEED;
let gpsOn = false;
function startGps() {
  if (gpsOn || !("geolocation" in navigator)) return;
  gpsOn = true;
  navigator.geolocation.watchPosition(
    (p) => gps.fix(p.coords, performance.now() / 1000),
    // No permission or no fix: the game goes on at SPEED. The panel for grown-ups shows why.
    (e) => (gps.error = e && e.code === 1 ? "denied" : e && e.code === 3 ? "timeout" : "unavailable"),
    { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 },
  );
}
// Allowed before: start now. Not yet: Chrome asks at the first touch, a step of the play.
if (navigator.permissions && params.get("drive") !== "sim") {
  navigator.permissions.query({ name: "geolocation" }).then((r) => r.state === "granted" && startGps(), () => {});
}

const motion = makeMotion({ onBump: (s) => bumped(s), speed: () => speedNow });
const script = makeScript();
const simSpeed = makeSimSpeed(script);
// The pretend drive: a road with bends, bumps and red lights, with no car. A grown-up turns
// it on with ?drive=sim, or in the app by holding three fingers on the screen (it is kept
// for the next start). A computer, or a tablet that gives no sensors, also gets it.
const PRETEND = "flock-ahead-pretend";
let pretend = params.get("drive") === "sim" || localStorage.getItem(PRETEND) === "1";
let mode = pretend ? "sim" : "wait"; // "wait", "real", "sim"
let waitSince = performance.now();
let turnNow = 0; // degrees each second, positive to the left
let turnDraw = 0; // the same, smooth: for the bend of the road and the lean of the birds
// The heading of a real car: the gyroscope, capped to what a car can do, and steered by the
// direction of the GPS, so that a twist of the tablet in the hands is no turn (heading.js).
const heading = makeHeading();
let lastCourseAt = -Infinity;
const needsAsk = typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function";
let sensed = 0; // the count of motion events with numbers in them

addEventListener("deviceorientation", (e) => {
  if (pretend) return;
  motion.orientation(e.beta, e.gamma);
});
addEventListener("devicemotion", (e) => {
  if (pretend) return;
  const g = e.accelerationIncludingGravity;
  if (!g || g.x == null) return;
  sensed++;
  if (mode !== "real" && sensed > 5) {
    mode = "real";
  }
  motion.motion(g, e.rotationRate, e.acceleration, e.timeStamp || performance.now());
});

async function askSensors() {
  if (!needsAsk) return;
  try {
    const a = await DeviceMotionEvent.requestPermission();
    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
      await DeviceOrientationEvent.requestPermission().catch(() => {});
    }
    if (a !== "granted" && mode === "wait") mode = "sim";
  } catch {
    if (mode === "wait") mode = "sim";
  }
  waitSince = performance.now();
}

function curvatureAhead(d) {
  if (mode === "sim") return script.curvature(car.dist + d);
  if (mode === "real") {
    // The bend is the turn over the speed. A slow car gives a sharp bend: not sharper
    // than a street corner.
    const k0 = THREE.MathUtils.degToRad(turnDraw) / Math.max(speedNow, 6);
    return d <= 0 ? k0 : k0 * Math.exp(-d / 50);
  }
  return 0;
}

function buildRoad() {
  // The middle of the road goes through the car's lane with the car's heading. Thus
  // first walk back from the car to the start of the road behind it; in a tight bend
  // (a street corner) a straight start would put the car off the road.
  const [rx, rz] = rightOf(car.heading);
  let x = car.x - rx * LANE;
  let z = car.z - rz * LANE;
  let h = car.heading;
  for (let d = 0; d > -BEHIND; d -= STEP) {
    const k = curvatureAhead(d - STEP / 2);
    const [mx, mz] = fwd(h - (k * STEP) / 2);
    x -= mx * STEP;
    z -= mz * STEP;
    h -= k * STEP;
  }
  const v0 = car.dist % 2400;
  for (let i = 0; i < N; i++) {
    const d = -BEHIND + i * STEP;
    if (i > 0) {
      const k = curvatureAhead(d - STEP / 2);
      const hm = h + (k * STEP) / 2;
      const [mx, mz] = fwd(hm);
      x += mx * STEP;
      z += mz * STEP;
      h += k * STEP;
    }
    roadLine[i * 3] = x;
    roadLine[i * 3 + 1] = z;
    roadLine[i * 3 + 2] = h;
    const [ax, az] = rightOf(h);
    const o = i * 6;
    roadPos[o] = x - (ax * ROAD_W) / 2;
    roadPos[o + 1] = 0.03;
    roadPos[o + 2] = z - (az * ROAD_W) / 2;
    roadPos[o + 3] = x + (ax * ROAD_W) / 2;
    roadPos[o + 4] = 0.03;
    roadPos[o + 5] = z + (az * ROAD_W) / 2;
    const v = (v0 + d) / 24;
    roadUv.set([0, v, 1, v], i * 4);
  }
  roadGeo.attributes.position.needsUpdate = true;
  roadGeo.attributes.uv.needsUpdate = true;
  roadGeo.computeVertexNormals();
}

// Move the origin of the world to the car now and then, so that the numbers stay small
// for the graphics card on a long drive.
function recentre() {
  if (Math.abs(car.x) < 1500 && Math.abs(car.z) < 1500) return;
  const dx = car.x;
  const dz = car.z;
  car.offsetX += dx;
  car.offsetZ += dz;
  car.x = 0;
  car.z = 0;
  for (const it of items) {
    it.x -= dx;
    it.z -= dz;
  }
  for (let i = 0; i < N; i++) {
    roadLine[i * 3] -= dx;
    roadLine[i * 3 + 1] -= dz;
  }
  showItems(items);
  script.forget(car.dist);
  signal.shift(dx, dz);
}

// ---------------------------------------------------------------- the flock and the guess

const flock = makeFlock(art, saved.birds, discTexture());
scene.add(flock.group);
const rig = flock.group; // the flock flies in the frame of the car

let guess = null;
const time = () => performance.now() / 1000;
// The time of the drive: it stops while the car stands, so that a red light does not end
// a guess.
let driveTime = 0;
const headingDeg = () => THREE.MathUtils.radToDeg(car.heading);

// liftUntil: while it is later than now, the birds stay in the air (not used at present: a
// guess in a parked car makes the birds hop on the road).
let liftUntil = 0;
// The voice tells a small child what the game is about (voice.js).
const voice = makeVoice();
// The red light: the counting on the wire and the green-light launch (launch.js).
const launch = makeLaunch();
let parked = false; // the car stands and the birds sit on the wire
let stops = 0; // the count of stops, for the voice
let startedAt = -100; // the time the car last started
let pushFor = 0; // seconds that the tablet has felt a push along the road
let earlySaid = 0;
const readyEl = document.getElementById("ready");
const tallyEl = document.getElementById("tally");
const tallyN = document.getElementById("tally-n");
// The numbers over the counted birds.
const tagsEl = document.getElementById("tags");
const tagProj = new THREE.Vector3();
function showTags() {
  const want = rest > 0.5 ? flock.birds.filter((b) => b.counted) : [];
  while (tagsEl.childElementCount < want.length) tagsEl.append(document.createElement("span"));
  [...tagsEl.children].forEach((el, k) => {
    const b = want[k];
    if (!b) {
      el.hidden = true;
      return;
    }
    tagProj.set(b.p.x, b.p.y + 0.9, b.p.z).applyMatrix4(rig.matrixWorld).project(camera);
    el.hidden = false;
    el.textContent = String(b.counted);
    el.style.left = `${((tagProj.x + 1) / 2) * innerWidth}px`;
    el.style.top = `${((1 - tagProj.y) / 2) * innerHeight}px`;
  });
}
function showTally() {
  const t = flock.tally;
  tallyN.textContent = `${t.n} / ${t.of}`;
  tallyEl.hidden = false;
}
let lastTalk = 0; // the time of the last guess or line, for the line that asks for a guess
function setGuess(kind, from = "swipe") {
  guess = makeGuess(kind, headingDeg(), driveTime);
  marker.show(kind);
  sound.swipe();
  hintSeen();
  const side = kind === "left" ? -1 : kind === "right" ? 1 : 0;
  // The bird that the guess can win flies to the sign and waits there.
  flock.hope(side);
  lastTalk = time();
  setTimeout(() => {
    if (guess && flock.hoping) voice.say("waiting", { once: true });
  }, 3000);
  if (rest > 0.5) {
    // In a parked car the flock stays on the road: the birds hop and flap.
    flock.bump(0.35);
    flock.flutter();
    sound.flap(0.6);
  } else {
    flock.swoop(side);
  }
  glow(kind);
  if (from === "wave") handPop();
  lastGuess = { kind, from, at: time() };
}
let lastGuess = null;

function checkGuess() {
  const r = judge(guess, headingDeg(), driveTime);
  if (!r) return;
  if (r === "correct") {
    flock.hopeJoin();
    flock.flutter();
    sound.join();
    voice.say("correct", { interrupt: true });
    lastTalk = time();
    save();
    showCount(true);
    marker.done(true);
  } else if (r === "missed") {
    sound.miss();
    flock.hopeLeave();
    voice.say("miss");
    lastTalk = time();
    marker.done(false);
  } else {
    flock.hopeLeave();
    marker.done(false);
  }
  guess = null;
}

function bumped(strength) {
  flock.bump(strength);
  sound.flap(strength);
}

// The mark of the guess: a flat amber arrow on the road ahead.
const perch = new THREE.Vector3();
const marker = (() => {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.4);
  shape.lineTo(1.6, -0.2);
  shape.lineTo(1.0, -0.8);
  shape.lineTo(0, 0.2);
  shape.lineTo(-1.0, -0.8);
  shape.lineTo(-1.6, -0.2);
  shape.closePath();
  const mat = new THREE.MeshBasicMaterial({ color: P.accent.amber, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat);
  mesh.renderOrder = 2;
  scene.add(mesh);
  let kind = null;
  let state = "off"; // "off", "wait", "good", "bad"
  let t = 0;
  const neutral = new THREE.Color(P.neutral.paint);
  const amber = new THREE.Color(P.accent.amber);
  return {
    show(k) {
      kind = k;
      state = "wait";
      t = 0;
      mat.color.copy(amber);
    },
    done(good) {
      state = good ? "good" : "bad";
      t = 0;
      if (!good) mat.color.copy(neutral);
    },
    update(dt) {
      t += dt;
      if (state === "off") {
        mat.opacity = 0;
        return;
      }
      // Over the road, 26 m ahead, and turned to the eyes: like a road sign.
      const i = Math.round((26 + BEHIND) / STEP);
      mesh.position.set(roadLine[i * 3], 1.1, roadLine[i * 3 + 1]);
      const point = kind === "left" ? Math.PI / 2 : kind === "right" ? -Math.PI / 2 : 0;
      mesh.rotation.set(0, car.heading, point);
      // The bird that the guess can win sits on the sign.
      if (state === "wait") {
        rig.updateMatrixWorld();
        const at = rig.worldToLocal(perch.set(mesh.position.x, 3.1, mesh.position.z));
        flock.hopeAt(at.x, at.y, at.z);
      }
      let s = 1;
      if (state === "wait") {
        // The sign pops in big, then settles and breathes while it waits for the road.
        s = 1 + 1.1 * Math.max(0, 1 - t / 0.35) ** 2;
        mat.opacity = art.palette.ui.panelAlpha * (0.75 + 0.25 * Math.sin(t * 3));
      } else if (state === "good") {
        s = 1 + t * 1.6;
        mat.opacity = Math.max(0, 0.82 * (1 - t / 0.6));
        if (t > 0.6) state = "off";
      } else {
        mat.opacity = Math.max(0, 0.6 * (1 - t / 0.9));
        if (t > 0.9) state = "off";
      }
      mesh.scale.setScalar(s);
    },
  };
})();

// A traffic light at the side of the road, at each stop. In the pretend drive it shows on
// the road ahead before the car gets to the light. In a real car the game does not know
// where the light is, so the light comes when the car stands, a little ahead on the right.
// It is red while the car stands, and it turns green when the car goes.
const signal = (() => {
  const S = P.signal;
  const group = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ color: S.box, roughness: 0.7 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 4.2, 8).translate(0, 2.1, 0), boxMat);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.12).translate(-1.1, 4.1, 0), boxMat);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.25, 0.32).translate(-2.0, 3.55, 0), boxMat);
  group.add(pole, arm, box);
  const lamp = (y, color) => {
    const m = new THREE.MeshBasicMaterial({ color: S.dim });
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.15, 16), m);
    mesh.position.set(-2.0, y, 0.165);
    group.add(mesh);
    return { m, on: new THREE.Color(color), off: new THREE.Color(S.dim) };
  };
  const red = lamp(3.95, S.red);
  const amber = lamp(3.55, P.accent.amber);
  const green = lamp(3.15, S.green);
  const disc = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0.05, 0),
    new THREE.MeshBasicMaterial({ map: discTexture(), color: 0x000000, transparent: true, opacity: art.rules3d.contactShadow.strength, depthWrite: false }),
  );
  disc.scale.setScalar(0.8 * art.rules3d.contactShadow.radius);
  group.add(disc);
  for (const m of [pole, arm, box]) m.castShadow = true;
  // A little bigger than a real light, so that a child sees the lamps from the back seat.
  group.scale.setScalar(1.6);
  group.visible = false;
  scene.add(group);
  let state = "off"; // "off", "red", "green"
  let since = 0;
  let key = null; // which stop this light is for
  function light(st) {
    state = st;
    since = 0;
    red.m.color.copy(st === "red" ? red.on : red.off);
    amber.m.color.copy(amber.off);
    green.m.color.copy(st === "green" ? green.on : green.off);
  }
  // Put the light at the right side of the road, d metres ahead of the car on the road.
  function place(d) {
    const i = Math.max(0, Math.min(N - 1, Math.round((d + BEHIND) / STEP)));
    const x = roadLine[i * 3];
    const z = roadLine[i * 3 + 1];
    const h = roadLine[i * 3 + 2];
    const [rx, rz] = rightOf(h);
    group.position.set(x + rx * (ROAD_W / 2 + 0.9), 0, z + rz * (ROAD_W / 2 + 0.9));
    group.rotation.set(0, h, 0);
  }
  return {
    // stopKey: a name for this stop. ahead: metres to the stop line, or null when unknown.
    red(stopKey, ahead) {
      if (key === stopKey && state !== "off") return;
      key = stopKey;
      // The pole stands on the far side of the crossing, about 26 m past the stop line.
      place((ahead == null ? 0 : ahead) + 26);
      group.visible = true;
      light("red");
    },
    green() {
      if (state === "red") light("green");
    },
    update(dt) {
      since += dt;
      if (state === "off") return;
      // Gone when it is far behind the car, or some time after it turned green.
      const [fx, fz] = fwd(car.heading);
      const ahead = (group.position.x - car.x) * fx + (group.position.z - car.z) * fz;
      if (ahead < -15 || (state === "green" && since > 20) || ahead > 400) {
        group.visible = false;
        state = "off";
        key = null;
      }
    },
    shift(dx, dz) {
      group.position.x -= dx;
      group.position.z -= dz;
    },
    get state() {
      return state;
    },
  };
})();

// ---------------------------------------------------------------- the screen

// A soft amber light at the edge of the screen, on the side of a guess: the child sees at
// once that the swipe or the wave came through.
const glowEl = document.getElementById("glow");
function glow(kind) {
  glowEl.className = "";
  void glowEl.offsetWidth;
  glowEl.className = "on " + kind;
}

// The hand: a small ring at the bottom of the screen that follows the hand the camera
// sees. A dim hand in the corner says that the camera is on and waits for a hand.
const handEl = document.getElementById("hand");
const camEl = document.getElementById("cam");
function showHand(hand) {
  if (!hand) {
    handEl.classList.remove("on");
    return;
  }
  handEl.classList.add("on");
  handEl.style.left = `${(hand.x * 100).toFixed(1)}%`;
}
function handPop() {
  handEl.classList.remove("pop");
  void handEl.offsetWidth;
  handEl.classList.add("pop");
}
// The camera picture, small and as a mirror, in the corner: the child sees that the game
// sees the hand, and a dot shows where. The picture stays in the tablet.
const camDot = document.getElementById("camdot");
function showCamera() {
  const st = hands ? hands.status : "off";
  camEl.className = st === "on" ? "on" : st === "loading" || st === "starting" || st === "asking" ? "wait" : "";
  if (hands && hands.video && !hands.video.isConnected && (st === "on" || st === "loading")) {
    hands.video.className = "mirror";
    camEl.prepend(hands.video);
    camEl.classList.add("has-video");
  }
  if (hands && hands.video && hands.video.isConnected) camEl.classList.add("has-video");
}
function showCamDot(hand) {
  if (!hand) {
    camDot.classList.remove("on");
    return;
  }
  camDot.classList.add("on");
  camDot.style.left = `${(hand.x * 100).toFixed(1)}%`;
  camDot.style.top = `${(hand.y * 100).toFixed(1)}%`;
}

// The grown-up panel: hold three fingers on the screen for a second and a half (or press
// G on a keyboard). It turns the pretend drive and the panel of what the game senses on and
// off, and keeps them for the next start. No child holds three fingers still that long.
const DEBUG = "flock-ahead-debug";
const debugEl = document.getElementById("debug");
let debugOn = params.has("debug") || localStorage.getItem(DEBUG) === "1";
debugEl.hidden = !debugOn;
const grownEl = document.getElementById("grown");
const pretendEl = document.getElementById("pretend");
const pretendBox = document.getElementById("pretend-on");
const debugBox = document.getElementById("debug-on");
function showGrown(open) {
  grownEl.hidden = !open;
  pretendBox.checked = pretend;
  debugBox.checked = debugOn;
}
function setPretend(on) {
  pretend = on;
  localStorage.setItem(PRETEND, on ? "1" : "0");
  pretendEl.hidden = !on;
  waitSince = performance.now();
  if (on) mode = "sim";
  else mode = sensed > 5 ? "real" : "wait";
  if (!on && woke) startGps();
  guess = null;
}
pretendEl.hidden = !pretend;
pretendBox.addEventListener("change", () => setPretend(pretendBox.checked));
debugBox.addEventListener("change", () => {
  debugOn = debugBox.checked;
  localStorage.setItem(DEBUG, debugOn ? "1" : "0");
  debugEl.hidden = !debugOn;
});
document.getElementById("grown-close").addEventListener("click", () => showGrown(false));
for (const el of [grownEl, pretendEl]) el.addEventListener("pointerdown", (e) => e.stopPropagation());
pretendEl.addEventListener("click", () => showGrown(true));
addEventListener("keydown", (e) => {
  if (e.key === "g" || e.key === "G") showGrown(grownEl.hidden);
});
const fingers = new Set();
let multi = false; // two fingers or more: no swipe and no tap
let threeSince = 0;
let threeTimer = 0;
addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "touch") return;
  fingers.add(e.pointerId);
  if (fingers.size >= 2) multi = true;
  if (fingers.size === 3) {
    threeSince = performance.now();
    clearTimeout(threeTimer);
    threeTimer = setTimeout(() => {
      if (fingers.size >= 3) showGrown(true);
    }, 1500);
  }
});
for (const t of ["pointerup", "pointercancel"]) {
  addEventListener(t, (e) => {
    fingers.delete(e.pointerId);
    if (fingers.size < 3) clearTimeout(threeTimer);
    if (fingers.size === 0) multi = false;
  });
}

function showDebug() {
  if (!debugOn) return;
  const h = hands || {};
  const lines = [
    `drive    ${mode === "sim" ? (pretend ? "pretend" : "pretend (no sensors)") : mode}${mode === "real" ? ` (${motion.source || "no data"})` : ""}${mode === "sim" && simSpeed.wait > 0 ? `  red light ${simSpeed.wait.toFixed(0)} s` : ""}`,
    `turn     ${turnNow.toFixed(1)}°/s  heading ${headingDeg().toFixed(0)}°`,
    ...(mode === "real" ? [`sensor   ${motion.turn().toFixed(1)}°/s, a car can do ${heading.cap.toFixed(0)}°/s now; ${heading.gps ? "the GPS direction steers" : `no GPS direction${speedNow < 4.5 ? " (under 10 mph)" : ""}`}`] : []),
    `speed    ${(speedNow * 2.237).toFixed(0)} mph  ${mode === "sim" ? "(pretend drive)" : gps.source === "gps" ? "(GPS)" : "(no GPS yet: 45 mph)"}`,
    `gps      ${mode === "sim" ? "not used in the pretend drive" : !gpsOn ? "not asked yet" : gps.error === "denied" ? "no permission: allow location for this site" : gps.fixes ? `${gps.fixes} fixes, the last ${(time() - gps.lastFixAt).toFixed(0)} s ago` : gps.error ? `no fix (${gps.error})` : "waiting for a fix"}`,
    `birds    ${flock.birds.length}${rest > 0.5 ? "  (on the road)" : ""}`,
    `guess    ${guess ? `${guess.kind}, ${(headingDeg() - guess.heading).toFixed(0)}° so far` : "none"}`,
    `camera   ${h.status || "off"}${h.delegate ? ` (${h.delegate})` : ""}${h.status === "on" ? `  hand ${h.seen ? "yes" : "no"}  ${h.looks} looks` : ""}${h.error ? `  last error: ${h.error}` : ""}`,
    `last     ${lastGuess ? `${lastGuess.kind} by ${lastGuess.from}, ${(time() - lastGuess.at).toFixed(0)} s ago` : "none"}`,
  ];
  debugEl.textContent = lines.join("\n");
}

// Install: Chrome tells the page when the game can be installed. Then a small Install
// panel shows at the top, for the grown-up; it goes once the game is installed, or when it
// runs as an installed app.
const installEl = document.getElementById("install");
let installAsk = null;
const installed = () => matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches || navigator.standalone;
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installAsk = e;
  if (!installed() && !homeUrl) installEl.hidden = false;
});
addEventListener("appinstalled", () => {
  installEl.hidden = true;
  installAsk = null;
});
installEl.addEventListener("pointerdown", (e) => e.stopPropagation());
installEl.addEventListener("click", async (e) => {
  e.stopPropagation();
  if (!installAsk) return;
  installAsk.prompt();
  const { outcome } = await installAsk.userChoice.catch(() => ({}));
  if (outcome) {
    installEl.hidden = true;
    installAsk = null;
  }
});

// Home: when another app on the same site opens the game (for example Coi Nè, with
// ?home=../), a round Home button at the top left goes back to it. The address must stay on
// this site and out of the game's own folder. With no ?home, there is no button.
const homeUrl = (() => {
  const raw = params.get("home");
  if (!raw) return null;
  try {
    const url = new URL(raw, location.href);
    const own = new URL("./", location.href);
    if (url.origin !== location.origin || url.href.startsWith(own.href)) return null;
    return url.href;
  } catch {
    return null;
  }
})();
if (homeUrl) {
  const homeEl = document.getElementById("home");
  homeEl.hidden = false;
  document.body.classList.add("has-home");
  homeEl.addEventListener("pointerdown", (e) => e.stopPropagation());
  homeEl.addEventListener("click", (e) => {
    e.stopPropagation();
    location.href = homeUrl;
  });
}

const count = document.getElementById("count");
const countN = document.getElementById("count-n");
const hint = document.getElementById("hint");
let countShown = 0;
function showCount(pop) {
  countN.textContent = String(flock.birds.length);
  count.classList.add("on");
  if (pop) {
    count.classList.remove("pop");
    void count.offsetWidth;
    count.classList.add("pop");
  }
  countShown = time();
}
let hinted = false;
function hintSeen() {
  if (hinted) return;
  hinted = true;
  document.body.classList.add("played");
}

function resize() {
  const w = innerWidth;
  const h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // In a tall screen, a wider view up and down, so that the road still shows its bends.
  camera.fov = camera.aspect >= 1 ? 56 : Math.min(74, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(30)) / camera.aspect)));
  camera.updateProjectionMatrix();
  grade.setSize();
}
addEventListener("resize", resize);
resize();

// ---------------------------------------------------------------- touch

let woke = false;
async function firstTouch() {
  if (woke) return;
  woke = true;
  sound.wake();
  setTimeout(() => {
    voice.say("intro", { once: true });
    lastTalk = time();
  }, 1200);
  askSensors();
  if (mode !== "sim") startGps();
  startCamera();
  keepAwake();
}
// The hand in the air, seen by the front camera: a wave to the side or up is a guess, as a
// swipe is; a hello wave makes the birds wave back; and the flock follows the hand a little.
let hands = null;
const wavesSeen = []; // for the play-tests: the waves so far
function startCamera() {
  if (hands || params.get("camera") === "off") return;
  hands = { status: "starting" };
  startHands({
    state: hands,
    onWave: (kind) => {
      wavesSeen.push(kind);
      hintSeen();
      if (kind === "hello") {
        flock.hello();
        handPop();
        lastGuess = { kind, from: "wave", at: time() };
        sound.chirp();
        setTimeout(() => sound.chirp(), 180);
      } else setGuess(kind, "wave");
    },
    onHand: (hand) => {
      flock.followHand(hand ? hand.x : null);
      showHand(hand);
      showCamDot(hand);
    },
  });
}

let lock = null;
async function keepAwake() {
  try {
    if ("wakeLock" in navigator && document.visibilityState === "visible") lock = await navigator.wakeLock.request("screen");
  } catch {}
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && woke) keepAwake();
});

const downs = new Map();
canvas.addEventListener("pointerdown", (e) => {
  firstTouch();
  const d = { x: e.clientX, y: e.clientY, t: performance.now(), lx: e.clientX, ly: e.clientY };
  downs.set(e.pointerId, d);
  // At a red light, a finger that stays still gets the flock ready for the green light.
  if (parked) {
    setTimeout(() => {
      if (downs.get(e.pointerId) !== d || multi || !parked || Math.hypot(d.lx - d.x, d.ly - d.y) > 24) return;
      d.hold = true;
      launch.hold();
      flock.ready(1);
      sound.flap(0.4);
      readyEl.style.left = `${d.x}px`;
      readyEl.style.top = `${d.y}px`;
      readyEl.className = "on";
    }, HOLD * 1000);
  }
});
canvas.addEventListener("pointermove", (e) => {
  const d = downs.get(e.pointerId);
  if (d) {
    d.lx = e.clientX;
    d.ly = e.clientY;
  }
});
canvas.addEventListener("pointerup", (e) => {
  const d = downs.get(e.pointerId);
  downs.delete(e.pointerId);
  if (d && d.hold) {
    // Let go: the flock waits, set, for the car to start.
    launch.release(time());
    readyEl.className = "set";
    return;
  }
  if (!d || multi) return;
  const dx = e.clientX - d.x;
  const dy = e.clientY - d.y;
  const ms = performance.now() - d.t;
  const kind = swipeOf(dx, dy, ms);
  if (kind) {
    setGuess(kind);
    return;
  }
  if (Math.hypot(dx, dy) < 24) tap(e.clientX, e.clientY);
});
canvas.addEventListener("pointercancel", (e) => {
  const d = downs.get(e.pointerId);
  downs.delete(e.pointerId);
  if (d && d.hold) {
    launch.reset();
    flock.ready(0);
    readyEl.className = "";
  }
});
// No page scroll, no zoom, no menu: the screen is the game.
for (const t of ["touchmove", "gesturestart", "contextmenu"]) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });

const proj = new THREE.Vector3();
function tap(x, y) {
  let best = -1;
  let bestD = 80; // CSS pixels: big, for small fingers
  for (let i = 0; i < flock.birds.length; i++) {
    proj.copy(flock.birds[i].p).applyMatrix4(rig.matrixWorld).project(camera);
    const sx = ((proj.x + 1) / 2) * innerWidth;
    const sy = ((1 - proj.y) / 2) * innerHeight;
    const d = Math.hypot(sx - x, sy - y);
    if (proj.z < 1 && d < bestD) {
      bestD = d;
      best = i;
    }
  }
  // At a red light a tap on a bird of the front wire counts it.
  const counted = best >= 0 ? flock.count(best) : null;
  if (counted) {
    sound.chirp();
    voice.number(counted.n);
    showTally();
    if (counted.n === counted.of) {
      setTimeout(() => {
        const w = NUMBERS[voice.lang][counted.n] || String(counted.n);
        voice.say("counted", { interrupt: false, params: { n: w[0].toUpperCase() + w.slice(1) } });
        flock.flutter();
        sound.join();
      }, 900);
    }
  } else if (best >= 0) {
    flock.poke(best);
    sound.chirp();
  } else {
    flock.flutter();
    sound.chirp();
  }
}

// ---------------------------------------------------------------- the loop

let last = performance.now();
let lastDraw = 0;
let frame = 0;
let sinceItems = 1e9;
let simBumpAt = 0;
let rest = 0; // 0: the birds fly; 1: they sit on the road (the car stands)

function step(now) {
  requestAnimationFrame(step);
  if (now - lastDraw < 1000 / FPS - 4) return;
  lastDraw = now;
  // The car moves by the real time (up to a quarter of a second), so that the heading
  // stays true on a slow frame. The birds take small steps of their own.
  const dt = Math.min(0.25, (now - last) / 1000) * WARP;
  last = now;
  frame++;

  if (mode === "wait" && !needsAsk && now - waitSince > 3000) mode = "sim";
  if (mode === "wait" && needsAsk && woke && now - waitSince > 3000) mode = "sim";

  // The speed of the car, and the birds land when it stands.
  gps.update(dt, now / 1000);
  speedNow = mode === "sim" ? simSpeed.step(dt, car.dist) : gps.value;
  if (speedNow > 2) driveTime += dt;
  const standing = mode === "sim" ? simSpeed.standing : gps.standing;
  // The traffic light: ahead on the road in the pretend drive, at the stop in a real car.
  if (mode === "sim") {
    const toLight = simSpeed.light - car.dist;
    if (simSpeed.wait > 0) signal.red(simSpeed.light, Math.max(0, toLight));
    else if (toLight < 220 && toLight > 0) signal.red(simSpeed.light, toLight);
    else signal.green();
  } else if (standing > 1.5) {
    signal.red(`stop-${Math.round(car.dist)}`, null);
  } else if (speedNow > 1.5) {
    signal.green();
  }
  const restWant = standing > 1.5 && time() > liftUntil ? 1 : 0;

  // A red light: the birds sit on the wire. The first stop tells how to count them; the
  // second, how to take off on green. When the car starts, the flock takes off: right
  // after a release on green, with a burst and one more bird.
  const nowS = time();
  if (mode === "real") pushFor = motion.push > 0.9 ? pushFor + dt : 0;
  const armed = standing > 1.5 && nowS - startedAt > 6 && mode !== "wait";
  if (armed && !parked) {
    parked = true;
    stops++;
    tallyEl.hidden = true;
  }
  if (parked) {
    const started = mode === "sim" ? simSpeed.speed > 0.1 : speedNow > 1.2 || pushFor > 0.25;
    if (started) {
      parked = false;
      startedAt = nowS;
      liftUntil = nowS + 4;
      const how = launch.start(nowS);
      flock.launch(how === "perfect");
      readyEl.className = "";
      tallyEl.hidden = true;
      if (how === "perfect") {
        flock.add(0);
        sound.join();
        save();
        showCount(true);
        voice.say("perfect", { interrupt: true });
        lastTalk = nowS;
      }
    } else if (launch.tick(nowS) === "early") {
      flock.ready(0);
      readyEl.className = "";
      if (earlySaid !== stops) voice.say("early", { interrupt: true });
      earlySaid = stops;
    }
    if (woke && standing > 2.5) {
      if (stops === 1) voice.say("red", { once: true });
      else if (stops >= 2) voice.say("launch", { once: true });
    }
  }
  if (woke && !guess && speedNow > 5 && time() - lastTalk > 120) {
    voice.say("idle");
    lastTalk = time();
  }

  // The turn of the car: in the pretend drive, the bend of the road at this speed.
  if (mode === "real") {
    if (gps.courseAt !== lastCourseAt) {
      lastCourseAt = gps.courseAt;
      heading.course(gps.course, speedNow, gps.courseAt);
    }
    heading.step(dt, motion.turn(), speedNow, now / 1000);
    turnNow = heading.rate;
    turnDraw = heading.draw;
  } else if (mode === "sim") {
    turnNow = THREE.MathUtils.radToDeg(script.curvature(car.dist) * speedNow);
    turnDraw = turnNow;
  } else {
    turnNow = 0;
    turnDraw = 0;
  }
  if (mode === "real" && woke) startGps();
  if (rest > 0.5 && restWant === 0 && speedNow > 1.5) sound.flap(0.7);
  if (restWant === 0 && speedNow > 1.5) rest = 0;
  else rest += (restWant - rest) * (1 - Math.exp(-dt / 0.8));

  const ds = speedNow * dt;
  const hm = car.heading + THREE.MathUtils.degToRad(turnNow) * dt * 0.5;
  const [fx, fz] = fwd(hm);
  car.x += fx * ds;
  car.z += fz * ds;
  car.heading += THREE.MathUtils.degToRad(turnNow) * dt;
  if (mode === "sim") {
    const b = script.bumpBetween(car.dist, car.dist + ds);
    if (b) bumped(b);
  }
  car.dist += ds;
  recentre();
  buildRoad();

  sinceItems += dt;
  if (sinceItems > 0.5) {
    sinceItems = 0;
    placeItems();
  } else if (frame % 10 === 0) clearRoad();

  // The camera: in the car, the eyes forward.
  camera.position.set(car.x, EYE, car.z);
  camera.rotation.set(0, 0, 0);
  camera.rotation.y = car.heading;
  camera.rotateX(THREE.MathUtils.degToRad(2));
  rig.position.set(car.x, 0, car.z);
  rig.rotation.set(0, car.heading, 0);
  sky.position.copy(camera.position);
  hillRing.position.set(car.x, 0, car.z);
  ground.position.set(car.x, 0, car.z);
  groundUniforms.offset.value.set(car.offsetX, car.offsetZ);
  sun.position.set(car.x + sunDir.x * 250, sunDir.y * 250, car.z + sunDir.z * 250);
  sun.target.position.set(car.x + fx * 50, 0, car.z + fz * 50);

  flock.update(dt, turnDraw, speedNow, rest);
  showTags();
  checkGuess();
  marker.update(dt);
  signal.update(dt);
  if (countShown && time() - countShown > 3) {
    count.classList.remove("on");
    countShown = 0;
  }

  grade.render(scene, camera);
  if (frame % 6 === 0) {
    showCamera();
    showDebug();
  }
}

showCount(false);
requestAnimationFrame(step);

// For the play-tests in a browser: a look at the state, and nothing that changes it.
window.flockAhead = {
  get parked() {
    return parked;
  },
  get sim() {
    return { wait: simSpeed.wait, react: simSpeed.react, toLight: simSpeed.light - car.dist };
  },
  birdOnScreen(i) {
    const b = flock.birds[i];
    const v = b.p.clone().applyMatrix4(rig.matrixWorld).project(camera);
    return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight, front: b.front, counted: b.counted };
  },
  get tally() {
    return flock.tally;
  },
  get launchState() {
    return launch.state;
  },
  get said() {
    return voice.last;
  },
  get hoping() {
    return flock.hoping;
  },
  get mode() {
    return mode;
  },
  get birds() {
    return flock.birds.length;
  },
  get heading() {
    return headingDeg();
  },
  get guess() {
    return guess && guess.kind;
  },
  get turn() {
    return turnNow;
  },
  get items() {
    return items.length;
  },
  get dist() {
    return car.dist;
  },
  get speed() {
    return speedNow;
  },
  get gps() {
    return gps.source;
  },
  get rest() {
    return rest;
  },
  get lift() {
    return Math.max(0, liftUntil - time());
  },
  get driveTime() {
    return driveTime;
  },
  get hands() {
    return hands && { ...hands, waves: wavesSeen.slice() };
  },
  ahead: (d) => curvatureAhead(d),
  draws: () => ({ ...renderer.info.render }),
  flock,
  camera,
  rig,
};

// Updates: the service worker opens the game from the saved copy and gets a new version in the
// background. When the new version takes control, reload at a good time: in the first seconds
// after the start (nothing is lost yet), or when the game comes back after a long break. Each
// time the game comes back on the screen, it asks for a new version.
const UPDATE_START_MS = 15000;
const UPDATE_BREAK_MS = 15 * 60 * 1000;
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  const sw = navigator.serviceWorker;
  const hadController = Boolean(sw.controller); // none: the first install, the files are new already
  let updateReady = false;
  let hiddenSince = null;
  sw.addEventListener("controllerchange", () => {
    if (!hadController) return;
    updateReady = true;
    if (performance.now() < UPDATE_START_MS) location.reload();
  });
  sw.register("./sw.js").then((reg) => {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        hiddenSince = Date.now();
        return;
      }
      const away = hiddenSince == null ? 0 : Date.now() - hiddenSince;
      hiddenSince = null;
      if (updateReady && away >= UPDATE_BREAK_MS) location.reload();
      else reg.update().catch(() => {});
    });
  }).catch(() => {});
}
