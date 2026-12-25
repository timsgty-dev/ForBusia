/**
 * Builds scripts/toy-roads.json, the main roads of the toy city as one connected network:
 * two roadways of a street become one line, and a road ends only off the map.
 *
 * Usage: node --experimental-strip-types scripts/build-toy-roads.mjs <roads.json>
 *   roads.json — Overpass, [out:json][bbox:51.015,16.76,51.235,17.225];
 *   way["highway"~"^(motorway|trunk|primary|secondary)$"];out geom tags;
 * Then run scripts/build-toy-map.mjs.
 */
import fs from "node:fs";
import { wroclawMap as m, projectLatLon } from "../src/data/wroclawMap.ts";

/** Roadways nearer than this are one road, in map units (a unit is about 26 m). */
const MERGE = 2.4;
/** A detour shorter than this is a junction, not another road. */
const LOOP = 20;
/** Past this frame, in map units, nothing is drawn: here a road may end. */
const offMap = ({ x, y }) => x < -80 || x > 1085 || y < -65 || y > 800;

const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const city = m.city.split("M").slice(1).map((s) => s.replace(/z/gi, "").split("L").map((q) => q.trim().split(/[ ,]+/).map(Number)))[0];
const inCity = ({ x, y }) => {
  let hit = false;
  for (let i = 0, j = city.length - 1; i < city.length; j = i++) {
    if (city[i][1] > y !== city[j][1] > y && x < ((city[j][0] - city[i][0]) * (y - city[i][1])) / (city[j][1] - city[i][1]) + city[i][0]) hit = !hit;
  }
  return hit;
};

const RANK = { motorway: 0, trunk: 1, primary: 1, secondary: 2 };
const ways = JSON.parse(fs.readFileSync(process.argv[2], "utf8")).elements
  .filter((e) => e.geometry)
  .map((e) => ({ rank: RANK[e.tags.highway], name: e.tags.name ?? "", p: e.geometry.map((g) => projectLatLon(g.lat, g.lon)) }))
  .sort((a, b) => a.rank - b.rank);

/* ---------- points of the roads become nodes, close ones the same node ---------- */
const nodes = [], cells = new Map();
const cell = (p) => [Math.floor(p.x / MERGE), Math.floor(p.y / MERGE)];
// a motorway passes over the streets: it has nodes of its own
const nodeOf = (p, motorway, add) => {
  const [cx, cy] = cell(p);
  let best = -1, dist = MERGE;
  for (let i = cx - 1; i <= cx + 1; i++) for (let j = cy - 1; j <= cy + 1; j++) for (const n of cells.get(`${i},${j}`) ?? []) {
    if (nodes[n].motorway === motorway && d(nodes[n], p) < dist) [best, dist] = [n, d(nodes[n], p)];
  }
  if (best >= 0 || !add) return best;
  nodes.push({ x: p.x, y: p.y, motorway, next: new Map() });
  const key = `${cx},${cy}`;
  cells.set(key, [...(cells.get(key) ?? []), nodes.length - 1]);
  return nodes.length - 1;
};
const edges = new Map();
const fineWays = ways.map(({ rank, p }) => ({ rank, fine: p.flatMap((q, i) => {
    if (!i) return [q];
    const a = p[i - 1], n = Math.max(1, Math.ceil(d(a, q)));
    return Array.from({ length: n }, (_, k) => ({ x: a.x + ((q.x - a.x) * (k + 1)) / n, y: a.y + ((q.y - a.y) * (k + 1)) / n }));
  }) }));
// first all the nodes, then the edges: a point shared by two roads must give one node
for (const { rank, fine } of fineWays) for (const q of fine) nodeOf(q, rank === 0, true);
for (const { rank, fine } of fineWays) {
  let last = -1;
  for (const q of fine) {
    const n = nodeOf(q, rank === 0);
    if (last >= 0 && n !== last) {
      const key = n < last ? `${n} ${last}` : `${last} ${n}`;
      if (!edges.has(key)) edges.set(key, { a: last, b: n, rank, w: d(nodes[last], nodes[n]) });
    }
    last = n;
  }
}

