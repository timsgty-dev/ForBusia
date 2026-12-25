/**
 * Builds src/data/toyMap.ts, the cartoon city of the quest map, from src/data/wroclawMap.ts:
 * the same geography with rounded shapes, a bigger centre, toy houses and trees.
 *
 * Usage: node --experimental-strip-types scripts/build-toy-map.mjs
 */
import fs from "node:fs";
import { wroclawMap as m, projectLatLon } from "../src/data/wroclawMap.ts";
import { cityLands } from "../src/config/questCity.ts";

// The gnomes own the districts: a district belongs to the nearest one of config/questGnomes.
const src = fs.readFileSync("src/config/questGnomes.ts", "utf8");
const gnomes = [...src.matchAll(/id: "(friend-[a-z]+)"[\s\S]*?lat: ([\d.]+),\s*lon: ([\d.]+)/g)].map((x) => ({ id: x[1], ...projectLatLon(+x[2], +x[3]) }));
if (gnomes.length !== 12) throw Error(`12 gnomes expected, got ${gnomes.length}`);

/**
 * scripts/toy-rivers.json: the water of OpenStreetMap by kind, in map units. odra — the river and
 * its arms, canal — the wide canals, stream — small rivers, moat — Fosa Miejska, all — every line.
 */
const w = JSON.parse(fs.readFileSync("scripts/toy-rivers.json", "utf8"));

/** From scripts/build-toy-roads.mjs, in map units: lines of streets and motorways, named — where each street runs. */
const streets = JSON.parse(fs.readFileSync("scripts/toy-roads.json", "utf8"));

/** scripts/toy-tram.json: the way of tram 2 in map units, relation 63479 of OpenStreetMap. */
const tram = JSON.parse(fs.readFileSync("scripts/toy-tram.json", "utf8"));

/** The whole city with its outskirts pulled in, and a little snow around. */
const VIEW = { x: 150, y: 72, w: 800, h: 644 };
const FAR = { from: 240, pull: 0.55 };
const CENTRE = { x: 612, y: 432, gain: 1.25, reach: 75 };
const warp = (x, y) => {
  const dx = x - CENTRE.x, dy = y - CENTRE.y, r = Math.hypot(dx, dy);
  const k = r > FAR.from ? (FAR.from + (r - FAR.from) * FAR.pull) / r : 1 + CENTRE.gain * Math.exp(-((r / CENTRE.reach) ** 2));
  return [CENTRE.x + dx * k, CENTRE.y + dy * k];
};
const parse = (d) => d.split("M").slice(1).map((s) => ({
  closed: /z/i.test(s),
  p: s.replace(/z/gi, "").split("L").map((q) => warp(...q.trim().split(/[ ,]+/).map(Number))),
}));
const toLine = (q, a, b) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return L < 1e-6 ? Math.hypot(q[0] - a[0], q[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / L;
};
function simplify(p, t) {
  if (p.length < 3) return p;
  let at = 0, max = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = toLine(p[i], p[0], p.at(-1));
    if (d > max) [max, at] = [d, i];
  }
  return max > t ? [...simplify(p.slice(0, at + 1), t).slice(0, -1), ...simplify(p.slice(at), t)] : [p[0], p.at(-1)];
}
const f = (v) => +v.toFixed(1);
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const quad = (q, e) => `Q${f(q[0])} ${f(q[1])} ${f(e[0])} ${f(e[1])}`;
function round({ p, closed }, t) {
  p = simplify(p, t);
  if (!closed) return `M${f(p[0][0])} ${f(p[0][1])}` + p.slice(1).map((q, i, r) => quad(q, r[i + 1] ? mid(q, r[i + 1]) : q)).join("");
  if (Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 0.5) p = p.slice(0, -1);
  if (p.length < 3) return "";
  const s = mid(p.at(-1), p[0]);
  return `M${f(s[0])} ${f(s[1])}` + p.map((q, i) => quad(q, mid(q, p[(i + 1) % p.length]))).join("") + "Z";
}
const seen = (p) => p.some(([x, y]) => x > VIEW.x - 40 && x < VIEW.x + VIEW.w + 40 && y > VIEW.y - 40 && y < VIEW.y + VIEW.h + 40);
const length = (p) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
const lines = (d, t, min) => parse(d).filter((s) => seen(s.p) && length(s.p) > min);
const path = (d, t, min) => lines(d, t, min).map((s) => round(s, t)).join("");

