// A river's edge: a wall with its cap, railing and benches, a bank with stones, and the lamps behind both. Reads a file from `areas/<area>/edges`. Height 0 is the river.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { glb, shape } from "./tools.mjs";

const KY = 111320, black = "metal #26292b", planks = "paint #8c857a", hull = "paint #4a4c4d", light = "concrete #c9c4b8", lit = "lamp #ffe9c4", stones = ["stone #7d7a73", "stone #68655f", "stone #8d887e"];
/** An outline cut into triangles, as in game.mjs. Kept here too, so this file and tools.mjs work anywhere. */
export function triangles(ring) {
  const left = ring.map((_, i) => i), out = [], cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  while (left.length > 3) {
    const n = left.length; let cut = -1;
    for (let k = 0; k < n && cut < 0; k++) { const [a, b, c] = [left[(k + n - 1) % n], left[k], left[(k + 1) % n]].map((i) => ring[i]); if (cross(a, b, c) > 1e-9 && !left.some((i) => { const p = ring[i]; return p !== a && p !== b && p !== c && cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0; })) cut = k; }
    if (cut < 0) cut = left.findIndex((_, k) => Math.abs(cross(ring[left[(k + n - 1) % n]], ring[left[k]], ring[left[(k + 1) % n]])) < 1e-6);
    if (cut < 0) cut = 0; else if (Math.abs(cross(ring[left[(cut + n - 1) % n]], ring[left[cut]], ring[left[(cut + 1) % n]])) >= 1e-6) out.push([left[(cut + n - 1) % n], left[cut], left[(cut + 1) % n]]);
    left.splice(cut, 1);
  }
  out.push(left); return out;
}
/** The same numbers every time, so the stones never move. */
const dice = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

/** Spots along a line, by meters from its start and meters inland, which is on the right. Corners are mitred, so strips stay whole. */
const lineOf = (q) => {
  const far = [0]; for (let i = 1; i < q.length; i++) far.push(far[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const way = q.slice(1).map((p, i) => { const l = far[i + 1] - far[i]; return [(p[0] - q[i][0]) / l, (p[1] - q[i][1]) / l]; });
  const bend = q.map((_, i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i)], n = [a[1] + b[1], -a[0] - b[0]], l = Math.max(0.6, (n[0] * b[1] - n[1] * b[0]) / 2) * 2; return [n[0] / l, n[1] / l]; });
  const spot = (t, off = 0) => { let i = far.findIndex((f) => f >= t) - 1; if (i < 0) i = t <= 0 ? 0 : way.length - 1; const k = Math.max(0, Math.min(1, (t - far[i]) / (far[i + 1] - far[i]))), n = [0, 1].map((j) => bend[i][j] * (1 - k) + bend[i + 1][j] * k); return [0, 1].map((j) => q[i][j] * (1 - k) + q[i + 1][j] * k + n[j] * off); };
  return { long: far.at(-1), far, spot };
};
/** How much higher an edge is at a spot along it, from [meters, meters] pairs. */
const riseAt = (d, t) => { const r = d.wall?.rise ?? [[0, 0]]; for (let i = 1; i < r.length; i++) if (t <= r[i][0]) { const [[a, b], [c, e]] = [r[i - 1], r[i]]; return b + ((e - b) * Math.max(0, t - a)) / (c - a); } return r.at(-1)[1]; };

/** What each version draws. The far one leaves out what is thinner than a hand. */
export const EDGE_DETAILS = { full: { bar: 0.13, ribs: 1.2, stones: 1 }, mid: { bar: 0.6, ribs: 0, stones: 0.6 }, far: { bar: 0, ribs: 0, stones: 0 }, solid: { bar: 0, ribs: 0, stones: 0, solid: true } };