/* ---------- a road that only doubles another one is left out ---------- */
const near = (from, to, limit) => {
  const best = new Map([[from, 0]]), open = [from];
  while (open.length) {
    let at = 0;
    for (let i = 1; i < open.length; i++) if (best.get(open[i]) < best.get(open[at])) at = i;
    const [n] = open.splice(at, 1);
    if (n === to) return true;
    for (const [k, e] of nodes[n].next) {
      const w = best.get(n) + e.w;
      if (w <= limit && w < (best.get(k) ?? Infinity)) {
        if (!best.has(k)) open.push(k);
        best.set(k, w);
      }
    }
  }
  return false;
};
for (const e of [...edges.values()].sort((a, b) => a.rank - b.rank || a.w - b.w)) {
  if (near(e.a, e.b, LOOP)) continue;
  nodes[e.a].next.set(e.b, e);
  nodes[e.b].next.set(e.a, e);
}

/* ---------- no dead ends: a road leads somewhere or out of the city ---------- */
const cutOff = (n) => {
  for (const k of nodes[n].next.keys()) nodes[k].next.delete(n);
  nodes[n].next.clear();
};
const mayEnd = offMap;
const prune = () => {
  let cut = 0;
  for (let go = true; go; ) {
    go = false;
    nodes.forEach((n, i) => {
      if (n.next.size !== 1 || mayEnd(n)) return;
      cutOff(i);
      cut++;
      go = true;
    });
  }
  return cut;
};
const pruned = prune();
// streets are one net, separate scraps go
const groups = [], seen = new Set();
nodes.forEach((n, i) => {
  if (n.motorway || !n.next.size || seen.has(i)) return;
  const group = [i];
  seen.add(i);
  for (const k of group) for (const q of nodes[k].next.keys()) if (!seen.has(q)) seen.add(q), group.push(q);
  groups.push(group);
});
groups.sort((a, b) => b.length - a.length);
groups.slice(1).forEach((g) => g.forEach(cutOff));
const chains = () => {
  const out = [], used = new Set();
  const key = (a, b) => (a < b ? `${a} ${b}` : `${b} ${a}`);
  const walk = (a, b) => {
    const p = [a, b];
    used.add(key(a, b));
    while (nodes[p.at(-1)].next.size === 2) {
      const q = [...nodes[p.at(-1)].next.keys()].find((k) => !used.has(key(p.at(-1), k)));
      if (q === undefined) break;
      used.add(key(p.at(-1), q));
      p.push(q);
    }
    out.push(p);
  };
  nodes.forEach((n, i) => n.next.size !== 2 && [...n.next.keys()].forEach((k) => used.has(key(i, k)) || walk(i, k)));
  nodes.forEach((n, i) => [...n.next.keys()].forEach((k) => used.has(key(i, k)) || walk(i, k)));
  return out;
};
/* ---------- lines, a little smoothed ---------- */
const smooth = (p) => {
  let q = p.map((n) => [nodes[n].x, nodes[n].y]);
  for (let i = 0; i < 3; i++) q = q.map((c, k) => (k && k < q.length - 1 ? [(q[k - 1][0] + 2 * c[0] + q[k + 1][0]) / 4, (q[k - 1][1] + 2 * c[1] + q[k + 1][1]) / 4] : c));
  return q.map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)]);
};
const all = chains();
const roads = { main: all.filter((p) => !nodes[p[0]].motorway).map(smooth), motorway: all.filter((p) => nodes[p[0]].motorway).map(smooth), named: {} };
// where a street runs: its points that are on the net, for its name
const main = roads.main.flat();
for (const { name, p, rank } of ways) {
  if (!name || !rank) continue;
  const on = p.filter((q) => inCity(q) && main.some(([x, y]) => Math.hypot(x - q.x, y - q.y) < 3)).map((q) => [+q.x.toFixed(1), +q.y.toFixed(1)]);
  if (on.length) (roads.named[name] ??= []).push(...on);
}
fs.writeFileSync("scripts/toy-roads.json", JSON.stringify(roads).replaceAll(']],', ']],\n') + "\n");
const ends = nodes.filter((n) => n.next.size === 1 && !offMap(n));
console.log("lines", all.length, "pruned", pruned, "scraps", groups.length - 1);
console.log("ends on the map:", ends.map((n) => `${Math.round(n.x)},${Math.round(n.y)}${n.motorway ? " motorway" : ""}`).join(" | ") || "none");