const inside = (p, x, y) => {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
  }
  return hit;
};
const farFrom = (p, x, y, d) => p.every((b, i) => {
  if (!i) return true;
  const a = p[i - 1], L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
  const t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / L2));
  return Math.hypot(a[0] + t * (b[0] - a[0]) - x, a[1] + t * (b[1] - a[1]) - y) > d;
});

const homes = gnomes.map((g) => warp(g.x, g.y));
/** The part of a shape that is nearer to a than to b. */
const nearerPart = (p, a, b) => {
  const side = (q) => Math.hypot(q[0] - b[0], q[1] - b[1]) ** 2 - Math.hypot(q[0] - a[0], q[1] - a[1]) ** 2;
  return p.flatMap((q, i) => {
    const r = p[(i + 1) % p.length], [u, v] = [side(q), side(r)];
    const cut = u > 0 !== v > 0 ? [[q[0] + ((r[0] - q[0]) * u) / (u - v), q[1] + ((r[1] - q[1]) * u) / (u - v)]] : [];
    return [...(u > 0 ? [q] : []), ...cut];
  });
};
// Every district is on its own. A gnome owns the one he stands in, two gnomes in one district divide it.
const districts = m.districts.flatMap((d) => {
  const shape = parse(d.d), at = [d.lx, d.ly];
  const here = homes.map((h, i) => i).filter((i) => shape.some((s) => inside(s.p, ...homes[i])));
  if (here.length > 2) throw Error("three gnomes in " + d.name);
  if (here.length === 2) return here.map((i, n) => ({ id: gnomes[i].id, at: [gnomes[i].x, gnomes[i].y], shape: shape.map((s) => ({ ...s, p: nearerPart(s.p, homes[i], homes[here[1 - n]]) })) }));
  if (here.length) return [{ id: gnomes[here[0]].id, at, shape }];
  const land = Object.entries(cityLands).find(([, x]) => x.polish === d.name);
  if (!land) throw Error("no name in cityLands for " + d.name);
  return [{ id: land[0], at, shape }];
}).map((d) => ({ ...d, owner: d.id }));

const warped = (list) => list.map((p) => p.map((q) => warp(...q)));
const odra = warped(w.odra), canal = warped(w.canal), stream = warped(w.stream), moat = warped(w.moat);
// the parts of the moat are joined under the streets that cut it
const moatLinks = [];
{
  const left = moat.map((p, i) => i), linked = [left.shift()];
  while (left.length) {
    let best = [Infinity];
    for (const a of linked) for (const b of left) for (const q of moat[a]) for (const r of moat[b]) {
      const d = Math.hypot(q[0] - r[0], q[1] - r[1]);
      if (d < best[0]) best = [d, q, r, b];
    }
    moatLinks.push([best[1], best[2]]);
    linked.push(best[3]);
    left.splice(left.indexOf(best[3]), 1);
  }
}
const wide = [...odra, ...canal];

// The lines between the lands of two gnomes: edges whose two sides have different owners.
const edges = new Map();
const key = (q) => q.map((v) => v.toFixed(2)).join(" ");
for (const { owner, shape } of districts) {
  for (const { p } of shape) {
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length];
      if (key(a) === key(b)) return;
      const id = [key(a), key(b)].sort().join("|");
      if (!edges.has(id)) edges.set(id, { a, b, owners: [] });
      edges.get(id).owners.push(owner);
    });
  }
}
const shared = [...edges.values()].filter((e) => e.owners.length > 1).length;
const left = new Set([...edges.values()].filter((e) => new Set(e.owners).size > 1));
const borders = [];
while (left.size) {
  const [first] = left;
  left.delete(first);
  const line = [first.a, first.b];
  for (let grown = true; grown; ) {
    grown = false;
    for (const e of left) {
      const ends = [key(line[0]), key(line.at(-1))];
      if (key(e.a) === ends[1]) line.push(e.b);
      else if (key(e.b) === ends[1]) line.push(e.a);
      else if (key(e.a) === ends[0]) line.unshift(e.b);
      else if (key(e.b) === ends[0]) line.unshift(e.a);
      else continue;
      left.delete(e);
      grown = true;
      break;
    }
  }
  borders.push(line);
}
// neighbours never share a colour
const next = new Map(districts.map((d) => [d.id, new Set()]));
for (const { owners } of edges.values()) for (const a of owners) for (const b of owners) if (a !== b) next.get(a).add(b);
const paints = {};
for (const id of [...next.keys()].sort((a, b) => next.get(b).size - next.get(a).size)) {
  const used = [...next.get(id)].map((n) => paints[n]);
  const count = (c) => Object.values(paints).filter((x) => x === c).length;
  paints[id] = [0, 1, 2, 3, 4, 5, 6].filter((c) => !used.includes(c)).sort((a, b) => count(a) - count(b))[0];
}
const straight = (p) => "M" + p.map((q) => `${f(q[0])} ${f(q[1])}`).join("L") + "Z";

