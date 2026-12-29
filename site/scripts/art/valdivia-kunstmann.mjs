// The giant barrel in front of the Kunstmann brewery in Valdivia, in code.
// node site/scripts/art/valdivia-kunstmann.mjs OUT_FOLDER [places/cl/valdivia]
// With the place's folder it also puts the barrel on the map.
// The shape, size and spot come from openly licensed photos, listed in places/cl/valdivia/SOURCES.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { along, glb, round, shape } from "./tools.mjs";

const [out, folder] = process.argv.slice(2);
if (!out) throw new Error("Usage: node site/scripts/art/valdivia-kunstmann.mjs OUT_FOLDER");
mkdirSync(out, { recursive: true });

const s = shape(), { PI, cos, sin } = Math, high = 7.2, staves = 40, woods = ["paint #6b4d3a", "paint #644735", "paint #735440"], iron = "metal #2f3033";
// How wide the barrel is at each height, from its foot to its top.
const belly = [[0, 2], [0.9, 2.2], [1.9, 2.36], [3, 2.44], [3.6, 2.45], [4.3, 2.42], [5.3, 2.32], [6.3, 2.16], [high, 1.98]];
const spot = (k, r, u) => { const a = (k / staves) * 2 * PI; return [r * cos(a), u, -r * sin(a)]; };
for (let k = 0; k < staves; k++) for (let i = 0; i + 1 < belly.length; i++) { const [[u, r], [v, q]] = [belly[i], belly[i + 1]]; s.quad(woods[(k * 7) % 5 % 3], spot(k, r, u), spot(k + 1, r, u), spot(k + 1, q, v), spot(k, q, v)); }
// The lid lies a little below the rim.
s.skin(woods[1], [round(1.84, high - 0.3, staves), round(1.84, high - 0.25, staves)]);
s.skin(iron, [round(1.84, high - 0.25, staves), round(1.84, high, staves)].map((r) => r.toReversed()), { cap: false });
s.skin(iron, [round(1.98, high, staves), round(1.84, high, staves)], { cap: false });
// Four iron hoops: at the rim, and one low, one in the middle and one high.
for (const u of [1.35, 3.25, 5, high - 0.22]) s.skin(iron, [[u, 0], [u, 0.05], [u + 0.22, 0.05], [u + 0.22, 0]].map(([h, more]) => round(along(belly, h) + more, h, staves)), { cap: false });
writeFileSync(`${out}/barrel.glb`, glb(s));
if (folder) await addLandmark(folder, `${out}/barrel.glb`, {
  id: "barril-kunstmann", building: "n302716344", open: true, name: "Cervecería Kunstmann", at: [-39.837444, -73.277959], by: "luisns", license: "MIT",
  source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/valdivia-kunstmann.mjs",
  notes: "Only the giant wooden barrel in front of the brewery, beside the road and without its sign. Its spot, its height of 7.2 m and its width come from four street photos that see it from different sides, and are good to about 0.3 m.",
}, console.log);
