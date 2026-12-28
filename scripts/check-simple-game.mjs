// Полный перебор простой версии «Военного совета»: можно ли выиграть и насколько это тесно.
import "../docs/quest/game-simple.js";
const G = globalThis.Simple;
export function solve(steps = G.STEPS, window = true, ignore = false) {
  let layer = new Set([[...G.starts].sort().join("")]);
  for (let turn = 1; turn <= G.TURNS; turn++) {
    const busy = [0, 1].map((i) => G.now(turn, i));
    let reach = new Set(layer), front = layer;
    for (let s = 0; s < steps; s++) {
      const more = new Set();
      for (const key of front) for (const from of key) for (const to of G.near(from, window)) {
        if (key.includes(to) || busy.includes(to)) continue;
        more.add([...key.replace(from, to)].sort().join(""));
      }
      front = more; for (const k of more) reach.add(k);
    }
    const land = ignore ? [] : [0, 1].map((i) => G.next(turn, i));
    layer = new Set([...reach].filter((k) => !land.some((p) => k.includes(p))));
    if ([...layer].some((k) => G.won([...k]))) return turn;
  }
  return 0;
}
for (const steps of [2, 3, 4]) console.log(`шагов ${steps}: победа на ходу`, solve(steps) || "нет");
console.log("без патрулей:", solve(G.STEPS, true, true), "| без окна:", solve(G.STEPS, false) || "нет");
