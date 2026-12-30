// Copied from luisns/street-kit (src/game.mjs).
// Writes a master as a detailed GLB for a game: real openings with depth, frames, smooth arches, and named materials with
// texture coordinates in meters. It reads the master, never the OpenCities version, so nothing is lost on the way.
import { frameOf, METERS } from "./house-front.mjs";

const DEPTH = 0.14, WALL = 0.25;
const area = (r) => r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
/** Splits an outline into triangles by cutting off ears. */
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
/** What is left of a rectangle [x1, x2, low, high] after cutting holes in it. */
export function without([x1, x2, z1, z2], holes) {
  const H = holes.filter(([a, b, c, d]) => a < x2 - 1e-4 && b > x1 + 1e-4 && c < z2 - 1e-4 && d > z1 + 1e-4), cuts = (lo, hi, l) => [...new Set([lo, ...l.filter((v) => v > lo && v < hi), hi])].sort((a, b) => a - b);
  const Z = cuts(z1, z2, H.flatMap((h) => [h[2], h[3]])), out = [];
  for (let j = 0; j + 1 < Z.length; j++) { const m = (Z[j] + Z[j + 1]) / 2; let u = x1; for (const [a, b] of H.filter((h) => h[2] < m && h[3] > m).sort((p, q) => p[0] - q[0])) { if (a > u + 1e-4) out.push([u, a, Z[j], Z[j + 1]]); u = Math.max(u, b); } if (x2 > u + 1e-4) out.push([u, x2, Z[j], Z[j + 1]]); }
  return out;
}

/** How much of a building each version holds.
 *  full: everything. mid: openings lie flat on the walls, without frames. far: only the big shapes. solid: the big shapes as closed blocks, for collisions. */
export const DETAILS = ["full", "mid", "far", "solid"];

