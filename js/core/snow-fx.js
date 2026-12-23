// The snow in the air of Đảo tuyết: snowflakes that fall, snowballs that fly, smoke, fire flowers in the sky, and small
// bits of snow and light.
// One canvas over the island draws all of them. The colors are in css/snow.css, and the ball is a picture.

import { snowFile } from '../logic/snow.js';

const FLAKES = 60;
const FLY_S = 0.5;
/** The colors of the fire flowers (css/snow.css). */
const FIRE = ['gold', 'fire1', 'fire2', 'fire3', 'fire4'];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function snowFx(canvas) {
  const g = canvas.getContext('2d');
  const flakes = Array.from({ length: calm() ? 0 : FLAKES }, () => ({ x: Math.random(), y: Math.random(), r: 1.4 + Math.random() * 2.6, v: 0.03 + Math.random() * 0.05, a: Math.random() * 6 }));
  const style = getComputedStyle(canvas), color = Object.fromEntries(['white', 'shade', ...FIRE].map((c) => [c, style.getPropertyValue(`--sn-${c}`)]));
  const ball = Object.assign(new Image(), { src: snowFile('ball') });
  let bits = [], balls = [], rockets = [], W = 0, H = 0, k = 1;

  const bit = (x, y, o) => { if (bits.length < 420) bits.push({ x, y, vx: 0, vy: 0, fall: 0, life: 0.6, age: 0, r: 4, color: 'white', star: false, ...o }); };
  const star = (x, y, r, turn) => {
    g.beginPath();
    for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.36 : r, a = turn + (i * Math.PI) / 4; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.fill();
  };

  return {
    size(w, h) {
      if (w === W && h === H) return;
      W = w; H = h; k = Math.min(1.5, devicePixelRatio || 1);
      canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
    },
    /** A snowball flies from a point to a point. Then land() runs. near: it starts at the child and becomes smaller. */
    throwBall(from, to, size, land, near = true) { balls.push({ from, to, size, land, near, age: 0 }); },
    /** A rocket goes up from a point, and a fire flower opens in the sky. bang() runs at that moment. */
    rocket(x, y, up, size, bang) { rockets.push({ x, y, up, size, bang, way: (Math.random() - 0.5) * up * 0.35, age: 0, color: FIRE[Math.floor(Math.random() * FIRE.length)] }); },
    /** Smoke or steam: soft balls that go up. */
    smoke(x, y, size) { if (!calm()) bit(x, y, { vx: size * (0.3 + Math.random() * 0.5), vy: -size * 2.2, life: 1.8, r: size * (0.5 + Math.random() * 0.3), color: 'white', grow: 1.6, thin: 0.5 }); },
    /** Snow that falls from a tree. */
    shed(x, y, wide, size) { for (let i = 0; i < 16; i++) bit(x + (Math.random() - 0.5) * wide * 2, y + (Math.random() - 0.5) * wide, { vx: (Math.random() - 0.5) * size * 2, vy: size * Math.random(), fall: size * 9, life: 0.5 + Math.random() * 0.5, r: size * (0.1 + Math.random() * 0.2), color: i % 3 ? 'white' : 'shade' }); },
    /** A snowball breaks. */
    splat(x, y, size) {
      for (let i = 0; i < 20; i++) { const a = Math.random() * 6.28, v = size * (1.2 + Math.random() * 3.2); bit(x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - size * 2.2, fall: size * 11, life: 0.45 + Math.random() * 0.35, r: size * (0.07 + Math.random() * 0.13), color: i % 3 ? 'white' : 'shade' }); }
    },
    /** Small lights, for example behind a hand or around a friend that wakes. */
    sparkle(x, y, n = 1, far = 8, tint = 'gold') {
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = far * (0.5 + Math.random() * 2); bit(x + (Math.random() - 0.5) * far, y + (Math.random() - 0.5) * far, { vx: Math.cos(a) * v, vy: Math.sin(a) * v + 8, life: 0.45 + Math.random() * 0.5, r: 3.5 + Math.random() * 5, color: tint, star: true, turn: Math.random() * 3 }); }
    },
    frame(dt) {
      if (!W) return;
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, W, H);
      g.fillStyle = color.white; g.globalAlpha = 0.85;
      for (const f of flakes) {
        f.y += f.v * dt; f.a += dt;
        if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
        g.beginPath(); g.arc((f.x + Math.sin(f.a) * 0.012) * W, f.y * H, f.r, 0, 6.29); g.fill();
      }
      bits = bits.filter((b) => (b.age += dt) < b.life);
      for (const b of bits) {
        b.vy += b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        const left = 1 - b.age / b.life;
        g.globalAlpha = Math.min(1, left * 1.8) * (b.thin || 1); g.fillStyle = color[b.color];
        if (b.star) star(b.x, b.y, b.r * (0.4 + left * 0.8), b.turn + b.age * 3);
        else { g.beginPath(); g.arc(b.x, b.y, b.r * (b.grow ? 1 + (1 - left) * b.grow : 0.5 + left * 0.5), 0, 6.29); g.fill(); }
      }
      g.globalAlpha = 1;
      const landed = [], bang = [];
      rockets = rockets.filter((r) => { r.age += dt; if (r.age < 0.75) return true; bang.push(r); return false; });
      g.fillStyle = color.gold;
      for (const r of rockets) {
        const t = r.age / 0.75, q = 1 - (1 - t) ** 2, x = r.x + r.way * q, y = r.y - r.up * q;
        star(x, y, r.size * 0.16, r.age * 9);
        bit(x, y, { vx: (Math.random() - 0.5) * 30, vy: 40, life: 0.35, r: r.size * 0.08, color: 'gold', star: true, turn: t });
      }
      for (const r of bang) {
        for (let i = 0; i < 44; i++) { const a = (i / 22) * Math.PI * 2, v = r.size * (i < 22 ? 2.6 : 1.5) * (0.92 + Math.random() * 0.16); bit(r.x + r.way, r.y - r.up, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, fall: r.size * 1.4, life: 1 + Math.random() * 0.4, r: r.size * 0.12, color: i < 22 ? r.color : 'gold', star: true, turn: a }); }
        r.bang?.();
      }
      balls = balls.filter((b) => { b.age += dt; if (b.age < FLY_S) return true; landed.push(b); return false; });
      for (const b of balls) {
        // The ball goes away from the child: it becomes smaller, and it flies in an arc.
        const t = b.age / FLY_S, x = b.from.x + (b.to.x - b.from.x) * t, y = b.from.y + (b.to.y - b.from.y) * t - Math.sin(t * Math.PI) * (b.near ? H * 0.12 : b.size * 3), r = b.size * (b.near ? 1.5 - t * 1.05 : 0.8);
        if (ball.complete && ball.naturalWidth) g.drawImage(ball, x - r, y - r, r * 2, r * 2);
      }
      for (const b of landed) b.land();
    },
  };
}
