import { bareGround, GEDTM, townGround } from "../gedtm.mjs";
import { METERS, inside } from "../geo.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** Footprints from a satellite that are a building of the map a few meters off: the craft market on the Costanera, the front of two shops and a fire station on Avenida Picarte, and two on the middle of campus streets of the Universidad Austral, four around the green block on Los Lingues, and nine at the Kunstmann brewery, where photos show its parking lot, its barrel and its roofs. The fourth line holds those on Avenida Los Laureles, where valdivia-laureles.mjs draws the houses. The fifth holds sheds and trees between Los Alerces and Germán Saelzer, which stood out as blocks up to 11 m tall, and the last one is for Los Pelúes, where the same script draws the houses and street photos show three narrow blocks not to exist. */
const DOUBLES = [[-39.815116, -73.248625], [-39.81517, -73.23957], [-39.820246, -73.230162], [-39.807162, -73.249634], [-39.810069, -73.250575],
  [-39.815845, -73.260428], [-39.815817, -73.260562], [-39.815911, -73.260598], [-39.816128, -73.260665],
  [-39.837938, -73.279334], [-39.837382, -73.277924], [-39.837349, -73.278614], [-39.837018, -73.278941], [-39.836767, -73.278287], [-39.836896, -73.277815], [-39.836908, -73.277679], [-39.836766, -73.277565], [-39.836705, -73.277856],
  [-39.815687, -73.255601], [-39.815556, -73.255572], [-39.814773, -73.255016], [-39.814447, -73.25482], [-39.81433, -73.254745], [-39.814227, -73.255502], [-39.814353, -73.255297], [-39.816655, -73.256703], [-39.815172, -73.255843], [-39.814964, -73.255706], [-39.814827, -73.255722], [-39.814746, -73.255516], [-39.814595, -73.255456], [-39.815747, -73.256063], [-39.815574, -73.25594], [-39.815428, -73.255987], [-39.814328, -73.254876], [-39.814436, -73.254926], [-39.81276, -73.253411], [-39.815671, -73.255696], [-39.815759, -73.255517],
  [-39.809798, -73.253563], [-39.809899, -73.253649], [-39.810223, -73.254519], [-39.809875, -73.254279], [-39.809765, -73.254177], [-39.809655, -73.254148], [-39.809547, -73.254096], [-39.810097, -73.253906],
  [-39.8159, -73.256723], [-39.814871, -73.259533], [-39.815875, -73.255476], [-39.815278, -73.258446], [-39.81482, -73.258413], [-39.815572, -73.256393], [-39.816017, -73.256458], [-39.81617, -73.255383], [-39.815669, -73.25627], [-39.811795, -73.244127], [-39.812349, -73.244581]];
/** The green and ochre block on Los Lingues, which the map lacks and the satellite saw as pieces up to 55 m tall. Its outline, as [longitude, latitude], and its height come from three street photos. */
const GREEN_BLOCK = { ring: [[-73.260513, -39.816248], [-73.2607, -39.815999], [-73.260812, -39.816048], [-73.260624, -39.816298], [-73.260513, -39.816248]], m: 21 };
/** Two gated neighborhoods of two-floor houses in Torobayo, which the satellite saw as up to 20 m tall, probably because of the trees between them. Street photos from Ruta T-350 show their roofs no higher than `m` meters. Outlines from OpenStreetMap, as [longitude, latitude]. */
const LOW = [
  { m: 8, ring: [[-73.269257, -39.836272], [-73.271349, -39.835458], [-73.270787, -39.834977], [-73.270478, -39.834604], [-73.270195, -39.834054], [-73.270034, -39.833414], [-73.268392, -39.833748], [-73.268371, -39.833815], [-73.269139, -39.836062], [-73.269257, -39.836272]] },
  { m: 9, ring: [[-73.272559, -39.836018], [-73.271655, -39.835616], [-73.271364, -39.835401], [-73.270422, -39.83576], [-73.270741, -39.836192], [-73.270665, -39.83622], [-73.270693, -39.836262], [-73.270326, -39.836483], [-73.270177, -39.836747], [-73.269771, -39.836721], [-73.270696, -39.838427], [-73.272559, -39.836018]] },
];
/** The satellite's heights, but no higher than the photos show. */
export const lowered = (at) => (lat, lon) => { const z = at(lat, lon), most = LOW.find((l) => inside([lon, lat], l.ring))?.m; return most === undefined || z === null || z === undefined ? z : Math.min(z, most); };
/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3)).filter((h) => !DOUBLES.some(([lat, lon]) => inside([lon, lat], h.ring)));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  // The files count meters from the south, so the zone says so too.
  const at = lowered(await openTops({ manifest: "97_EPSG_32718_2023_06_30.json", zone: "18 +south" }, box));
  return { added: addTops(buildings, at), houses: [...withTops(pieces, at), GREEN_BLOCK] };
}

