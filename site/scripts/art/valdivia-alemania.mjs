// Draws nine buildings of Avenida Alemania in Valdivia, from measurements on street photos that
// were straightened onto each front. Run it again after changing a number:
//   node site/scripts/art/valdivia-alemania.mjs places/cl/valdivia
// Every number is in meters: x runs along the front from left to right, as seen from the street,
// `deep` runs into the building, and heights are above the ground at the front.
import { mkdirSync, writeFileSync } from "node:fs";

const out = `${process.argv[2] ?? "places/cl/valdivia"}/buildings`;
mkdirSync(out, { recursive: true });
const photo = (id) => `https://www.mapillary.com/app/?pKey=${id}`;
const GLASS = "#5d6a70", WHITE = "#e6e3da", DARK = "#33302d";

/** One building. `a` and `b` are the left and right corner of its front on the map. `x0` is where the left corner stands in the photo, and `wide` how much the photo is stretched to fit. `foot` is the ground in the photo, below the camera. */
function front({ a, b, x0 = 0, wide = 1, foot }) {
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
const save = (id, name, photos, notes, sections) => writeFileSync(`${out}/${id}.json`, `${JSON.stringify({
  id, ...(name && { name }), by: "luisns", facts: {},
  shapeSources: [`https://www.openstreetmap.org/way/${id.slice(1)}`, ...photos.map(photo)],
  notes: `Measured on openly licensed street photos, straightened onto the outline from OpenStreetMap, so it can be off by a few decimeters. Colors are brightened from photos in the shade. The back is estimated. Lettering and logos are left out.${notes ? ` ${notes}` : ""}`,
  sections,
})}\n`);

// The fire station of 1938, with its round windows and radio mast.
{
  const f = front({ a: [-39.8122826, -73.2452394], b: [-39.8123018, -73.2450988], x0: -1.3, wide: 0.965, foot: -1.4 });
  const cream = "#e4dbc4", brown = "#4a372e", w = f.long, deep = (s) => (s + 3.6) * 1.1;
  f.block(0, w, 0, deep(10.7), -1.4, 6.6, cream);
  f.block(-0.15, w + 0.15, -0.1, deep(10.7), 6.6, 9.6, brown, { roof: "gable", roofHeight: 2.6, roofColor: "#54453d" });
  const back = 27.1, r = 3.2, arc = [0, 1, 2, 3, 4, 5, 6].map((i) => i * Math.PI / 12), round = (by) => [[0, deep(10.7)], [w + by, deep(10.7)], ...arc.map((t) => [w - r + (r + by) * Math.cos(t), back - r + (r + by) * Math.sin(t)]), [0, back + by]];
  f.shape(round(0), -1.4, 6, cream);
  f.shape(round(0.35), 5.75, 6, "#d8ceb6");
  f.shape(round(0.05), 6, 6.9, "#6d5448", { roofColor: "#6d6a66" });
  f.block(-14.9, 0, 11.9, back, -1.4, 3.7, "#d9d6cc", { windows: "separate", roofColor: "#77736d" });
  const side = (s1, s2, low, high, wall, by, more) => f.block(w - 0.25, w + by, deep(s1), deep(s2), low, high, wall, more);
  const hole = (s1, s2, low, high) => { side(s1 - 0.1, s2 + 0.1, low - 0.1, high + 0.1, "#a59a86", 0.07); side(s1, s2, low, high, GLASS, 0.1, { windows: "glass" }); };
  for (const [s1, s2] of [[-2.6, -0.8], [-0.1, 1.8], [2.4, 4.3], [11.9, 13.4]]) { hole(s1, s2, 3.2, 4.8); side((s1 + s2) / 2 - 0.04, (s1 + s2) / 2 + 0.04, 3.2, 4.8, WHITE, 0.13); }
  for (const [s1, s2] of [[2.6, 3.4], [4, 4.9]]) hole(s1, s2, 0.5, 1);
  side(-2.7, 2.1, -1.4, 0.95, "#6b3f2c", 0.08); side(-2.5, 1.9, -0.5, 0.8, GLASS, 0.1, { windows: "glass" });
  side(12, 13.4, -1.4, 1.15, "#6d4630", 0.1);
  // Each round window is five strips of different heights.
  for (const s of [6.2, 7.5, 8.7, 9.9]) for (const [x, half] of [[-0.34, 0.19], [-0.2, 0.34], [0, 0.4], [0.2, 0.34], [0.34, 0.19]]) side(s + x - 0.1, s + x + 0.1, 0.55 - half, 0.55 + half, "#3b4348", 0.1);
  // Two windows stand on the rounded corner.
  const bend = (from, to, low, high, by, wall, more) => { const on = (r2, t) => [w - r + r2 * Math.cos(t), back - r + r2 * Math.sin(t)]; f.shape([on(r - 0.35, from), on(r + by, from), on(r + by, (from + to) / 2), on(r + by, to), on(r - 0.35, to)], low, high, wall, more); };
  for (const [low, high] of [[3.4, 5], [-0.5, 1.4]]) { bend(0.1, 0.62, low - 0.1, high + 0.1, 0.05, "#a59a86"); bend(0.13, 0.59, low, high, 0.09, GLASS, { windows: "glass" }); }
  side(-3.6, 10.7, -1.4, -1.1, "#8a5b45", 0.06); f.panel(-1.4, 11.3, -1.4, -1.1, "#4b4643", 0.06);
  f.panel(-1.3, 11.3, 2.55, 2.75, "#c9c0aa", 0.06);
  for (const x of [2.4, 3, 3.6]) f.block(f.at(x) - 0.05, f.at(x) + 0.05, -1.25, -0.95, -1.4, 6.6, "#e8e8e6");
  for (const [x, half] of [[-0.55, 0.5], [-0.3, 0.8], [0, 0.95], [0.3, 0.8], [0.55, 0.5]]) f.panel(5.2 + x - 0.15, 5.2 + x + 0.15, 4.6 - half, 4.6 + half, "#25283a");
  f.panel(3.9, 6.5, 3.3, 3.7, "#25283a");
  const mx = 0.9, md = 12, leg = 0.35;
  for (const [x, d] of [[-leg, -leg], [leg, -leg], [0, leg]]) f.block(mx + x - 0.08, mx + x + 0.08, md + d - 0.08, md + d + 0.08, 6.6, 34.5, "#8d9295");
  for (let z = 9; z < 34; z += 1.5) f.block(mx - leg, mx + leg, md - leg, md + leg, z, z + 0.07, "#8d9295");
  for (const z of [13.5, 21, 27.5, 31.5]) for (const x of [-0.75, 0.55]) f.block(mx + x, mx + x + 0.22, md - 0.15, md + 0.15, z, z + 1.8, "#d5d7d8");
  save("w124160286", "8va Compañia de Bomberos \"Bomba España\"", ["962265854838358", "359296399854623", "914763166934671"], "The low wing at the back and the height of the mast, about 36 m, are rough.", f.sections);
}
// A white half-timbered house with a colorful shop beside it.
{
  const f = front({ a: [-39.8126204, -73.2435364], b: [-39.8126348, -73.2434449], foot: -1.7 });
  const white = "#dad7cd", wood = "#3b2f29", deep = 11.7;
  f.block(-2.6, 4, 0, deep, -1.7, 5, white);
  f.block(-3.2, 4.4, 0, deep, 4.6, 9, white, { roof: "gable", roofHeight: 4.2, roofColor: "#4d443f" });
  for (const x of [-2.5, -1.4, -0.2, 1, 2.1, 3.9]) f.panel(x - 0.09, x + 0.09, 2, x < -2 || x > 3 ? 5 : 6, wood);
  for (const z of [1.95, 4.4]) f.panel(-2.6, 4, z, z + 0.2, wood, 0.1);
  for (const [x1, x2, low, high] of [[0.2, 0.8, 2.8, 4.1], [0.2, 0.8, 5.8, 6.7]]) f.pane(x1, x2, low, high, { frame: wood });
  f.panel(2.3, 3.3, 2.2, 4, "#5a4030");
  f.pane(-1.5, 1.2, -0.1, 1.5, { frame: wood }); f.pane(2.5, 3.5, -0.1, 1.4, { frame: wood });
  f.block(4, 8, 0, 5.1, -1.7, 5.2, "#2f9a94", { roofColor: "#6a6a68" }); f.block(4, 7, 5.1, deep, -1.7, 5.2, "#c9c6bd", { roofColor: "#6a6a68" });
  f.pane(5.2, 6.5, 3.2, 4.2); f.panel(5.7, 6.9, 2, 2.9, "#5b4a90");
  f.panel(4, 8, 1.5, 1.95, "#5b4a90", 0.7); f.panel(4, 8, -1.7, 1.5, WHITE, 0.03);
  f.pane(4.2, 4.9, -0.3, 1.3); f.panel(5.1, 6.9, -0.9, 1.4, "#d8d8d4", 0.06); f.pane(5.2, 6.8, -0.8, 1.3, { frame: null }); f.panel(5, 7, -1.7, -0.9, "#5b4a90", 0.5);
  save("w1324741667", "Half-timbered house beside Avenida Alemania 410", ["304833165620385"], "The house stands about 2.6 m farther left than the outline on the map.", f.sections);
}
// The board house beside it, with shutters below.
{
  const f = front({ a: [-39.8126348, -73.2434449], b: [-39.8126493, -73.2433505], foot: -1.4 });
  const wall = "#d5d3ca", shut = "#8b8d8e", deep = 11.8;
  f.block(0.1, 3.4, 0, deep, -1.4, 5.5, wall, { roofColor: "#77756f" });
  f.block(3.4, 9.6, 0, deep, -1.4, 5, wall);
  f.block(3.1, 10.6, -0.5, deep, 5, 8.1, wall, { roof: "gable", roofHeight: 3, roofColor: "#77756f" });
  for (const [x1, x2, low, high] of [[1.5, 2.5, 2.9, 3.7], [6.2, 6.8, 3, 3.8]]) f.pane(x1, x2, low, high);
  f.pane(6.2, 6.8, 5.4, 6, { by: 0.5 });
  f.panel(0.1, 9.6, 1.75, 1.95, "#a9a69c", 0.5);
  for (const [x1, x2] of [[0.4, 4.6], [6, 8.8]]) { f.panel(x1, x2, -1, 1.5, shut); for (let x = x1 + 1.4; x < x2 - 0.5; x += 1.4) f.panel(x - 0.06, x + 0.06, -1, 1.5, wall, 0.12); }
  f.panel(4.8, 5.7, -1.4, 1.2, "#6f675d");
  save("w1553043864", "Avenida Alemania 410", ["1360641551516149"], "", f.sections);
}
// The dark brown house of the German center.
{
  const f = front({ a: [-39.8128053, -73.2434423], b: [-39.8127854, -73.2435644], x0: 4.3, wide: 0.963, foot: -1.6 });
  const wall = "#5d5145", w = f.long, deep = 10.8, bend = f.at(14), roofColor = "#4b4743";
  f.block(0, w, 0, deep, -1.6, 3.5, wall);
  f.block(0, bend, 0, deep, 3.5, 5.9, wall);
  f.block(0, bend, 0, deep, 5.9, 7.3, wall, { roof: "gable", roofHeight: 1.4, roofColor });
  f.block(bend, w, 0, deep, 3.5, 5.9, wall, { roof: "slope", roofHeight: 2.4, slopeToward: Math.round(f.along) % 360, roofColor });
  for (const [x1, x2, low, high] of [[6.1, 7.7, 4.2, 5.4], [10.9, 12.3, 4.2, 5.5], [7.5, 9.7, -0.4, 1.9], [12, 14.1, -0.4, 1.9]]) { f.pane(x1, x2, low, high, { edge: 0.18 }); f.panel((x1 + x2) / 2 - 0.05, (x1 + x2) / 2 + 0.05, low, high, WHITE, 0.13); }
  f.panel(4.8, 5.7, 0.8, 2.8, DARK, 0.15);
  save("w665686437", "Alemania", ["304833165620385"], "", f.sections);
}
// The ochre shops beside it, one floor high.
{
  const f = front({ a: [-39.8128314, -73.2432693], b: [-39.8128053, -73.2434423], x0: 5, wide: 1.02, foot: -1.6 });
  const wall = "#a78751", w = f.long;
  f.block(0, w, 0.9, 10.8, -1.6, 4.1, wall, { roofColor: "#8c8a85" });
  f.block(0, f.at(17.2), 0, 0.9, -1.6, 4.1, wall, { roofColor: "#8c8a85" });
  f.block(f.at(17.2), w, 0, 0.9, 2.5, 4.1, wall, { roofColor: "#8c8a85" });
  f.block(f.at(17.5), f.at(19.5), 0.8, 0.95, -1.1, 2.3, "#4c4a44");
  for (const [x1, x2] of [[6.4, 7.2], [8.2, 9], [9.95, 10.8], [11.8, 12.6], [13.75, 14.6], [15.6, 16.5]]) f.pane(x1 + 0.06, x2 - 0.06, 0.2, 2.2, { edge: 0.15 });
  f.panel(6.3, 9.1, 3.1, 4, DARK); f.panel(13.1, 16.1, 3.2, 4, "#efeeea"); f.panel(10.2, 13, 3.35, 3.5, "#efeeea");
  f.panel(5, 17.2, -1.6, -0.5, "#6f6a5f", 0.06);
  f.block(-0.05, w + 0.05, -0.1, 10.9, 4.1, 4.25, "#57504a");
  save("w665686434", "Alemania", ["355240456839730"], "", f.sections);
}
// Three recent buildings. They stay plain on purpose.
{
  const f = front({ a: [-39.8129037, -73.2427557], b: [-39.8128819, -73.2429123], x0: 2.8, wide: 0.926, foot: -2 });
  const wall = "#ab9985", w = f.long, glass = { windows: "glass" };
  f.block(0, w, 0, 30.8, -2, 10.3, wall, { roofColor: "#8f8c87" });
  f.panel(5.6, 6.9, -1, 7.8, "#8f979c", 0.06, glass);
  f.panel(7.1, 16.8, 1.7, 9.6, wall, 1);
  for (const [low, high] of [[2.6, 5.2], [6.1, 8.7]]) f.panel(7.05, 16.85, low, high, "#8f979c", 1.05, glass);
  f.panel(7.4, 13.3, -2, 1, "#4d4a47", 0.05);
  save("w290267280", "Caja Los Andes", ["2556722104505116"], "A recent building, kept plain.", f.sections);
}
{
  const f = front({ a: [-39.8129377, -73.2425195], b: [-39.8129045, -73.2427404], x0: 4.3, wide: 1.043, foot: -1.9 });
  const wall = "#cfc8bc", white = "#dcdfe0", w = f.long, glass = { windows: "glass" }, x = (v) => Math.min(w, f.at(v));
  f.block(0, w, 0.6, 13.5, -1.9, 10.1, wall, { roofColor: "#a09d98" }); f.block(11.6, w - 0.5, 13.5, 34.9, -1.9, 10.1, wall, { roofColor: "#a09d98" });
  f.block(0, x(8.4), -0.2, 5, -1.9, 11.1, wall); f.block(x(18.5), w, -0.2, 5, -1.9, 11.1, wall);
  for (const [x1, x2] of [[6, 6.6], [20.9, 21.4]]) f.panel(x1, x2, 1.9, 9, "#7f8d95", 0.26, glass);
  f.block(x(8.4), x(18.5), 0.3, 0.65, 3, 7.1, white); f.block(x(8.4), x(18.5), 0.3, 0.65, 7.1, 8.5, "#a9b6bc", glass);
  f.block(x(8.4), x(18.5), 0.4, 0.65, -1.9, 3, "#4a4b4c");
  for (const [x1, x2] of [[14, 14.6], [18, 18.6]]) f.block(x(x1), x(x2), 0, 0.65, -1.9, 3, "#1a8fae");
  save("w828332217", "Consalud", ["677810120947965"], "A recent building, kept plain.", f.sections);
}
{
  const f = front({ a: [-39.8129726, -73.242302], b: [-39.8129377, -73.2425195], x0: 3.7, wide: 0.965, foot: -2.2 });
  const wall = "#cbc9c2", w = f.long, glass = { windows: "glass" };
  f.block(0, w, 0, 13, -2.2, 7.7, wall, { roofColor: "#a3a19c" });
  for (const [x1, x2] of [[4.5, 7], [7.5, 12.4], [12.8, 17.5], [18, 21.5]]) { f.panel(x1, x2, 3.5, 5, "#5f8a8c", 0.06, glass); f.panel(x1, x2, 3, 3.5, "#56a065", 0.06); }
  f.block(-1, w, -1.3, 0, 2, 2.6, "#c4c1b9");
  for (const [x1, x2] of [[7.4, 12.3], [13.7, 16.8], [18, 21.5]]) f.panel(x1, x2, -1.4, 1.7, "#4f5a5e", 0.06, glass);
  save("w665686440", "Uno Salud", ["1418105075417299"], "A recent building, kept plain.", f.sections);
}
// Hotel Melillanca: a wing of two floors on the avenue, and the long balconies behind it.
{
  const f = front({ a: [-39.8133492, -73.240043], b: [-39.8133028, -73.240209], x0: 0.5, wide: 1.085, foot: -1.8 });
  const yellow = "#d2b070", white = "#dfdcd3", w = f.long, roofColor = "#98948c";
  f.block(0.6, w - 0.9, 0.5, 12.5, -1.8, 4, white, { roofColor });
  f.block(0, w, -0.5, 12.5, 4, 4.7, yellow, { roofColor }); f.block(f.at(4), f.at(10.4), -0.3, 11, 4.7, 5.7, yellow, { roofColor });
  f.block(0, w, -0.5, 12.5, 1.2, 1.9, yellow);
  for (const x of [4.2, 7.4, 9.3]) f.block(f.at(x), f.at(x) + 0.4, -0.45, 0.5, -1.8, 4, yellow);
  for (const [x1, x2, low, high] of [[1.8, 3.4, 2.1, 3.3], [6.2, 7.2, 2.2, 3.5], [10.1, 12.4, 2.4, 3.5], [1.9, 4, -0.2, 0.9], [10.1, 12.3, -0.2, 0.9]]) f.pane(x1, x2, low, high, { by: -0.5 });
  f.block(f.at(6.4), f.at(7.2), 0.38, 0.55, -1.8, 0.6, "#f0efea");
  // The wing with the balconies, from 12.5 m behind the front.
  const d = 12.6, left = w + 1, right = 34.6;
  f.block(left, right, d + 1.2, 27.6, -1.8, 11, white, { roofColor }); f.block(2, left, d, 27.6, -1.8, 11, white, { roofColor, windows: "separate" }); f.block(2.1, 22.9, 27.6, 43.2, -1.8, 11, white, { roofColor, windows: "separate" });
  f.block(left, right - 3, d + 2.5, 25, 11, 12.2, white, { roofColor }); f.block(left - 0.5, right - 2.5, d + 1, 25.5, 12.2, 12.9, yellow, { roofColor });
  for (const z of [2, 4.6, 7.2, 9.8]) f.block(left, right - 2.4, d - 0.2, d + 1.3, z, z + 0.85, yellow);
  f.block(right - 2.4, right - 1.1, d + 0.4, d + 1.3, -1.8, 10.5, white); f.block(right - 1.1, right, d - 0.2, 27.6, -1.8, 10.5, yellow, { roofColor });
  for (const z of [-0.6, 2.85, 5.45, 8.05, 10.95]) for (let x = left + 0.4; x < right - 4; x += 3.6) f.block(x, x + 3.1, d + (z > 10 ? 2.4 : 1.1), d + 2.6, z, z + (z > 10 ? 1.2 : 1.5), "#71808a", { windows: "glass" });
  save("w275658552", "Hotel Melillanca", ["901436204836051", "1261523131759746", "723893186618569"], "The wing with the balconies stands farther back, so its heights are rougher.", f.sections);
}
