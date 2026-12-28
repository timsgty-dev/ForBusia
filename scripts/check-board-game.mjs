// Проверка «Военного совета»: проходится ли партия и насколько она трудная. node scripts/check-board-game.mjs
import "../docs/quest/game-engine.js";
const C = globalThis.Council;

function score(s) {
  if (s.status === "won") return 1e9;
  if (s.status !== "play") return -1e9;
  const exits = Object.keys(C.exits);
  const ids = C.gnomes.map((g) => g.id);
  const targets = [...exits, C.DOOR];
  // лучшее распределение пяти гномов по четырём выходам и двери
  let best = 1e9;
  const walk = (i, used, sum) => {
    if (sum >= best) return;
    if (i === targets.length) { best = sum; return; }
    for (const id of ids) {
      if (used.has(id)) continue;
      let d = C.distance(s.pos[id], targets[i]);
      if (targets[i] === C.DOOR && s.strike >= C.BARRICADE_AT) d = s.pos[id] === C.WINDOW ? -4 : d + 2;
      if (id === "reporter" && !s.tribune && i < 4) d += C.distance(s.pos[id], C.TRIBUNE);
      if (id === "squire") {
        const [a, b] = C.at(s.pos[id]), [c, e] = C.at(targets[i]);
        if (c > a || e > b) d = s.pos[id] === targets[i] ? 0 : 30; else d = Math.ceil(d / 2);
      }
      used.add(id); walk(i + 1, used, sum + d); used.delete(id);
    }
  };
  walk(0, new Set(), 0);
  return -best * 10 - s.alarm * 40 + s.paint * 3 + (s.banker ? 4 : 0);
}

const key = (s) => [Object.values(s.pos), s.ap, s.paint, s.spots, s.bribed, s.banker, s.tribune].join("|");

function search(width, latch) {
  let beam = [C.newGame({ latch })];
  for (let turn = 1; turn <= C.STRIKES; turn++) {
    let layer = beam;
    const ends = new Map();
    for (let depth = 0; depth < 6 && layer.length; depth++) {
      const next = new Map();
      for (const s of layer) {
        const after = C.strike(s);
        if (after.status === "won") return { turn, path: after };
        if (after.status === "play") ends.set(key(after) + after.alarm, after);
        for (const a of C.actions(s)) { const n = C.apply(s, a); n.path = [...(s.path || []), a]; next.set(key(n), n); }
      }
      // оценка по тому, что выйдет после удара
      layer = [...next.values()].map((s) => [score(s) - (C.strike(s).alarm - s.alarm) * 40, s]).sort((a, b) => b[0] - a[0]).slice(0, width).map((x) => x[1]);
    }
    beam = [...ends.values()].sort((a, b) => score(b) - score(a)).slice(0, width);
    if (!beam.length) return null;
    const top = beam[0];
    if (process.env.V) console.log(" удар", turn, "тревога", top.alarm, "выходы", C.closed(top).length, JSON.stringify(top.pos));
  }
  return null;
}

for (const width of [1, 10, 100, 600]) {
  const found = search(width, true);
  console.log(`ширина перебора ${width}:`, found ? `победа на ударе ${found.turn}` : "не нашёл");
}
console.log("без окна:", search(300, false) ? "ПОБЕДА (ошибка)" : "победы нет");
