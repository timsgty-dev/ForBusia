/**
 * Leads the rivers of scripts/toy-rivers.json past the border of the city, off the map.
 *
 * Usage: node --experimental-strip-types scripts/extend-toy-rivers.mjs <rivers.json>
 *   rivers.json — Overpass, [out:json][bbox:50.99,16.70,51.26,17.29];
 *   way["waterway"~"^(river|canal)$"]["name"~"^(Odra|Ślęza|Bystrzyca|Oława|Górna Oława|Widawa|Dobra)$"];out geom tags;
 */
import fs from "node:fs";
import { projectLatLon } from "../src/data/wroclawMap.ts";

const FILE = "scripts/toy-rivers.json";
const water = JSON.parse(fs.readFileSync(FILE, "utf8"));
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lines = JSON.parse(fs.readFileSync(process.argv[2], "utf8")).elements
  .filter((e) => e.geometry)
  .map((e) => ({ odra: e.tags.name === "Odra", p: e.geometry.map((g) => { const q = projectLatLon(g.lat, g.lon); return [+q.x.toFixed(1), +q.y.toFixed(1)]; }) }));
const offMap = ([x, y]) => x < -80 || x > 1085 || y < -65 || y > 800;

for (const [kind, odra] of [["odra", true], ["stream", false]]) {
  const ways = lines.filter((l) => l.odra === odra);
  for (const p of water[kind]) for (const last of [true, false]) {
    if (!last) p.reverse();
    // from the end of the line on along the ways that begin where it stops
    for (let step = 0; step < 60 && !offMap(p.at(-1)); step++) {
      const end = p.at(-1);
      const known = (q) => p.some((r) => d(q, r) < 0.6);
      const rest = ways.flatMap(({ p: w }) => {
        const at = w.findIndex((q) => d(q, end) < 0.6);
        return at < 0 ? [] : [w.slice(at + 1), w.slice(0, at).reverse()];
      }).filter((w) => w.length && !known(w[Math.min(2, w.length - 1)]));
      if (!rest.length) break;
      p.push(...rest.sort((a, b) => b.length - a.length)[0]);
    }
    if (!last) p.reverse();
  }
  console.log(kind, water[kind].map((p) => `${p.length}: ${p[0]} … ${p.at(-1)}`).join(" | "));
}
fs.writeFileSync(FILE, JSON.stringify(water).replaceAll('],"', '],\n"') + "\n");