/** The rivers are tidal and lie at about sea level. The ground heights ripple by a meter or so there, so the lowest are evened out. */
const RIVER = 1.5, calm = (z) => (z < 3 ? Math.max(RIVER, RIVER + (z - 2) * 1.5) : z);
const ground = async (...o) => { const at = await townGround(...o); return (lat, lon) => { const z = at(lat, lon); return z === null ? z : calm(z); }; };

/** The Costanera's promenade stands on a wall beside the river, which the ground heights blur into a slope. Its height over the water is estimated from photos. */
const QUAY = 3.7;
/** North of the bridge Pedro de Valdivia the street comes down from its level under the bridge to that of the riverside square: [latitude, longitude, meters above the sea], estimated from photos. */
const CLIMB = [[-39.811788, -73.247752, 4.7], [-39.811688, -73.247705, 4.7], [-39.811591, -73.247661, 4.5], [-39.811435, -73.247524, 4], [-39.81126, -73.247372, 3.7]], HALF = 13, FADE = 12;
/** From there to the bridge Calle-Calle, the promenade and the street behind it lie level beside the river, while the ground heights slope into the water. The river's edge and the middle of the street are OpenStreetMap's. */
const SHORE = [[-39.811123, -73.247491], [-39.811038, -73.247666], [-39.810355, -73.24711], [-39.809771, -73.246362], [-39.809556, -73.246268], [-39.809511, -73.246485], [-39.809416, -73.246397], [-39.809506, -73.245999], [-39.809345, -73.245812], [-39.809138, -73.245543], [-39.809035, -73.245356], [-39.808909, -73.245093], [-39.808846, -73.244783], [-39.808824, -73.244491], [-39.808824, -73.244093], [-39.808846, -73.243777], [-39.808878, -73.243672], [-39.809026, -73.243315], [-39.81022, -73.240661], [-39.811918, -73.237889], [-39.812147, -73.237562], [-39.812408, -73.237357]];
const STREET = [[-39.811595, -73.247666], [-39.811074, -73.24721], [-39.810795, -73.246941], [-39.810589, -73.246719], [-39.810472, -73.246567], [-39.809933, -73.245923], [-39.809681, -73.245701], [-39.809529, -73.245654], [-39.80943, -73.245584], [-39.809313, -73.245467], [-39.809196, -73.245292], [-39.809107, -73.245093], [-39.809035, -73.244777], [-39.808981, -73.244462], [-39.808963, -73.244263], [-39.808963, -73.244076], [-39.809017, -73.243795], [-39.809143, -73.243514], [-39.809322, -73.243128], [-39.809556, -73.24259], [-39.809789, -73.242064], [-39.810095, -73.241386], [-39.810346, -73.240848], [-39.810697, -73.24024], [-39.811083, -73.239632], [-39.811873, -73.238333], [-39.812251, -73.237737], [-39.812601, -73.237316]];
/** Where the wall ends, counted along SHORE. Beyond it a green bank with stones goes down to the water. */
const WALLED = 4, BANK = { foot: 1.9, wide: 6 }, KERB = 8, INLAND = 22;
const LEVEL = [...SHORE, ...STREET.toReversed()];
const nearest = (line, lat, lon) => {
  const kx = METERS * Math.cos((lat * Math.PI) / 180); let best = { off: Infinity, at: 0 };
  for (let i = 1; i < line.length; i++) {
    const [ax, ay, bx, by] = [line[i - 1], line[i]].flatMap(([a, b]) => [(b - lon) * kx, (a - lat) * METERS]), dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))), off = Math.hypot(ax + dx * t, ay + dy * t);
    if (off < best.off) best = { off, at: i - 1 + t };
  }
  return best;
};
/** The ground at a spot beside the river, where the ground heights say `z`. */
export function riverside(lat, lon, z) {
  const river = nearest(SHORE, lat, lon), back = inside([lon, lat], LEVEL.map(([a, b]) => [b, a])) ? 0 : Math.max(0, nearest(STREET, lat, lon).off - KERB), much = Math.max(0, 1 - back / INLAND);
  if (!much) return z;
  const level = river.at < WALLED ? QUAY : Math.min(QUAY, BANK.foot + ((QUAY - BANK.foot) * river.off) / BANK.wide);
  return level + (z - level) * (1 - much * much * (3 - 2 * much));
}
/** The street's height at a spot and how much it counts there, from 0 to 1. It fades out toward the upper end, where the ground takes over. */
export function costanera(lat, lon) {
  const kx = METERS * Math.cos((lat * Math.PI) / 180), line = CLIMB.map(([a, b, up]) => [(b - lon) * kx, (a - lat) * METERS, up]);
  let best = { off: Infinity }, left = 0;
  for (let i = line.length - 1; i > 0; i--) {
    const [ax, ay, az] = line[i - 1], [bx, by, bz] = line[i], dx = bx - ax, dy = by - ay, long = Math.hypot(dx, dy), t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / long ** 2)), off = Math.hypot(ax + dx * t, ay + dy * t);
    if (off < best.off) best = { off, up: az + (bz - az) * t, much: Math.min(1, (left + long * (1 - t)) / FADE) };
    left += long;
  }
  return best.off < HALF ? best : { up: 0, much: 0 };
}
/** The ground along the whole promenade, on both sides of the bridge. North of it the bank may lie lower than the wall. */
export function quay(lat, lon, z) {
  const street = costanera(lat, lon), up = riverside(lat, lon, z), high = up + (street.up - up) * street.much;
  return up === z ? Math.max(QUAY, high) : high;
}
async function promenade([lat, lon], half) {
  const kx = METERS * Math.cos((lat * Math.PI) / 180), far = half + 60, at = await bareGround([lat - far / METERS, lon - far / kx, lat + far / METERS, lon + far / kx]);
  return (x, y) => {
    const here = [lat + y / METERS, lon + x / kx], z = at(...here);
    return z === null ? undefined : quay(...here, z);
  };
}

