// The snow in the air of Đảo tuyết: snowflakes that fall, snowballs that fly, and small bits of snow and light.
// One canvas over the island draws all of them. The colors are in css/snow.css, and the ball is a picture.

import { snowFile } from '../logic/snow.js';

const FLAKES = 34;
const FLY_S = 0.5;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function snowFx(canvas) {
  const g = canvas.getContext('2d');
  const flakes = Array.from({ length: calm() ? 0 : FLAKES }, () => ({ x: Math.random(), y: Math.random(), r: 1.4 + Math.random() * 2.6, v: 0.03 + Math.random() * 0.05, a: Math.random() * 6 }));
  const style = getComputedStyle(canvas), color = Object.fromEntries(['white', 'shade', 'gold'].map((c) => [c, style.getPropertyValue(`--sn-${c}`)]));
  const ball = Object.assign(new Image(), { src: snowFile('ball') });
  let bits = [], balls = [], W = 0, H = 0, k = 1;

  const bit = (x, y, o) => { if (bits.length < 260) bits.push({ x, y, vx: 0, vy: 0, fall: 0, life: 0.6, age: 0, r: 4, color: 'white', star: false, ...o }); };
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
    /** A snowball flies from a point to a point. Then land() runs. */
    throwBall(from, to, size, land) { balls.push({ from, to, size, land, age: 0 }); },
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
        g.globalAlpha = Math.min(1, left * 1.8); g.fillStyle = color[b.color];
        if (b.star) star(b.x, b.y, b.r * (0.4 + left * 0.8), b.turn + b.age * 3);
        else { g.beginPath(); g.arc(b.x, b.y, b.r * (0.5 + left * 0.5), 0, 6.29); g.fill(); }
      }
      g.globalAlpha = 1;
      const landed = [];
      balls = balls.filter((b) => { b.age += dt; if (b.age < FLY_S) return true; landed.push(b); return false; });
      for (const b of balls) {
        // The ball goes away from the child: it becomes smaller, and it flies in an arc.
        const t = b.age / FLY_S, x = b.from.x + (b.to.x - b.from.x) * t, y = b.from.y + (b.to.y - b.from.y) * t - Math.sin(t * Math.PI) * H * 0.12, r = b.size * (1.5 - t * 1.05);
        if (ball.complete && ball.naturalWidth) g.drawImage(ball, x - r, y - r, r * 2, r * 2);
      }
      for (const b of landed) b.land();
    },
  };
}
