// The fountain and the two busts of Plaza Chile in Valdivia. Run again after changing a number in valdivia-ornaments/.
//   node site/scripts/art/valdivia-ornaments.mjs OUT_FOLDER [places/cl/valdivia]
import { mkdirSync, writeFileSync } from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { ornamentFaults, ornamentGlb, ornamentsIn } from "./ornament.mjs";

const [out, folder] = process.argv.slice(2), list = ornamentsIn(new URL(".", import.meta.url).pathname, "valdivia-ornaments"), wrong = list.flatMap(ornamentFaults);
if (!out) throw new Error("Usage: node site/scripts/art/valdivia-ornaments.mjs OUT_FOLDER [places/cl/valdivia]");
if (wrong.length) throw new Error(wrong.join("\n"));
mkdirSync(out, { recursive: true });
for (const d of list) {
  // The ground slopes here, so each stands a little higher than the ground at its middle.
  const file = (k) => `${out}/${d.id}-${k}.glb`; for (const k of ["full", "far"]) writeFileSync(file(k), ornamentGlb(d, k, d.lift));
  if (folder) await addLandmark(folder, file("full"), { id: d.id, building: d.osm, name: d.name, at: d.origin, open: true, plain: file("far"), by: "luisns", license: "MIT", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/valdivia-ornaments.mjs", notes: `${d.notes} Sources: ${d.sources.join(" ")}` }, console.log);
}
