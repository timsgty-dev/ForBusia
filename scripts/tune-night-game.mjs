// Перебор уровней «вечера»: тысячи случайных вариантов, остаются решаемые, но не берущиеся «в лоб».
// node scripts/tune-night-game.mjs <buttons|paper|gates> [сколько вариантов] [зерно]
import "../docs/quest/game-night.js";
const N = globalThis.Night;

let seed = 1;
const rand = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
const pick = (list, k) => { const a = [...list]; return [...Array(k)].map(() => a.splice(rand(a.length), 1)[0]); };

export function variant(kind, guards) {
  let map;
  do {
    const cut = [];
    const count = 7 + rand(6);
    while (cut.length < count) { const p = N.nodes[rand(N.nodes.length)], q = p + (rand(2) ? 1 : N.W); if (N.nodes.includes(q) && (q - p !== 1 || N.y(p) === N.y(q))) cut.push(p + "-" + q); }
    map = N.makeMap(cut);
  } while (!map.connected || [...N.gates, N.DOOR].some((p) => map.near[p].length < 2));
  const free = N.nodes.filter((p) => p !== N.STAR);
  for (;;) {
    const spots = pick(free, 5 + guards + 4);
    const level = { kind, cut: map.cut, gnomes: spots.slice(0, 5), guards: spots.slice(5, 5 + guards) };
    const rest = spots.slice(5 + guards);
    if (level.guards.some((g) => level.gnomes.some((p) => map.dist[g][p] < 3))) continue;
    if (kind === "buttons") { level.items = rest.slice(0, 3); level.home = rest[3]; if (level.items.some((i) => map.dist[i][level.home] < 4)) continue; }
    if (kind === "paper") { level.paper = rest[0]; level.target = rest[1]; if (map.dist[level.paper][level.target] < 7) continue; }
    return { map, level };
  }
}

function score(map, level, s) {
  const d = map.dist, near = (p) => Math.min(...s.gnomes.map((g) => (g === N.STAR ? 9 : d[g][p])));
  let cost = 0;
  if (level.kind === "buttons") level.items.forEach((item, k) => {
    if (s.done & (1 << k)) return;
    const holder = s.gnomes.findIndex((_, i) => (s.bag?.[i] || 0) & (1 << k));
    cost += holder >= 0 ? d[s.gnomes[holder]][level.home] : near(item) + d[item][level.home] + 2;
  });
  if (level.kind === "paper") cost = s.done ? 0 : d[s.paper][level.target] * 4 + (s.carrier < 0 ? near(s.paper) : Math.min(...s.gnomes.map((g, i) => (i === s.carrier ? 9 : d[g][s.paper]))));
  if (level.kind === "gates") {
    const goals = [...N.gates, N.DOOR];
    let best = 999;
    const walk = (i, used, sum) => {
      if (sum >= best) return;
      if (i === 5) { best = sum; return; }
      for (let j = 0; j < 5; j++) if (!(used & (1 << j))) {
        const p = s.gnomes[j];
        walk(i + 1, used | (1 << j), sum + (i === 4 ? (p === N.STAR ? 0 : d[p][N.DOOR] + 1) : p === N.STAR ? 9 : d[p][goals[i]]));
      }
    };
    walk(0, 0, 0);
    cost = best;
  }
  const danger = s.guards.reduce((sum, g) => sum + Math.max(0, 3 - near(g)), 0);
  return cost * 3 + danger;
}

const key = (s) => s.gnomes.join() + "|" + s.done + s.taken + "|" + s.carrier + s.moved + "|" + s.paper + "|" + Object.values(s.bag || {}).join() + "|" + s.guards.join();

// Ищет победу без единого пойманного. Возвращает номер хода или 0.
export function solve(map, level, width, limit = 30) {
  let beam = [N.newState(level)];
  for (let turn = 1; turn <= limit && beam.length; turn++) {
    const seen = new Map(beam.map((s) => [key(s), s]));
    let layer = beam;
    for (let k = 0; k < N.STEPS; k++) {
      const more = [];
      const add = (n) => { const id = key(n); if (!seen.has(id)) { seen.set(id, n); more.push(n); } };
      for (const s of layer) for (let i = 0; i < 5; i++) {
        for (const to of map.near[s.gnomes[i]]) if (N.canStep(map, level, s, i, to, true)) add(N.step(map, level, s, i, to));
        if (s.gnomes[i] === N.DOOR && level.kind === "gates" && N.canStep(map, level, s, i, N.STAR, true)) add(N.step(map, level, s, i, N.STAR));
        if (N.canPass(map, level, s, i)) add(N.pass(level, s, i));
      }
      layer = more;
    }
    const after = new Map();
    for (const s of seen.values()) {
      if (N.won(level, s)) return turn;
      const { state, caught } = N.bell(map, level, s);
      if (!caught.length) after.set(key(state), state);
    }
    beam = [...after.values()].map((s) => [score(map, level, s), s]).sort((a, b) => a[0] - b[0]).slice(0, width).map((v) => v[1]);
  }
  return 0;
}

if (process.argv[1].endsWith("tune-night-game.mjs") && process.argv[2] && process.argv[2] !== "check") {
  const [kind, total = "300", start = "7"] = process.argv.slice(2);
  seed = Number(start);
  const guards = 3;
  const found = [];
  const stats = { tried: 0, impossible: 0, easy: 0, good: 0 };
  const stop = Date.now() + 500000;
  while (stats.tried < Number(total) && Date.now() < stop) {
    const v = variant(kind, guards);
    stats.tried++;
    if (solve(v.map, v.level, 1, 24)) { stats.easy++; continue; } // берётся без плана
    const turns = solve(v.map, v.level, 60, 24);
    if (!turns) { stats.impossible++; continue; }
    stats.good++;
    found.push({ turns, hard: !solve(v.map, v.level, 6, 24), level: v.level });
  }
  found.sort((a, b) => Number(b.hard) - Number(a.hard) || b.turns - a.turns);
  console.log(kind, JSON.stringify(stats));
  for (const f of found.slice(0, 3)) console.log(f.turns, f.hard, JSON.stringify(f.level));
}

// node scripts/tune-night-game.mjs check — три уровня из игры ещё проходятся в свой лимит?
if (process.argv[2] === "check") {
  const page = (await import("fs")).readFileSync("docs/quest/game-night.html", "utf8");
  const acts = Function(`return ${page.match(/const ACTS = (\[[\s\S]*?\n\]);/)[1]}`)();
  for (const a of acts) console.log(a.title, [1, 600].map((w) => solve(N.makeMap(a.level.cut), a.level, w, a.limit) || "не взят").join(" | "), "из", a.limit);
}
