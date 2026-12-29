// The covered walkway beside the poplar avenue of the Universidad Austral in Valdivia. Run again after changing a number in valdivia-walkway/, or after `npm run new`.
//   node site/scripts/art/valdivia-walkway.mjs OUT_FOLDER [places/cl/valdivia]
// Its file describes one bay, and `spots` say where each stands. Every bay is raised or lowered to the ground under it, so the walkway follows the slope.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { ornamentOf, ornamentsIn } from "./ornament.mjs";
import { glb, shape } from "./tools.mjs";

const [out, folder = "places/cl/valdivia"] = process.argv.slice(2), [d] = ornamentsIn(new URL(".", import.meta.url).pathname, "valdivia-walkway");
if (!out) throw new Error("Usage: node site/scripts/art/valdivia-walkway.mjs OUT_FOLDER [places/cl/valdivia]");
const json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), p = project(json("place.json").center), ground = groundFrom(json("scene.json").hills);
const spot = ([lat, lon]) => p.exact({ lat, lon });
const middle = d.spots[Math.floor(d.spots.length / 2)].at, here = spot(middle), base = ground(here);
/** All bays in one model. From far away, only every third pair of posts is left. */
function whole(far) {
  const s = shape();
  d.spots.forEach(({ at, faces }, i) => {
    const q = spot(at), east = (q[0] - here[0]) / 2, north = (q[1] - here[1]) / 2, turn = 180 - faces, a = (turn * Math.PI) / 180, along = [Math.cos(a), Math.sin(a)], half = Math.max(...d.parts.flatMap((o) => o.corners?.map((c) => c[0]) ?? []));
    // How high the ground is at both ends of the bay, so its roof slopes with the path.
    const [low, high] = [-half, half].map((k) => ground([q[0] + along[0] * k * 2, q[1] + along[1] * k * 2]) - base), parts = d.parts.filter((o) => o.only !== "game" && !(far && o.kind === "block" && o.size[0] < 1 && i % 3));
    for (const [m, v] of ornamentOf({ ...d, parts }, "full").turn(turn).sets) for (let j = 0; j < v.length; j += 9)
      s.tri(m, ...[0, 3, 6].map((k) => { const [x, y, z] = v.slice(j + k, j + k + 3), t = (x * along[0] - z * along[1] + half) / (2 * half); return [east + x, y + low + (high - low) * t, z - north]; }));
  });
  return s;
}
mkdirSync(out, { recursive: true });
const file = (k) => `${out}/${d.id}-${k}.glb`; for (const k of ["full", "far"]) writeFileSync(file(k), glb(whole(k === "far")));
await addLandmark(folder, file("full"), { id: d.id, building: "w392806485", name: "Covered walkway of the Universidad Austral", at: middle, open: true, plain: file("far"), by: "luisns", license: "MIT", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/valdivia-walkway.mjs", notes: `${d.notes} Sources: ${d.sources.join(" ")}` }, console.log);
