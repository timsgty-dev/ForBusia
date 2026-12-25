// Картинки к каркасу «Бюро Скуки» (boredom-frame.html). Ключ — id шага из boredom-frame.js.
// На каждой картинке где-то стоит Вторник (tue): серый на сером, до последней сцены.
(() => {
  const O = "#ff7a1a", PINK = "#d8345f", INK = "#1d2229";
  const g = (x, y, s, body, extra = "") => `<g transform="translate(${x} ${y}) scale(${s})" ${extra}>${body}</g>`;
  const rect = (x, y, w, h, f, r = 0, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${extra}/>`;
  const circ = (x, y, r, f, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${extra}/>`;
  const path = (d, f, extra = "") => `<path d="${d}" fill="${f}" ${extra}/>`;
  const line = (d, c, w = 2, extra = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const text = (x, y, t, size, f, extra = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${f}" ${extra}>${t}</text>`;

  // Фигуры стоят ступнями в точке (0,0), рост взрослого около 120.
  const bowler = (y, c, w = 17) => path(`M${-w + 5} ${y}q0 -17 ${w - 5} -17t${w - 5} 17z`, c) + rect(-w, y - 2, w * 2, 4, c, 2);
  const man = (x, y, s, o = {}) => {
    const c = o.coat || "#59616b", h = o.hat || "#3b424b", f = o.face || "#c9c3ba";
    return g(x, y, s,
      rect(-11, -34, 9, 34, h) + rect(2, -34, 9, 34, h) + rect(-14, -4, 13, 5, INK, 2) + rect(1, -4, 13, 5, INK, 2) +
      path("M-14 -88Q0 -95 14 -88L20 -26H-20Z", c) + path("M-14 -86L-24 -44L-17 -42L-9 -76Z", c) + path("M14 -86L24 -44L17 -42L9 -76Z", c) +
      path("M-5 -90L0 -74L5 -90Z", "#e8e8e4") + rect(-1.5, -86, 3, 16, h) +
      circ(0, -101, 11, f) + (o.bare ? path("M-11 -103Q-10 -114 0 -114T11 -103Q4 -108 -4 -107Z", o.hair || "#e6e6e2") : bowler(-107, h)) +
      (o.eyes === false ? "" : circ(-4, -100, 1.4, INK) + circ(4, -100, 1.4, INK)) +
      (o.bag ? rect(16, -44, 24, 18, h, 2) + line("M23 -44v-4h10v4", h, 2) : "") + (o.more || ""), o.extra || "");
  };
  const paragraf = (x, y, s, o = {}) => g(x, y, s,
    rect(-9, -14, 7, 14, "#3b424b") + rect(2, -14, 7, 14, "#3b424b") + path("M-13 -50Q0 -56 13 -50L18 -10H-18Z", o.coat || "#6d7681") +
    circ(0, -60, 11, "#e2c4ab") + circ(-4, -58, 1.5, INK) + circ(4, -58, 1.5, INK) + circ(0, -54, 2.6, "#d99a86") +
    bowler(-64, o.hat || "#3b424b", 19) + (o.more || ""), o.extra || "");
  const busia = (x, y, s, more = "") => g(x, y, s,
    rect(-9, -30, 7, 30, "#33323d") + rect(2, -30, 7, 30, "#33323d") + rect(-12, -4, 11, 5, INK, 2) + rect(1, -4, 11, 5, INK, 2) +
    path("M-12 -82Q0 -88 12 -82L21 -24H-21Z", PINK) + path("M-12 -80L-21 -44L-14 -42L-7 -70Z", "#bb2650") + path("M12 -80L21 -44L14 -42L7 -70Z", "#bb2650") +
    path("M-14 -80Q-19 -112 0 -113T14 -80Q8 -76 0 -76T-14 -80Z", "#5a3524") + circ(0, -94, 10, "#f2cfb4") +
    path("M-11 -96Q-8 -108 2 -106Q10 -105 11 -95Q2 -98 -11 -96Z", "#5a3524") + circ(-3.5, -93, 1.4, INK) + circ(4, -93, 1.4, INK) +
    rect(-11, -84, 22, 7, "#fff1e4", 3) + more);
  // Сидят лицом друг к другу: dir 1 смотрит вправо.
  const sit = (x, y, s, dir, o) => g(x, y, s, `<g transform="scale(${dir} 1)">` +
    path("M-14 -78Q-2 -86 10 -78L14 -34H-16Z", o.coat) + rect(-12, -42, 42, 13, o.leg, 6) + rect(20, -40, 11, 40, o.leg, 4) + rect(19, -4, 18, 6, INK, 3) +
    path("M2 -72L26 -50L22 -44L-4 -58Z", o.arm || o.coat) + circ(0, -92, 11, o.face || "#f2cfb4") + circ(5, -93, 1.5, INK) + (o.more || "") + "</g>");
  const nedHair = path("M-12 -90Q-14 -105 0 -105T10 -98Q2 -100 -4 -96Q-6 -88 -12 -90Z", "#eceae4");
  const plaid = path("M-16 -58L14 -52L30 -40L30 -22L-18 -30Z", "#a4554a") + line("M-16 -48L30 -32M-6 -56L-8 -28M8 -53L8 -26M20 -47L20 -23", "#e2b8a4", 2);
  const ned = (x, y, s, dir = 1) => sit(x, y, s, dir, { coat: "#6a707a", leg: "#4b515b", face: "#ecc9ad", more: nedHair + plaid + circ(8, -64, 2.6, O) });
  const busiaSit = (x, y, s, dir = -1) => sit(x, y, s, dir, { coat: PINK, arm: "#bb2650", leg: "#33323d", more: path("M-14 -78Q-17 -108 0 -106Q10 -105 10 -98Q2 -100 -3 -96L-4 -78Z", "#5a3524") });
  const bench = (x, y, w, c = "#7c5538") => rect(x, y - 38, w, 7, c, 2) + rect(x, y - 72, w, 6, c, 2) + rect(x, y - 60, w, 6, c, 2) +
    [x + 14, x + w - 20].map((a) => rect(a, y - 74, 6, 74, "#2c3138", 1)).join("");
  const lamp = (x, y, h, on = "#ffd98a", glow = true) => (glow ? circ(x, y - h, 46, on, 'opacity=".16"') + circ(x, y - h, 26, on, 'opacity=".25"') : "") +
    rect(x - 2.5, y - h + 8, 5, h - 8, "#14181d") + rect(x - 8, y - 5, 16, 5, "#14181d", 1) + path(`M${x - 9} ${y - h + 10}L${x - 6} ${y - h - 10}H${x + 6}L${x + 9} ${y - h + 10}Z`, on) + rect(x - 8, y - h - 14, 16, 5, "#14181d", 2);
  const cap = (x, y, s, c = O) => g(x, y, s, path("M-13 0Q-8 -14 3 -31Q8 -14 13 0Z", c) + rect(-14, -4, 28, 6, "#fff1e4", 3));
  const gnome = (x, y, s, hat = O, coat = "#4d7a5c", b = false) => g(x, y, s,
    rect(-10, -8, 8, 8, INK, 2) + rect(2, -8, 8, 8, INK, 2) + path("M-14 -36Q0 -44 14 -36L16 -5H-16Z", coat) + circ(0, -44, 11, "#e2b795") +
    path("M-11 -44Q-8 -20 0 -18T11 -44Q0 -36 -11 -44Z", "#f3f0ea") + circ(-4, -47, 1.4, INK) + circ(4, -47, 1.4, INK) + (b ? bowler(-50, "#3b424b", 17) : path("M-13 -50Q-6 -64 4 -82Q10 -64 13 -50Z", hat)));
  const oreshek = (x, y, s, ghost) => {
    const px = ["......GG....", ".....GG.....", "....BBBB....", "..BBBBBBBB..", ".BBBBBBBBBB.", ".BBSSSSSSBB.", ".BSSISSISSB.", ".BSSSSSSSSB.", ".BBSSIISSBB.", "..BBBBBBBB..", "...BBBBBB...", "...K....K..."];
    const col = { G: "#5fbf56", B: "#9a5f33", S: "#f0c795", I: INK, K: "#5b371d" };
    return g(x, y, s, px.map((r, j) => [...r].map((ch, i) => ch === "." ? "" : rect(i * 6 - 36, j * 6 - 72, 6.2, 6.2, ghost || col[ch])).join("")).join(""), 'shape-rendering="crispEdges"');
  };
  const tue = (x, y, s, c = "#8d959d", f = "#a3aab1") => man(x, y, s, { coat: c, hat: c, face: f, bare: true, hair: c });
  const hatch = (x, y, s = 1, steam = true) => g(x, y, s, `<ellipse cx="0" cy="0" rx="34" ry="9" fill="#2b3037"/><ellipse cx="0" cy="-2" rx="30" ry="7" fill="#555d67"/>` + line("M-20 -2H20M-12 -5L12 1M12 -5L-12 1", "#2b3037", 1.5) +
    (steam ? line("M-10 -14q-6 -10 0 -18t0 -18M8 -14q6 -10 0 -18t0 -18", "#fff", 3, 'opacity=".45"') : ""));
  const SIG = "M0 0c6 -16 16 -22 14 -12s-14 18 -4 14 10 -14 14 -12 -4 12 4 10 10 -14 14 -12 -6 14 4 10 10 -16 18 -14q6 2 22 4";
  const sign = (x, y, s, c = PINK, w = 2.6) => g(x, y, s, line(SIG, c, w));
  const paper = (x, y, w, h, rot, body, f = "#f7f6f1") => `<g transform="translate(${x} ${y}) rotate(${rot})">${rect(3, 4, w, h, "#000", 2, 'opacity=".18"')}${rect(0, 0, w, h, f, 2)}${body}</g>`;
  const lines = (x, y, w, n, c = "#b9bcbe", step = 9) => Array.from({ length: n }, (_, i) => rect(x, y + i * step, i === n - 1 ? w * .6 : w, 2.4, c)).join("");
  const domino = (x, y, a, b, rot = 0, s = 1) => {
    const p = [[], [[0, 0]], [[-5, -5], [5, 5]], [[-5, -5], [0, 0], [5, 5]], [[-5, -5], [5, -5], [-5, 5], [5, 5]], [[-5, -5], [5, -5], [0, 0], [-5, 5], [5, 5]], [[-5, -6], [5, -6], [-5, 0], [5, 0], [-5, 6], [5, 6]]];
    const dots = (n, dy) => (p[n] || []).map(([i, j]) => circ(i, j + dy, 1.9, INK)).join("");
    return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${rect(-10, -20, 20, 40, "#fbfaf5", 3, 'stroke="#8c8c86" stroke-width="1"')}${a < 0 ? rect(-7, -17, 14, 34, "#9aa1a8", 2) : line("M-7 0H7", "#8c8c86", 1) + dots(a, -10) + dots(b, 10)}</g>`;
  };
  // Дома со щипцами, как на Рынке.
  const houses = (x0, y, list, win = "#fff3c9") => { let x = x0; return list.map(([w, h, c, t]) => {
    const roof = t === 1 ? `M${x} ${y - h}h${w * .16}v-10h${w * .16}v-10h${w * .18}v-9h0h${w * .18}v9h${w * .16}v10h${w * .16}v10z` : t === 2 ? `M${x} ${y - h}Q${x + w * .2} ${y - h - 6} ${x + w * .25} ${y - h - 22}Q${x + w / 2} ${y - h - 42} ${x + w * .75} ${y - h - 22}Q${x + w * .8} ${y - h - 6} ${x + w} ${y - h}Z` : `M${x} ${y - h}L${x + w / 2} ${y - h - 34}L${x + w} ${y - h}Z`;
    let s = path(roof, c) + rect(x, y - h, w, h, c);
    for (let r = 0; r < Math.floor((h - 22) / 30); r++) for (let k = 0; k < 3; k++) s += rect(x + w * (.16 + k * .27), y - h + 12 + r * 30, w * .15, 17, win, 1, 'opacity=".85"');
    x += w; return s; }).join(""); };
  const clock = (x, y, r, hh, mm, face = "#fbfaf5", c = INK) => { const a = ((hh % 12) + mm / 60) * Math.PI / 6, b = mm * Math.PI / 30;
    return circ(x, y, r, c) + circ(x, y, r * .88, face) + Array.from({ length: 12 }, (_, i) => line(`M${x + Math.sin(i * Math.PI / 6) * r * .72} ${y - Math.cos(i * Math.PI / 6) * r * .72}L${x + Math.sin(i * Math.PI / 6) * r * .82} ${y - Math.cos(i * Math.PI / 6) * r * .82}`, c, r * .05)).join("") +
      line(`M${x} ${y}L${x + Math.sin(a) * r * .45} ${y - Math.cos(a) * r * .45}`, c, r * .1) + line(`M${x} ${y}L${x + Math.sin(b) * r * .7} ${y - Math.cos(b) * r * .7}`, c, r * .06); };
  const tree = (x, y, s, c, t = "#4a3a30") => g(x, y, s, path("M-7 0L-4 -90H4L7 0Z", t) + circ(0, -118, 40, c) + circ(-28, -96, 28, c) + circ(28, -98, 30, c));
  const director = (x, y, s, o = {}) => g(x, y, s,
    path("M-74 -128Q-66 -186 0 -190T74 -128Q56 -138 38 -128Q19 -138 0 -128Q-19 -138 -38 -128Q-56 -138 -74 -128Z", o.white || "#f4f6f7") + line("M0 -190V-128M0 -190Q-30 -170 -38 -128M0 -190Q30 -170 38 -128", o.rib || "#c4ccd2", 1.4) + line("M22 -128V-52", "#9aa5ad", 2.4) +
    rect(-12, -36, 10, 36, o.white || "#e9edef") + rect(2, -36, 10, 36, o.white || "#e9edef") + rect(-15, -4, 14, 5, INK, 2) + rect(1, -4, 14, 5, INK, 2) +
    path("M-16 -92Q0 -100 16 -92L21 -28H-21Z", o.white || "#f4f6f7") + path("M-15 -90L-25 -48L-18 -46L-9 -78Z", o.rib || "#dfe5e8") + path("M15 -90L28 -60L22 -52L9 -76Z", o.rib || "#dfe5e8") + path("M-6 -94L0 -70L6 -94Z", "#2a3038") + circ(0, -106, 12, "#161b21"));
  const wrap = (label, bg, body) => `<svg viewBox="0 0 640 400" role="img" aria-label="${label}" font-family="Bahnschrift, 'Arial Narrow', sans-serif"><rect width="640" height="400" fill="${bg}"/>${body}</svg>`;
  const grad = (id, a, b) => `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="640" height="400" fill="url(#${id})"/>`;

  window.frameArt = {
    market: wrap("Рынок: слева цветной, справа серый, Параграф протягивает бланк", "#c9d3da",
      rect(0, 0, 330, 400, "#a9d8ee") + houses(-10, 300, [[74, 150, "#e8a33c", 1], [66, 178, "#4f9e7c", 2], [70, 140, "#d9655b", 0], [72, 168, "#5a8fc4", 1], [58, 150, "#e3b84f", 2]]) +
      houses(330, 300, [[70, 172, "#8f979e", 0], [74, 146, "#9ba2a8", 1], [64, 180, "#868e96", 2], [70, 150, "#959ca3", 0], [60, 168, "#8a9299", 1]], "#b5bbc0") +
      rect(0, 300, 330, 100, "#d8b98f") + rect(330, 300, 310, 100, "#a5abb0") + line("M330 300V400", "#f7f6f1", 3, 'stroke-dasharray="7 7"') +
      gnome(60, 352, .8, "#d43c36") + gnome(112, 362, .8, O, "#3f6fa3") + tue(612, 318, .72, "#959ca3", "#a7adb2") +
      man(505, 338, .95, { bag: true }) + man(566, 352, 1, { bag: true }) + hatch(420, 382, .95) + busia(236, 380, 1.15) +
      paragraf(350, 378, 1.25, { more: rect(-44, -52, 26, 32, "#f7f6f1", 1) + lines(-40, -46, 18, 3, "#9aa0a5", 6) + line("M-13 -44L-22 -36", "#6d7681", 6) })),

    bench: wrap("Лавка у воды, старик и Буся играют в домино", "#f6d9a8",
      grad("gb", "#f9c987", "#fbe7c4") + circ(488, 176, 34, "#fff0c4") + rect(0, 196, 640, 70, "#7fb0bd") + line("M430 212H540M448 226H526M404 240H560", "#ffe9bb", 3, 'opacity=".8"') +
      houses(20, 198, [[44, 60, "#b98d6a", 1], [40, 74, "#a87f67", 2], [46, 54, "#c0977a", 0]], "#ffe6ad") + rect(186, 90, 34, 108, "#9c755f") + path("M182 92L203 50L224 92Z", "#6f5550") + clock(203, 112, 13, 16, 50) +
      rect(0, 262, 640, 138, "#a9b276") + rect(0, 262, 640, 8, "#8f9962") + tree(586, 330, 1.5, "#7f9a52") + tue(48, 296, .55, "#98a070", "#a8b080") +
      bench(180, 356, 300) + ned(236, 358, 1.12) + busiaSit(424, 358, 1.08) + rect(294, 304, 76, 6, "#52382a", 2) + rect(298, 310, 5, 14, "#52382a") + rect(361, 310, 5, 14, "#52382a") +
      domino(312, 294, 3, 5, 90, .55) + domino(334, 294, 5, 2, 90, .55) + domino(354, 291, -1, -1, 0, .62)),

    five: wrap("Пять расписок, на пятой нет подписи начальника", "#59636d",
      rect(0, 0, 640, 400, "#59636d") + rect(0, 318, 640, 82, "#434b54") + tue(612, 318, 1.35, "#525c66", "#5c6670") +
      [["Пятница", "один час", -4], ["Понедельник", "повороты", 2], ["Среда", "голоса", -2], ["Четверг", "добавка", 3], ["Вторник", "", -1]].map(([n, w, r], i) =>
        paper(22 + i * 119, 92 + (i % 2) * 14, 108, 204, r, text(54, 24, n, 14.5, INK, 'text-anchor="middle" font-weight="700"') + lines(12, 38, 84, 4, "#c3c6c8", 9) + text(12, 94, "Сдано:", 12, "#6b7178") +
          (w ? text(12, 111, w, 15, INK, 'font-weight="700"') : line("M12 112H90", O, 2.5, 'stroke-dasharray="6 5"')) + line("M12 151H96M12 187H96", "#8b9197", 1) + sign(16, 148, .82) +
          (w ? sign(20, 184, .7, "#3f4a57", 3) : text(54, 185, "НЕ ЯВИЛСЯ", 14, "#8b9197", `text-anchor="middle"`) + `<ellipse cx="54" cy="180" rx="49" ry="15" fill="none" stroke="${O}" stroke-width="2.5" stroke-dasharray="5 5"/>`))).join("") +
      text(320, 56, "«Начальник не явился. Распишитесь одна»", 20, "#eef0f1", 'text-anchor="middle"') + text(320, 364, "На четырёх две подписи. На пятой одна.", 18, "#ffb27c", 'text-anchor="middle"')),

    act: wrap("Салют над Рынком, чиновники и большой акт", "#25365c",
      grad("ga", "#1c2a4d", "#56689a") + [[120, 80, O], [300, 58, "#ffd45e"], [500, 92, "#ff5f8a"], [590, 44, "#7fe0c0"]].map(([x, y, c]) => Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return line(`M${x + Math.cos(a) * 12} ${y + Math.sin(a) * 12}L${x + Math.cos(a) * 36} ${y + Math.sin(a) * 36}`, c, 3.4); }).join("") + circ(x, y, 4, "#fff")).join("") +
      houses(-6, 262, [[70, 92, "#c9813a", 1], [66, 116, "#3f7f66", 2], [70, 86, "#b4524c", 0], [72, 108, "#4673a0", 1], [66, 92, "#c29a44", 2], [70, 118, "#8a5a96", 0], [74, 90, "#b8733c", 1], [64, 112, "#45806e", 2], [96, 94, "#a94f4f", 0]]) + rect(0, 262, 640, 138, "#8b7a72") +
      Array.from({ length: 11 }, (_, i) => i === 8 ? tue(26 + i * 59, 296, .72, "#7f7a7c", "#938c8c") : man(26 + i * 59, 296 + (i % 3) * 5, .78, { bag: i % 2 === 0 })).join("") +
      paper(180, 256, 260, 136, -1.5, text(130, 27, "АКТ О ЗАКРЫТИИ БЮРО", 19, INK, 'text-anchor="middle" font-weight="700"') + lines(24, 42, 212, 3) + line("M132 96H236", "#8b9197", 1) + sign(140, 92, 1.15) + rect(20, 105, 220, 17, "#ffe0c7", 2) + text(130, 117, "п. 7. …власть возвращается прежнему владельцу", 9.2, "#7a3300", 'text-anchor="middle"')) +
      busia(486, 390, 1.2) + paragraf(140, 388, 1.2)),

    umbrella: wrap("Ночь, дождь, человек под белым зонтом против света", "#10161d",
      grad("gu", "#0d131a", "#2a3743") + circ(330, 150, 190, "#dfe9ee", 'opacity=".08"') + circ(330, 150, 130, "#e9f1f4", 'opacity=".14"') + circ(330, 150, 80, "#f3f8fa", 'opacity=".28"') +
      houses(-10, 300, [[80, 130, "#17202a", 1], [72, 164, "#141c25", 2], [70, 120, "#19232d", 0]], "#1d2833") + houses(440, 300, [[74, 150, "#141c25", 0], [70, 122, "#19232d", 1], [80, 160, "#17202a", 2]], "#1d2833") +
      rect(0, 300, 640, 100, "#1b242d") + path("M330 300L210 400H470Z", "#e9f1f4", 'opacity=".12"') + tue(70, 312, .85, "#212c37", "#293541") +
      director(330, 344, 1.5) + Array.from({ length: 46 }, (_, i) => { const x = (i * 97) % 640, y = (i * 61) % 330; return line(`M${x} ${y}l-4 15`, "#b9cad4", 1.2, 'opacity=".34"'); }).join("") +
      rect(414, 330, 200, 8, "#3a4652", 2) + rect(426, 338, 7, 62, "#2b3640") + rect(596, 338, 7, 62, "#2b3640") +
      [0, 1, 2, 3, 4, 5].map((i) => paper(420 + i * 32, 296 - (i % 2) * 5, 28, 36, (i % 3 - 1) * 5, lines(4, 6, 20, 2, "#b5babd", 5) + sign(4, 30, .28, PINK, 6))).join("") + paragraf(236, 368, .95, { coat: "#cdd6db", hat: "#e9eef0" }) + busia(130, 396, 1.15)),

    straight: wrap("Кривые улицы становятся прямыми, все отвечают одинаково", "#aeb7bd",
      rect(0, 0, 640, 400, "#c3cacf") + rect(0, 0, 300, 400, "#cfe3bd") + `<svg width="300" height="400">` + line("M-10 90Q80 30 130 110T300 100M40 -10Q90 120 50 210T150 410M-10 300Q110 240 170 310T300 280M210 -10Q170 90 230 190T220 410", "#fff8e2", 15) + line("M-10 215Q70 160 130 220T300 190", "#7bbbd6", 24) + "</svg>" +
      line("M300 60H640M300 140H640M300 220H640M300 300H640M300 380H640M360 0V400M440 0V400M520 0V400M600 0V400", "#eceff1", 13) + line("M300 0V400", "#5b656e", 3, 'stroke-dasharray="8 8"') +
      tree(100, 186, .4, "#6aa15c") + tree(262, 260, .42, "#6aa15c") + tree(110, 386, .42, "#6aa15c") + gnome(66, 146, .75, "#d43c36") + gnome(196, 262, .75) + gnome(260, 372, .75, "#3f8fd0", "#8c5a9b") +
      [[336, 26, 0], [450, 112, 1], [336, 198, 0], [450, 284, 1]].map(([x, y, m]) => rect(x + 3, y + 4, 172, 54, "#000", 12, 'opacity=".12"') + rect(x, y, 172, 54, "#f7f8f8", 12) + path(m ? `M${x + 146} ${y + 50}l16 16l-2 -22z` : `M${x + 26} ${y + 50}l-16 16l2 -22z`, "#f7f8f8") + text(x + 86, y + 33, "Всё хорошо.", 19, "#58626b", 'text-anchor="middle"')).join("") + tue(618, 268, .62, "#b2babf", "#bcc3c8")),

    hour: wrap("Огромные часы, из которых вырезали один час", "#1b2838",
      grad("gh", "#141e2b", "#31435a") + Array.from({ length: 5 }, (_, r) => Array.from({ length: 21 }, (_, i) => rect(6 + i * 30, 14 + r * 78, 24, 52, ["#4b5967", "#445260", "#53616f"][(i * 7 + r) % 3], 1) + rect(11 + i * 30, 26 + r * 78, 14, 7, "#7d8a97")).join("") + rect(0, 66 + r * 78, 640, 6, "#1a2532")).join("") + rect(0, 0, 640, 400, "#141e2b", 0, 'opacity=".45"') +
      circ(320, 196, 164, "#0e1620") + circ(320, 196, 152, "#eef1ee") + Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * Math.PI / 6; return i === 1 || i === 2 ? "" : text(320 + Math.sin(a) * 122, 205 - Math.cos(a) * 122, i + 1, 25, INK, 'text-anchor="middle" font-weight="700"'); }).join("") +
      path("M320 196L451.6 120A152 152 0 0 1 472 196Z", "#0b121a") + path("M320 196L451.6 120A152 152 0 0 1 472 196Z", O, 'opacity=".28"') + line("M451.6 120L320 196H472", O, 3) + line("M320 196L320 74", INK, 6) + line("M320 196L258 160", INK, 9) + circ(320, 196, 9, INK) +
      text(484, 112, "2", 30, O, 'font-weight="700"') + text(492, 208, "3", 30, O, 'font-weight="700"') + busia(424, 195, .5) + rect(0, 372, 640, 28, "#0e1620") + man(108, 374, 1.05, { coat: "#7d5d90", hat: "#54406a", bare: true, hair: "#2f2437", face: "#e4c3ae" }) + circ(142, 316, 9, O) + circ(142, 316, 16, O, 'opacity=".3"') + tue(574, 374, .95, "#364658", "#405164")),

    who: wrap("Пустое место там, где был Орешек, и три одинаковых ответа", "#2a323b",
      rect(0, 0, 640, 400, "#262e37") + rect(60, 16, 236, 420, "#0f1419", 28) + rect(70, 28, 216, 400, "#e9ecee", 18) + rect(70, 28, 216, 46, "#cfd6da", 18) + rect(70, 56, 216, 18, "#cfd6da") + text(178, 58, "Штаб", 19, "#59636d", 'text-anchor="middle"') + rect(88, 92, 180, 62, "#d7dde0", 8) + rect(88, 166, 180, 62, "#d7dde0", 8) +
      `<g opacity=".95">${oreshek(222, 384, 1.12, "#dfe4e7")}</g>` + rect(170, 292, 106, 100, "none", 10, `stroke="${O}" stroke-width="3" stroke-dasharray="7 7"`) +
      [["Репортёр", "Какой Орешек?", 50], ["Ядвига", "Орешек? Это в печенье?", 148], ["Тим", "Какой Орешек?", 246]].map(([n, t, y], i) => rect(336, y, 262, 76, i === 2 ? "#ffd9bd" : "#eef1f2", 14) + path(`M342 ${y + 60}l-20 16l30 -6z`, i === 2 ? "#ffd9bd" : "#eef1f2") + text(354, y + 26, n, 15, i === 2 ? "#a44100" : "#6b7680") + text(354, y + 56, t, t.length > 16 ? 19.5 : 22, INK, 'font-weight="700"')).join("") + tue(600, 398, .62, "#36414c", "#3f4b57")),

    hats: wrap("Гномы в штабе меняют колпаки на котелки, а под полом открывается глаз", "#4d5862",
      rect(0, 0, 640, 236, "#66727c") + rect(0, 0, 640, 26, "#59646e") + lamp(110, 236, 170, "#dfe5e8") + lamp(530, 236, 170, "#dfe5e8") + tue(612, 232, .95, "#5d6973", "#68747e") +
      [0, 1, 2, 3].map((i) => { const x = 150 + i * 92; return gnome(x, 232, 1, O, "#78838c", true) + rect(x + 18, 196, 50, 6, "#39424b", 2) + rect(x + 24, 202, 5, 34, "#39424b") + rect(x + 58, 202, 5, 34, "#39424b") + cap(x + 43, 194, .82, ["#d43c36", O, "#3f8fd0", "#4d9a5c"][i]); }).join("") + busia(66, 234, 1) +
      rect(0, 234, 640, 14, "#323a42") + rect(0, 248, 640, 152, "#141a20") + path("M120 326Q320 226 520 326Q320 426 120 326Z", "#ffb03b") + path("M120 326Q320 226 520 326Q320 426 120 326Z", O, 'opacity=".35"') + `<ellipse cx="320" cy="326" rx="19" ry="49" fill="#14100c"/>` + circ(310, 304, 7, "#fff5dc") +
      line("M96 322Q320 200 544 322", "#38604f", 15) + line("M96 332Q320 452 544 332", "#38604f", 13) + [[70, 290], [36, 330], [80, 372], [574, 288], [608, 332], [566, 374]].map(([x, y]) => path(`M${x - 16} ${y}q16 -20 32 0q-16 14 -32 0z`, "#28483c")).join("")),

    below: wrap("Под Вроцлавом второй город. Белый костюм, плед и домино", "#20262d",
      rect(0, 0, 640, 120, "#e9a05a") + houses(-6, 120, [[74, 48, "#6b4636", 1], [66, 62, "#5c3d33", 2], [72, 44, "#70493a", 0], [68, 60, "#5f3f35", 1], [72, 46, "#6d4738", 2], [66, 62, "#5a3b32", 0], [74, 48, "#6b4636", 1], [70, 58, "#5f3f35", 2], [90, 46, "#70493a", 0]], "#ffd58a") + rect(0, 120, 640, 280, "#171e26") +
      `<g transform="translate(0 246) scale(1 -1)" opacity=".7">${houses(-6, 126, [[74, 48, "#2b3947", 1], [66, 62, "#253240", 2], [72, 44, "#2d3c4a", 0], [68, 60, "#273544", 1], [72, 46, "#2c3a48", 2], [66, 62, "#243140", 0], [74, 48, "#2b3947", 1], [70, 58, "#273544", 2], [90, 46, "#2d3c4a", 0]], "#6f8ba0")}</g>` + rect(0, 117, 640, 6, "#0c1116") +
      rect(0, 372, 640, 28, "#10161c") + circ(330, 262, 120, "#ffd98a", 'opacity=".09"') + circ(330, 262, 76, "#ffd98a", 'opacity=".13"') + line("M330 180V214", "#58636d", 3) + path("M310 226Q312 212 330 212T350 226Z", "#ffd98a") +
      rect(148, 214, 6, 160, "#7b5b41", 2) + rect(128, 368, 46, 6, "#7b5b41", 2) + line("M126 226H176", "#7b5b41", 6) + path("M108 236Q126 224 142 236L148 316H102Z", "#f1f4f5") + path("M119 232L125 256L131 232Z", "#26303a") + path("M160 234L198 238L194 312L162 306Z", "#a4554a") + line("M160 256L197 260M161 280L195 285M174 236L172 308M186 237L184 310", "#e2b8a4", 2.4) +
      rect(248, 322, 172, 9, "#6a4b35", 2) + rect(258, 331, 7, 42, "#55402f") + rect(402, 331, 7, 42, "#55402f") + domino(276, 308, 6, 4, 90, .66) + domino(304, 308, 4, 1, 90, .66) + domino(330, 304, 1, 1, 0, .66) + domino(356, 308, 1, 5, 90, .66) + domino(394, 305, -1, -1, 0, .7) +
      busia(484, 374, 1.12) + oreshek(544, 374, .56) + tue(604, 374, .95, "#222c37", "#2b3743")),

    lie: wrap("На лавке сидят двое, а у старика тень человека с зонтом", "#e6b27c",
      grad("gl", "#e58a55", "#f7cf95") + circ(330, 150, 40, "#fff0c0") + rect(0, 178, 640, 34, "#a76f6b") + houses(392, 180, [[40, 34, "#7b5254", 1], [44, 46, "#6e494f", 2], [40, 30, "#7b5254", 0]], "#ffd590") +
      g(566, 206, .62, path("M-12 0V-60Q-14 -78 4 -82L20 -150Q22 -162 36 -160L52 -154L50 -146L34 -146L30 -80Q34 -70 30 0H20V-50H0V0Z", "#5a3b3c")) + Array.from({ length: 7 }, (_, i) => man(396 + i * 24, 208 - (i % 2) * 3, .34, { bag: true, coat: "#43353c", hat: "#32282f", face: "#43353c", eyes: false })).join("") +
      rect(0, 208, 640, 192, "#8e7a4e") + rect(0, 208, 640, 6, "#75643f") + tue(44, 232, .5, "#84714a", "#907c53") +
      `<g transform="translate(236 296) skewX(-26) scale(1 -.98)" opacity=".62"><g transform="scale(.62 .56)">${director(0, 0, 1).replace(/fill="#[0-9a-f]+"/g, 'fill="#1b1510"').replace(/stroke="#[0-9a-f]+"/g, 'stroke="#1b1510"')}</g></g>` +
      path("M386 296L420 296L390 372Q376 384 366 372Z", "#1b1510", 'opacity=".45"') + bench(170, 296, 300, "#6b4631") + ned(226, 298, 1.05) + busiaSit(414, 298, 1.02) + rect(288, 246, 66, 6, "#452d21", 2) + domino(306, 237, 2, 6, 90, .5) + domino(332, 237, 6, 3, 90, .5)),

    letter: wrap("Он остался на лавке после пяти, по дорожке идёт женщина в оранжевом шарфе", "#5d5a86",
      grad("gt", "#4a4c7d", "#f0a26b") + circ(120, 214, 38, "#ffe0a0") + rect(0, 214, 640, 56, "#5f6f96") + line("M66 226H178M84 240H156", "#ffd9a0", 3) + rect(486, 82, 40, 134, "#4d4364") + path("M480 84L506 34L532 84Z", "#3b3350") + clock(506, 110, 15, 17, 12) + tree(40, 316, 1.1, "#4e5f52", "#3b2f32") + tue(598, 290, .72, "#776a86", "#82758f") +
      rect(0, 268, 640, 132, "#6f7657") + path("M640 300Q480 320 380 400H640Z", "#b99f78") + bench(110, 360, 230, "#6b4631") + ned(172, 362, 1.12) + busiaSit(302, 362, 1.04, -1) +
      paper(210, 262, 44, 30, -7, line("M0 0L22 16L44 0", "#a9a194", 1.6) + circ(22, 15, 4, O), "#fff7e8") +
      g(520, 366, 1.12, rect(-8, -28, 7, 28, "#4b3a45") + rect(3, -28, 7, 28, "#4b3a45") + path("M-12 -82Q0 -88 12 -82L22 -22H-22Z", "#3f7f86") + path("M-14 -84Q-18 -112 0 -112T14 -84Z", "#d9d4cd") + circ(-1, -94, 10, "#ecc9ad") + circ(-5, -94, 1.4, INK) + circ(2, -94, 1.4, INK) + rect(-13, -86, 26, 9, O, 4) + path("M8 -80Q34 -78 46 -92L50 -82Q34 -64 8 -70Z", O)) +
      paragraf(410, 386, .95, { more: line("M-6 -30L-24 -44M6 -30L22 -46", "#6d7681", 6) })),

    tuesday: wrap("Котелки летят вверх, над крышами смок, а в центре Вторник пишет указ", "#ffd9a6",
      grad("gz", "#5fb8d8", "#ffe2ad") + path("M60 128Q150 50 250 96T420 82Q480 60 512 84Q548 78 566 96Q556 112 530 108Q500 128 452 116Q360 150 262 138Q160 118 96 160Q70 178 40 164Q72 156 60 128Z", "#3f8a6b") + path("M262 100Q290 14 380 20Q352 44 356 92Z", "#56a683") + path("M330 96Q370 30 446 46Q412 62 408 90Z", "#2f6f55") + circ(526, 90, 4.5, "#fff") + circ(527, 90, 2.2, INK) + line("M150 86l10 -14l8 12l12 -12l6 14l14 -10l6 12", "#f4a23a", 5) +
      houses(-6, 300, [[74, 96, "#e8a33c", 1], [66, 124, "#4f9e7c", 2], [70, 90, "#d9655b", 0], [72, 116, "#5a8fc4", 1], [66, 98, "#e3b84f", 2], [70, 122, "#a56bb0", 0], [74, 94, "#e08a3f", 1], [64, 118, "#54a08c", 2], [96, 96, "#d9655b", 0]]) + rect(0, 300, 640, 100, "#e0bf92") +
      [[80, 176, -20], [180, 206, 15], [262, 164, -8], [402, 176, 22], [476, 210, -14], [580, 170, 10]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${bowler(0, "#3b424b", 18)}</g>`).join("") +
      [[42, "#d43c36"], [98, O], [152, "#3f8fd0"], [508, O], [560, "#4d9a5c"], [608, "#d43c36"]].map(([x, c], i) => gnome(x, 356 + (i % 2) * 8, .95, c, ["#4d7a5c", "#3f6fa3", "#8c5a9b"][i % 3])).join("") +
      busia(220, 390, 1.22) + oreshek(172, 392, .5) + circ(330, 316, 82, "#fff4cf", 'opacity=".55"') + man(330, 390, 1.35, { coat: "#3c78c2", hat: "#2c5488", face: "#f2cfb4", bare: true, hair: "#8a5a34" }) + paper(378, 296, 104, 80, 4, text(52, 24, "УКАЗ", 14, "#6b7178", 'text-anchor="middle"') + text(52, 46, "Завтра среда", 14.5, INK, 'text-anchor="middle" font-weight="700"') + sign(18, 70, .68)) ),
  };
})();
