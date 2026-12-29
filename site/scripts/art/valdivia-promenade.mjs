// The Costanera of Valdivia from the bridge Pedro de Valdivia to the bridge Calle-Calle, in code: the river wall with its railing and benches, the green bank with its stones, and the lamps.
// node site/scripts/art/valdivia-promenade.mjs OUT_FOLDER [places/cl/valdivia]
// Where everything stands is in the folder valdivia-promenade, with its sources. The ground beside it is `riverside` in builder/cities/cl-valdivia.mjs.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { edgeGlb } from "./river-edge.mjs";

const [out, folder] = process.argv.slice(2);
if (!out) throw new Error("Usage: node site/scripts/art/valdivia-promenade.mjs OUT_FOLDER [places/cl/valdivia]");
mkdirSync(out, { recursive: true });
for (const [part, id] of [["wall", "paseo-costanera"], ["bank", "paseo-costanera-east"]]) {
  const d = JSON.parse(readFileSync(new URL(`./valdivia-promenade/${part}.json`, import.meta.url), "utf8")), file = (k) => `${out}/${id}-${k}.glb`;
  for (const k of ["full", "far"]) writeFileSync(file(k), edgeGlb(d, k));
  if (folder) await addLandmark(folder, file("full"), {
    id, building: d.id, name: d.name, at: d.origin, open: true, terrainFit: true, plain: file("far"), by: "luisns", license: "MIT",
    source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/valdivia-promenade.mjs", notes: `${d.notes} Sources: ${d.sources.join(" ")}`,
  }, console.log);
}