// Valdivia, a low city between rivers and wetlands. No open laser scan covers it.
/** The green bank between the river and the promenade, which nobody has mapped. Seen in photos. */
const BANK_LAWN = [[-39.809503, -73.246004], [-39.809342, -73.245817], [-39.809135, -73.245547], [-39.809031, -73.245359], [-39.808905, -73.245095], [-39.808842, -73.244784], [-39.808819, -73.244491], [-39.808819, -73.244093], [-39.808842, -73.243776], [-39.808873, -73.24367], [-39.809022, -73.243313], [-39.810217, -73.240657], [-39.811915, -73.237885], [-39.812145, -73.237557], [-39.812406, -73.237352], [-39.81242, -73.237382], [-39.812162, -73.237584], [-39.811935, -73.237908], [-39.810239, -73.240677], [-39.809045, -73.24333], [-39.808898, -73.243684], [-39.808868, -73.243784], [-39.808846, -73.244094], [-39.808846, -73.244489], [-39.808868, -73.244778], [-39.80893, -73.245081], [-39.809053, -73.24534], [-39.809155, -73.245524], [-39.80936, -73.245791], [-39.809521, -73.245978]];

export default {
  box: [-39.95, -73.4, -39.7, -73.1], roofs, hilly: true, ground, groundSource: GEDTM,
  finer: { spots: [[-39.817532, -73.249603, 45], [-39.81705, -73.249331, 45], [-39.816526, -73.249189, 45], [-39.816089, -73.249087, 45], [-39.815603, -73.249025, 45], [-39.815163, -73.249076, 45], [-39.814629, -73.248975, 45], [-39.814101, -73.24884, 45], [-39.813572, -73.248704, 45], [-39.813048, -73.248538, 45], [-39.812529, -73.248347, 45], [-39.812011, -73.248157, 45], [-39.811559, -73.247815, 45],
      // North of the bridge.
      [-39.811123, -73.247491, 60], [-39.810808, -73.247478, 60], [-39.810442, -73.247181, 60], [-39.810121, -73.24681, 60], [-39.809814, -73.246416, 60], [-39.809518, -73.24645, 60], [-39.809498, -73.246038, 60], [-39.809214, -73.245643, 60], [-39.808957, -73.245195, 60], [-39.808837, -73.244662, 60], [-39.808824, -73.244102, 60], [-39.808922, -73.243564, 60], [-39.809134, -73.243075, 60], [-39.809352, -73.242591, 60], [-39.80957, -73.242107, 60], [-39.809788, -73.241622, 60], [-39.810006, -73.241138, 60], [-39.810224, -73.240654, 60], [-39.810493, -73.240215, 60], [-39.810762, -73.239776, 60], [-39.811031, -73.239338, 60], [-39.8113, -73.238899, 60], [-39.811569, -73.23846, 60], [-39.811837, -73.238021, 60], [-39.812121, -73.237599, 60]], read: promenade,
    // The river market's level floor, then the river beside the promenade, from OpenStreetMap's shore to the middle.
    basins: [
      // A palm is planted in the platform between the walk and Camino de Luna. The model's platform hides this ground.
      { up: QUAY, corners: [[-39.811416, -73.247627], [-39.811374, -73.247723], [-39.811312, -73.247677], [-39.811354, -73.24758]] },
      { up: 3.9, corners: [[-39.812492, -73.248118], [-39.813203, -73.248373], [-39.813168, -73.248536], [-39.812458, -73.248282]] }, { up: RIVER, corners: [[-39.818054, -73.249759], [-39.817542, -73.249619], [-39.81747, -73.249502], [-39.816868, -73.249256], [-39.81659, -73.249221], [-39.816104, -73.248976], [-39.816086, -73.249104], [-39.81561, -73.248976], [-39.815583, -73.249151], [-39.815188, -73.249104], [-39.815188, -73.249081], [-39.814631, -73.248976], [-39.81349, -73.248683], [-39.813158, -73.248578], [-39.811757, -73.248064], [-39.811577, -73.24783], [-39.811397, -73.247678], [-39.811182, -73.247514], [-39.811119, -73.247491], [-39.810607, -73.248531], [-39.811505, -73.249233], [-39.812853, -73.249584], [-39.814469, -73.249935], [-39.815997, -73.250286], [-39.818054, -73.25087]] },
      // The river north and east of the bridge.
      { up: RIVER, corners: [[-39.811123, -73.247491], [-39.811038, -73.247666], [-39.810355, -73.24711], [-39.809771, -73.246362], [-39.809556, -73.246268], [-39.809511, -73.246485], [-39.809416, -73.246397], [-39.809506, -73.245999], [-39.809345, -73.245812], [-39.809138, -73.245543], [-39.809035, -73.245356], [-39.808909, -73.245093], [-39.808846, -73.244783], [-39.808824, -73.244491], [-39.808824, -73.244093], [-39.808846, -73.243777], [-39.808878, -73.243672], [-39.809026, -73.243315], [-39.81022, -73.240661], [-39.811918, -73.237889], [-39.812147, -73.237562], [-39.812408, -73.237357], [-39.811505, -73.235959], [-39.80881, -73.240053], [-39.807373, -73.243561], [-39.808091, -73.246602], [-39.810337, -73.248122], [-39.810607, -73.248531]] },
      // Behind the face of the wall, under the walk of the model `paseo-costanera`, so no ground shows in front of it.
      { up: RIVER, corners: [[-39.811761, -73.248069], [-39.811581, -73.247835], [-39.811402, -73.247683], [-39.811182, -73.24752], [-39.811123, -73.24749], [-39.811038, -73.247666], [-39.810355, -73.24711], [-39.809771, -73.246362], [-39.809556, -73.246268], [-39.809564, -73.246235], [-39.809786, -73.246331], [-39.810372, -73.247083], [-39.811029, -73.247618], [-39.811112, -73.247447], [-39.811193, -73.247488], [-39.811416, -73.247654], [-39.811598, -73.247808], [-39.81178, -73.248045]] },
      // The ground joins the walk at its own height, and rises to the street behind it.
      { up: QUAY, corners: [[-39.812086, -73.248159], [-39.811853, -73.248073], [-39.811773, -73.248043], [-39.811596, -73.247813], [-39.811414, -73.247659], [-39.811193, -73.247494], [-39.811224, -73.247423], [-39.811446, -73.247589], [-39.811635, -73.247749], [-39.811806, -73.24797], [-39.81187, -73.247994], [-39.812103, -73.24808]] },
      // The Costanera runs level under the first span of the bridge Pedro de Valdivia. Its height is estimated from photos.
      { up: 4.7, corners: [[-39.811762, -73.248068], [-39.811658, -73.247933], [-39.811636, -73.247816], [-39.811681, -73.247705], [-39.811681, -73.24758], [-39.811789, -73.24758], [-39.811878, -73.247641], [-39.812166, -73.247746], [-39.812166, -73.247898], [-39.812013, -73.247956], [-39.811842, -73.247992]] }] },
  // The docks and gangways along the Costanera north of the bridge are in the model `paseo-costanera`.
  modelPiers: new Set([127263778, 1161033758, 1161033760, 1161033762, 1161033763, 1161033764, 1161137983, 1161137984, 1161137985, 1161137989, 1161137990, 1161137991]),
  // The poplar avenue at the entrance of the Universidad Austral and the street it leads to. The map calls the whole campus's streets service roads.
  serviceStreets: new Set(["Avenida Rector Eduardo Morales Miranda", "Avenida Presidente Carlos Ibáñez del Campo", "Avenida Elena Haverbeck Richter", "Avenida Fernando Santiván", "Avenida Inés Bischoff von Stillfried de Haverbeck", "Avenida Profesor Gastone Mascetti", "Avenida Senador Carlos Acharán Arce", "Avenida Zoltan Nagy Yantstsky", "Doctor Eduardo Tallman", "Julio Sarrazín", "Pasaje Elisa Prochelle"]),
  // Wetlands, meadows and gardens that nobody has mapped. December 3, 2026 had no clouds over any of it.
  greenery: { lawns: [BANK_LAWN], day: "S2B_MSIL2A_20261203T143649_R096_T18GXA_20261203T180636", cover: "ESA_WorldCover_10m_2021_v200_S42W075",
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
