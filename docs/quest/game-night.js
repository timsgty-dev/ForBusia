// «Военный совет», вечер из трёх партий: правила. Ими пользуются game-night.html и scripts/tune-night-game.mjs.
(function (root) {
  const W = 6, RATUSZ = [14, 15, 20], DOOR = 19, STAR = 21;
  const x = (p) => p % W, y = (p) => Math.floor(p / W);
  const nodes = [...Array(36).keys()].filter((p) => !RATUSZ.includes(p));
  const gates = [2, 12, 23, 33]; // север, запад, восток, юг

  // Карта: соседние кружки по сетке без перечёркнутых улиц (cut). К звезде дорожек нет.
  function makeMap(cut = []) {
    const off = new Set(cut);
    const near = [...Array(36)].map(() => []);
    for (const p of nodes) for (const q of [p - W, p - 1, p + 1, p + W]) {
      if (!nodes.includes(q) || p === STAR || q === STAR) continue;
      if (Math.abs(x(p) - x(q)) + Math.abs(y(p) - y(q)) !== 1) continue;
      if (!off.has(Math.min(p, q) + "-" + Math.max(p, q))) near[p].push(q);
    }
    const dist = near.map((_, from) => {
      const d = Array(36).fill(99); d[from] = 0;
      for (let queue = [from], i = 0; i < queue.length; i++) for (const q of near[queue[i]]) if (d[q] > d[queue[i]] + 1) { d[q] = d[queue[i]] + 1; queue.push(q); }
      return d;
    });
    return { near, dist, cut, connected: nodes.every((p) => p === STAR || dist[0][p] < 99) };
  }

  const STEPS = 3;
  const newState = (level) => ({ gnomes: [...level.gnomes], guards: [...level.guards], taken: 0, done: 0, carrier: -1, paper: level.paper ?? -1, moved: false, turn: 1 });

  // Куда стражник шагнёт: на один кружок к ближайшему гному (при равенстве: вверх, влево, вправо, вниз).
  function guardStep(map, state, i) {
    const from = state.guards[i];
    const reach = (p) => Math.min(...state.gnomes.map((g) => (g === STAR || g < 0 ? 99 : map.dist[p][g])));
    let best = from, score = reach(from);
    for (const q of map.near[from]) if (!state.guards.includes(q) && reach(q) < score) { best = q; score = reach(q); }
    return best;
  }

  // Что изменилось после шага гнома i: подобрал, донёс.
  function arrive(level, s, i) {
    const p = s.gnomes[i];
    if (level.kind === "buttons") {
      level.items.forEach((item, k) => { if (p === item) s.taken |= 1 << k; });
      // пуговица засчитана, когда тот же гном донёс её до люка
      const k = level.items.indexOf(p);
      if (k >= 0 && !(s.done & (1 << k)) && !Object.values(s.bag || {}).some((b) => b & (1 << k))) s.bag = { ...(s.bag || {}), [i]: (s.bag?.[i] || 0) | (1 << k) };
      if (p === level.home && s.bag?.[i]) { s.done |= s.bag[i]; s.bag = { ...s.bag, [i]: 0 }; }
    }
    if (level.kind === "paper") {
      if (s.carrier < 0 && p === s.paper) s.carrier = i;
      if (s.carrier === i) { s.paper = p; if (p === level.target) s.done = 1; }
    }
  }

  // Можно ли гному i шагнуть в to. Гранки тяжёлые: тот, кто несёт, шагает один раз за ход.
  const canStep = (map, level, s, i, to, latch) =>
    !s.gnomes.includes(to) && !s.guards.includes(to) && !(level.kind === "paper" && s.carrier === i && s.moved) &&
    (map.near[s.gnomes[i]].includes(to) || (latch && s.gnomes[i] === DOOR && to === STAR));

  function step(map, level, s, i, to) {
    const n = { ...s, gnomes: [...s.gnomes] };
    if (level.kind === "paper" && s.carrier === i) n.moved = true;
    n.gnomes[i] = to;
    arrive(level, n, i);
    return n;
  }
  // Передать гранки соседу: стоит один шаг.
  const canPass = (map, level, s, j) => level.kind === "paper" && s.carrier >= 0 && s.carrier !== j && map.near[s.gnomes[s.carrier]].includes(s.gnomes[j]);
  function pass(level, s, j) {
    const n = { ...s, carrier: j, paper: s.gnomes[j], moved: false };
    if (n.paper === level.target) n.done = 1;
    return n;
  }

  function won(level, s) {
    if (level.kind === "buttons") return s.done === (1 << level.items.length) - 1;
    if (level.kind === "paper") return s.done === 1;
    return [...gates, STAR].every((p) => s.gnomes.includes(p));
  }

  // Каждый третий колокол это набат: стражники делают по два шага.
  const moves = (turn) => (turn % 3 === 0 ? 2 : 1);

  // Колокол: стражники по очереди делают шаг. Возвращает нового состояние и номера пойманных.
  function bell(map, level, s, skip = []) {
    const n = { ...s, guards: [...s.guards], moved: false, turn: s.turn + 1 };
    const caught = [];
    n.gnomes = [...s.gnomes];
    for (let m = 0; m < moves(s.turn); m++) n.guards.forEach((_, k) => {
      if (skip.includes(k)) return;
      const to = guardStep(map, n, k);
      const i = n.gnomes.indexOf(to);
      if (i >= 0) { caught.push(i); n.gnomes[i] = -1; }
      n.guards[k] = to;
    });
    return { state: n, caught };
  }

  root.Night = { W, RATUSZ, DOOR, STAR, STEPS, nodes, gates, x, y, makeMap, newState, arrive, moves, guardStep, canStep, step, canPass, pass, won, bell };
})(typeof window === "undefined" ? globalThis : window);