/** The triangles of a building, by material, in meters east, up and south of `at`. */
export function meshOf(b, detail = "full") {
  const pts = b.parts.flatMap((p) => p.outline ?? [p.a, p.b]), at = [0, 1].map((k) => +((Math.min(...pts.map((p) => p[k])) + Math.max(...pts.map((p) => p[k]))) / 2).toFixed(7)), east = METERS * Math.cos(at[0] * Math.PI / 180);
  const xy = ([lat, lon]) => [(lon - at[1]) * east, (lat - at[0]) * METERS], groups = new Map(), solids = [], openings = [], panels = [];
  const tri = (kind, color, A, B, C, uv, n) => { const key = detail === "solid" ? "solid #808080" : `${kind} ${color}`, g = groups.get(key) ?? groups.set(key, { pos: [], nor: [], uv: [] }).get(key); for (const p of [A, B, C]) { g.pos.push(p[0], p[2], -p[1]); g.nor.push(n[0], n[2], -n[1]); } g.uv.push(...uv.flat()); };
  /** A flat polygon given as corners, turned so that it faces `n`. */
  const poly = (kind, color, P, uv, n) => { const [a, q, c] = P, w = [q[1] - a[1], q[2] - a[2], q[0] - a[0]], v = [c[1] - a[1], c[2] - a[2], c[0] - a[0]], face = (w[0] * v[1] - w[1] * v[0]) * n[0] + (w[1] * v[2] - w[2] * v[1]) * n[1] + (w[2] * v[0] - w[0] * v[2]) * n[2]; for (let i = 1; i + 1 < P.length; i++) face >= 0 ? tri(kind, color, P[0], P[i], P[i + 1], [uv[0], uv[i], uv[i + 1]], n) : tri(kind, color, P[0], P[i + 1], P[i], [uv[0], uv[i + 1], uv[i]], n); };

  // 1. Everything in one set of coordinates: solids as outlines, and fronts as frames with panels and openings.
  for (const p of b.parts) {
    if (p.outline) { solids.push({ ring: p.outline.map(xy), low: p.low ?? 0, high: p.high, color: p.color, look: p.look ?? {}, finish: p.finish }); continue; }
    const F = frameOf(p), o = xy(p.a), u = [F.ux, F.uy], front = { o, u, n: [u[1], -u[0]], id: panels.length + openings.length };
    const spot = (x, deep, z) => [o[0] + u[0] * x - front.n[0] * deep, o[1] + u[1] * x - front.n[1] * deep, z]; front.spot = spot;
    for (const q of p.items) {
      if (q.kind === "piece") solids.push({ ring: q.outline.map(([x, d]) => spot(x, d, 0).slice(0, 2)), low: q.low, high: q.high, color: q.color, look: q.look ?? {}, finish: q.finish });
      else if (detail === "far" || detail === "solid") continue;
      else if (q.kind === "panel") panels.push({ front, x1: q.x1, x2: q.x2, low: q.low, high: q.high, out: q.out, color: q.color, finish: q.finish });
      else { const arch = q.kind === "arch", oval = q.kind === "round", r = arch ? q.wide / 2 : 0; openings.push({ front, arch: arch && { x: q.x, r, spring: q.spring }, oval: oval && { x: q.x, z: q.z, a: q.wide / 2, c: q.high / 2 }, x1: arch ? q.x - r : oval ? q.x - q.wide / 2 : q.x1, x2: arch ? q.x + r : oval ? q.x + q.wide / 2 : q.x2, low: oval ? q.z - q.high / 2 : q.low, high: arch ? q.spring + r : oval ? q.z + q.high / 2 : q.high, out: q.kind === "window" ? q.out + 0.1 : q.out, glass: q.glass ?? q.color, frame: q.frame, edge: q.edge ?? 0.12, panes: q.panes }); }
    }
  }
  if (detail === "far" || detail === "solid") { const big = solids.filter((s) => Math.abs(area(s.ring)) > 4 && s.high - s.low > 0.5); solids.splice(0, solids.length, ...(big.length ? big : solids)); }
  for (const s of solids) if (area(s.ring) < 0) s.ring.reverse();
  const walls = [], flat = detail === "mid";
  for (const s of solids) {
    const roof = s.look.roof && s.look.roof !== "flat" ? s.look.roof : null, H = roof ? s.look.roofHeight ?? 0 : 0, R = s.ring; s.eave = s.high - H; s.roof = roof;
    const L = R.map((p, i) => [Math.hypot(R[(i + 1) % R.length][0] - p[0], R[(i + 1) % R.length][1] - p[1]), i]).sort((a, c) => c[0] - a[0])[0], a = R[L[1]], c = R[(L[1] + 1) % R.length]; let d = [(c[0] - a[0]) / L[0], (c[1] - a[1]) / L[0]]; if (s.look.ridge === "short") d = [-d[1], d[0]];
    const V = (p) => -p[0] * d[1] + p[1] * d[0], v = R.map(V), lo = Math.min(...v), hi = Math.max(...v), mid = (lo + hi) / 2; s.side = (p) => V(p) - mid;
    const t = (s.look.slopeToward ?? 0) * Math.PI / 180, w = R.map((p) => p[0] * Math.sin(t) + p[1] * Math.cos(t)), wl = Math.min(...w), wh = Math.max(...w);
    s.top = (p) => roof === "gable" ? s.eave + H * (1 - Math.abs(s.side(p)) / ((hi - lo) / 2)) : roof === "slope" ? s.eave + H * (wh - p[0] * Math.sin(t) - p[1] * Math.cos(t)) / (wh - wl || 1) : s.eave;
    R.forEach((A, i) => { const B = R[(i + 1) % R.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l > 0.01) walls.push({ s, A, B, l, u: [(B[0] - A[0]) / l, (B[1] - A[1]) / l], flat: Math.min(s.top(A), s.top(B)) }); });
  }
  /** Where a wall stands in the frame of a front, if the two are parallel. */
  const onFront = (w, f) => { if (w.u[0] * f.u[0] + w.u[1] * f.u[1] < 0.9995) return null; const v = [w.A[0] - f.o[0], w.A[1] - f.o[1]], x = v[0] * f.u[0] + v[1] * f.u[1]; return { x1: x, x2: x + w.l, deep: -(v[0] * f.n[0] + v[1] * f.n[1]) }; };

  // 2. Each opening is cut into the surface it was drawn on.
  for (const o of openings) {
    const hosts = [];
    for (const w of walls) { const q = onFront(w, o.front); if (q && q.x1 <= o.x1 + 0.02 && q.x2 >= o.x2 - 0.02 && w.s.low <= o.low + 0.02 && w.flat >= o.high - 0.02 && q.deep >= -o.out - 0.01 && q.deep < 0.6) hosts.push(q.deep); }
    for (const q of panels) if (q.front === o.front && q.out < o.out && q.x1 < o.x1 && q.x2 > o.x2 && q.low < o.low && q.high > o.high) hosts.push(-q.out);
    o.at = hosts.length && !flat ? Math.min(...hosts) : null; o.back = o.at === null ? -o.out : o.at + DEPTH;
  }
  const cutsFor = (f, deep, same) => openings.filter((o) => o.at !== null && (same ? o.front === f : true) && deep >= o.at - 0.01 && deep <= o.back + 0.005).map((o) => [o.x1, o.x2, o.low, o.high]);
  const fronts = [...new Set(openings.map((o) => o.front))];

  // 3. Walls and roofs.
  for (const w of walls) {
    const n = [w.u[1], -w.u[0], 0], P = (x, z) => [w.A[0] + w.u[0] * x, w.A[1] + w.u[1] * x, z], holes = fronts.flatMap((f) => { const q = onFront(w, f); return q ? cutsFor(f, q.deep, true).map(([a, b_, c, d]) => [a - q.x1, b_ - q.x1, c, d]) : []; }), kind = w.s.look.windows === "glass" ? "glass" : w.s.finish ?? "wall";
    for (const [a, c, z1, z2] of without([0, w.l, w.s.low, w.flat], holes)) poly(kind, w.s.color, [P(a, z1), P(c, z1), P(c, z2), P(a, z2)], [[a, z1], [c, z1], [c, z2], [a, z2]], n);
    const ta = w.s.top(w.A), tb = w.s.top(w.B), up = [[0, w.flat], [w.l, w.flat], [w.l, tb]], sa = w.s.side(w.A), sb = w.s.side(w.B);
    if (w.s.roof === "gable" && sa * sb < 0) { const x = w.l * sa / (sa - sb); up.push([x, w.s.high]); } up.push([0, ta]);
    const c = up.filter((p, i) => i === 0 || Math.hypot(p[0] - up[i - 1][0], p[1] - up[i - 1][1]) > 1e-4); if (Math.max(...c.map((p) => p[1])) > w.flat + 1e-3) for (const t of triangles(c).filter((t) => t.length === 3)) { const q = t.map((i) => c[i]); poly(kind, w.s.color, q.map((p) => P(...p)), q, n); }
  }
  for (const s of solids) {
    const color = s.look.roofColor ?? s.color, R = s.ring, kind = "roof", cover = (ring, top) => { for (const t of triangles(ring)) { const q = t.map((i) => [...ring[i], top(ring[i])]), [a, e, c] = q, x = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], y = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const l = Math.hypot(...n); if (l < 1e-9) continue; n = n.map((v) => v / l * Math.sign(n[2] || 1)); poly(kind, color, q, q.map((p) => [p[0], p[1]]), n); } };
    if (s.roof === "gable") for (const k of [1, -1]) { const half = []; R.forEach((p, i) => { const q = R[(i + 1) % R.length], a = s.side(p) * k, c = s.side(q) * k; if (a >= 0) half.push(p); if (a * c < 0) half.push([p[0] + (q[0] - p[0]) * a / (a - c), p[1] + (q[1] - p[1]) * a / (a - c)]); }); if (half.length > 2) cover(half, s.top); }
    else if (s.roof === "pointed" || s.roof === "dome") { const c = [0, 1].map((k) => R.reduce((a, p) => a + p[k], 0) / R.length), steps = s.roof === "dome" ? 10 : 1, H = s.high - s.eave, ringAt = (t) => { const f = s.roof === "dome" ? Math.cos(t * Math.PI / 2) : 1 - t, z = s.eave + H * (s.roof === "dome" ? Math.sin(t * Math.PI / 2) : t); return R.map((p) => [c[0] + (p[0] - c[0]) * f, c[1] + (p[1] - c[1]) * f, z]); };
      for (let i = 0; i < steps; i++) { const A = ringAt(i / steps), B = ringAt((i + 1) / steps); A.forEach((p, j) => { const q = A[(j + 1) % A.length], m = [q[1] - p[1], p[0] - q[0]], l = Math.hypot(...m) || 1, slope = Math.hypot((p[0] + q[0]) / 2 - (B[j][0] + B[(j + 1) % A.length][0]) / 2, (p[1] + q[1]) / 2 - (B[j][1] + B[(j + 1) % A.length][1]) / 2) || 0.01, h = B[j][2] - p[2], nl = Math.hypot(h, slope); poly(kind, color, i === steps - 1 ? [p, q, B[j]] : [p, q, B[(j + 1) % A.length], B[j]], [[0, 0], [l, 0], [l, nl], [0, nl]], [m[0] / l * h / nl, m[1] / l * h / nl, slope / nl]); }); } }
    else cover(R, s.top);
    if (s.low > 0.3 || detail === "solid") for (const t of triangles(R)) { const q = t.map((i) => [...R[i], s.low]); poly(s.finish ?? "wall", s.color, q, q.map((p) => [p[0], p[1]]), [0, 0, -1]); }
  }

  // 4. Panels as thin boxes, then the openings: reveals, frame, bars and glass.
  const box = (f, kind, color, x1, x2, low, high, d1, d2, holes = []) => {
    const S = f.spot, n = [f.n[0], f.n[1], 0], u = [f.u[0], f.u[1], 0], back = (v) => v.map((q) => -q), D = d2 - d1;
    for (const [a, c, z1, z2] of without([x1, x2, low, high], holes)) poly(kind, color, [S(a, d1, z1), S(c, d1, z1), S(c, d1, z2), S(a, d1, z2)], [[a, z1], [c, z1], [c, z2], [a, z2]], n);
    for (const [x, m] of [[x1, back(u)], [x2, u]]) poly(kind, color, [S(x, d1, low), S(x, d2, low), S(x, d2, high), S(x, d1, high)], [[0, low], [D, low], [D, high], [0, high]], m);
    for (const [z, m] of [[low, [0, 0, -1]], [high, [0, 0, 1]]]) if (z > 0.01) poly(kind, color, [S(x1, d1, z), S(x2, d1, z), S(x2, d2, z), S(x1, d2, z)], [[x1, 0], [x2, 0], [x2, D], [x1, D]], m);
  };
  for (const q of panels) {
    const holes = openings.filter((o) => o.at !== null && o.front === q.front && q.out < o.out && o.x1 < q.x2 && o.x2 > q.x1 && o.low < q.high && o.high > q.low), whole = holes.some((o) => q.x1 < o.x1 && q.x2 > o.x2 && q.low < o.low && q.high > o.high);
    // A panel that a window interrupts ends beside the window. One that holds the window keeps a hole.
    if (holes.length && !whole && !holes.some((o) => o.arch || o.oval)) for (const [x1, x2, z1, z2] of without([q.x1, q.x2, q.low, q.high], holes.map((o) => [o.x1, o.x2, o.low, o.high]))) box(q.front, q.finish ?? "wall", q.color, x1, x2, z1, z2, -q.out, 0.02);
    else box(q.front, q.finish ?? "wall", q.color, q.x1, q.x2, q.low, q.high, -q.out, WALL, holes.map((o) => [o.x1, o.x2, o.low, o.high]));
  }
  for (const o of openings) {
    const f = o.front, S = f.spot, n = [f.n[0], f.n[1], 0], host = o.at ?? o.back, E = o.frame && !flat ? o.edge : 0, wall = o.frame ?? "#8d8a84", bar = (a, c, z1, z2) => box(f, "frame", o.frame ?? "#3c4043", a, c, z1, z2, o.back - 0.05, o.back);
    if (o.oval) {
      const { x, z, a, c } = o.oval, N = flat ? 12 : 32, C = Array.from({ length: N + 1 }, (_, i) => { const t = 2 * Math.PI * i / N; return [x + a * Math.cos(t), z + c * Math.sin(t), Math.cos(t), Math.sin(t)]; }), ring = C.slice(0, -1).map((p) => p.slice(0, 2)); poly("glass", o.glass, ring.map(([u, v]) => S(u, o.back, v)), ring, n);
      if (o.at === null) continue;
      const host1 = solids.find((s) => walls.some((w) => w.s === s && onFront(w, f)))?.color ?? "#cccccc";
      for (let i = 0; i < N; i++) { const [p, q, cp, sp] = C[i], [r, s, cr, sr] = C[i + 1], h = ((i + 0.5) / N) * 4, k = [x + (h < 1 || h > 3 ? a : -a), z + (h < 2 ? c : -c)], m = [-(cp + cr) / 2, -(sp + sr) / 2]; poly("wall", host1, [S(...[k[0], host, k[1]]), S(p, host, q), S(r, host, s)], [k, [p, q], [r, s]], n); poly("frame", wall, [S(p, host, q), S(r, host, s), S(r, o.back, s), S(p, o.back, q)], [[0, 0], [0.1, 0], [0.1, DEPTH], [0, DEPTH]], [f.u[0] * m[0], f.u[1] * m[0], m[1]]); }
      continue;
    }
    if (o.arch) {
      const { x, r, spring } = o.arch, N = flat ? 10 : 24, C = Array.from({ length: N + 1 }, (_, i) => { const t = Math.PI * (1 - i / N); return [x + r * Math.cos(t), spring + r * Math.sin(t), Math.cos(t), Math.sin(t)]; });
      const pane = [[x - r, o.low], [x + r, o.low], ...C.slice(1, -1).reverse().map((p) => p.slice(0, 2)), [x - r, spring]]; poly("glass", o.glass, pane.map(([a, z]) => S(a, o.back, z)), pane, n);
      const host1 = solids.find((s) => walls.some((w) => w.s === s && onFront(w, f)))?.color ?? "#cccccc";
      for (let i = 0; i < N; i++) { const [a, z, ca, sa] = C[i], [c, y, cb, sb] = C[i + 1], m = [-(ca + cb) / 2, -(sa + sb) / 2], corner = i < N / 2 ? x - r : x + r;
        if (o.at !== null) { poly("wall", host1, [S(corner, host, spring + r), S(a, host, z), S(c, host, y)], [[corner, spring + r], [a, z], [c, y]], n); poly("wall", host1, [S(a, host, z), S(c, host, y), S(c, o.back, y), S(a, o.back, z)], [[0, 0], [0.1, 0], [0.1, DEPTH], [0, DEPTH]], [f.u[0] * m[0], f.u[1] * m[0], m[1]]); }
        if (o.frame && !flat) { const g = 0.15, A2 = [x + (r + g) * ca, spring + (r + g) * sa], C2 = [x + (r + g) * cb, spring + (r + g) * sb]; poly("frame", o.frame, [S(a, host - 0.06, z), S(c, host - 0.06, y), S(C2[0], host - 0.06, C2[1]), S(A2[0], host - 0.06, A2[1])], [[0, 0], [0.1, 0], [0.1, g], [0, g]], n); poly("frame", o.frame, [S(A2[0], host - 0.06, A2[1]), S(C2[0], host - 0.06, C2[1]), S(C2[0], host, C2[1]), S(A2[0], host, A2[1])], [[0, 0], [0.1, 0], [0.1, 0.06], [0, 0.06]], [-f.u[0] * m[0], -f.u[1] * m[0], -m[1]]); } }
      if (o.frame && !flat) for (const [a, c] of [[x - r - 0.15, x - r], [x + r, x + r + 0.15]]) box(f, "frame", o.frame, a, c, o.low, spring, host - 0.06, host);
    } else {
      poly("glass", o.glass, [S(o.x1, o.back, o.low), S(o.x2, o.back, o.low), S(o.x2, o.back, o.high), S(o.x1, o.back, o.high)], [[o.x1, o.low], [o.x2, o.low], [o.x2, o.high], [o.x1, o.high]], n);
      if (E) { const h = host - 0.05, t = host; box(f, "frame", o.frame, o.x1 - E, o.x1, o.low - E, o.high + E, h, t); box(f, "frame", o.frame, o.x2, o.x2 + E, o.low - E, o.high + E, h, t); box(f, "frame", o.frame, o.x1, o.x2, o.high, o.high + E, h, t); box(f, "frame", o.frame, o.x1, o.x2, Math.max(0, o.low - E), o.low, h - 0.03, t); }
      const [cols, rows] = flat ? [1, 1] : o.panes ?? [1, 1]; for (let i = 1; i < cols; i++) { const c = o.x1 + (o.x2 - o.x1) * i / cols; bar(c - 0.025, c + 0.025, o.low, o.high); } for (let i = 1; i < rows; i++) { const c = o.low + (o.high - o.low) * i / rows; bar(o.x1, o.x2, c - 0.025, c + 0.025); }
    }
    if (o.at !== null) { const top = o.arch ? o.arch.spring : o.high; for (const [x, k] of [[o.x1, 1], [o.x2, -1]]) poly("frame", wall, [S(x, host, o.low), S(x, o.back, o.low), S(x, o.back, top), S(x, host, top)], [[0, o.low], [DEPTH, o.low], [DEPTH, top], [0, top]], [f.u[0] * k, f.u[1] * k, 0]); for (const [z, k] of [[o.low, 1], ...(o.arch ? [] : [[o.high, -1]])]) poly("frame", wall, [S(o.x1, host, z), S(o.x2, host, z), S(o.x2, o.back, z), S(o.x1, o.back, z)], [[o.x1, 0], [o.x2, 0], [o.x2, DEPTH], [o.x1, DEPTH]], [0, 0, k]); }
  }
  const solid = solids.filter((s) => Math.abs(area(s.ring)) > 4 && s.low < 2.5).map((s) => ({ ring: s.ring.map((p) => [+p[0].toFixed(2), +(-p[1]).toFixed(2)]), low: s.low, high: s.high }));
  return { at, groups, solid, triangles: [...groups.values()].reduce((n, g) => n + g.pos.length / 9, 0), openings: openings.length, cut: openings.filter((o) => o.at !== null).length };
}

