// Browser check: await (await import('/scripts/strike-film/lantern-preview.js')).preview([seconds], { cols, w, h, only })
export const preview = async (times, { cols = times.length, w = 244, h = Math.round(w * 2.162), body } = {}) => {
  const [{ makeStrikeSet }, { makeLantern }, { cinematic }] = await Promise.all([import("/src/lib/strikeFilm/city.ts"), import(`/src/lib/strikeFilm/lantern.ts?v=${Date.now()}`), import("/src/lib/siege/fx.ts")]);
  let o = document.getElementById("lantern-preview");
  if (!o) { o = document.createElement("canvas"); o.id = "lantern-preview"; o.style.cssText = "position:fixed;left:0;top:0;z-index:2147483647;background:#333"; document.documentElement.appendChild(o); }
  o.width = cols * w; o.height = Math.ceil(times.length / cols) * h;
  const fit = Math.min(innerWidth / o.width, innerHeight / o.height); o.style.width = `${o.width * fit}px`; o.style.height = `${o.height * fit}px`;
  const set = makeStrikeSet(); const lantern = makeLantern(set); const x = o.getContext("2d");
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
  const frame = (t) => { set.s.frame(g, w, h, () => (body ? body(lantern, t, set) : lantern.lighting(t))); const k = Math.min(w / 360, h / 640); g.save(); g.setTransform(k, 0, 0, k, 0, 0); cinematic(g, w / k, h / k, t); g.restore(); };
  times.forEach((t, i) => { frame(t); x.drawImage(c, (i % cols) * w, Math.floor(i / cols) * h); });
  // speed: many frames, then one read to make the card finish
  const n = 40; const from = performance.now(); for (let i = 0; i < n; i += 1) frame(16.4 + (i / n) * 3); g.getImageData(0, 0, 1, 1);
  return `${((performance.now() - from) / n).toFixed(1)} ms a frame at ${w} x ${h}`;
};
// How long lighting() and big() take: await (await import('/scripts/strike-film/lantern-preview.js')).speed()
export const speed = async (w = 488, h = 1055) => {
  const [{ makeStrikeSet }, { makeLantern }] = await Promise.all([import("/src/lib/strikeFilm/city.ts"), import(`/src/lib/strikeFilm/lantern.ts?v=${Date.now()}`)]);
  const set = makeStrikeSet(); const lantern = makeLantern(set); const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
  const time = (body, n = 200) => { const run = (m) => { for (let i = 0; i < m; i += 1) set.s.frame(g, w, h, () => body(i)); g.getImageData(0, 0, 1, 1); }; run(5); const from = performance.now(); run(n); return ((performance.now() - from) / n).toFixed(2); };
  return { empty: time(() => {}), lighting: time((i) => lantern.lighting(16.4 + (i % 100) * 0.03)), big: time((i) => lantern.big(180, 200, 0.78, Math.sin(i) * 5, i / 60, 1, 0)) };
};
