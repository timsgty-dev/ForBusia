// Для проверки белья в переулке: await (await import('/scripts/strike-film/laundry-preview.js?1')).show([{ t, x, y, zoom, down, stamp, wind, since }], { cols, w, h })
const TEXT = { first: "ВИВАТЕК", and: "и", second: "ФАНФАРКА", guilt: "ЗАЧИНЩИКИ БУНТА", stamp: "ПОЙМАНЫ" };
export const show = async (shots, { cols = 4, w = 488, h = 1055, people = true, times = 0 } = {}) => {
  if (!document.getElementById("laundry-fonts")) await new Promise((done) => { const l = document.createElement("link"); l.id = "laundry-fonts"; l.rel = "stylesheet"; l.onload = l.onerror = done; l.href = "https://fonts.googleapis.com/css2?family=Oswald:wght@400;600;700&family=Yeseva+One&display=swap"; document.head.appendChild(l); });
  await Promise.all(["400 30px 'Yeseva One'", "600 30px Oswald", "700 30px Oswald"].map((f) => document.fonts.load(f, "Переворот ВИНАБУТ")));
  const v = Date.now();
  const { makeStrikeSet } = await import("/src/lib/strikeFilm/city.ts");
  const { makeLaundry } = await import(`/src/lib/strikeFilm/laundry.ts?v=${v}`);
  const set = makeStrikeSet(); const { s, k, bg, room, ground, post, cast, lightOf, snow, cam } = set; const wash = makeLaundry(set, TEXT);
  const LAMP = [122, -238];
  // a copy of the alley of part3
  const alley = (t) => {
    const { c } = s; bg("#05060f"); room.wall(); k.shape("rgba(12,16,60,.45)", () => c.rect(-430, -770, 860, 800));
    k.path("rgba(6,4,14,.55)", 7, () => { c.moveTo(-74, 0); c.lineTo(-74, -180); c.arc(0, -180, 74, 3.14, 0); c.lineTo(74, 0); });
    ground(0, "#8c9ed6", "#10163a", 300);
    for (const side of [-1, 1]) { s.poly([[side * 176, -800], [side * 176, 0], [side * 420, 330], [side * 900, 330], [side * 900, -800]], "#0b0d20", 1); k.path("rgba(150,170,240,.4)", 2, () => { c.moveTo(side * 176, -800); c.lineTo(side * 176, 0); }); }
    k.pool(60, -120, 360, 0.86, "4,5,20");
    k.add(() => { s.poly([[110, -218], [134, -218], [242, 40], [-88, 40]], "#ffb45a", 0.1); s.glow(LAMP[0], LAMP[1], 280, "#ff9a3c", 0.34); });
    post(LAMP[0], 4, 1.16, 1);
  };
  const spent = { lines: 0, towel: 0, n: 0 };
  const frame = (g, o) => s.frame(g, w, h, () => {
    const { t = 1, x = 0, y = -250, zoom = 0.94, down = 0, stamp = 0, wind = 0.4 } = o;
    cam(x, y, zoom, 0, () => {
      alley(t); const a = performance.now(); wash.lines(t, wind); const b = performance.now(); wash.towel(t, down, stamp, { wind, since: o.since, lump: o.lump, creak: o.creak }); spent.lines += b - a; spent.towel += performance.now() - b; spent.n += 1;
      if (people) lightOf("#ffb765", ...LAMP, 420, () => cast.pair({ t }), { dark: 0.5, rim: [1.5, -1.4] });
    });
    snow(t, 40, { alpha: 0.6 });
  });
  let o = document.getElementById("sheet");
  if (!o) { o = document.createElement("canvas"); o.id = "sheet"; o.style.cssText = "position:fixed;left:0;top:0;z-index:2147483647;background:#333"; document.documentElement.appendChild(o); }
  o.width = cols * w; o.height = Math.ceil(shots.length / cols) * h;
  const fit = Math.min(innerWidth / o.width, innerHeight / o.height); o.style.width = `${o.width * fit}px`; o.style.height = `${o.height * fit}px`;
  const out = []; const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
  shots.forEach((shot, i) => { try { frame(g, shot); } catch (e) { out.push(e.stack); } o.getContext("2d").drawImage(c, (i % cols) * w, Math.floor(i / cols) * h); });
  const first = `first ${JSON.stringify(spent)}`;
  if (times) {
    // every command is really carried out before the clock is read
    const turn = (n, with_) => { const from = performance.now(); for (let i = 0; i < n; i += 1) { const { t = 1, ...rest } = shots[0]; with_({ ...rest, t: t + i / 60 }); } g.getImageData(0, 0, 1, 1); return (performance.now() - from) / n; };
turn(20, (q) => frame(g, q)); const real = { ...wash }; const none = () => {};
    for (const [name, now] of [["all", real], ["no towel", { towel: none }], ["no lines", { lines: none }], ["neither", { lines: none, towel: none }], ["all again", real]]) { Object.assign(wash, real, now); out.push(`${name}: ${turn(times, (q) => frame(g, q)).toFixed(2)} ms`); }
    Object.assign(wash, real);
  }
  return `${first}\n${out.join("\n")}`;
};
