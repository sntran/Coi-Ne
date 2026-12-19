// The flock: small birds that fly ahead of the car, over the road.
//
// The flock lives in the frame of the car (x to the right, y up, -z forward), so it
// always leads the way. The road and the land turn around it as the car turns. In a
// turn, the flock leans to the inside of the turn, as a real flock would.
//
// Each bird follows three plain boid rules (keep a little apart, fly the same way as the
// birds near you, stay with the group) and one more: stay near a point ahead of the car.
// The first bird is the leader: it has the amber colour, the colour of "look here".
//
// When the car stands (a red light), the flock lands on the road ahead: the birds fold
// their wings, turn this way and that, and hop a little. When the car goes again, they
// take off and fly on.

import * as THREE from "./three/three.module.js";

export const MAX = 60;
const FAR = 26; // metres ahead of the car
const HIGH = 7.5; // metres over the road
const MAX_SPEED = 9; // metres each second, relative to the car
const LAND_FAR = 20; // metres ahead of the car, on the road, when the car stands
const GROUND = 0.2; // the height of a bird that sits on the road

function bodyGeometry() {
  // A small spindle: a beak at the front, a short tail at the back.
  const p = [
    [0, 0, -0.5], [0.14, 0, -0.05], [0, 0.13, -0.08], [-0.14, 0, -0.05], [0, -0.1, -0.05], [0, 0.02, 0.42],
  ];
  const f = [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]];
  const pos = [];
  for (const t of f) for (const i of t) pos.push(...p[i]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function wingGeometry(side) {
  // One flat wing, hinged on the body (x = 0). side: 1 right, -1 left.
  const s = side;
  const pos = [0, 0, -0.2, s * 0.5, 0, -0.1, 0, 0, 0.2, 0, 0, 0.2, s * 0.5, 0, -0.1, s * 0.5, 0, 0.16, s * 0.5, 0, -0.1, s * 0.95, 0, 0.12, s * 0.5, 0, 0.16];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

// shadowMap: the texture of a soft dark disc, for the contact shadow of a bird on the road.
export function makeFlock(art, saved, shadowMap) {
  const P = art.palette;
  const mat = (rough) => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rough, metalness: 0, flatShading: true, side: THREE.DoubleSide });
  const body = new THREE.InstancedMesh(bodyGeometry(), mat(art.materials.feather.roughness), MAX + 1);
  const left = new THREE.InstancedMesh(wingGeometry(-1), mat(art.materials.feather.roughness), MAX + 1);
  const right = new THREE.InstancedMesh(wingGeometry(1), mat(art.materials.feather.roughness), MAX + 1);
  const shadows = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: shadowMap || null, color: 0x000000, transparent: true, opacity: art.rules3d.contactShadow.strength, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 }),
    MAX + 1,
  );
  const group = new THREE.Group();
  for (const m of [body, left, right, shadows]) {
    m.frustumCulled = false;
    m.castShadow = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m);
  }

  const feather = new THREE.Color(P.neutral.feather);
  const featherLight = new THREE.Color(P.neutral.featherLight);
  const amber = new THREE.Color(P.accent.amber);
  const paint = new THREE.Color(P.neutral.paint);
  const birds = [];

  // The place of a bird near the leader: behind it and to the sides, in a loose cloud.
  function slotOf(i) {
    const a = i * 2.39996; // the golden angle: the places spread out evenly
    const r = Math.sqrt(i) * 1.15;
    return new THREE.Vector3(Math.cos(a) * r * 1.4, Math.sin(a) * r * 0.5 + (Math.random() - 0.5), 1.5 + r * 0.6 + Math.random() * 1.5);
  }

  function add(from) {
    if (birds.length >= MAX) return null;
    const i = birds.length;
    const b = {
      p: new THREE.Vector3(),
      v: new THREE.Vector3(0, 0, 0),
      phase: Math.random() * Math.PI * 2,
      flap: 1, // how hard it flaps: 1 is a calm flight
      hop: 0, // a short jump up (a bump or a tap)
      spin: 0, // a roll, after a tap
      fresh: i === 0 ? 0 : from ? 1 : 0, // 1: just joined, so it has the amber colour for a while
      shade: Math.random(),
      glide: Math.random() * 10,
      slot: slotOf(i),
    };
    if (from) b.p.set(from * 42, HIGH + 5, -FAR + 10);
    else b.p.set((Math.random() - 0.5) * 8, HIGH + (Math.random() - 0.5) * 3, -FAR + (Math.random() - 0.5) * 8);
    if (from) b.v.set(-from * MAX_SPEED, 0, 0);
    birds.push(b);
    return b;
  }

  // The bird that a guess can win. It flies from the flock to the sign of the guess on the
  // road and waits there. A right guess: it joins the flock. A miss: it flies away.
  let hope = null;
  function makeHope(side) {
    const from = birds[0] ? birds[0].p : new THREE.Vector3(0, HIGH, -FAR);
    hope = {
      p: from.clone(),
      v: new THREE.Vector3(side * 4, 3, 0),
      phase: Math.random() * Math.PI * 2,
      flap: 2.6,
      hop: 0,
      spin: 0,
      fresh: 1,
      shade: Math.random(),
      glide: 0,
      slot: slotOf(birds.length),
      target: null, // where it waits: in the frame of the flock
      leave: 0, // seconds since it began to fly away; 0: it does not leave
      side,
    };
  }

  const start = Math.max(5, Math.min(MAX, saved | 0));
  for (let i = 0; i < start; i++) add(0);

  const anchor = new THREE.Vector3(0, HIGH, -FAR);
  const tmp = new THREE.Vector3();
  const sep = new THREE.Vector3();
  const ali = new THREE.Vector3();
  const coh = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  const w4 = new THREE.Matrix4();
  const w5 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const q2 = new THREE.Quaternion();
  const e = new THREE.Euler();
  const scale = new THREE.Vector3(1.5, 1.5, 1.5);
  const big = new THREE.Vector3(2.4, 2.4, 2.4); // the leader
  const hopeSize = new THREE.Vector3(3.6, 3.6, 3.6); // the bird that a guess can win: big, so the child sees it
  const dir = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const look = new THREE.Matrix4();
  const color = new THREE.Color();

  // turn: the turn of the car in degrees each second (positive to the left).
  // speed: the speed of the car, m/s. rest: 0 in flight, 1 on the road (the car stands).
  // The moves are made in small steps, so that a slow frame does not throw the birds.
  let rest = 0;
  let follow = 0;
  let followWant = 0;
  let swoopX = 0; // a swoop to the side of a guess: metres, back to 0 in a second or two
  let swoopY = 0;
  function update(dt, turn, speed, restNow = 0) {
    // Take off: all birds flap hard and go up, from the front of the flock to the back.
    if (rest > 0.5 && restNow <= 0.5) {
      for (const b of birds) {
        b.flap = 2.6;
        b.v.y += 2 + Math.random() * 2;
      }
    }
    rest = restNow;
    const steps = Math.max(1, Math.ceil(dt / 0.034));
    for (let k = 0; k < steps; k++) {
      move(dt / steps, turn);
      moveHope(dt / steps);
    }
    draw(speed);
  }

  // How much a bird sits on the road: 0 in the air, 1 on the road.
  const landed = (b) => rest * THREE.MathUtils.clamp(1 - (b.p.y - GROUND) / 1.5, 0, 1);

  function move(dt, turn) {
    // The flock leans to the inside of a turn. On the road, it waits ahead of the car.
    const lean = THREE.MathUtils.clamp(-turn * 0.8, -8, 8) * (1 - rest);
    // A hand in the camera: the flock follows it a little to the side.
    follow += (followWant - follow) * Math.min(1, dt * 2);
    const fade = Math.exp(-dt / 0.7);
    swoopX *= fade;
    swoopY *= fade;
    anchor.x += (lean + (follow + swoopX) * (1 - rest) - anchor.x) * Math.min(1, dt * 2.2);
    anchor.y = HIGH + (GROUND - HIGH) * rest + swoopY * (1 - rest);
    anchor.z = -FAR + (FAR - LAND_FAR) * rest;
    const floor = 3.5 + (GROUND - 3.5) * rest;
    const n = birds.length;
    for (let i = 0; i < n; i++) {
      const b = birds[i];
      sep.set(0, 0, 0);
      ali.set(0, 0, 0);
      let near = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const o = birds[j];
        tmp.subVectors(b.p, o.p);
        const d2 = tmp.lengthSq();
        if (d2 > 36) continue;
        near++;
        if (d2 < 3.2) sep.addScaledVector(tmp, 1 / Math.max(0.05, d2));
        ali.add(o.v);
      }
      const acc = tmp.set(0, 0, 0);
      acc.addScaledVector(sep, 8);
      if (near) acc.addScaledVector(ali.multiplyScalar(1 / near).sub(b.v), 0.8);
      // Each bird keeps its own place near the leader, and the leader keeps the point
      // ahead of the car. Thus the flock has a shape, and it stays in view.
      const want = coh.copy(i === 0 ? anchor : birds[0].p);
      if (i !== 0) {
        // On the road, the birds stand side by side: no one over another.
        want.x += b.slot.x * (1 - 0.35 * rest);
        want.y += b.slot.y * (1 - rest);
        want.z += b.slot.z * (1 - 0.5 * rest);
        if (rest > 0) want.y = Math.max(want.y, GROUND);
      }
      want.sub(b.p);
      // On the road a bird moves to its place only in a hop.
      const onRoad = landed(b) > 0.8 && b.hop === 0;
      acc.addScaledVector(want, (i === 0 ? 2.4 : 1.3) * (onRoad ? 0.05 : 1));
      acc.addScaledVector(b.v, -0.9); // the air slows the bird: no swing back and forth
      if (b.p.y < floor) acc.y += (floor - b.p.y) * 6;
      if (b.p.y > 16) acc.y -= (b.p.y - 16) * 3;
      b.v.addScaledVector(acc, dt);
      const s = b.v.length();
      if (s > MAX_SPEED) b.v.multiplyScalar(MAX_SPEED / s);
      b.p.addScaledVector(b.v, dt);
      if (b.p.y < GROUND) {
        b.p.y = GROUND;
        if (b.v.y < 0) b.v.y = 0;
      }
      // A bird on the road does not slide: it stands, and hops to its place. A bird that
      // is far from its place hops there; the others hop a little now and then.
      const l = landed(b);
      if (l > 0.8) {
        const grip = Math.exp(-dt * (b.hop > 0 ? 1.5 : 9));
        b.v.x *= grip;
        b.v.z *= grip;
        const off = Math.hypot(want.x, want.z);
        if (b.hop === 0 && (off > 0.9 ? Math.random() < dt * 2.5 : Math.random() < dt * 0.25)) b.hop = 0.3;
      }

      b.hop = Math.max(0, b.hop - dt * 1.6);
      b.spin = Math.max(0, b.spin - dt * 1.4);
      b.flap += (1 - b.flap) * Math.min(1, dt * 1.5);
      b.fresh = Math.max(0, b.fresh - dt / 8);
      b.phase += dt * (9 + b.flap * 5);
      b.glide += dt * (0.7 + b.shade * 0.4);
    }
  }

  function moveHope(dt) {
    if (!hope) return;
    const b = hope;
    let target = b.target;
    if (b.leave > 0) {
      b.leave += dt;
      target = tmp.set(b.p.x + b.side * 40 + (b.side === 0 ? 30 : 0), b.p.y + 25, b.p.z - 20);
      if (b.leave > 2.5) {
        hope = null;
        return;
      }
    }
    if (target) {
      const acc = coh.subVectors(target, b.p).multiplyScalar(9).addScaledVector(b.v, -5);
      b.v.addScaledVector(acc, dt);
      const s = b.v.length();
      const max = MAX_SPEED * 1.6;
      if (s > max) b.v.multiplyScalar(max / s);
      b.p.addScaledVector(b.v, dt);
    }
    // It sits on the sign when it is there, and flaps while it flies.
    b.perch = b.leave > 0 || !b.target ? 0 : THREE.MathUtils.clamp(1 - b.p.distanceTo(b.target) / 1.5, 0, 1);
    b.flap += (1 - b.flap) * Math.min(1, dt * 1.5);
    b.phase += dt * (9 + b.flap * 5);
    b.glide += dt;
    b.hop = Math.max(0, b.hop - dt * 1.6);
    if (b.perch > 0.9 && b.hop === 0 && Math.random() < dt * 0.4) b.hop = 0.15;
  }

  function draw(speed) {
    const all = hope ? birds.concat([hope]) : birds;
    const n = all.length;
    for (let i = 0; i < n; i++) {
      const b = all[i];
      // Fly the way of the move of the bird, plus the move of the car. On the road, each
      // bird looks its own way.
      const l = b === hope ? b.perch : landed(b);
      dir.set(b.v.x, b.v.y * 0.5, b.v.z - speed);
      if (dir.lengthSq() < 1e-4) dir.set(0, 0, -1);
      dir.normalize();
      if (l > 0) {
        const a = (b.shade - 0.5) * 2.6;
        dir.lerp(tmp.set(Math.sin(a), 0, -Math.cos(a)), l);
        if (dir.lengthSq() < 1e-4) dir.set(0, 0, -1);
        dir.normalize();
      }
      look.lookAt(tmp.set(0, 0, 0), dir, up);
      q.setFromRotationMatrix(look);
      const roll = (THREE.MathUtils.clamp(-b.v.x * 0.06, -0.5, 0.5) + b.spin * b.spin * Math.PI * 2) * (1 - l);
      // A bird that sits holds its head up.
      q.multiply(q2.setFromEuler(e.set(0.45 * l, 0, roll)));
      const hop = Math.sin(b.hop * Math.PI) * 2.2 * (1 - 0.85 * l);
      tmp.set(b.p.x, b.p.y + hop, b.p.z);
      m4.compose(tmp, q, b === hope ? hopeSize : i === 0 ? big : scale);
      body.setMatrixAt(i, m4);
      // Small birds flap in bursts and glide between them. A bump or a tap makes them
      // flap hard.
      const burst = Math.max(0, Math.sin(b.glide * 2.2)) ** 0.5;
      const power = Math.min(2, b.flap) - 1;
      // On the road the wings fold in along the body.
      const beat = (Math.sin(b.phase) * (0.12 + 0.3 * burst + 0.35 * power) + 0.08) * (1 - l) + 0.9 * l;
      const fold = 1 - 0.75 * l;
      w4.makeRotationZ(beat).multiply(w5.makeScale(fold, 1, 1));
      left.setMatrixAt(i, w4.premultiply(m4));
      w4.makeRotationZ(-beat).multiply(w5.makeScale(fold, 1, 1));
      right.setMatrixAt(i, w4.premultiply(m4));
      // The contact shadow, on the road under a bird that is near it.
      const sh = (b === hope ? 0 : rest) * THREE.MathUtils.clamp(1 - (b.p.y - GROUND) / 4, 0, 1) * (i === 0 ? 2.4 : 1.5) * 0.9 * art.rules3d.contactShadow.radius;
      w5.makeScale(sh, 1, sh * 1.2).setPosition(b.p.x, 0.1, b.p.z);
      shadows.setMatrixAt(i, w5);

      // The bird that a guess can win is light, so that it shows on the amber sign.
      if (b === hope) color.copy(paint);
      else if (i === 0) color.copy(amber);
      else color.copy(feather).lerp(featherLight, b.shade * 0.6).lerp(amber, b.fresh);
      body.setColorAt(i, color);
      left.setColorAt(i, color);
      right.setColorAt(i, color);
    }
    for (const m of [body, left, right, shadows]) {
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  // A bump in the road: the birds jump, from the front of the flock to the back.
  function bump(strength) {
    for (const b of birds) {
      const delay = Math.max(0, (b.p.z + FAR) / 20) + Math.random() * 0.08;
      setTimeout(() => {
        b.hop = Math.max(b.hop, 0.35 + strength * 0.65);
        b.flap = 2.5;
      }, delay * 1000);
    }
  }

  // A tap on one bird: it jumps and rolls.
  function poke(i) {
    const b = birds[i];
    if (!b) return;
    b.hop = 1;
    b.spin = 1;
    b.flap = 3;
  }

  // All birds flap a little (a tap that is not on a bird).
  function flutter() {
    for (const b of birds) b.flap = Math.max(b.flap, 1.8);
  }

  // A hello wave of a hand: the birds wave back, one after another from left to right,
  // with a hop and a roll.
  function hello() {
    const left = Math.min(...birds.map((b) => b.p.x));
    for (const b of birds) {
      const delay = (b.p.x - left) / 30 + Math.random() * 0.05;
      setTimeout(() => {
        b.hop = Math.max(b.hop, 0.6);
        b.spin = Math.max(b.spin, 0.7);
        b.flap = 3;
      }, delay * 1000);
    }
  }

  // A guess: the flock swoops at once the way of the guess, so the child sees that the
  // swipe or the wave came through. side: -1 left, 1 right, 0 straight on (up).
  function swoop(side) {
    swoopX = side * 11;
    swoopY = side === 0 ? 5 : 1.5;
    for (const b of birds) {
      b.flap = Math.max(b.flap, 2.6);
      b.v.x += side * 6;
      b.v.y += 2;
    }
  }

  // x: the place of the hand from the child's left (0) to the right (1), or null.
  function followHand(x) {
    followWant = x == null ? 0 : (x - 0.5) * 9;
  }

  return {
    group,
    birds,
    anchor,
    update,
    bump,
    poke,
    flutter,
    hello,
    swoop,
    followHand,
    add: (side) => add(side || (Math.random() < 0.5 ? -1 : 1)),
    // A guess: the bird that it can win flies to the sign. A new guess keeps the same bird.
    hope(side) {
      if (!hope || hope.leave > 0) makeHope(side);
      else hope.side = side;
      hope.flap = 2.6;
    },
    // Where the sign is, in the frame of the flock.
    hopeAt(x, y, z) {
      if (hope && hope.leave === 0) {
        if (!hope.target) hope.target = new THREE.Vector3();
        hope.target.set(x, y, z);
      }
    },
    // A right guess: the bird joins the flock, with the amber colour of a new bird.
    hopeJoin() {
      if (!hope || hope.leave > 0 || birds.length >= MAX) {
        hope = null;
        return add(Math.random() < 0.5 ? -1 : 1);
      }
      const b = hope;
      hope = null;
      b.slot = slotOf(birds.length);
      b.flap = 3;
      b.hop = 0.6;
      delete b.target;
      birds.push(b);
      return b;
    },
    // A miss: the bird flies away.
    hopeLeave() {
      if (hope && hope.leave === 0) {
        hope.leave = 0.001;
        hope.flap = 2.8;
      }
    },
    get hoping() {
      return hope ? (hope.leave > 0 ? "leaving" : hope.perch > 0.8 ? "waiting" : "flying") : null;
    },
  };
}
