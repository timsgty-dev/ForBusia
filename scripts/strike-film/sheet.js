// Для проверки в браузере: await (await import('/scripts/strike-film/sheet.js')).sheet([секунды], { cols, w, stand, only })
// only: "chase" | "part1" | "part2" | "part3" рисует одну часть, пока остальные переделываются.
const load = async (five) => {
  const names = ["city", "eyes", "props", "lantern", "chase", "strips", "part1", "part2", "part3", "laundry"]; const m = {};
  for (const n of names) try { Object.assign(m, await import(`/src/lib/strikeFilm/${n}.ts`)); } catch (e) { console.warn(n, e); }
  const { strikeFilm: words } = await import("/src/config/questStrikeFilm.ts"); const set = m.makeStrikeSet(); const eyes = m.makeEyes(set); const lantern = m.makeLantern(set); const strips = m.makeStrips(set); const props = m.makeProps(set, lantern.big);
  return { m, set, eyes, lantern, strips, props, words, five };
};
const parts = {
  chase: async (five) => { const { m, set, eyes, props } = await load(five); return { set, scenes: m.makeChase(set, eyes, props, five) }; },
  part1: async (five) => { const { m, set, eyes, strips, lantern, words } = await load(five); return { set, scenes: m.makePart1(set, five, words.names, eyes, strips, lantern) }; },
  part2: async (five) => { const { m, set, words } = await load(five); return { set, scenes: m.makePart2(set, five, words.coach) }; },
  part3: async (five) => { const { m, set, strips, words } = await load(five); return { set, scenes: m.makePart3(set, five, m.makeLaundry(set, words.banner), strips) }; },
};
const alone = async (name, five) => {
  const { cinematic } = await import("/src/lib/siege/fx.ts"); const { LOYAL } = await import("/src/lib/strikeFilm/cast.ts");
  const { set, scenes } = await parts[name](five ?? LOYAL.slice(0, 5));
  return { draw(c, t, w, h) { set.s.frame(c, w, h, () => (scenes.filter(([from]) => from <= t).pop() ?? scenes[0])[1](t)); const k = Math.min(w / 360, h / 640); c.save(); c.setTransform(k, 0, 0, k, 0, 0); cinematic(c, w / k, h / k, t); c.restore(); } };
};
let ready = {};
export const sheet = async (times, { cols = 6, w = 200, h = 0, stand, only, run = 0.7 } = {}) => {
  await Promise.all(["400 30px 'Yeseva One'", "600 30px Oswald", "700 30px Oswald", "700 17px 'Old Standard TT'"].map((f) => document.fonts.load(f, "Переворот ABC")));
  const key = only ? `${only} ${stand}` : `film ${stand}`;
  const film = (ready[key] ??= only ? await alone(only, stand) : (await import("/src/lib/strikeFilm/film.ts")).makeStrikeFilm(stand));
  h = h || Math.round((w * 16) / 9);
  let o = document.getElementById("sheet");
  if (!o) { o = document.createElement("canvas"); o.id = "sheet"; o.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#333"; document.documentElement.appendChild(o); }
  const rows = Math.ceil(times.length / cols);
  o.width = cols * w; o.height = rows * h;
  const scale = Math.min(innerWidth / o.width, innerHeight / o.height); o.style.width = `${o.width * scale}px`; o.style.height = `${o.height * scale}px`;
  const x = o.getContext("2d"); const out = [];
  times.forEach((t, i) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
    // тела двигаются на пружинах: к кадру надо прийти, а не прыгнуть
    try { for (let q = Math.max(0, t - (i && t - times[i - 1] < run ? t - times[i - 1] : run)); q < t; q += 1 / 30) film.draw(g, q, w, h); film.draw(g, t, w, h); const from = performance.now(); film.draw(g, t, w, h); g.getImageData(0, 0, 1, 1); out.push(Math.round(performance.now() - from)); } catch (e) { out.push(`${t}: ${e.stack.slice(0, 300)}`); }
    x.drawImage(c, (i % cols) * w, Math.floor(i / cols) * h); x.fillStyle = "#0f0"; x.font = "12px sans-serif"; x.fillText(t.toFixed(2), (i % cols) * w + 4, Math.floor(i / cols) * h + 13);
  });
  return JSON.stringify(out);
};
