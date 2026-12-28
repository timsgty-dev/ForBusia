// «Военный совет»: правила игры. Один файл для страницы game.html и проверки scripts/check-board-game.mjs.
(function (root) {
  const SIZE = 9;
  const COLS = "ABCDEFGHI";
  const at = (s) => [COLS.indexOf(s[0]), Number(s.slice(1)) - 1];
  const name = (x, y) => COLS[x] + (y + 1);

  const ratusz = ["C4", "D4", "E4", "C5", "D5", "E5", "C6", "D6", "E6"];
  const houses = { A1: "дом", I1: "дом", A9: "дом", I9: "дом", B2: "Ясь и Малгося", B9: "фонтан", G7: "позорный столб" };
  const exits = { E1: "Кузьничья", I7: "Олавская", D9: "Свидницкая", A3: "Руская" };
  const barricades = ["F4", "F6"];
  const DOOR = "B5", WINDOW = "F5", COAT = "G5", PRESS = "H5", TRIBUNE = "H3";

  const gnomes = [
    { id: "squire", name: "Оруженосец", short: "О", start: "H8", color: "#3d6db5", rule: "Шагает на 1–2 клетки за действие, но только влево или вверх." },
    { id: "lifter", name: "Штангист", short: "Ш", start: "C8", color: "#8a5a2b", rule: "Шаг на 1 клетку. На выходе его не сдвинуть: взгляд патруля ему не страшен." },
    { id: "sweet", name: "Болизуб", short: "Б", start: "F2", color: "#c2528b", rule: "Ходит и по диагонали. Если после удара стоит рядом со своим, начинает болтать: его замечают." },
    { id: "banker", name: "Банкир", short: "₿", start: "C2", color: "#2f7f4f", rule: "Один раз за партию бесплатно покупает патруль: тот в этот удар ничего не видит." },
    { id: "reporter", name: "Репортёр", short: "Р", start: "F8", color: "#7a4fa3", rule: "Бежит на 1–2 клетки за действие. Выход засчитывается, только если он побывал у трибуны (H3)." },
  ];

  // Карточки колокола: где встанут три патруля и куда посмотрят. Порядок в сюжетной партии не тасуется.
  const cards = [
    [["C1", "E"], ["H6", "S"], ["A6", "N"]],
    [["E2", "W"], ["H9", "W"], ["B4", "S"]],
    [["G1", "W"], ["F9", "W"], ["A4", "N"]],
    [["H2", "W"], ["E8", "S"], ["B3", "S"]],
    [["G3", "N"], ["G8", "E"], ["B1", "S"]],
    [["D2", "E"], ["H6", "S"], ["A6", "N"]],
  ];

  const DIRS = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
  const STRIKES = 6, AP = 3, ALARMS = 2, PAINT = 2, WINDOW_COST = 2, BARRICADE_AT = 4;

  function newGame(options = {}) {
    return {
      strike: 1, ap: AP, alarm: 0, help: 0, paint: PAINT, bribed: null, banker: true, tribune: false,
      latch: false, spots: [], status: "play", log: [],
      patrols: [["G2", "W"], ["G9", "W"], ["A7", "N"]],
      pos: Object.fromEntries(gnomes.map((g) => [g.id, g.start])),
      ...options,
    };
  }
  const clone = (s) => ({ ...s, pos: { ...s.pos }, spots: [...s.spots], log: [...s.log], patrols: s.patrols });

  const nextCard = (s) => cards[s.strike - 1];
  const walled = (s, cell) => s.strike >= BARRICADE_AT && barricades.includes(cell);
  const solid = (s, cell) => ratusz.includes(cell) || cell in houses || cell === PRESS || walled(s, cell) || (s.strike >= BARRICADE_AT && cell === COAT);
  const occupied = (s, cell) => Object.values(s.pos).includes(cell) || s.patrols.some((p) => p[0] === cell);
  // Под часы по земле не попасть: пока пальто нет, охрана всё равно прогонит; потом вокруг баррикады.
  const free = (s, cell) => !solid(s, cell) && !occupied(s, cell) && !(s.strike >= BARRICADE_AT && cell === WINDOW);

  function moves(s, id) {
    if (s.status !== "play" || s.ap < 1) return [];
    const from = s.pos[id];
    const [x, y] = at(from);
    const out = [];
    const inside = (a, b) => a >= 0 && b >= 0 && a < SIZE && b < SIZE;
    const dirs = id === "squire" ? [DIRS.W, DIRS.N] : Object.values(DIRS);
    const reach = id === "squire" || id === "reporter" ? 2 : 1;
    const seen = new Set([from]);
    let front = [[x, y]];
    for (let step = 0; step < reach; step++) {
      const next = [];
      for (const [cx, cy] of front) {
        const list = id === "sweet" ? [...dirs, [1, 1], [1, -1], [-1, 1], [-1, -1]] : dirs;
        for (const [dx, dy] of list) {
          const a = cx + dx, b = cy + dy;
          if (!inside(a, b)) continue;
          const cell = name(a, b);
          if (seen.has(cell) || !free(s, cell)) continue;
          seen.add(cell); next.push([a, b]); out.push({ type: "move", id, to: cell, cost: 1 });
        }
      }
      front = next;
    }
    if (s.latch && s.strike >= BARRICADE_AT && from === DOOR && s.ap >= WINDOW_COST && !occupied(s, WINDOW))
      out.push({ type: "move", id, to: WINDOW, cost: WINDOW_COST, window: true });
    return out;
  }

  function actions(s) {
    if (s.status !== "play") return [];
    const out = gnomes.flatMap((g) => moves(s, g.id));
    if (s.paint > 0 && s.ap > 0) {
      for (const g of gnomes) {
        const [x, y] = at(s.pos[g.id]);
        for (const [dx, dy] of [[0, 0], ...Object.values(DIRS)]) {
          const a = x + dx, b = y + dy;
          if (a < 0 || b < 0 || a >= SIZE || b >= SIZE) continue;
          const cell = name(a, b);
          if (solid(s, cell) || s.spots.includes(cell) || out.some((o) => o.type === "paint" && o.to === cell)) continue;
          out.push({ type: "paint", to: cell, cost: 1 });
        }
      }
    }
    if (s.help > 0) out.push({ type: "help", cost: -1 });
    if (s.banker && s.bribed === null) nextCard(s).forEach((_, i) => out.push({ type: "bribe", patrol: i, cost: 0 }));
    return out;
  }

  function apply(s, action) {
    const n = clone(s);
    n.ap -= action.cost;
    if (action.type === "help") n.help--;
    if (action.type === "move") {
      n.pos[action.id] = action.to;
      if (action.id === "reporter") {
        const [a, b] = at(action.to), [c, d] = at(TRIBUNE);
        if (Math.abs(a - c) + Math.abs(b - d) <= 1) n.tribune = true;
      }
    }
    if (action.type === "paint") { n.spots.push(action.to); n.paint--; }
    if (action.type === "bribe") { n.bribed = action.patrol; n.banker = false; }
    return n;
  }

  const distance = (p, q) => { const [a, b] = at(p), [c, d] = at(q); return Math.abs(a - c) + Math.abs(b - d); };

  // Какой патруль отвлечётся на пятно: первый, кому идти не дальше 2 клеток от пятна.
  function lured(s) {
    const card = nextCard(s), taken = {};
    for (const spot of s.spots) {
      const i = card.findIndex((p, k) => !(k in taken) && distance(p[0], spot) <= 2);
      if (i >= 0) taken[i] = spot;
    }
    return taken;
  }

  // Клетки, на которые посмотрят патрули после этого удара.
  function watched(s) {
    const skip = lured(s);
    const card = nextCard(s);
    const places = card.map((p, i) => (i in skip ? s.patrols[i][0] : p[0]));
    const cells = [];
    card.forEach(([, dir], i) => {
      if (i in skip || s.bribed === i) return;
      cells.push(places[i]);
      let [x, y] = at(places[i]);
      for (let k = 0; k < 2; k++) {
        x += DIRS[dir][0]; y += DIRS[dir][1];
        if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) break;
        const cell = name(x, y);
        if (solid(s, cell) || places.includes(cell)) break;
        cells.push(cell);
      }
    });
    return cells;
  }

  const holds = (s, id, cell) => s.pos[id] === cell && (id !== "reporter" || s.tribune);
  const closed = (s) => Object.keys(exits).filter((e) => gnomes.some((g) => holds(s, g.id, e)));
  const won = (s) => s.strike >= BARRICADE_AT && closed(s).length === 4 && Object.values(s.pos).includes(WINDOW);

  // Удар колокола: патрули встают по карточке, смотрят, потом проверка победы.
  function strike(s) {
    const n = clone(s);
    const eyes = watched(s);
    const skip = lured(s);
    n.patrols = nextCard(s).map((p, i) => (i in skip ? [s.patrols[i][0], p[1]] : p));
    const near = (a, b) => distance(a, b) === 1;
    const caught = gnomes.filter((g) => {
      const cell = n.pos[g.id];
      if (g.id === "lifter" && cell in exits) return false;
      if (eyes.includes(cell)) return true;
      return g.id === "sweet" && gnomes.some((o) => o.id !== g.id && near(cell, n.pos[o.id]));
    });
    for (const g of caught) {
      n.alarm++;
      n.log.push(`Удар ${s.strike}: ${g.name} замечен на ${n.pos[g.id]}.`);
      let home = g.start;
      if (occupied(n, home)) home = gnomes.map((o) => o.start).find((c) => !occupied(n, c)) || home;
      n.pos[g.id] = home;
    }
    n.spots = n.spots.filter((c) => !Object.values(skip).includes(c));
    n.bribed = null;
    if (n.alarm >= ALARMS) n.status = "alarm";
    else if (won(n)) n.status = "won";
    else if (s.strike === STRIKES) n.status = "late";
    else {
      n.strike++; n.ap = AP;
      if (n.strike === BARRICADE_AT) {
        for (const g of gnomes) if ([WINDOW, COAT, ...barricades].includes(n.pos[g.id])) {
          n.log.push(`Пальто вышло к станку: ${g.name} еле унёс ноги к люку.`);
          n.pos[g.id] = gnomes.map((o) => o.start).find((c) => !occupied(n, c)) || g.start;
        }
      }
    }
    return n;
  }

  root.Council = {
    SIZE, COLS, at, name, distance, ratusz, houses, exits, barricades, gnomes, cards, DIRS,
    DOOR, WINDOW, COAT, PRESS, TRIBUNE, STRIKES, AP, ALARMS, BARRICADE_AT,
    newGame, moves, actions, apply, strike, watched, lured, closed, nextCard,
  };
})(typeof window === "undefined" ? globalThis : window);
