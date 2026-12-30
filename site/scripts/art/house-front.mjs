// Copied from luisns/street-kit (src/front.mjs).
// The one place that says where a spot on a front is on Earth. Every exporter uses it, so they agree.
export const METERS = 111195;
export const round = (v, d = 2) => +v.toFixed(d);

/** The frame of a front from its left corner `a` to its right corner `b`, as seen from the street. x runs along the front and `deep` into the building. */
export function frameOf({ a, b }) {
  const north = METERS, east = north * Math.cos(a[0] * Math.PI / 180), e = (b[1] - a[1]) * east, n = (b[0] - a[0]) * north, long = Math.hypot(e, n), ux = e / long, uy = n / long;
  return { long, ux, uy, spot: ([x, deep]) => [+(a[0] + (x * uy + deep * ux) / north).toFixed(7), +(a[1] + (x * ux - deep * uy) / east).toFixed(7)] };
}
/** The curved top of an arch, as strips: [left, right, top] in meters from the middle of the opening. */
export function stripsOf(r, spring, count = 7) {
  return Array.from({ length: count }, (_, i) => { const u = -r + 2 * r * i / count, m = u + r / count; return [u, u + 2 * r / count, +(spring + Math.sqrt(r * r - m * m)).toFixed(2)]; });
}
/** A round window as upright strips: [left, right, low, high]. */
export const ovalStrips = ({ x, z, wide, high }, count = 5) => Array.from({ length: count }, (_, i) => { const u = -1 + 2 * i / count, m = u + 1 / count, h = high / 2 * Math.sqrt(1 - m * m); return [x + u * wide / 2, x + (u + 2 / count) * wide / 2, z - h, z + h].map((v) => round(v, 3)); });
