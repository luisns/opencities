// Fountains, busts, benches, lamps, trees and covered walkways: small things that aren't buildings. Reads files from `site/scripts/art/valdivia-ornaments`.
// A file has an `origin` and `parts`, in meters: x to the right and y away from someone who stands in front of it, and heights from the ground.
// `faces` is the compass direction its front looks. With `spots`, a list of { at, faces }, the same thing stands in many places.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { triangles } from "./river-edge.mjs";
import { glb, rect, round, shape } from "./tools.mjs";

/** What each version draws: how round things are, and the smallest part it keeps. */
export const ORNAMENT_DETAILS = { full: { sides: 48, least: 0 }, mid: { sides: 20, least: 0.12 }, far: { sides: 8, least: 0.5 }, solid: { sides: 8, least: 0.5, solid: true } };
export const PARTS = {
  /** Turned on a lathe: [radius, height] pairs from the bottom up. `ribs` cuts flutes into it, and `flat` squeezes it from front to back. A hollow bowl goes up its outside and down its inside. */
  turned: ["profile", "color"],
  /** A block, `size` [wide, deep] at the bottom and `top` at the top. */
  block: ["size", "low", "high", "color"],
  /** A flat shape with straight sides. */
  plate: ["outline", "low", "high", "color"],
  /** A wall around an outline, open inside, with rounded lobes if wanted: a basin. `steps` are [out, height] pairs from the bottom up. */
  basin: ["outline", "wide", "steps", "color"],
  /** Head and shoulders, `high` meters tall. A likeness is never drawn. */
  bust: ["high", "color"],
  /** A thin slab between four corners [x, y, height], counterclockwise seen from above: a sloping roof. */
  sheet: ["corners", "thick", "color"],
  /** A tall, narrow poplar, `high` meters tall and `wide` across, with bare trunk up to `bare`. Its leaves have their own color, and `shade` a second one if wanted, so a game can change or hide them with the seasons. Only the trunk stops anyone. */
  poplar: ["high", "wide", "bare", "trunk", "leaves", "color"],
};
/** Always the same "random" number from 0 to 1. */
const chance = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const signed = (q) => q.reduce((n, [x, y], i) => { const [u, w] = q[(i + 1) % q.length]; return n + x * w - u * y; }, 0) / 2;
/** An outline moved outward by `by` meters, with its corners kept sharp. */
export function grown(q, by) {
  return q.map((p, i) => {
    const a = q[(i + q.length - 1) % q.length], b = q[(i + 1) % q.length], one = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[1] - u[1]) / l, (u[0] - v[0]) / l]; }, m = one(a, p), n = one(p, b), k = Math.max(0.35, 1 + m[0] * n[0] + m[1] * n[1]);
    return [p[0] + ((m[0] + n[0]) / k) * by, p[1] + ((m[1] + n[1]) / k) * by];
  });
}
/** A square with a round lobe on each side, such as the basin of an old fountain. */
export function lobed({ half, lobe, out, sides = 48 }) {
  const n = Math.max(2, Math.round(sides / 8)), side = [[-half, -half]], arc = Math.acos(Math.min(1, (lobe - out) / lobe)), r = lobe, mid = -half - out + r;
  for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 - arc + (2 * arc * i) / n; side.push([r * Math.cos(t), mid + r * Math.sin(t)]); }
  return [0, 1, 2, 3].flatMap((k) => side.map(([x, y]) => [[x, y], [-y, x], [-x, -y], [y, -x]][k]));
}
const outlineOf = (o, sides) => { const q = Array.isArray(o) ? o : lobed({ ...o, sides }); return signed(q) < 0 ? [...q].reverse() : q; };

