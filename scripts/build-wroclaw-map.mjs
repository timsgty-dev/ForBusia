/**
 * Builds src/data/wroclawMap.ts (schematic SVG map of Wrocław) from raw
 * OpenStreetMap Overpass JSON. Data © OpenStreetMap contributors (ODbL).
 *
 * Usage:
 *   node scripts/build-wroclaw-map.mjs <rawDir> <toolsDir>
 *   rawDir   — folder with areas.json, roads.json, water.json (Overpass `out geom`)
 *   toolsDir — folder where `npm i mapshaper osmtogeojson` was run
 *
 * Overpass queries used (Wrocław = relation 451516):
 *   areas: (rel(451516);rel(area:3600451516)["boundary"="administrative"]["admin_level"="9"];);out geom;
 *   roads: area(id:3600451516)->.a;way(area.a)["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"];out geom tags;
 *   water: area(id:3600451516)->.a;(way(area.a)["waterway"~"^(river|canal)$"];way(area.a)["natural"="water"];
 *          rel(area.a)["natural"="water"];way(area.a)["railway"="rail"]["usage"="main"];);out geom tags;
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const [rawDir, toolsDir] = process.argv.slice(2);
if (!rawDir || !toolsDir) {
  console.error("usage: node scripts/build-wroclaw-map.mjs <rawDir> <toolsDir>");
  process.exit(1);
}
const req = createRequire(path.join(path.resolve(toolsDir), "package.json"));
const osmtogeojson = req("osmtogeojson");
const mapshaper = req("mapshaper");

const OUT = path.resolve("src/data/wroclawMap.ts");
const CITY_ID = "relation/451516";

/** osiedle → historical dzielnica (used for colors and dashed group borders) */
const GROUPS = {
  "Stare Miasto": ["Stare Miasto", "Szczepin", "Przedmieście Świdnickie", "Przedmieście Oławskie"],
  "Śródmieście": ["Nadodrze", "Ołbin", "Kleczków", "Plac Grunwaldzki", "Biskupin-Sępolno-Dąbie-Bartoszowice", "Zacisze-Zalesie-Szczytniki"],
  Krzyki: ["Bieńkowice", "Borek", "Brochów", "Gaj", "Huby", "Jagodno", "Klecina", "Krzyki-Partynice", "Księże", "Ołtaszyn", "Powstańców Śląskich", "Tarnogaj", "Wojszyce"],
  Fabryczna: ["Gajowice", "Grabiszyn-Grabiszynek", "Oporów", "Muchobór Mały", "Muchobór Wielki", "Nowy Dwór", "Kuźniki", "Żerniki", "Gądów-Popowice Południowe", "Pilczyce-Kozanów-Popowice Północne", "Maślice", "Pracze Odrzańskie", "Leśnica", "Jerzmanowo-Jarnołtów-Strachowice-Osiniec"],
  "Psie Pole": ["Karłowice-Różanka", "Kowale", "Lipa Piotrowska", "Osobowice-Rędzin", "Pawłowice", "Polanowice-Poświętne-Ligota", "Psie Pole-Zawidawie", "Sołtysowice", "Strachocin-Swojczyce-Wojnów", "Świniary", "Widawa"],
};
/** base hue/sat/light per group; each osiedle gets a nearby shade */
const GROUP_COLORS = {
  "Stare Miasto": [32, 95, 82],
  "Śródmieście": [340, 80, 87],
  Krzyki: [105, 55, 83],
  Fabryczna: [205, 80, 86],
  "Psie Pole": [268, 70, 89],
};
const groupOf = {};
for (const [g, list] of Object.entries(GROUPS)) for (const n of list) groupOf[n] = g;

const readOsm = (f) => osmtogeojson(JSON.parse(fs.readFileSync(path.join(rawDir, f), "utf8")));

async function ms(cmd, inputs) {
  const out = await mapshaper.applyCommands(cmd, inputs);
  const key = Object.keys(out)[0];
  const json = JSON.parse(out[key]);
  // layers without attributes come back as a GeometryCollection
  if (json.type === "GeometryCollection") {
    return fc(json.geometries.map((geometry) => ({ type: "Feature", geometry, properties: {} })));
  }
  return json;
}