// lakes only: the rivers are drawn by their own lines
const everyLine = warped(w.all);
const water = lines(m.water, 1.2, 45).filter((s) => everyLine.every((p) => p.every((q) => !inside(s.p, ...q)) && s.p.every((q) => farFrom(p, ...q, 3))));
const rivers = [...wide, ...stream].map((p) => ({ p }));
const dry = (x, y) => rivers.every((s) => farFrom(s.p, x, y - 2, 10)) && water.every((s) => !inside(s.p, x, y - 2) && farFrom(s.p, x, y - 2, 6)) && moat.every((p) => !inside(p, x, y - 2) && farFrom(p, x, y - 2, 6));
// names of the rivers lie along the water: near is a place on the line, in map units
const riverNames = [["Одра", w.odra, 455, 262, 9], ["Одра", w.odra, 800, 503, 11], ["Сленза", w.stream, 436, 500, -8], ["Быстшица", w.stream, 226, 235, -8], ["Видава", w.stream, 690, 188, -8], ["Олава", w.stream, 790, 540, 9]].map(([name, list, nx, ny, off]) => {
  let best = [Infinity];
  for (const p of list) p.forEach((q, i) => {
    const d = Math.hypot(q[0] - nx, q[1] - ny);
    if (d < best[0]) best = [d, p, i];
  });
  const [, p, i] = best, at = warp(...p[i]);
  let a = warp(...p[Math.max(0, i - 6)]), b = warp(...p[Math.min(p.length - 1, i + 6)]);
  if (a[0] > b[0]) [a, b] = [b, a];
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return { name, x: f(at[0] - Math.sin(t) * off), y: f(at[1] + Math.cos(t) * off + 2), turn: Math.round((t * 180) / Math.PI) };
});
// a street is named on its longest piece
const main = warped(streets.main), motorway = warped(streets.motorway);
const along = (name, p, share) => {
  let rest = length(p) * share, i = 1;
  while (i < p.length - 1 && rest > Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])) rest -= Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), i++;
  let a = p[i - 1], b = p[i];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, at = [a[0] + ((b[0] - a[0]) * rest) / L, a[1] + ((b[1] - a[1]) * rest) / L];
  if (a[0] > b[0]) [a, b] = [b, a];
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return { name, x: f(at[0]), y: f(at[1]), turn: Math.round((t * 180) / Math.PI) };
};
const NAMED = { Legnicka: "Legnicka", "Grabiszyńska": "Grabiszyńska", "Powstańców Śląskich": "Powstańców Śl.", Strzegomska: "Strzegomska", "Ślężna": "Ślężna", Krakowska: "Krakowska", Bardzka: "Bardzka", "aleja Armii Krajowej": "Armii Krajowej", "aleja Karkonoska": "Karkonoska", Lotnicza: "Lotnicza", "Kosmonautów": "Kosmonautów", "aleja Generała Józefa Hallera": "Hallera", "aleja Jana III Sobieskiego": "Sobieskiego", "Bolesława Krzywoustego": "Krzywoustego", "Żmigrodzka": "Żmigrodzka", Obornicka: "Obornicka", "Kardynała Stefana Wyszyńskiego": "Wyszyńskiego", "Generała Romualda Traugutta": "Traugutta", Opolska: "Opolska", Graniczna: "Graniczna", "Adama Mickiewicza": "Mickiewicza", Buforowa: "Buforowa" };
const roadNames = Object.entries(NAMED).map(([key, name]) => {
  const on = streets.named[key]?.map((q) => warp(...q));
  if (!on) throw Error("no street " + key);
  // the middle of the street, and the way the road goes there
  const c = [0, 1].map((k) => on.reduce((sum, q) => sum + q[k], 0) / on.length);
  const near = (q) => Math.hypot(q[0] - c[0], q[1] - c[1]);
  const at = on.reduce((a, b) => (near(b) < near(a) ? b : a));
  let best = [Infinity];
  for (const p of main) p.forEach((q, i) => {
    const d = Math.hypot(q[0] - at[0], q[1] - at[1]);
    if (d < best[0]) best = [d, p, i];
  });
  const [, p, i] = best;
  let a = p[Math.max(0, i - 5)], b = p[Math.min(p.length - 1, i + 5)];
  if (a[0] > b[0]) [a, b] = [b, a];
  return { name, x: f(p[i][0]), y: f(p[i][1]), turn: Math.round((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI) };
});
const ring = [...motorway].sort((a, b) => length(b) - length(a))[0];
const shields = [0.25, 0.75].map((at) => along("A8", ring, at));
const roadsOut = (list) => list.map((p) => "M" + simplify(p, 0.4).map((q) => `${f(q[0])} ${f(q[1])}`).join("L")).join("");
// the rails lie in the middle of the street where the tram goes along one
const onRoad = ([x, y]) => {
  let best = [7, x, y];
  for (const p of main) for (let i = 1; i < p.length; i++) {
    const [[ax, ay], [bx, by]] = [p[i - 1], p[i]];
    const l = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0;
    const q = [ax + (bx - ax) * t, ay + (by - ay) * t];
    const d = Math.hypot(q[0] - x, q[1] - y);
    if (d < best[0]) best = [d, ...q];
  }
  return best.slice(1);
};
const fine = warped([tram])[0].flatMap((q, i, all) => {
  if (!i) return [q];
  const a = all[i - 1], n = Math.max(1, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 1.5));
  return Array.from({ length: n }, (_, k) => [0, 1].map((j) => a[j] + ((q[j] - a[j]) * (k + 1)) / n));
});
let rails = fine.map(onRoad);
for (let round = 0; round < 4; round++) rails = rails.map((q, i) => (i && i < rails.length - 1 ? [0, 1].map((j) => (rails[i - 1][j] + 2 * q[j] + rails[i + 1][j]) / 4) : q));
rails = simplify(rails, 0.3).map((q) => q.map(f)).filter((q, i, all) => !i || q[0] !== all[i - 1][0] || q[1] !== all[i - 1][1]);
const everyRoad = [...main, ...motorway];
const labels = districts.map((d) => ({ ...d, label: warp(...d.at) }));
const signs = [...labels.map((d) => d.label), ...riverNames.map((n) => [n.x, n.y])];

