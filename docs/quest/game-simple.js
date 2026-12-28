// «Военный совет», простая версия: вся карта и правила. Страница game-simple.html.
(function (root) {
  const points = {
    a: [130, 130], b: [290, 120], N: [450, 110], d: [610, 120], e: [770, 130],
    f: [120, 290], W: [110, 450], h: [120, 610],
    i: [780, 290], E: [790, 450], k: [780, 610],
    l: [130, 770], m: [290, 780], S: [450, 790], o: [610, 780], p: [770, 770],
    q: [280, 280], r: [620, 280], D: [255, 450], s: [280, 620], t: [620, 620],
    X: [600, 450],
  };
  const streets = ["ab", "bN", "Nd", "de", "af", "fW", "Wh", "hl", "ei", "iE", "Ek", "kp", "lm", "mS", "So", "op",
    "qr", "qD", "Ds", "st", "qf", "ri", "sh", "tk", "DW", "qb", "rd", "sm", "to"];
  const exits = ["N", "W", "E", "S"];
  const DOOR = "D", CLOCK = "X", TURNS = 5, STEPS = 3;
  const patrols = [
    ["b", "N", "d", "r", "q"],   // северный: по кругу
    ["o", "S", "m", "s", "t"],   // южный
  ];
  const starts = ["h", "l", "m", "p", "k"];
  const next = (turn, i) => patrols[i][turn % patrols[i].length];       // turn с 1: куда шагнёт
  const now = (turn, i) => patrols[i][(turn - 1) % patrols[i].length];
  const near = (p, window) => [
    ...streets.filter((s) => s.includes(p)).map((s) => s.replace(p, "")),
    ...(window && p === DOOR ? [CLOCK] : []),
  ];
  const won = (gnomes) => [...exits, CLOCK].every((x) => gnomes.includes(x));
  root.Simple = { points, streets, exits, DOOR, CLOCK, TURNS, STEPS, patrols, starts, next, now, near, won };
})(typeof window === "undefined" ? globalThis : window);