const fc = (features) => ({ type: "FeatureCollection", features });

// ---- areas ----
const areas = readOsm("areas.json").features.filter(
  (f) => f.geometry && /Polygon/.test(f.geometry.type),
);
const city = areas.find((f) => f.id === CITY_ID);
if (!city) throw new Error("city boundary missing");
const osiedla = areas
  .filter((f) => f.properties.admin_level === "9")
  .map((f) => ({
    type: "Feature",
    geometry: f.geometry,
    properties: { name: f.properties.name, group: groupOf[f.properties.name] },
  }));
const missing = osiedla.filter((f) => !f.properties.group).map((f) => f.properties.name);
if (missing.length) throw new Error("no group for: " + missing.join(", "));
console.log("osiedla:", osiedla.length);

const cityFc = fc([{ type: "Feature", geometry: city.geometry, properties: {} }]);
const citySimple = await ms("-i city.json -simplify interval=12 keep-shapes -o out.json format=geojson", { "city.json": cityFc });
const districtsSimple = await ms(
  "-i d.json -simplify interval=12 keep-shapes -clean -o out.json format=geojson",
  { "d.json": fc(osiedla) },
);
const groupsSimple = await ms(
  "-i d.json -simplify interval=12 keep-shapes -clean -dissolve group -o out.json format=geojson",
  { "d.json": fc(osiedla) },
);
const labelOf = async (layer) =>
  ms("-i d.json -points inner -o out.json format=geojson", { "d.json": layer });
const districtLabels = await labelOf(districtsSimple);
const groupLabels = await labelOf(groupsSimple);

// ---- lines & water ----
const clip = (layerFc, extra = "") =>
  ms(`-i l.json -clip c.json ${extra} -o out.json format=geojson`, {
    "l.json": layerFc,
    "c.json": cityFc,
  });

let roads = fc([]), rivers = fc([]), waterPoly = fc([]), rail = fc([]);
if (fs.existsSync(path.join(rawDir, "roads.json"))) {
  const r = readOsm("roads.json").features.filter((f) => f.geometry?.type === "LineString");
  roads = await clip(
    fc(r.map((f) => ({ type: "Feature", geometry: f.geometry, properties: { hw: f.properties.highway } }))),
    "-simplify interval=6",
  );
}
if (fs.existsSync(path.join(rawDir, "water.json"))) {
  const w = readOsm("water.json").features.filter((f) => f.geometry);
  const lines = w.filter((f) => f.properties.waterway && /LineString/.test(f.geometry.type));
  // A multipolygon whose members weren't all returned is assembled as a
  // bounding rectangle (e.g. Fosa Miejska covered the whole Old Town): drop those.
  const degenerate = (g) =>
    (g.type === "Polygon" ? [g.coordinates] : g.coordinates).some((p) => p[0].length <= 5);
  const polys = w.filter(
    (f) =>
      f.properties.natural === "water" &&
      /Polygon/.test(f.geometry.type) &&
      !(f.id.startsWith("relation/") && degenerate(f.geometry)),
  );
  const rails = w.filter((f) => f.properties.railway === "rail" && /LineString/.test(f.geometry.type));
  const strip = (arr) => fc(arr.map((f) => ({ type: "Feature", geometry: f.geometry, properties: {} })));
  rivers = await clip(strip(lines), "-simplify interval=8");
  waterPoly = await clip(strip(polys), "-simplify interval=6 -filter-slivers min-area=6000m2 -filter 'this.area > 6000'");
  rail = await clip(strip(rails), "-simplify interval=8");
}

