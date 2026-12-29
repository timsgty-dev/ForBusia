// Hands in every pose, for the browser: await (await import('/scripts/strike-film/hands-preview.js?' + Date.now())).hands('poses' | 'big' | 'bend' | 'small', look?)
export const hands = async (what = "poses", only) => {
  const { makeSet } = await import("/src/lib/riotFilm/set.ts");
  const H = await import("/src/lib/riotFilm/hands.ts");
  const { s, hand, arm } = makeSet();
  const looks = { skin: H.SKIN, brown: H.SKINS[3], glove: H.GLOVE, mitten: H.MITTEN };
  const POSES = {
    open: { curl: [0, 0, 0, 0] }, usual: {}, relaxed: { curl: [0.45, 0.38, 0.3, 0.22], thumb: 0.2 }, point: { curl: [0.9, 0.9, 0.9, 0], thumb: 0.7 },
    grip: { curl: [0.95, 0.95, 0.95, 0.95], thumb: 0.7 }, fist: { curl: [1, 1, 1, 1], thumb: 1 }, pinch: { curl: [0.75, 0.62, 0.2, 0.12], thumb: 0.45 },
  };
  document.getElementById("hands")?.remove();
  const o = document.createElement("canvas"); o.id = "hands"; o.width = innerWidth * 2; o.height = innerHeight * 2;
  o.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483647"; document.documentElement.appendChild(o);
  const from = performance.now();
  // the stage is 640 tall and as wide as the window
  s.frame(o.getContext("2d"), o.width, o.height, () => {});
  const c = o.getContext("2d"); const u = o.height / 640; const W = o.width / u;
  c.setTransform(u, 0, 0, u, 0, 0);
  s.onto(c, () => {
    c.fillStyle = "#59606c"; c.fillRect(0, 0, W, 640);
    const list = Object.entries(looks).filter(([name]) => !only || only.split(",").includes(name));
    const grid = (cols, rows, draw) => { for (let j = 0; j < rows; j += 1) for (let i = 0; i < cols; i += 1) draw(((i + 0.5) * W) / cols, ((j + 0.82) * 640) / rows, i, j); };
    if (what === "poses") { const p = Object.values(POSES); grid(p.length, list.length, (x, y, i, j) => hand(x - 6, y, Math.min(1.5, (W / p.length) / 90, 640 / list.length / 135), 0, list[j][1], p[i])); }
    if (what === "big") { const p = ["open", "relaxed", "point", "grip"]; grid(p.length, list.length, (x, y, i, j) => hand(x - 8, y - 5, Math.min(W / p.length / 88, 640 / list.length / 135), 0, list[j][1], POSES[p[i]])); }
    if (what === "bend") grid(9, list.length, (x, y, i, j) => hand(x - 4, y, Math.min(W / 9 / 84, 640 / list.length / 130), 0, list[j][1], { curl: Array(4).fill(i / 8), thumb: i / 8 }));
    if (what === "small") grid(12, 8, (x, y, i, j) => hand(x, y, 0.36, i * 30 - 160, list[j % list.length][1], { ...Object.values(POSES)[i % 7], mirror: j > 3 }));
    if (what === "arms") [["#5a5a3e", looks.skin, "point"], ["#4a3020", looks.glove, "relaxed"], ["#b23a48", looks.mitten, "grip"]].forEach(([cloth, look, pose], i) => { const x = W * (0.15 + i * 0.33); arm(cloth, [[x, 380], [x + 22, 470], [x + 70, 680]], [66, 84, 116], () => hand(x, 384, 1.8, -8, look, POSES[pose])); });
  });
  return Math.round(performance.now() - from);
};
