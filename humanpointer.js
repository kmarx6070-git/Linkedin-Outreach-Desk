// Outreach Desk · human-like pointer paths.
// Pure maths with no browser APIs, so it runs in the extension's background worker and can be tested on its own.
// A path is a list of points. Each point has x, y and dt (milliseconds to wait before moving there).
(function (root) {
"use strict";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (rng, a, b) => a + rng() * (b - a);
const gauss = rng => { let u = 0, v = 0; while (u === 0) u = rng(); while (v === 0) v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const minJerk = t => t * t * t * (10 - 15 * t + 6 * t * t); // slow start, fast middle, slow finish, like a real hand
const bez = (a, b, c, d, t) => { const m = 1 - t; return { x: m * m * m * a.x + 3 * m * m * t * b.x + 3 * m * t * t * c.x + t * t * t * d.x, y: m * m * m * a.y + 3 * m * m * t * b.y + 3 * m * t * t * c.y + t * t * t * d.y }; };

// Where inside the button to land: near the middle, never the exact centre, never on the very edge.
function landingPoint(rect, rng) {
  rng = rng || Math.random;
  const mx = Math.min(6, rect.width / 4), my = Math.min(5, rect.height / 4);
  return {
    x: clamp(rect.left + rect.width / 2 + gauss(rng) * rect.width * 0.16, rect.left + mx, rect.left + rect.width - mx),
    y: clamp(rect.top + rect.height / 2 + gauss(rng) * rect.height * 0.16, rect.top + my, rect.top + rect.height - my)
  };
}

// One smooth sweep from a to b, bowed to one side, with a faint wobble that fades out so it still lands on target.
function sweep(a, b, o) {
  const rng = o.rng, W = Math.max(8, o.targetWidth || 40);
  const dx = b.x - a.x, dy = b.y - a.y, D = Math.hypot(dx, dy);
  if (D < 2) return [{ x: b.x, y: b.y, dt: Math.round(rnd(rng, 8, 16)) }];
  const ux = dx / D, uy = dy / D, nx = -uy, ny = ux;
  const T = clamp((o.fast ? 90 : 170) + (o.fast ? 60 : 135) * Math.log2(D / W + 1), o.fast ? 90 : 180, 1700) * rnd(rng, 0.85, 1.25); // Fitts's law
  const bow = (rng() < 0.5 ? -1 : 1) * rnd(rng, 0.04, 0.2) * D;
  const c1 = { x: a.x + dx * rnd(rng, 0.18, 0.4) + nx * bow * rnd(rng, 0.6, 1.2), y: a.y + dy * rnd(rng, 0.18, 0.4) + ny * bow * rnd(rng, 0.6, 1.2) };
  const c2 = { x: a.x + dx * rnd(rng, 0.6, 0.85) + nx * bow * rnd(rng, -0.3, 0.6), y: a.y + dy * rnd(rng, 0.6, 0.85) + ny * bow * rnd(rng, -0.3, 0.6) };
  const pts = []; let t = 0, wx = 0, wy = 0;
  while (t < T) {
    const step = rnd(rng, 7, 17); t = Math.min(T, t + step);
    const tau = t / T, p = bez(a, c1, c2, b, minJerk(tau)), fade = Math.pow(1 - tau, 0.7);
    wx = wx * 0.8 + gauss(rng) * 0.35; wy = wy * 0.8 + gauss(rng) * 0.35;
    pts.push({ x: p.x + wx * fade, y: p.y + wy * fade, dt: Math.round(step) });
  }
  pts[pts.length - 1].x = b.x; pts[pts.length - 1].y = b.y;
  return pts;
}

// A long move sometimes runs a little past the target and comes back, the way hands do.
function fullPath(a, b, o) {
  const rng = o.rng, D = Math.hypot(b.x - a.x, b.y - a.y);
  if (D > 180 && rng() < 0.3) {
    const ux = (b.x - a.x) / D, uy = (b.y - a.y) / D, over = rnd(rng, 6, 16);
    const mid = { x: b.x + ux * over - uy * gauss(rng) * 3, y: b.y + uy * over + ux * gauss(rng) * 3 };
    const first = sweep(a, mid, o), pause = { x: mid.x, y: mid.y, dt: Math.round(rnd(rng, 40, 120)) };
    return first.concat([pause], sweep(mid, b, { rng, targetWidth: o.targetWidth, fast: true }));
  }
  return sweep(a, b, o);
}

// Everything needed for one click: the route, how long to hover, how long to hold the button down.
function planClick(from, rect, o) {
  o = o || {}; const rng = o.rng || Math.random;
  const to = landingPoint(rect, rng);
  return {
    to,
    moves: fullPath(from, to, { rng, targetWidth: Math.min(rect.width, rect.height) }),
    dwell: Math.round(clamp(rnd(rng, 70, 190) + Math.abs(gauss(rng)) * 60, 60, 420)),
    hold: Math.round(clamp(75 + gauss(rng) * 22, 38, 160)),
    settle: Math.round(rnd(rng, 0, 2)) // 0 to 2 tiny movements while hovering
  };
}

// Where the pointer is assumed to be before its first move on a page: somewhere in the upper right, where hands rest.
const startPoint = (vw, vh, rng) => { rng = rng || Math.random; return { x: vw * rnd(rng, 0.5, 0.9), y: vh * rnd(rng, 0.1, 0.4) }; };

const api = { landingPoint, planClick, fullPath, sweep, startPoint, minJerk };
if (typeof module !== "undefined" && module.exports) module.exports = api;
root.ODPointer = api;
})(typeof self !== "undefined" ? self : this);