// ---- projection ----
const coordsOf = (g) => {
  const out = [];
  const walk = (c) => (typeof c[0] === "number" ? out.push(c) : c.forEach(walk));
  walk(g.coordinates);
  return out;
};
const all = coordsOf(citySimple.features[0].geometry);
const minLon = Math.min(...all.map((c) => c[0]));
const maxLon = Math.max(...all.map((c) => c[0]));
const minLat = Math.min(...all.map((c) => c[1]));
const maxLat = Math.max(...all.map((c) => c[1]));
const cosLat = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
const WIDTH = 1000;
const K = WIDTH / ((maxLon - minLon) * cosLat);
const HEIGHT = Math.round((maxLat - minLat) * K);
const px = ([lon, lat]) =>
  `${((lon - minLon) * cosLat * K).toFixed(1)} ${((maxLat - lat) * K).toFixed(1)}`
    .replace(/\.0(?= |$)/g, "");

const ringD = (ring, close) =>
  "M" + ring.map(px).join("L") + (close ? "Z" : "");
const geomD = (g) => {
  if (!g) return "";
  switch (g.type) {
    case "Polygon": return g.coordinates.map((r) => ringD(r, true)).join("");
    case "MultiPolygon": return g.coordinates.flat().map((r) => ringD(r, true)).join("");
    case "LineString": return ringD(g.coordinates, false);
    case "MultiLineString": return g.coordinates.map((r) => ringD(r, false)).join("");
    default: return "";
  }
};
const layerD = (layer, pred = () => true) =>
  layer.features.filter((f) => pred(f.properties)).map((f) => geomD(f.geometry)).join("");
const labelPos = (labels, name, key = "name") => {
  const f = labels.features.find((x) => x.properties[key] === name);
  const [x, y] = px(f.geometry.coordinates).split(" ").map(Number);
  return { lx: x, ly: y };
};

const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;
const shadeIdx = {};
const districts = districtsSimple.features
  .sort((a, b) => a.properties.name.localeCompare(b.properties.name, "pl"))
  .map((f) => {
    const { name, group } = f.properties;
    const i = (shadeIdx[group] = (shadeIdx[group] ?? -1) + 1);
    const [h, s, l] = GROUP_COLORS[group];
    const parts = name.split("-");
    const short = parts.length >= 3 || name.length > 18 ? parts[0] : name;
    return {
      name,
      short,
      group,
      color: hsl(h + ((i % 3) - 1) * 6, s, l + ((i % 4) - 1.5) * 2.2),
      d: geomD(f.geometry),
      ...labelPos(districtLabels, name),
    };
  });
const groups = groupsSimple.features.map((f) => {
  const [h, s, l] = GROUP_COLORS[f.properties.group];
  return {
    name: f.properties.group,
    color: hsl(h, s, l - 4),
    d: geomD(f.geometry),
    ...labelPos(groupLabels, f.properties.group, "group"),
  };
});
const roadsBy = (cls) => layerD(roads, (p) => p.hw === cls);

const data = {
  width: WIDTH,
  height: HEIGHT,
  city: geomD(citySimple.features[0].geometry),
  districts,
  groups,
  water: layerD(waterPoly),
  rivers: layerD(rivers),
  rail: layerD(rail),
  roads: {
    motorway: roadsBy("motorway"),
    trunk: roadsBy("trunk"),
    primary: roadsBy("primary"),
    secondary: roadsBy("secondary"),
    tertiary: roadsBy("tertiary"),
  },
};

const ts = `// Generated by scripts/build-wroclaw-map.mjs — do not edit by hand.
// Map data © OpenStreetMap contributors, ODbL (https://www.openstreetmap.org/copyright).

const PROJ = { minLon: ${minLon}, maxLat: ${maxLat}, cosLat: ${cosLat}, k: ${K} };

/** Convert latitude/longitude to map units (same space as the paths below). */
export function projectLatLon(lat: number, lon: number) {
  return {
    x: (lon - PROJ.minLon) * PROJ.cosLat * PROJ.k,
    y: (PROJ.maxLat - lat) * PROJ.k,
  };
}

export const wroclawMap = ${JSON.stringify(data, null, 1)} as const;
`;
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, ts);
console.log("wrote", OUT, (ts.length / 1024).toFixed(0) + " KB", "size", WIDTH, "x", HEIGHT);
