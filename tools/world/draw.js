// The drawing engine of the village pictures. It runs in a browser page (tools/world/page.html).
//
// A picture is the mean of many frames. In each frame the sun is at a slightly different place, and the light of the
// sky comes from a different side. So the shadows are soft, the corners are darker, and the edges are smooth.

import * as T from 'three';
import { C, V } from './lib.js';

const renderer = new T.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.outputColorSpace = T.LinearSRGBColorSpace;
renderer.toneMapping = T.NoToneMapping;

/** Paint that takes light from its normal only, so that leaves and thin sheets look soft from both sides. */
export function paint(more = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, ...more });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal; float faceDirection = 1.0;');
  };
  return m;
}

/**
 * Paint for the figures: it shows the gloss of a shape (see Build), with the sky as a soft mirror picture, and a little light at the
 * edge, as on skin, cloth, and fur.
 */
export function rich({ edge = 0.3 } = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float gloss; varying float vGloss;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGloss = gloss;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGloss;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal; float faceDirection = 1.0;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = 1. - .92 * ( vGloss > 1. ? vGloss - 1. : vGloss );')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vGloss > 1. ? .9 : 0.;')
      // The light of the sky already comes from draw(). The mirror picture gives only the gloss.
      .replace('#include <lights_fragment_maps>', T.ShaderChunk.lights_fragment_maps.replace(/iblIrradiance \+= [^;]*;/g, ''))
      .replace('#include <opaque_fragment>', `float rim = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.); outgoingLight += diffuseColor.rgb * rim * ${edge.toFixed(3)} * (.35 + .65 * clamp(normal.y, 0., 1.));\n// A limit for very bright points. Without it, they make white dots in the soft parts of the picture.\noutgoingLight = min(outgoingLight, vec3(1.7));\n#include <opaque_fragment>`);
  };
  return m;
}
/** The mirror picture: a sky with large soft lamps. */
let mirrors = {};
function mirror(night) {
  const id = night ? 'night' : 'day'; if (mirrors[id]) return mirrors[id];
  const s = new T.Scene(), put = (color, power, w, h, p) => { const q = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: C(color).multiplyScalar(power), side: T.DoubleSide })); q.position.set(...p); q.lookAt(0, 0, 0); s.add(q); };
  const dome = new T.Mesh(new T.SphereGeometry(20, 32, 20), new T.ShaderMaterial({ side: T.BackSide, uniforms: { a: { value: C(night ? '#2c3a86' : '#a9d0f0') }, b: { value: C(night ? '#1a2050' : '#fbe9cf') }, c: { value: C(night ? '#141c33' : '#8fa86a') } }, vertexShader: 'varying float y; void main(){ y = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 a, b, c; varying float y; void main(){ gl_FragColor = vec4(y > 0. ? mix(b, a, pow(y, .6)) : mix(b * .7, c * .55, min(1., -y * 4.)), 1.); }' }));
  s.add(dome); if (night) { put('#ffb060', 7, 5, 3, [6, 1, 9]); put('#8fa2ff', 2, 7, 5, [-9, 10, 3]); } else { put('#fff4dc', 9, 7, 6, [-7, 11, 8]); put('#ffffff', 3, 10, 4, [9, 9, 4]); }
  const maker = new T.PMREMGenerator(renderer); mirrors[id] = maker.fromScene(s, 0.02).texture; maker.dispose();
  return mirrors[id];
}