const LOOK = { glass: [0.1, 0.12], frame: [0, 0.55], roof: [0.15, 0.7] };
export function glbOf(b, mesh = meshOf(b)) {
  const views = [], accessors = [], materials = [], primitives = [], chunks = []; let size = 0;
  const add = (list, type) => { const f = new Float32Array(list), w = type === "VEC3" ? 3 : 2, a = { bufferView: views.length, componentType: 5126, count: f.length / w, type }; if (type === "VEC3") { a.min = [Infinity, Infinity, Infinity]; a.max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < f.length; i++) { a.min[i % 3] = Math.min(a.min[i % 3], f[i]); a.max[i % 3] = Math.max(a.max[i % 3], f[i]); } } views.push({ buffer: 0, byteOffset: size, byteLength: f.byteLength, target: 34962 }); chunks.push(Buffer.from(f.buffer)); size += f.byteLength; return accessors.push(a) - 1; };
  const linear = (v) => { v /= 255; return +(v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).toFixed(4); };
  for (const [key, g] of [...mesh.groups].sort(([a], [c]) => (a < c ? -1 : 1))) { const [kind, color] = key.split(" "), [metallicFactor, roughnessFactor] = LOOK[kind] ?? [0, 0.9]; materials.push({ name: key, pbrMetallicRoughness: { baseColorFactor: [1, 3, 5].map((i) => linear(parseInt(color.slice(i, i + 2), 16))).concat(1), metallicFactor, roughnessFactor } }); primitives.push({ attributes: { POSITION: add(g.pos, "VEC3"), NORMAL: add(g.nor, "VEC3"), TEXCOORD_0: add(g.uv, "VEC2") }, material: materials.length - 1 }); }
  const json = Buffer.from(JSON.stringify({ asset: { version: "2.0", generator: "street-kit", extras: { id: b.id, at: mesh.at, sources: b.sources } }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: b.id }], meshes: [{ primitives }], materials, accessors, bufferViews: views, buffers: [{ byteLength: size }] })), pad = Buffer.alloc((4 - json.length % 4) % 4, " "), head = Buffer.alloc(20), bin = Buffer.alloc(8), jl = json.length + pad.length;
  head.write("glTF"); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + jl + 8 + size, 8); head.writeUInt32LE(jl, 12); head.write("JSON", 16); bin.writeUInt32LE(size, 0); bin.write("BIN\0", 4);
  return Buffer.concat([head, json, pad, bin, ...chunks]);
}
