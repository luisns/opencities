// Draws seventeen buildings around the Plaza de la República in Valdivia, from openly licensed photos.
// Run it again after changing a number:
//   node site/scripts/art/valdivia-plaza-buildings.mjs places/cl/valdivia
// Corners are in meters east and north of the map's center. On each front, x runs from left to right
// as seen from the plaza, and heights are above the ground.
import { mkdirSync, writeFileSync } from "node:fs";
import { front, GLASS, photo, WHITE } from "./valdivia-fronts.mjs";

const out = `${process.argv[2] ?? "places/cl/valdivia"}/buildings`;
mkdirSync(out, { recursive: true });
const NORTH = 111195, EAST = NORTH * Math.cos(39.8142 * Math.PI / 180);
const commons = (name) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replaceAll(" ", "_"))}`;
const spot = ([x, y]) => [+(-39.8142 + y / NORTH).toFixed(7), +(-73.2459 + x / EAST).toFixed(7)];
const CARS = commons("Exhibición autos antiguos plaza valdivia 2025.jpg"), BANDSTAND = commons("Glorieta plaza valdivia 2024.jpg"), FIRE = commons("Bomberos en plaza valdivia.jpg"), MARCH = commons("8M 2017 50.jpg"), PARADE = commons("Procesión Inmaculada Concepción Valdivia 2025 33.jpg"), PANORAMA = commons("Plaza Armas Valdivia.jpg"), AUTUMN = commons("Plaza valdivia otoño.jpg"), PROTEST = commons("Protestas en la Plaza de la Republica.jpg");
const glass = { windows: "glass" };

/** A building with the outline of the map. `face` gives one of its fronts, from its left to its right corner. */
function building(id, name, corners, sources, notes, draw) {
  const sections = [];
  const body = (low, high, wall, { grow = 0, corners: own = corners, ...more } = {}) => {
    const [cx, cy] = own.reduce(([x, y], c) => [x + c[0] / own.length, y + c[1] / own.length], [0, 0]);
    const at = own.map(([x, y]) => { const far = Math.hypot(x - cx, y - cy); return [x + (x - cx) / far * grow, y + (y - cy) / far * grow]; });
    sections.push({ outline: at.map(spot), ...(low > 0 && { base: low }), top: high, wall, roofColor: more.roofColor ?? wall, windows: "none", ...more });
  };
  const face = (a, b, paint) => { const f = front({ a: spot(a), b: spot(b), foot: 0 }); paint(f, f.long); sections.push(...f.sections); };
  draw({ body, face });
  writeFileSync(`${out}/${id}.json`, `${JSON.stringify({
    id, name, by: "luisns", facts: {}, shapeSources: [`https://www.openstreetmap.org/way/${id.slice(1)}`, ...sources],
    notes: `The outline is OpenStreetMap's. Heights are estimated from the photos by comparing them with the outline, so they can be off by a meter or two. Colors are estimated too, and sides that no photo shows are plain. Lettering and logos are left out.${notes ? ` ${notes}` : ""}`, sections,
  })}\n`);
}
/** `count` windows with a frame, evenly spaced from x1 to x2, each `wide` meters. */
const row = (f, count, x1, x2, wide, low, high, look = {}) => { for (let i = 0; i < count; i++) { const x = x1 + (x2 - x1) * (i + 0.5) / count; f.pane(x - wide / 2, x + wide / 2, low, high, { edge: 0.1, ...look }); if (look.split) f.panel(x - 0.04, x + 0.04, low, high, look.frame ?? WHITE, 0.13); } };
/** An opening with a round top, in strips. `spring` is where the curve starts. */
const arch = (f, x, wide, low, spring, color, { frame, strips = 7, more = glass } = {}) => {
  const r = wide / 2, one = (r2, by, wall, extra) => { for (let i = 0; i < strips; i++) { const u = -r2 + 2 * r2 * i / strips, m = u + r2 / strips; f.panel(x + u, x + u + 2 * r2 / strips, low, +(spring + Math.sqrt(r2 * r2 - m * m)).toFixed(2), wall, by, extra); } };
  if (frame) one(r + 0.15, 0.06, frame, {});
  one(r, 0.1, color, more);
};
/** A dark shop front under a canopy, with posts between the windows. */
const shops = (f, x1, x2, high, { canopy = "#d9d9d6", out = 1.3, thick = 0.5, every = 4, wall = "#4a4c4d" } = {}) => {
  f.panel(x1, x2, 0, high, wall, 0.05);
  const n = Math.max(1, Math.round((x2 - x1) / every)), w = (x2 - x1) / n;
  for (let i = 0; i < n; i++) f.panel(x1 + i * w + 0.35, x1 + (i + 1) * w - 0.35, 0.4, high - 0.5, "#56646b", 0.1, glass);
  if (canopy) f.panel(x1, x2, high, high + thick, canopy, out);
};

// North side. The corner house with the brown canopy, three floors high.
building("w429480168", "Letelier 202", [[-8.9, 94.8], [-13.3, 72.7], [-11, 69.4], [10, 64.9], [12.9, 78.4], [1.2, 80.9], [3.7, 92.3], [1.8, 93]], [photo("329094452736657"), photo("346516674266300")], "", ({ body, face }) => {
  const wall = "#cfc9b6", look = { split: true };
  body(0, 15.7, wall, { roofColor: "#9b9890" }); body(15.4, 15.8, "#bdb7a4", { grow: 0.2, roofColor: "#9b9890" });
  const floors = [[7.1, 9.1], [11.6, 13.6]];
  face([-11, 69.4], [10, 64.9], (f, w) => {
    for (const [low, high] of floors) { for (const [p, q] of [[0.04, 0.175], [0.25, 0.385], [0.455, 0.6], [0.83, 0.95]]) { f.pane(p * w, q * w, low, high); for (const t of [1, 2]) f.panel(p * w + (q - p) * w * t / 3 - 0.05, p * w + (q - p) * w * t / 3 + 0.05, low, high, WHITE, 0.13); } f.pane(0.7 * w, 0.75 * w, low, high); f.panel(0, w, low - 0.35, low - 0.2, "#b9b29d", 0.12); }
    shops(f, 0, w, 4, { canopy: "#54433b", thick: 0.9, out: 1.6 });
  });
  face([-13.3, 72.7], [-11, 69.4], (f, w) => { row(f, 1, 0, w, 1.6, ...floors[0], look); row(f, 1, 0, w, 1.6, ...floors[1], look); shops(f, 0, w, 4, { canopy: "#54433b", thick: 0.9, out: 1.6 }); });
  face([-8.9, 94.8], [-13.3, 72.7], (f, w) => { for (const [low, high] of floors) row(f, 5, 0, w, 2.4, low, high, look); shops(f, 0, w, 4, { canopy: "#54433b", thick: 0.9, out: 1.6 }); });
});
// The bank with its glass front and thin white bars.
building("w429480167", "Banco de Chile", [[10.3, 64.5], [34.3, 59.1], [39.8, 83.4], [15.8, 88.8]], [PANORAMA, photo("346516674266300")], "", ({ body, face }) => {
  body(0, 16.8, "#a9aca9", { roofColor: "#8c8d8a" }); body(16.8, 17.6, "#8f918f", { grow: 1.1, roofColor: "#8c8d8a" });
  const curtain = (f, w) => {
    for (let i = 0; i < 4; i++) { const z = 5.6 + i * 2.8; f.panel(0.3, w - 0.3, z, z + 1.25, "#c3cbc6", 0.08); f.panel(0.3, w - 0.3, z + 1.25, z + 2.8, "#5c6a6d", 0.08, glass); }
    const n = Math.round(w / 1.5); for (let i = 0; i <= n; i++) f.panel(0.25 + (w - 0.6) * i / n, 0.35 + (w - 0.6) * i / n, 5.6, 16.8, "#e9ebe8", 0.25);
    shops(f, 0, w, 3.6, { canopy: "#cfd3d2", thick: 0.35, out: 2 }); f.panel(0, w, 4.3, 5.3, "#24407c", 0.2);
  };
  face([10.3, 64.5], [34.3, 59.1], curtain); face([34.3, 59.1], [39.8, 83.4], (f, w) => { f.panel(0, w, 4.3, 5.3, "#24407c", 0.2); for (let i = 0; i < 4; i++) row(f, 5, 1, w - 1, 2.6, 6.8 + i * 2.8, 8.2 + i * 2.8); shops(f, 0, w, 3.6, { canopy: "#cfd3d2", thick: 0.35, out: 1.5 }); });
});

// East side, from north to south. An old house with a red roof.
building("w1333651057", "House beside Galería Centro Nuevo", [[52.4, 80.3], [48.5, 60.5], [63.2, 57.6], [67.2, 77.2]], [BANDSTAND, PANORAMA], "", ({ body, face }) => {
  body(0, 9.6, "#b5ad9c", { roofColor: "#7b7770" }); body(9.4, 9.8, "#8e8778", { grow: 0.35, roofColor: "#7b7770" });
  body(9.8, 12.6, "#d3b36e", { corners: [[53, 78], [50.6, 66], [61, 64], [64.6, 76]], roof: "pointed", roofHeight: 2.6, roofColor: "#8d4439" });
  face([52.4, 80.3], [48.5, 60.5], (f, w) => { row(f, 5, 0.5, w - 0.5, 2.3, 4.9, 6.5, { frame: "#8c8474" }); row(f, 5, 0.5, w - 0.5, 1.3, 7.4, 8.5, { frame: "#8c8474" }); shops(f, 0, w, 3.4); });
});
// The gallery has a new front. An older photo shows columns and a gable here.
building("w466406571", "Galeria Centro Nuevo", [[48.5, 60.5], [44.7, 40.9], [65.7, 36.9], [78.2, 34.5], [102.3, 29.9], [103.4, 36.4], [126, 32.7], [126.6, 36.4], [153.3, 32.1], [153.6, 36.5], [132.1, 40.6], [135.3, 55.7], [137.3, 66.4], [143.4, 99.5], [127.7, 102.4], [125.3, 89.5], [124, 83], [107.3, 86.1], [99.3, 44.6], [85.1, 47.3], [86.3, 53.2], [63.2, 57.6]], [BANDSTAND], "Kept plain, because the front is recent.", ({ body, face }) => {
  body(0, 8, "#b9b6ae", { roofColor: "#8f8d88" }); body(8, 12.4, "#c5c2ba", { corners: [[48.5, 60.5], [44.7, 40.9], [65.7, 36.9], [78.2, 34.5], [80, 48], [63.2, 57.6]], roofColor: "#8f8d88" });
  face([48.5, 60.5], [44.7, 40.9], (f, w) => { f.panel(0.6, w - 0.6, 9.6, 11.6, "#6f8f86", 0.08, glass); for (const [p, q] of [[0.05, 0.28], [0.58, 0.7], [0.74, 0.95]]) f.panel(p * w, q * w, 5.2, 8.6, "#31474a", 0.08, glass); shops(f, 0, w, 3.7, { canopy: "#dcdcd8", thick: 0.6 }); });
});
building("w1178137586", "Shop on Camilo Henríquez", [[64.4, 22.3], [60.8, 3.7], [71.7, 1.5], [78.2, 34.5], [65.7, 36.9], [44.7, 40.9], [41.7, 26.8]], [BANDSTAND], "Kept plain, because the front is recent.", ({ body, face }) => {
  body(0, 12.8, "#d9d9d4", { roofColor: "#96958f" });
  face([44.7, 40.9], [41.7, 26.8], (f, w) => { for (const z of [6.2, 8.4, 10.6]) f.panel(0, w, z, z + 0.07, "#b9b9b3", 0.04); shops(f, 0, w, 3.6, { canopy: "#55407c", thick: 1 }); });
});
// The low corner shop, black below a white cornice with a balustrade.
building("w1059302432", "Farmacias Ahumada", [[41.7, 26.8], [38.4, 10.9], [40.2, 7.6], [60.8, 3.7], [64.4, 22.3]], [BANDSTAND], "", ({ body, face }) => {
  body(0, 6, "#3e3f41", { roofColor: "#85837e" }); body(5.7, 6.1, "#d6d2c6", { grow: 0.35, roofColor: "#85837e" });
  body(6, 9.6, "#a9adae", { corners: [[48, 24], [46, 11.5], [60.4, 8.6], [63, 21.2]], roof: "gable", roofHeight: 1.4, roofColor: "#90979a" });
  for (const [a, b] of [[[41.7, 26.8], [38.4, 10.9]], [[38.4, 10.9], [40.2, 7.6]], [[40.2, 7.6], [60.8, 3.7]]]) face(a, b, (f, w) => {
    f.block(0, w, 0, 0.3, 6.1, 6.25, "#d6d2c6"); f.block(0, w, 0, 0.3, 6.75, 6.95, "#d6d2c6");
    const n = Math.max(1, Math.round(w / 3)); for (let i = 0; i <= n; i++) f.block((w - 0.5) * i / n, (w - 0.5) * i / n + 0.5, -0.03, 0.33, 6.1, 7.05, "#d6d2c6");
    for (let x = 0.7; x < w - 0.5; x += 0.45) f.block(x, x + 0.18, 0.08, 0.22, 6.25, 6.75, "#d6d2c6");
    shops(f, 0, w, 3.7, { canopy: "#2d2e30", thick: 0.35, wall: "#353638" });
  });
});
// Brick between white pillars, with big round-topped windows.
building("w290267286", "Brick building with round windows, Camilo Henríquez", [[63.3, -29], [66.5, -11.7], [37.1, -6.3], [31.6, -9.2], [28.7, -22]], [BANDSTAND, MARCH, CARS], "", ({ body, face }) => {
  const brick = "#a9634b", white = "#e2ddd0";
  body(0, 16, brick, { roofColor: "#8f8b84" }); body(15.2, 15.9, white, { grow: 0.25 }); body(15.9, 17, white, { grow: 0.6, roofColor: "#a19c93" });
  body(17, 19.4, "#8f4a3e", { corners: [[60, -26], [62.5, -14.5], [40, -10.5], [36, -13], [33.5, -21]], roof: "pointed", roofHeight: 2.3, roofColor: "#94463b" });
  const bay = (count) => (f, w) => {
    const b = w / count, wide = Math.min(4.4, b - 1.7);
    for (let i = 0; i < count; i++) {
      const x = b * (i + 0.5), r = wide / 2;
      arch(f, x, wide, 11, 14.4 - r, GLASS, { strips: 9 });
      f.panel(x - r, x + r, 6.8, 9.8, GLASS, 0.1, glass); f.panel(x - r, x + r, 8.7, 8.85, white, 0.16);
      for (const t of [-0.32, 0.32]) for (const [low, high] of [[6.8, 9.8], [11, 14.4 - r + r * 0.72]]) f.panel(x + t * r - 0.17, x + t * r + 0.17, low, high, white, 0.2);
    }
    for (let i = 0; i <= count; i++) f.panel(Math.max(0, b * i - 0.45), Math.min(w, b * i + 0.45), 4.4, 15.4, white, 0.3);
    f.panel(0, w, 4.3, 6.2, white, 0.35); shops(f, 0, w, 3.6, { canopy: "#3c3a38", thick: 0.5 });
  };
  face([31.6, -9.2], [28.7, -22], bay(2)); face([37.1, -6.3], [31.6, -9.2], bay(1)); face([66.5, -11.7], [37.1, -6.3], bay(4));
});
// The department store: white panels, almost without windows.
building("w463193881", "La Polar", [[28.7, -22], [25.3, -39], [59.9, -46], [62.4, -33.4], [63.3, -29]], [CARS], "Kept plain, because the front is recent. The sign is only a red band.", ({ body, face }) => {
  body(0, 19.5, "#d5d5cf", { roofColor: "#9b9a95" }); body(19.5, 22.8, "#c3c7c7", { corners: [[39, -28.5], [38, -34], [45, -35.4], [46, -30]] });
  face([28.7, -22], [25.3, -39], (f, w) => {
    for (const x of [0.46, 0.56, 0.68, 0.79, 0.9]) f.panel(x * w - 0.2, x * w + 0.2, 11, 19.5, "#e6e6e0", 0.35);
    f.panel(0.12 * w, 0.28 * w, 12.2, 13, "#5a6468", 0.08, glass); f.panel(0.42 * w, 0.92 * w, 7.6, 10.4, "#b5202c", 0.4); shops(f, 0, w, 4, { canopy: "#3c3a38", thick: 1 });
  });
});
// The club: white, with pairs of round-topped windows on two floors.
building("w597809984", "Club de la Unión", [[25.1, -40], [22.3, -54.2], [42.7, -58.3], [45.5, -44]], [CARS], "The south side is drawn like the front.", ({ body, face }) => {
  const white = "#e8e6df";
  body(0, 14.6, white, { roofColor: "#9b9790" }); body(14, 14.4, "#f0eee8", { grow: 0.45 }); body(4.9, 5.2, "#f0eee8", { grow: 0.25 }); body(9.5, 9.75, "#f0eee8", { grow: 0.2 });
  const side = (pairs) => (f, w) => {
    const b = w / pairs;
    for (let i = 0; i < pairs; i++) { for (const t of [-0.95, 0.95]) for (const [low, spring] of [[6.1, 8], [10.6, 12.4]]) arch(f, b * (i + 0.5) + t, 1.2, low, spring, "#4d4a47", { frame: "#cfccc3", strips: 5 }); arch(f, b * (i + 0.5), 2.6, 0, 2.6, "#4b4846", { frame: "#cfccc3" }); }
    f.block(0, w, 0, 0.3, 14.6, 14.75, white); f.block(0, w, 0, 0.3, 15.35, 15.5, white); for (let x = 0.2; x < w; x += 0.6) f.block(x, x + 0.25, 0.03, 0.27, 14.75, 15.35, white);
  };
  face([25.1, -40], [22.3, -54.2], side(3)); face([22.3, -54.2], [42.7, -58.3], side(4));
});

// South side. The long low bank in brick.
building("w290267279", "Banco Estado", [[65.1, -81.9], [50.4, -79.1], [50.7, -77.5], [23.1, -72.1], [15.6, -109.9], [41.4, -115], [45.4, -112.1], [49.1, -93.3], [62.4, -95.9]], [FIRE, CARS], "Only the upper part of its front shows in the photos.", ({ body, face }) => {
  body(0, 7.4, "#9a5b48", { roofColor: "#85807a" }); body(7.15, 7.5, "#7d483a", { grow: 0.15, roofColor: "#85807a" });
  const low = (f, w) => { f.panel(0, w, 0, 3.7, "#5d5651", 0.05); const n = Math.round(w / 4); for (let i = 0; i < n; i++) f.panel(w / n * i + 0.5, w / n * (i + 1) - 0.5, 0.3, 3.4, "#4e5c62", 0.1, glass); f.panel(0, w, 3.6, 7.4, "#a0604c", 0.5); };
  face([50.7, -77.5], [23.1, -72.1], low); face([23.1, -72.1], [15.6, -109.9], low);
});
// Seven floors with red panels below the windows.
building("w463193004", "Apartments with red panels, Maipú", [[-31.7, -61.1], [-33.9, -70.9], [-26, -72.7], [-28.8, -85], [-36.2, -83.3], [-38.5, -93.8], [2, -103], [4.3, -92.8], [-4, -90.9], [-1.1, -78.2], [6.3, -79.9], [8.5, -70.2]], [FIRE, AUTUMN, photo("131889272844980")], "The south side is drawn like the front.", ({ body, face }) => {
  const white = "#dfddd5", red = "#ad4334", floor = 3.05;
  body(0, 22.6, white, { roofColor: "#a19e97" }); body(22.6, 25, "#a8483b", { corners: [[-6, -74], [-5, -69], [-14, -67], [-15, -72]] });
  const grid = (f, w) => {
    const n = Math.round(w / 3.4), b = w / n;
    for (let z = 0; z < 6; z++) { const low = 4.3 + z * floor; f.panel(0, w, low + 0.2, low + 1.05, red, 0.08); f.panel(0, w, low + 1.05, low + 2.75, "#5b666b", 0.08, glass); }
    for (let i = 0; i <= n; i++) f.panel(Math.max(0, b * i - 0.17), Math.min(w, b * i + 0.17), 4.3, 22.6, white, 0.3);
    shops(f, 0, w, 3.4, { canopy: "#cfc8bb", thick: 0.45, out: 2.2, wall: "#8a7763" });
  };
  face([8.5, -70.2], [-31.7, -61.1], grid); face([-38.5, -93.8], [2, -103], grid);
  for (const [a, b] of [[[-31.7, -61.1], [-33.9, -70.9]], [[-36.2, -83.3], [-38.5, -93.8]]]) face(a, b, (f, w) => { for (let z = 0; z < 6; z++) { const low = 4.3 + z * floor; f.panel(w - 3.8, w - 0.6, low, low + 0.15, "#cfcdc6", 1.1); f.panel(w - 3.8, w - 0.6, low + 0.15, low + 1.05, "#c9c6bd", 1.15); f.pane(w - 3.2, w - 1.2, low + 0.3, low + 2.4); } });
});
// Four floors of offices with long rows of windows.
building("w136065761", "Maipú 187", [[-73.9, -53.8], [-77.8, -70.4], [-50.5, -76.8], [-46.5, -60.2]], [PARADE, AUTUMN], "", ({ body, face }) => {
  const wall = "#bdb7a3";
  body(0, 14.2, wall, { roofColor: "#8f8c84" }); body(13.9, 14.3, "#a9a390", { grow: 0.2, roofColor: "#8f8c84" });
  const offices = (n, from) => (f, w) => {
    const b = (w - from) / n;
    for (let z = 0; z < 3; z++) for (let i = 0; i < n; i++) { const low = 5.5 + z * 3, x = from + b * i; f.panel(x + 0.25, x + b - 0.25, low, low + 1.75, "#59656a", 0.08, glass); for (const t of [1, 2]) f.panel(x + b * t / 3 - 0.05, x + b * t / 3 + 0.05, low, low + 1.75, "#d8d6cd", 0.12); }
    for (let i = 0; i <= n; i++) f.panel(from + b * i - 0.2, Math.min(w, from + b * i + 0.2), 4.3, 14.2, "#cbc5b2", 0.3);
    shops(f, 0, w, 3.4, { canopy: "#8c3f35", thick: 0.4 });
  };
  face([-50.5, -76.8], [-46.5, -60.2], offices(3, 1)); face([-46.5, -60.2], [-73.9, -53.8], offices(5, 0.5));
});

// West side. The post office and the regional government share one yellow building.
const yellow = "#ecc862", eave = "#8b6c4c", tile = "#8a6a55";
building("w463193882", "Correos de Chile", [[-58.2, -1.9], [-63.2, -20.7], [-67.4, -19.8], [-69.2, -27.6], [-64.2, -28.8], [-65, -32.3], [-53.3, -35], [-50.7, -35.6], [-44.1, -5.4]], [PARADE, PROTEST, photo("106608282035024")], "", ({ body, face }) => {
  body(0, 16.2, yellow, { roofColor: tile }); body(16.2, 16.6, eave, { grow: 0.8, roofColor: tile });
  face([-50.7, -35.6], [-44.1, -5.4], (f, w) => {
    for (const z of [6.4, 9.7, 13]) row(f, 10, 0.4, w - 0.4, 1.5, z, z + 1.9, { split: true });
    f.panel(0, w, 0, 0.9, "#cdaa52", 0.15); f.panel(0, w, 0.9, 5.2, "#76847f", 0.2, glass);
    for (let i = 0; i <= 20; i++) f.panel((w - 0.12) * i / 20, (w - 0.12) * i / 20 + 0.12, 0.9, 5.2, "#c9cdc6", 0.3);
    for (const z of [2.3, 3.7]) f.panel(0, w, z, z + 0.08, "#c9cdc6", 0.28); f.panel(0, w, 5.2, 5.5, "#c2a255", 0.6);
  });
});
building("w1317316097", "Gobierno Regional de Los Ríos", [[-58.2, 16], [-59.7, 9.8], [-55.6, 8.7], [-58.2, -1.9], [-44.1, -5.4], [-43, -1.1], [-42, 3], [-43.5, 3.4], [-41.5, 11.9]], [PARADE, PROTEST, photo("131162215996566")], "", ({ body, face }) => {
  body(0, 16.2, yellow, { roofColor: tile }); body(16.2, 16.6, eave, { grow: 0.8, roofColor: tile });
  // The entrance, with a balcony over it and tall windows above.
  face([-44.1, -5.4], [-42, 3], (f, w) => {
    f.panel(0, w, 0, 4.7, "#8d8271", 0.1); f.panel(2.4, w - 2.2, 0, 3.4, "#4c4640", 0.14, glass); f.panel(2.2, w - 2, 3.5, 4.4, "#a8843f", 0.2);
    f.panel(0, w, 4.8, 5.6, "#a5853f", 1.4); f.panel(0, w, 6.4, 6.5, "#e8e6de", 1.35); f.panel(0, w, 6, 6.08, "#e8e6de", 1.35);
    for (const z of [6.2, 9.3, 12.6]) f.pane(1.6, w - 1.6, z, z + 2.3); for (const t of [1, 2]) f.panel(1.6 + (w - 3.2) * t / 3 - 0.05, 1.6 + (w - 3.2) * t / 3 + 0.05, 6.2, 14.9, WHITE, 0.13);
  });
  face([-43.5, 3.4], [-41.5, 11.9], (f, w) => {
    for (const z of [6, 9.3, 12.6]) row(f, 3, 0, w, 1.6, z, z + 2.1, { split: true });
    f.panel(0, w, 4.6, 5, "#b9994b", 0.5); f.panel(0, w, 0, 4.6, "#7f7464", 0.06); for (let i = 0; i < 3; i++) f.panel(w * (i + 0.5) / 3 - 0.8, w * (i + 0.5) / 3 + 0.8, 1.2, 3.8, GLASS, 0.1, glass);
  });
});
// The old corner house, with arches below and a decorated cornice.
building("w436493303", "Corner house, O'Higgins", [[-50.2, 50.8], [-35.6, 48.2], [-34, 50], [-31.7, 61.3], [-48.1, 64.5]], [photo("329094452736657"), photo("485508286682418")], "", ({ body, face }) => {
  const wall = "#c2ab93", trim = "#dfd6c6";
  body(0, 10.6, wall, { roofColor: "#8f8c86" }); body(4.5, 4.8, trim, { grow: 0.15 }); body(9.4, 9.7, trim, { grow: 0.35 }); body(10.5, 11.1, trim, { grow: 0.1, roofColor: "#8f8c86" });
  const house = (count, wide) => (f, w) => {
    const b = w / count;
    for (let i = 0; i < count; i++) { const x = b * (i + 0.5); arch(f, x, wide, 0, 3.6 - wide / 2, "#4a4542", { frame: "#8b6f5c" }); f.pane(x - 0.65, x + 0.65, 5.8, 8.2, { frame: trim, edge: 0.22 }); f.panel(x - 0.95, x + 0.95, 8.5, 8.7, trim, 0.2); f.panel(x - 0.04, x + 0.04, 5.8, 8.2, trim, 0.13); }
  };
  face([-50.2, 50.8], [-35.6, 48.2], house(4, 2.4)); face([-35.6, 48.2], [-34, 50], house(1, 1.5)); face([-34, 50], [-31.7, 61.3], house(3, 2.4));
});
building("w1326404209", "Shops with dark boards, O'Higgins", [[-31.7, 61.3], [-29.8, 72], [-46.1, 74.9], [-48.1, 64.5]], [photo("329094452736657"), photo("393131859498874")], "Kept plain, because the front is recent.", ({ body, face }) => {
  body(0, 13.2, "#b7b4ab", { roofColor: "#8f8d88" });
  face([-31.7, 61.3], [-29.8, 72], (f, w) => {
    f.panel(0.5, w - 0.4, 8, 12.4, "#a5a299", 1.1); f.panel(0.8, w - 0.7, 8.9, 11.7, "#6c787c", 1.15, glass); for (let i = 1; i < 7; i++) f.panel(0.8 + (w - 1.5) * i / 7 - 0.05, 0.8 + (w - 1.5) * i / 7 + 0.05, 8.9, 11.7, "#d4d2ca", 1.2);
    f.panel(0, w, 3.7, 7.6, "#46484a", 0.3); for (let x = 0.3; x < w - 0.3; x += 0.9) f.panel(x, x + 0.3, 3.7, 7.6, "#5b5e60", 0.36); shops(f, 0, w, 3.4, { canopy: "#2f3032", thick: 0.3, out: 0.9 });
  });
});
building("w1326404210", "Offices over shops, O'Higgins", [[-29.8, 72], [-24.2, 104], [-41.7, 106.6], [-44.1, 94.1], [-46.6, 79.5], [-45.4, 79.3], [-46.1, 74.9]], [photo("329094452736657"), photo("346516674266300"), photo("129384952854931")], "The shop fronts are recent, so they are plain.", ({ body, face }) => {
  const wall = "#d3cfc6";
  body(0, 20.5, wall, { roofColor: "#98958f" }); body(20.3, 20.7, "#bdb9af", { grow: 0.2, roofColor: "#98958f" });
  face([-29.8, 72], [-24.2, 104], (f, w) => {
    for (let z = 0; z < 5; z++) row(f, 10, 0.3, w - 0.3, 1.7, 8.1 + z * 2.5, 9.6 + z * 2.5, { split: true });
    f.panel(0, w, 4.2, 7.2, "#5b5955", 0.4); f.panel(0.72 * w, w, 4.6, 6.4, "#5f8fb0", 0.6); shops(f, 0, w, 3.7, { canopy: "#3a3b3d", thick: 0.5, out: 1.2 });
  });
});
