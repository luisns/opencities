// Draws on the front of a building in meters, as seen from the street, for the scripts that build streets of Valdivia from photos.

export const photo = (id) => `https://www.mapillary.com/app/?pKey=${id}`;
export const GLASS = "#5d6a70", WHITE = "#e6e3da", DARK = "#33302d";

/** One building. `a` and `b` are the left and right corner of its front on the map. `x0` is where the left corner stands in the photo, and `wide` how much the photo is stretched to fit. `foot` is the ground in the photo, below the camera. */
export function front({ a, b, x0 = 0, wide = 1, foot }) {
  const north = 111195, east = north * Math.cos(a[0] * Math.PI / 180);
  const e = (b[1] - a[1]) * east, n = (b[0] - a[0]) * north, long = Math.hypot(e, n), ux = e / long, uy = n / long;
  const sections = [], h = (z) => Math.max(0, +(z - foot).toFixed(2)), at = (x) => (x - x0) * wide;
  const spot = ([x, deep]) => [+(a[0] + (x * uy + deep * ux) / north).toFixed(7), +(a[1] + (x * ux - deep * uy) / east).toFixed(7)];
  /** Any outline, in meters on the map from the left corner. */
  const shape = (corners, low, high, wall, more = {}) => sections.push({ outline: corners.map(spot), ...(h(low) > 0 && { base: h(low) }), top: h(high), wall, roofColor: more.roofColor ?? wall, windows: "none", ...more });
  const block = (x1, x2, d1, d2, low, high, wall, more) => shape([[x1, d1], [x2, d1], [x2, d2], [x1, d2]], low, high, wall, more);
  /** Something flat on the front, measured on the photo. */
  const panel = (x1, x2, low, high, wall, by = 0.08, more) => block(at(x1), at(x2), -by, 0.25, low, high, wall, more);
  const pane = (x1, x2, low, high, { frame = WHITE, edge = 0.12, glass = GLASS, by = 0 } = {}) => {
    if (frame) panel(x1 - edge, x2 + edge, low - edge, high + edge, frame, by + 0.07);
    panel(x1, x2, low, high, glass, by + 0.1, { windows: "glass" });
  };
  /** The compass direction of the front, from left to right. */
  return { sections, long, at, shape, block, panel, pane, along: (Math.atan2(ux, uy) * 180 / Math.PI + 360) % 360 };
}
