// The houses on Avenida Los Laureles in Valdivia, a shop on Germán Saelzer, ten houses on Los Pelúes, and a church and a house on Carampangue, that OpenStreetMap doesn't have. Run again after changing a file in valdivia-laureles/, or after `npm run new`.
//   node site/scripts/art/valdivia-laureles.mjs OUT_FOLDER [places/cl/valdivia]
// Each file in valdivia-laureles/ describes one house. The chapel and the pub have a point on OpenStreetMap, so each is a model of its own. The others share one, and each stands on the ground under it.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { meshOf } from "./house.mjs";
import { glb, shape } from "./tools.mjs";

const [out, folder = "places/cl/valdivia"] = process.argv.slice(2), here = new URL("valdivia-laureles/", import.meta.url).pathname;
if (!out) throw new Error("Usage: node site/scripts/art/valdivia-laureles.mjs OUT_FOLDER [places/cl/valdivia]");
const json = (f) => JSON.parse(readFileSync(f, "utf8")), all = readdirSync(here).filter((f) => f.endsWith(".json")).map((f) => json(join(here, f)));
const p = project(json(join(folder, "place.json")).center), ground = groundFrom(json(join(folder, "scene.json")).hills), spot = ([lat, lon]) => p.exact({ lat, lon });
/** How far the walls reach into the ground, in meters, so no gap shows on a slope. */
const FOOT = 1.2;
const corners = (h) => h.parts.flatMap((q) => q.outline ?? []), meanOf = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const levelOf = (h) => meanOf(corners(h).map((c) => ground(spot(c))));
function whole(houses, at, detail) {
  const s = shape(), o = spot(at), base = ground(o);
  for (const h of houses) {
    const m = meshOf(h, detail), q = spot(m.at), east = (q[0] - o[0]) / 2, north = (q[1] - o[1]) / 2, up = levelOf(h) - base;
    for (const [key, { pos }] of m.groups) {
      const [kind, color] = key.split(" "), name = `${kind === "glass" ? "glass" : "paint"} ${color}`;
      for (let j = 0; j < pos.length; j += 9) s.tri(name, ...[0, 3, 6].map((k) => { const [x, y, z] = pos.slice(j + k, j + k + 3); return [x + east, (y < 0.02 ? -FOOT : y) + up, z - north]; }));
    }
  }
  return s;
}
mkdirSync(out, { recursive: true });
const NOTE = "Read by eye from 360-degree street photos by Transporte_DSS (October 2023) and SolutivaSistemas (April 2025) on Mapillary (CC BY-SA 4.0). Heights and depths are estimated, and sides that no photo shows are plain. Lettering is left out.";
const only = (...ids) => all.filter((h) => ids.includes(h.id)), special = ["own-laureles-capilla", "own-laureles-301", "own-laureles-taller", "own-alerces-negra", "own-carampangue-trinidad", "own-carampangue-blanca"];
for (const [id, building, name, houses] of [
  ["capilla-san-jose", "n5325535421", "Capilla San José", only(special[0])],
  ["el-tejazo", "n5246295349", "El Tejazo", only(special[1])],
  ["taller-instituto-aleman", "n1183468410", "Instituto Alemán Karl Anwandter", only(special[2])],
  ["tienda-german-saelzer", "w102339430", "Germán Saelzer", only(special[3])],
  ["iglesia-la-trinidad", "w1012481073", "Iglesia La Trinidad", only(special[4])],
  ["casa-de-los-postigos", "w223075080", "Carampangue", only(special[5])],
  ["casas-los-pelues", "w578237958", "Los Pelúes", all.filter((h) => h.id.startsWith("own-pelues-"))],
  ["casas-avenida-los-laureles", "w578237959", "Avenida Los Laureles", all.filter((h) => !special.includes(h.id) && !h.id.startsWith("own-pelues-"))],
]) {
  // The spot where the model's height is measured: the middle of its first house.
  const c = corners(houses[Math.floor(houses.length / 2)]), at = [0, 1].map((k) => +meanOf(c.map((q) => q[k])).toFixed(6)), file = (k) => `${out}/${id}-${k}.glb`;
  for (const k of ["full", "far"]) writeFileSync(file(k), glb(whole(houses, at, k === "far" ? "mid" : k)));
  await addLandmark(folder, file("full"), { id, building, name, at, open: true, plain: file("far"), by: "luisns", license: "MIT", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/valdivia-laureles.mjs", notes: NOTE });
}
