// The Costanera of Valdivia from the bridge Pedro de Valdivia to the bridge Calle-Calle, in code: the river wall with its railing and benches, the green bank with its stones, and the lamps.
// node site/scripts/art/valdivia-promenade.mjs OUT_FOLDER [places/cl/valdivia]
// Where everything stands is in the folder valdivia-promenade, with its sources. The ground beside it is `riverside` in builder/cities/cl-valdivia.mjs.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { edgeGlb, floorsOf } from "./river-edge.mjs";

const [out, folder] = process.argv.slice(2), floors = [];
if (!out) throw new Error("Usage: node site/scripts/art/valdivia-promenade.mjs OUT_FOLDER [places/cl/valdivia]");
mkdirSync(out, { recursive: true });
for (const [part, id] of [["wall", "paseo-costanera"], ["bank", "paseo-costanera-east"]]) {
  const d = JSON.parse(readFileSync(new URL(`./valdivia-promenade/${part}.json`, import.meta.url), "utf8")), file = (k) => `${out}/${id}-${k}.glb`;
  for (const k of ["full", "far"]) writeFileSync(file(k), edgeGlb(d, k));
  // The map stands a model on the ground at its own spot, so that spot must lie in the river, at height 0.
  if (folder) {
    const json = (f) => JSON.parse(readFileSync(`${folder}/${f}`, "utf8")), [lat, lon] = d.origin, up = groundFrom(json("scene.json").hills)(project(json("place.json").center).to({ lat, lon }));
    if (Math.abs(up) > 0.05) throw new Error(`${d.name} would stand ${up.toFixed(1)} m too high. Move its origin into the river.`);
  }
  if (folder) await addLandmark(folder, file("full"), {
    id, building: d.id, name: d.name, at: d.origin, open: true, terrainFit: true, plain: file("far"), by: "luisns", license: "MIT",
    source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/valdivia-promenade.mjs", notes: `${d.notes} Sources: ${d.sources.join(" ")}`,
  }, console.log);
  floors.push(...floorsOf(d));
}
// The paving lies a little over the ground, and the docks over the river, so the map has to know where people can stand. The middle of a strip reaches 0.8 m less far than its edge.
if (folder) {
  const file = `${folder}/scene.json`, scene = JSON.parse(readFileSync(file, "utf8")), p = project(JSON.parse(readFileSync(`${folder}/place.json`, "utf8")).center);
  scene.floors = floors.map(({ wide, line }) => [Math.max(2, Math.round((wide - 1.6) * 10) / 10), ...line.flatMap(([lat, lon, up]) => [...p.to({ lat, lon }), Math.round(up * 20) / 10])]);
  writeFileSync(file, JSON.stringify(scene));
}