/** Paint that gives light in its own color: a lantern, a fire, or a firework. power: how strong. */
export function shine(power = 1) {
  const m = paint({ emissive: '#ffffff' });
  const first = m.onBeforeCompile;
  m.onBeforeCompile = (s) => { first(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance = vColor.rgb * ${power.toFixed(3)}; diffuseColor.rgb *= .06;`); };
  m.customProgramCacheKey = () => `shine${power}`;
  return m;
}

const quad = new T.Mesh(new T.PlaneGeometry(2, 2));
const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const FULL = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const add = new T.ShaderMaterial({
  uniforms: { a: { value: null }, b: { value: null } },
  vertexShader: FULL,
  fragmentShader: 'uniform sampler2D a, b; varying vec2 u; void main(){ gl_FragColor = texture2D(a, u) + min(texture2D(b, u), vec4(12.)); }',
  blending: T.NoBlending,
});
// From light to color: a soft limit for the bright places, a little glow, and a little more contrast.
const grade = new T.ShaderMaterial({
  uniforms: { t: { value: null }, n: { value: 1 }, ex: { value: 1 }, glow: { value: 0 }, many: { value: 48 }, k: { value: 1 }, px: { value: new T.Vector2() } },
  vertexShader: FULL,
  blending: T.NoBlending,
  fragmentShader: `uniform sampler2D t; uniform float n, ex, glow, many, k; uniform vec2 px; varying vec2 u;
    vec3 neutral(vec3 c){ float x=min(c.r,min(c.g,c.b)); float o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); const float s=.76; if(p<s) return c; float d=1.-s; float q=1.-d*d/(p+d-s); c*=q/p; float g=1.-1./(.15*(p-q)+1.); return mix(c,vec3(q),g); }
    vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055, step(.0031308,c)); }
    void main(){
      vec4 s = texture2D(t,u)/n; vec3 c = s.rgb/max(s.a,.002)*ex;
      if (glow > 0.) { vec3 g = vec3(0.); for (float i=0.;i<many;i++){ float a=i*2.39996, r=sqrt(i/many)*34.*k; g += max(texture2D(t,u+vec2(cos(a),sin(a))*r*px).rgb/n*ex-.78,0.); } c += g/many*glow; }
      c = neutral(c); float l=dot(c,vec3(.2126,.7152,.0722)); c = mix(vec3(l),c,1.04); c = mix(c, c*c*(3.-2.*c), .1);
      gl_FragColor = vec4(srgb(clamp(c,0.,1.)), clamp(s.a,0.,1.)); }`,
});
const pass = (material, target) => {
  quad.material = material;
  renderer.setRenderTarget(target);
  renderer.render(quad, flat);
};
/** A number between 0 and 1 for the frame i, spread evenly (Halton). */
const spread = (i, base) => {
  let f = 1, r = 0, n = i;
  while (n > 0) { f /= base; r += f * (n % base); n = Math.floor(n / base); }
  return r;
};

/**
 * Draw meshes and give the pixels.
 * @param {object} o
 *   cam, width, height (pixels), frames, crop: { x, y, w, h } a part of the picture, exposure, glow, glowPoints (more points for thin lines of light)
 *   show: meshes that we see. hide: meshes that only hold the light and hide what is behind them (for a cutout).
 *   cast: meshes that make a shadow, but that we do not see.
 *   light: { sun: [x, y, z], sunColor, sunPower, sky, ground, skyPower, fill, center, reach, soft, size }
 *   fog: [color, near, far] or null, back: a color, or null for no background
 *   focus: { at: [x, y, z], open } the place that is sharp, and how open the lens is: more open makes the rest softer
 *   night: the mirror picture of the paint `rich` is a night sky
 *   lamps: small lights without a shadow, [[x, y, z], color, power, reach]
 */
export function draw({ cam, width, height, frames = 24, crop = null, exposure = 0.98, glow = 0, glowPoints = 48, show, hide = [], cast = [], light, fog = null, back = null, lamps = [], focus = null, night = false }) {
  const scene = new T.Scene();
  const { x, y, w, h } = crop || { x: 0, y: 0, w: width, h: height };
  const keep = [];
  const put = (mesh, change) => {
    const old = mesh.material;
    keep.push(() => { mesh.material = old; });
    if (change) mesh.material = change(old.clone());
    scene.add(mesh);
  };
  show.forEach((m) => put(m));
  hide.forEach((m) => put(m, (q) => Object.assign(q, { colorWrite: false })));
  cast.forEach((m) => put(m, (q) => Object.assign(q, { colorWrite: false, depthWrite: false })));
  hide.forEach((m) => { m.renderOrder = -1; });
  show.forEach((m) => { m.renderOrder = 0; });
  if (fog) scene.fog = new T.Fog(...fog);
  if (back) scene.background = C(back);
  // Only the paint with gloss gets the mirror picture. With scene.environment, the other paint would take light from it too.
  show.forEach((m) => { if (m.material.isMeshStandardMaterial) m.material.envMap = mirror(night); });
  const lamp = (size) => {
    const l = new T.DirectionalLight('#fff', 1);
    l.castShadow = true;
    l.shadow.mapSize.set(size, size);
    Object.assign(l.shadow.camera, { left: -light.reach, right: light.reach, top: light.reach, bottom: -light.reach, near: 1, far: 160 });
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.035;
    l.target.position.set(...light.center);
    scene.add(l, l.target);
    return l;
  };
  const sun = lamp(light.size || 4096), sky = lamp((light.size || 4096) / 2);
  scene.add(new T.HemisphereLight(light.sky || '#dcecf5', light.ground, light.fill));
  for (const [at, color, power, reach] of lamps) { const p = new T.PointLight(color, power, reach, 1.6); p.position.set(...at); scene.add(p); }
  const near = { minFilter: T.NearestFilter, magFilter: T.NearestFilter };
  const one = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, ...near });
  let sum = new T.WebGLRenderTarget(w, h, { type: T.FloatType, depthBuffer: false, ...near });
  let next = sum.clone();
  renderer.setClearColor(0x000000, 0);
  renderer.setRenderTarget(sum);
  renderer.clear();
  const center = V(...light.center), way = V(...light.sun).normalize(), soft = light.soft || 0.065;
  const eye = cam.position.clone(), turn = cam.quaternion.clone(), side = V(1, 0, 0).applyQuaternion(turn), top = V(0, 1, 0).applyQuaternion(turn), look = V(0, 0, -1).applyQuaternion(turn);
  const sharp = focus && eye.clone().addScaledVector(look, V(...focus.at).sub(eye).dot(look));
  for (let i = 0; i < frames; i++) {
    const a = spread(i + 1, 2), b = spread(i + 1, 3), c = spread(i + 1, 5), d = spread(i + 1, 7);
    sun.position.copy(center).addScaledVector(way.clone().add(V(a - 0.5, b - 0.5, c - 0.5).multiplyScalar(soft)).normalize(), 80);
    sun.color.set(light.sunColor);
    sun.intensity = light.sunPower;
    const th = 6.28318 * c, rad = Math.sqrt(d * 0.94), up = Math.sqrt(1 - rad * rad);
    sky.position.copy(center).addScaledVector(V(rad * Math.cos(th), up, rad * Math.sin(th)), 80);
    sky.color.copy(C(light.skyTop || '#bcd9f2')).lerp(C(light.skyEdge || '#fff0d8'), rad * 0.75);
    sky.intensity = light.skyPower;
    // The lens is at a different place in each frame, and it looks at the same point. So only this distance is sharp.
    if (sharp) { const r = Math.sqrt(spread(i + 1, 11)) * focus.open, q = 6.28318 * spread(i + 1, 13); cam.position.copy(eye).addScaledVector(side, Math.cos(q) * r).addScaledVector(top, Math.sin(q) * r); cam.up.copy(top); cam.lookAt(sharp); cam.updateMatrixWorld(); }
    cam.setViewOffset(width, height, x + a - 0.5, y + b - 0.5, w, h);
    renderer.setRenderTarget(one);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, cam);
    add.uniforms.a.value = sum.texture;
    add.uniforms.b.value = one.texture;
    pass(add, next);
    [sum, next] = [next, sum];
  }
  if (sharp) { cam.position.copy(eye); cam.quaternion.copy(turn); cam.updateMatrixWorld(); }
  cam.clearViewOffset();
  const out = new T.WebGLRenderTarget(w, h, { depthBuffer: false, ...near });
  Object.assign(grade.uniforms, { t: { value: sum.texture }, n: { value: frames }, ex: { value: exposure }, glow: { value: glow }, many: { value: glowPoints }, k: { value: width / 412 }, px: { value: new T.Vector2(1 / w, 1 / h) } });
  pass(grade, out);
  const raw = new Uint8Array(w * h * 4);
  renderer.readRenderTargetPixels(out, 0, 0, w, h, raw);
  // The first row of WebGL is the last row of a picture.
  const data = new Uint8ClampedArray(raw.length);
  for (let r = 0; r < h; r++) data.set(raw.subarray((h - 1 - r) * w * 4, (h - r) * w * 4), r * w * 4);
  [one, sum, next, out].forEach((q) => q.dispose());
  sun.shadow.map?.dispose();
  sky.shadow.map?.dispose();
  keep.forEach((f) => f());
  return { width: w, height: h, data };
}

/** Put a soft shadow under a cutout. floor: the light floor with the shadow, bare: the same floor without it. fade: the part at the edge of the picture where a long shadow ends softly. */
export function withShadow(cut, floor, bare, [r, g, b] = [58, 38, 40], power = 0.9, fade = 0) {
  const { data, width, height } = cut;
  for (let i = 0; i < data.length; i += 4) {
    const lum = (q) => q.data[i] * 0.3 + q.data[i + 1] * 0.59 + q.data[i + 2] * 0.11 + 1;
    const x = (i / 4) % width, y = Math.floor(i / 4 / width), edge = fade ? Math.min(1, Math.min(x, y, width - 1 - x, height - 1 - y) / (fade * width)) : 1;
    const dark = Math.min(1, Math.max(0, (1 - lum(floor) / lum(bare)) * 1.35 - 0.02)) * power * edge;
    const a = data[i + 3] / 255, s = dark * (1 - a), all = a + s;
    if (!all) continue;
    [r, g, b].forEach((q, k) => { data[i + k] = (data[i + k] * a + q * s) / all; });
    data[i + 3] = all * 255;
  }
  return cut;
}

/** The smallest box around the pixels that are not empty: { x, y, w, h }. */
export function boxOf({ width, height, data }, limit = 6) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > limit) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return x1 < 0 ? { x: 0, y: 0, w: 1, h: 1 } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Cut a part out of a picture. */
export function cutBox(q, { x, y, w, h }) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let r = 0; r < h; r++) data.set(q.data.subarray(((y + r) * q.width + x) * 4, ((y + r) * q.width + x + w) * 4), r * w * 4);
  return { width: w, height: h, data };
}

/** Put pictures next to each other: list of [picture, x, y]. */
export function sheetOf(width, height, list) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (const [q, x, y] of list) for (let r = 0; r < q.height; r++) data.set(q.data.subarray(r * q.width * 4, (r + 1) * q.width * 4), ((y + r) * width + x) * 4);
  return { width, height, data };
}

/** The picture as a WebP file (base64). */
export async function webp({ width, height, data }, quality = 0.84) {
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext('2d').putImageData(new ImageData(data, width, height), 0, 0);
  return base64(canvas, { type: 'image/webp', quality });
}

async function base64(canvas, type) {
  const bytes = new Uint8Array(await (await canvas.convertToBlob(type)).arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
}

/** A smaller square PNG file (base64), with round corners if wanted. */
export async function smallPng({ width, height, data }, size, round) {
  const all = new OffscreenCanvas(width, height), canvas = new OffscreenCanvas(size, size), g = canvas.getContext('2d');
  all.getContext('2d').putImageData(new ImageData(data, width, height), 0, 0);
  if (round) { g.beginPath(); g.roundRect(0, 0, size, size, size * 0.22); g.clip(); }
  g.imageSmoothingQuality = 'high';
  g.drawImage(all, 0, 0, size, size);
  return base64(canvas, { type: 'image/png' });
}