let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const put = [], houses = [], trees = [];
for (let i = 0; i < 4000; i++) {
  const x = VIEW.x + rnd() * VIEW.w, y = VIEW.y + 8 + rnd() * (VIEW.h - 10), kind = rnd(), size = rnd();
  const land = districts.find((d) => d.shape.some((s) => inside(s.p, x, y)));
  if (!land || !dry(x, y) || homes.some((h) => Math.hypot(h[0] - x, h[1] - y) < 14)) continue;
  if (!everyRoad.every((p) => farFrom(p, x, y - 3, 7))) continue;
  if (signs.some((q) => Math.abs(q[0] - x) < 27 && y > q[1] - 9 && y < q[1] + 14)) continue;
  const gap = kind < 0.66 ? 21 : 25;
  if (put.some((q) => Math.hypot(q[0] - x, (q[1] - y) * 1.5) < gap)) continue;
  put.push([x, y]);
  if (kind < 0.66) houses.push([f(x), f(y), Math.round(13 + size * 7), Math.round(9 + rnd() * 9), i % 5, land.owner]);
  else trees.push([f(x), f(y), +(0.5 + size * 0.35).toFixed(2)]);
}
const byY = (a, b) => a[1] - b[1];

const projText = fs.readFileSync("src/data/wroclawMap.ts", "utf8").match(/const PROJ = (.*);/)[1];
const PROJ = Object.fromEntries([...projText.matchAll(/(\w+): ([\d.]+)/g)].map((x) => [x[1], +x[2]]));
const data = {
  districts: labels.map((d) => ({
    id: d.id,
    paint: paints[d.id],
    x: f(d.label[0]),
    y: f(d.label[1]),
    lat: +(PROJ.maxLat - d.at[1] / PROJ.k).toFixed(5),
    lon: +(PROJ.minLon + d.at[0] / PROJ.k / PROJ.cosLat).toFixed(5),
    d: d.shape.map((s) => straight(s.p)).join(""),
  })),
  borders: borders.map((p) => round({ p, closed: false }, 1.6)).join(""),
  city: path(m.city, 4, 0),
  odra: odra.map((p) => round({ p }, 1.2)).join(""),
  canal: canal.map((p) => round({ p }, 1.2)).join(""),
  stream: stream.map((p) => round({ p }, 2)).join(""),
  moat: moat.map((p) => round({ p, closed: true }, 0.5)).join(""),
  water: water.map((s) => round(s, 1.2)).join(""),
  moatLinks: moatLinks.map((l) => "M" + l.map((q) => `${f(q[0])} ${f(q[1])}`).join("L")).join(""),
  roads: roadsOut(main),
  motorway: roadsOut(motorway),
  roadNames,
  shields,
  tram: rails,
  houses: houses.sort(byY),
  trees: trees.sort(byY),
  riverNames,
};
for (const [i, g] of gnomes.entries()) {
  const land = districts.find((d) => d.shape.some((s) => inside(s.p, ...homes[i])))?.owner;
  if (land !== g.id) console.warn(g.id, "stands on the land of", land || "the old town");
}
fs.writeFileSync("src/data/toyMap.ts", `// Generated by scripts/build-toy-map.mjs — do not edit by hand.
// Map data © OpenStreetMap contributors, ODbL (https://www.openstreetmap.org/copyright).

const PROJ = ${projText};
const CENTRE = ${JSON.stringify(CENTRE)};
const FAR = ${JSON.stringify(FAR)};

/** The part of the city that is drawn, in map units. */
export const toyView = ${JSON.stringify(VIEW)};

/** Latitude/longitude to the units of the toy city: its centre is drawn bigger, its outskirts are pulled in. */
export function toyPoint(lat: number, lon: number) {
  const dx = (lon - PROJ.minLon) * PROJ.cosLat * PROJ.k - CENTRE.x;
  const dy = (PROJ.maxLat - lat) * PROJ.k - CENTRE.y;
  const r = Math.hypot(dx, dy);
  const k = r > FAR.from ? (FAR.from + (r - FAR.from) * FAR.pull) / r : 1 + CENTRE.gain * Math.exp(-((r / CENTRE.reach) ** 2));
  return { x: CENTRE.x + dx * k, y: CENTRE.y + dy * k };
}

type Sign = { name: string; x: number; y: number; turn: number };
type ToyMap = {
  /** One district each. id — of the gnome who hides there or of config/questCity cityLands; x, y — its name. */
  districts: { id: string; paint: number; x: number; y: number; lat: number; lon: number; d: string }[];
  /** Lines between those lands. */
  borders: string;
  city: string;
  /** The Odra with its arms, wide canals, small rivers: lines. The moat: shapes. */
  odra: string;
  canal: string;
  stream: string;
  moat: string;
  water: string;
  /** What joins the parts of the moat under the streets. */
  moatLinks: string;
  roads: string;
  motorway: string;
  roadNames: Sign[];
  shields: Sign[];
  /** The way of tram 2, from Biskupin to Krzyki. */
  tram: [number, number][];
  /** x, y, width, height, paint, id of the district. */
  houses: [number, number, number, number, number, string][];
  /** x, y, scale. */
  trees: [number, number, number][];
  riverNames: Sign[];
};

export const toyMap: ToyMap = ${JSON.stringify(data)};
`);
console.log("borders", borders.length, "shared edges", shared, "of", edges.size);
console.log("houses", houses.length, "trees", trees.length, "bytes", JSON.stringify(data).length);
console.log(Object.entries(Object.groupBy(districts, (d) => d.owner)).map(([k, v]) => k + ":" + v.length + "/" + houses.filter((h) => h[5] === k).length).join(" "));