/** Everything wrong with an ornament, in words. */
export function ornamentFaults(d) {
  const out = [], say = (t) => out.push(`${d.id}: ${t}`);
  if (!/^[a-z0-9-]+$/.test(d.id ?? "")) say("needs a simple id"); if (!d.name) say("needs a name"); if (!d.sources?.length) say("needs at least one source"); if (!d.notes) say("needs notes that say what is estimated");
  if (d.origin?.length !== 2 && !d.spots?.length) say("needs an origin or spots");
  (d.parts?.length ? d.parts : [{}]).forEach((p, i) => { const need = PARTS[p.kind]; if (!need) return say(`part ${i} is an unknown kind`); for (const k of need) if (p[k] === undefined) say(`part ${i} (${p.kind}) needs "${k}"`); if (p.kind === "poplar" && !/^[a-z]+ #[0-9a-f]{6}$/.test(p.leaves ?? "")) say(`part ${i} needs leaves such as "leaves #6f8f3c"`); if (!/^[a-z]+ #[0-9a-f]{6}$/.test(p.color ?? "")) say(`part ${i} needs a material and a color, such as "stone #cccccc"`); });
  return out;
}

export function ornamentOf(d, detail = "full") {
  const want = ORNAMENT_DETAILS[detail], s = shape(), kept = d.parts.filter((p) => (p.big ?? 1) >= want.least), v = (ring, up) => ring.map(([x, y]) => [x, up, -y]);
  for (const p of kept.length ? kept : d.parts) {
    const [x, y] = p.at ?? [0, 0], n = p.sides ?? want.sides, m = p.color;
    if (p.kind === "turned") {
      const ring = ([r, h, dy = 0]) => round(Math.max(r, 0.002), h, n).map(([a, u, b], i) => { const f = p.ribs && detail === "full" && r > 0.05 ? 1 - (i % 2 ? p.ribs : 0) : 1; return [x + a * f, u, -y - dy + b * f * (p.flat ?? 1)]; });
      const profile = want.solid ? outerOf(p.profile) : p.profile; s.skin(m, profile.map(ring), { base: true });
    }
    if (p.kind === "block") { const [w, e] = p.size, [a, b] = p.top ?? p.size; s.skin(m, [rect(x, -y, w, e, p.low), rect(x, -y, a, b, p.high)], { base: true }); }
    if (p.kind === "plate") plate(m, outlineOf(p.outline, want.sides).map((q) => [q[0] + x, q[1] + y]), p.low, p.high);
    if (p.kind === "basin") {
      const q = outlineOf(p.outline, want.sides).map((c) => [c[0] + x, c[1] + y]), top = p.steps.at(-1)[1];
      if (want.solid) { plate(m, q, p.steps[0][1], top); continue; }
      const inner = grown(q, -p.wide), skin = p.steps.map(([o, h]) => v(grown(q, o), h)); skin.push(v(inner, top), v(inner, p.steps[0][1]), skin[0]); s.skin(m, skin, { cap: false });
      if (p.water !== undefined) { const w = v(grown(q, -p.wide + 0.01), p.water), t = triangles(inner); for (const [i, j, k] of t) s.tri(p.waterColor ?? "glass #2f7f86", w[i], w[j], w[k]); }
    }
    if (p.kind === "sheet") { const top = p.corners.map(([a, b, h]) => [a + x, h, -b - y]); s.skin(m, [top.map(([a, h, b]) => [a, h - p.thick, b]), top], { base: true }); }
    if (p.kind === "poplar") {
      const H = p.high, few = want.solid || detail === "far", sides = few ? 6 : detail === "mid" ? 8 : 14, bend = (h) => few ? [0, 0] : [Math.sin(h * 0.55) * 0.07, Math.cos(h * 0.4) * 0.06 - 0.06];
      // The trunk, wider at the foot and furrowed up close.
      const steps = want.solid ? [[0, 1], [0.6, 0.6]] : few ? [[0, 1], [0.8, 0.25]] : [[0, 1.45], [0.02, 1.15], [0.06, 1], [0.16, 0.9], [0.3, 0.74], [0.45, 0.6], [0.62, 0.42], [0.8, 0.22], [0.93, 0.06]];
      s.skin(m, steps.map(([k, r]) => { const [bx, by] = bend(k * H); return round(1, k * H, sides).map(([a, u, b], i) => { const f = p.trunk * r * (detail === "full" && k < 0.6 ? 1 - (i % 2) * 0.14 : 1); return [x + bx + a * f, u, -y - by + b * f]; }); }), { base: true });
      if (want.solid) continue;
      /** A long clump of leaves, pointed at both ends. */
      const clump = (cx, cy, low, high, r, n, rows, turn = 0) => s.skin(turn % 3 === 1 ? p.shade ?? p.leaves : p.leaves, Array.from({ length: rows + 1 }, (_, i) => { const k = i / rows, f = Math.max(0.03, Math.sin(Math.PI * k ** 0.8) ** 0.75) * r; return round(f, low + (high - low) * k, n).map(([a, u, b], j) => { const g = rows > 3 ? 1 + (chance(i * 7 + j, turn) - 0.5) * 0.35 : 1; return [x + cx * (1 - k * 0.35) + a * g, u, -y - cy * (1 - k * 0.35) + b * g]; }); }), { base: true });
      if (few) { clump(0, 0, p.bare, H, p.wide / 2, 6, 3); continue; }
      const n = detail === "full" ? 84 : 13, tall = H - p.bare;
      for (let i = 0; i < n; i++) {
        const k = (i + chance(i, 1) * 0.6) / n, low = p.bare + tall * k * 0.84, a = i * 2.399 + chance(i, 2), fat = Math.sin(Math.PI * Math.min(1, 0.2 + k * 0.78)) ** 0.7, out = (p.wide / 2) * fat * (0.3 + chance(i, 3) * 0.5), long = (detail === "full" ? 1.9 : 4.6) + chance(i, 4) * 1.5, r = (detail === "full" ? 0.27 : 0.62) * (0.75 + chance(i, 5) * 0.5) * (0.6 + fat * 0.5), cx = Math.cos(a) * out, cy = Math.sin(a) * out;
        clump(cx, cy, low, Math.min(H, low + long), r, detail === "full" ? 6 : 5, 4, i);
        if (detail === "full") { const [bx, by] = bend(low - 0.9); s.bar(m, [x + bx, Math.max(p.bare * 0.7, low - 0.9), -y - by], [x + cx * 0.9, low + long * 0.45, -y - cy * 0.9], 0.07); }
      }
      clump(0, 0, H - 3.4, H, 0.42, 7, 5, 99);
    }
    if (p.kind === "bust") {
      const k = p.high, z = p.low ?? 0, el = (cx, cy, h, a, b, c, sides = n) => { const rows = Math.max(4, Math.round(sides / 4)), rings = []; for (let i = 0; i <= rows; i++) { const t = -Math.PI / 2 + (Math.PI * i) / rows, f = Math.max(0.01, Math.cos(t)); rings.push(round(1, 0, sides).map(([q, , r]) => [x + (cx + q * a * f) * k, z + (h + c * Math.sin(t)) * k, -y - (cy - r * b * f) * k])); } s.skin(m, rings, { base: true }); };
      const chest = [[0.15, 0.1, 0], [0.2, 0.13, 0.05], [0.27, 0.16, 0.16], [0.33, 0.17, 0.3], [0.35, 0.16, 0.4], [0.3, 0.14, 0.47], [0.13, 0.1, 0.53], [0.1, 0.1, 0.6], [0.1, 0.1, 0.68]];
      s.skin(m, chest.map(([a, b, h]) => round(1, 0, n).map(([q, , r]) => [x + q * a * k, z + h * k, -y + r * b * k])), { base: true });
      if (want.solid || detail === "far") { el(0, 0, 0.82, 0.12, 0.14, 0.18); continue; }
      el(0, -0.01, 0.81, 0.115, 0.135, 0.17); el(0, 0.025, 0.88, 0.128, 0.14, 0.12); el(0, -0.15, 0.79, 0.024, 0.042, 0.05, 10); el(0, -0.12, 0.845, 0.075, 0.03, 0.022, 12); el(0, -0.115, 0.7, 0.05, 0.035, 0.035, 12);
      for (const e of [-1, 1]) { el(e * 0.29, 0, 0.4, 0.12, 0.13, 0.075, 16); el(e * 0.118, 0.01, 0.8, 0.015, 0.03, 0.045, 8); }
      el(0, -0.03, 0.57, 0.135, 0.13, 0.05, 20);
    }
  }
  function plate(m, q, low, high) { const a = v(q, low), b = v(q, high); q.forEach((_, i) => { const n = (i + 1) % q.length; s.quad(m, a[i], a[n], b[n], b[i]); }); for (const [i, j, k] of triangles(q)) { s.tri(m, b[i], b[j], b[k]); s.tri(m, a[k], a[j], a[i]); } }
  return s;
}
/** The outside of a hollow profile, for collisions: up to its highest point. */
const outerOf = (profile) => profile.slice(0, profile.findIndex((p) => p[1] === Math.max(...profile.map((q) => q[1]))) + 1);

export const ornamentsIn = (area, folder = "ornaments") => { const dir = join(area, folder); return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(readFileSync(join(dir, f), "utf8"))) : []; };
/** A model turned the way it faces. One with many spots looks south, and its user turns it at each spot. */
/** `lift` raises it, for a map whose ground slopes under it. A game with its own ground leaves it out. */
export const ornamentGlb = (d, detail, lift = 0) => { const s = ornamentOf(d, detail); if (lift) for (const p of s.sets.values()) for (let i = 1; i < p.length; i += 3) p[i] += lift; return glb(d.spots ? s : s.turn(180 - (d.faces ?? 180))); };