export function edgeOf(d, detail = "full") {
  const want = EDGE_DETAILS[detail], s = shape(), [lat0, lon0] = d.origin, kx = KY * Math.cos((lat0 * Math.PI) / 180), at = ([lat, lon]) => [(lon - lon0) * kx, (lat - lat0) * KY], v = (x, y, up) => [x, up, -y];
  const rise = (t) => riseAt(d, t);
  /** A closed band along part of a line, from one distance inland to another. */
  const band = (m, l, t0, t1, a, b, low, high) => {
    const knots = (d.wall?.rise ?? []).map(([t]) => t), stops = [t0, ...new Set([...l.far, ...knots].filter((f) => f > t0 + 0.01 && f < t1 - 0.01).sort((x, y) => x - y)), t1];
    // What starts under water keeps its foot there.
    const c = stops.map((t) => [[a, low], [b, low], [b, high], [a, high]].map(([off, up]) => v(...l.spot(t, off), up > -1 ? up + rise(t) : up)));
    for (let i = 0; i + 1 < c.length; i++) for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; s.quad(m, c[i][n], c[i][k], c[i + 1][k], c[i + 1][n]); }
    s.quad(m, ...c[0]); s.quad(m, ...c.at(-1).toReversed());
  };
  if (d.wall) {
    const w = d.wall, wall = lineOf(w.line.map(at)), face = `metal ${w.color}`;
    if (want.solid) band(light, wall, 0, wall.long, 0, w.cap, -1, w.top);
    else {
      band(face, wall, 0, wall.long, 0, 0.35, -1, w.top - 0.3); band(light, wall, 0, wall.long, -0.08, w.cap, w.top - 0.3, w.top);
      if (want.ribs) for (let t = 0.6; t + 0.6 < wall.long; t += want.ribs) band(face, wall, t, t + 0.55, -0.14, 0.02, -1, w.top - 0.3);
    }
    const { benches: b } = w;
    for (let t = b.from; t + b.long <= b.to; t += b.every) band(light, wall, t, t + b.long, b.back, b.back + 0.7, w.top - 0.15, w.top + 0.45);
    for (const [from, to] of w.railing) {
      const end = Math.min(to, wall.long), n = Math.round((end - from) / 2.4), post = (t, up) => v(...wall.spot(t, 0.25), w.top + rise(t) + up);
      if (want.solid) { band(black, wall, from, end, 0.22, 0.28, w.top, w.top + 1.05); continue; }
      band(black, wall, from, end, 0.22, 0.28, w.top + 1, w.top + 1.05); if (!want.bar) continue;
      band(black, wall, from, end, 0.23, 0.27, w.top + 0.12, w.top + 0.16);
      for (let i = 0; i <= n; i++) { const t = from + ((end - from) * i) / n; s.bar(black, post(t, 0), post(t, 1.1), 0.07); }
      for (let t = from + want.bar; t < end; t += want.bar) s.bar(black, post(t, 0.14), post(t, 1.02), 0.022);
    }
  }
  const { tall, base } = d.lamps;
  for (const [x, y] of d.lamps.spots.map(at)) {
    s.box(black, x, -y, 0.16, 0.16, base - 0.6, base + tall); if (want.solid) continue;
    s.box(black, x, -y, 0.95, 0.95, base + tall, base + tall + 0.09); s.box(lit, x, -y, 0.7, 0.7, base + tall - 0.05, base + tall);
  }
  for (const { outline, up, skirt } of d.docks ?? []) {
    let q = outline.map(at); if (q.reduce((n, [x, y], i) => { const [u, w] = q[(i + 1) % q.length]; return n + x * w - u * y; }, 0) < 0) q = q.reverse();
    const ring = (h) => q.map(([x, y]) => v(x, y, h)), over = ring(up), under = ring(skirt ? -1 : up > 1 ? up - 0.35 : -0.4);
    for (const [i, j, k] of triangles(q)) { s.tri(planks, over[i], over[j], over[k]); s.tri(hull, under[k], under[j], under[i]); }
    q.forEach((_, i) => { const n = (i + 1) % q.length; s.quad(hull, under[i], under[n], over[n], over[i]); });
    if (up > 1 && !skirt && !want.solid) for (const [x, y] of q) s.box(hull, x, -y, 0.25, 0.25, -1, up - 0.3);
  }
  for (const { line, wide, up } of d.gangways ?? []) {
    const l = lineOf(line.map(at)), n = Math.round(l.long / 1.5), side = (t, off, more) => v(...l.spot(t, off), up[0] + ((up[1] - up[0]) * t) / l.long + more);
    const c = [0, l.long].map((t) => [[-wide / 2, -0.12], [wide / 2, -0.12], [wide / 2, 0], [-wide / 2, 0]].map(([off, h]) => side(t, off, h)));
    for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; s.quad(planks, c[0][m], c[0][k], c[1][k], c[1][m]); } s.quad(planks, ...c[0]); s.quad(planks, ...c[1].toReversed());
    if (want.bar) for (const off of [-wide / 2, wide / 2]) { s.bar(black, side(0, off, 1), side(l.long, off, 1), 0.05); for (let i = 0; i <= n; i++) s.bar(black, side((l.long * i) / n, off, 0), side((l.long * i) / n, off, 1), 0.05); }
  }
  if (d.bank) {
    const bank = lineOf(d.bank.line.map(at)), roll = dice(7);
    for (let t = 1; t < bank.long; t += 1.5) {
      // Stones lie in groups, with bare grass between them.
      const [r, off, turn, tone, keep] = [0.4 + roll() * 0.55, -1.5 + roll() * 2.5, roll() * 6.28, Math.floor(roll() * 3), roll()], group = 0.5 + 0.5 * Math.sin(t / 9) * Math.cos(t / 23 + 1);
      if (group < 1 - d.bank.stones - 0.05 || keep > want.stones) continue;
      const [x, y] = bank.spot(t, off), up = 0.35 + (off + 1.5) * 0.3, ring = (k, h) => Array.from({ length: 6 }, (_, i) => { const a = turn + (i / 6) * 2 * Math.PI, wob = 0.8 + 0.2 * Math.sin(i * 2.4 + turn); return [x + r * k * wob * Math.cos(a), up + h * r, -y - r * k * wob * Math.sin(a)]; });
      s.skin(stones[tone], [ring(0.95, -0.7), ring(1, 0.1), ring(0.55, 0.6)], { base: true });
    }
  }
  return s;
}
/** The edges of an area, from its `edges` folder. */
export const edgesIn = (area) => { const dir = join(area, "edges"); return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(readFileSync(join(dir, f), "utf8"))) : []; };
/** Where someone can walk on it: the width of each strip, and its middle line as [latitude, longitude, height]. */
export function floorsOf(d) {
  const [lat0, lon0] = d.origin, kx = KY * Math.cos((lat0 * Math.PI) / 180), mid = (a, b) => a.map((q, i) => (q + b[i]) / 2), far = (a, b) => Math.hypot((a[1] - b[1]) * kx, (a[0] - b[0]) * KY), out = [];
  for (const { outline: [a, b, c, e, ...more], up } of d.docks ?? []) if (e && !more.length) { const along = far(a, b) > far(b, c), ends = along ? [mid(a, e), mid(b, c)] : [mid(a, b), mid(c, e)]; out.push({ wide: along ? far(b, c) : far(a, b), line: ends.map((q) => [...q, up]) }); }
  for (const { line, wide, up } of d.gangways ?? []) out.push({ wide, line: line.map((q, i) => [...q, up[i]]) });
  if (d.wall) {
    const { line, cap, top, rise } = d.wall, l = lineOf(line.map(([lat, lon]) => [(lon - lon0) * kx, (lat - lat0) * KY])), knots = [...new Set([...l.far, ...(rise ?? []).map(([t]) => t)])].sort((a, b) => a - b);
    out.push({ wide: cap, line: knots.map((t) => { const [x, y] = l.spot(t, cap / 2); return [lat0 + y / KY, lon0 + x / kx, top + riseAt(d, t)]; }) });
  }
  return out;
}
export const edgeGlb = (d, detail) => glb(edgeOf(d, detail));
