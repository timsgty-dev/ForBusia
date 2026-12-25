/* Рисунки фильма «Лифт»: строки SVG, из них sprite.ts один раз делает картинки. 0,0 у фигур — пол между ступнями. */
export const SERIF = "PT Serif", SANS = "Oswald";
export const INK = "#1b1e24", O = "#ff8a2a", GLOW = "#ffd98a", PAPER = "#f6f4ec", RED = "#b3202c";
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const rnd = (i: number, s = 1) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export const g = (x: number, y: number, s: number, body: string, rot = 0, extra = "") => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" ${extra}>${body}</g>`;
export const p = (d: string, f: string, e = "") => `<path d="${d}" fill="${f}" ${e}/>`;
export const l = (d: string, c: string, w = 2, e = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
export const c = (x: number, y: number, r: number, f: string, e = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
export const el = (x: number, y: number, a: number, b: number, f: string, e = "") => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`;
export const r = (x: number, y: number, w: number, h: number, f: string, rx = 0, e = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${e}/>`;
export const t = (x: number, y: number, s: string | number, size: number, f: string, font = SERIF, e = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${f}" font-family="${font}" text-anchor="middle" ${e}>${s}</text>`;


export const grad = (id: string, stops: (string | number)[][], dir = "0 0 0 1") => { const [a, b, x, y] = dir.split(" "); return `<linearGradient id="${id}" x1="${a}" y1="${b}" x2="${x}" y2="${y}">${stops.map(([o, col, op]) => `<stop offset="${o}" stop-color="${col}"${op === undefined ? "" : ` stop-opacity="${op}"`}/>`).join("")}</linearGradient>`; };
export const radial = (id: string, stops: (string | number)[][]) => `<radialGradient id="${id}">${stops.map(([o, col, op]) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${op}"/>`).join("")}</radialGradient>`;
export const defs = [
  grad("sky", [[0, "#2c2360"], [.45, "#8a3f86"], [.75, "#ee7a6d"], [1, "#ffc67c"]]),
  grad("night", [[0, "#0f131b"], [1, "#39424f"]]),
  grad("dull", [[0, "#6f757e"], [1, "#b8bcc2"]]),
  grad("cloak", [[0, "#22262e"], [.3, "#5c636f"], [.5, "#343a45"], [.75, "#707886"], [1, "#1f232a"]], "0 0 1 0"),
  grad("cape", [[0, "#2b3039"], [.35, "#7f8794"], [.6, "#4a515d"], [1, "#262a32"]], "0 0 1 0"),
  grad("suit", [[0, "#23272f"], [.45, "#4d545f"], [1, "#1e2128"]], "0 0 1 0"),
  grad("gown", [[0, "#5d646f"], [.25, "#b4bac2"], [.5, "#868d98"], [.75, "#c3c8ce"], [1, "#59606b"]], "0 0 1 0"),
  grad("frock", [[0, "#2d2a2d"], [.35, "#6d676a"], [.7, "#4a4548"], [1, "#262326"]], "0 0 1 0"),
  grad("silver", [[0, "#ffffff"], [.3, "#aeb5be"], [.5, "#eef0f3"], [.75, "#868e99"], [1, "#d5d9de"]], "0 0 1 1"),
  grad("hair", [[0, "#8f969f"], [.4, "#f1f3f5"], [1, "#7d848e"]], "0 0 1 0"),
  grad("brass", [[0, "#8a7748"], [.4, "#e8d59a"], [.6, "#b79f62"], [1, "#6f5f38"]]),
  grad("velvet", [[0, "#1c2233"], [.5, "#3a4460"], [1, "#171c2a"]]),
  grad("sweep", [[0, "#6a7079"], [.38, "#767c85"], [.5, "#ffffff"], [.62, "#767c85"], [1, "#6a7079"]], "0 0 1 0"),
  grad("beam", [[0, "#fff3cf", .75], [1, "#fff3cf", 0]]),
  grad("cold", [[0, "#e9f1ff", .6], [1, "#e9f1ff", 0]]),
  grad("floorD", [[0, "#3c424c"], [1, "#171a20"]]),
  grad("iron", [[0, "#15181d"], [.5, "#444b56"], [1, "#101216"]], "0 0 1 0"),
  grad("curtain", [[0, "#5e0f22"], [.5, "#b3263f"], [1, "#4d0b1b"]], "0 0 1 0"),
  radial("glow", [[0, "#fff1c2", .95], [.4, "#ffcf78", .4], [1, "#ffb84a", 0]]),
  radial("moon", [[0, "#f3f6fb", .8], [1, "#c9d6ee", 0]]),
  radial("vig", [[0, "#000", 0], [.62, "#000", 0], [1, "#05070a", .72]]),
  radial("orb", [[0, "#ffd9a0", 1], [.35, "#ff9a3c", 1], [1, "#e2600c", 1]]),
  `<pattern id="damask" width="36" height="48" patternUnits="userSpaceOnUse"><rect width="36" height="48" fill="#8b9097"/><path d="M18 3C26 12 27 18 18 24 9 18 10 12 18 3zM0 27C8 36 9 42 0 48M36 27C28 36 27 42 36 48" fill="#7f848c"/><path d="M18 26v18M12 30q6 4 12 0M0 0v20M36 0v20" stroke="#979ca3" stroke-width="1.4" fill="none"/></pattern>`,
  `<pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0V18" fill="none" stroke="#aeb8c6" stroke-width=".7" opacity=".5"/></pattern>`,
].join("");

/* ---------- мелочи ---------- */
export const bulbs = ["#ffd54a", "#ff5c57", "#42c6b0", "#6aa8ff", "#ff9de0"];
export const garland = (x1: number, y1: number, x2: number, y2: number, sag: number, n: number) => { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + sag * 2; return l(`M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`, "#3a2340", 1.5) + range(n).map((i) => { const u = (i + .5) / n, q = 1 - u, x = q * q * x1 + 2 * q * u * mx + u * u * x2, y = q * q * y1 + 2 * q * u * my + u * u * y2, b = bulbs[i % 5]; return c(x, y + 6, 10, b, 'opacity=".28"') + c(x, y + 6, 4.4, b) + c(x - 1.3, y + 4.6, 1.2, "#fff"); }).join(""); };
// Запрет: листок с печатью.
export const rule = (lines: readonly string[], w = 132) => { const h = 34 + lines.length * 17; return (r(-w / 2 + 3, 4, w, h, "#000", 2, 'opacity=".3"') + r(-w / 2, 0, w, h, PAPER, 2) + r(-w / 2 + 5, 5, w - 10, h - 10, "none", 0, 'stroke="#3a3f47" stroke-width="1.2"') + t(0, 19, "ЗАПРЕТ", 9, RED, SANS, 'letter-spacing="3" font-weight="700"') + lines.map((s2, i) => t(0, 36 + i * 17, s2, 13.5, INK, SANS, 'font-weight="600"')).join("") + g(w / 2 - 17, h - 13, 1, `<circle r="10" fill="none" stroke="${RED}" stroke-width="1.6" opacity=".75"/>` + l("M-5 0h10M-3 -4h6M-3 4h6", RED, 1.3, 'opacity=".75"'), -14) + c(0, 1, 3, "#666c75")); };

/* ---------- город ---------- */
export const house = (x: number, w: number, top: number, col: string, kind: "step" | "curl" | "peak", seed: number, base = 470) => {
  const m = x + w / 2, k = w / 7, gable = kind === "step" ? `M${x} ${top}V${top - 12}h${k}v-14h${k}v-14h${k}v-14h${k}v14h${k}v14h${k}v14h${k}V${top}Z` : kind === "curl" ? `M${x} ${top}C${x + 2} ${top - 18} ${m - 20} ${top - 10} ${m - 15} ${top - 32}C${m - 13} ${top - 54} ${m + 13} ${top - 54} ${m + 15} ${top - 32}C${m + 20} ${top - 10} ${x + w - 2} ${top - 18} ${x + w} ${top}Z` : `M${x - 3} ${top}L${m} ${top - 52}L${x + w + 3} ${top}Z`;
  const cols = w > 62 ? 4 : 3, gap = w / cols; let s = p(gable, "#fff8ea", 'transform="translate(0 -5)"') + p(gable, col) + r(x, top - 1, w, base - top + 1, col) + r(x + w - 8, top, 8, base - top, "#000", 0, 'opacity=".12"') + r(x, top - 2, w, 4, "#fff3dc") + c(m, top - 20, 6, "#fff0c4");
  for (let j = 0, y = top + 13; y < base - 62; y += 31, j++) for (let i = 0; i < cols; i++) { const lit = rnd(i * 7 + j * 13, seed) > .24, wx = x + gap * (i + .5) - 5.5; s += r(wx - 2, y - 2, 15, 22, "#fff3dc", 1) + r(wx, y, 11, 18, lit ? GLOW : "#4b3350") + l(`M${wx + 5.5} ${y}v18M${wx} ${y + 7}h11`, "#fff3dc", 1.2); }
  return s + r(x, base - 44, w, 4, "#fff3dc") + p(`M${x + 6} ${base}v-26q0-10 10-10h${w - 32}q10 0 10 10v26z`, "#ffc864") + l(`M${m} ${base - 36}v36`, col, 3) + p(`M${x + 3} ${base - 40}h${w - 6}l4 9h${-w - 2}z`, seed % 2 ? "#e9524d" : "#3aa893") ;
};
export const hall = () => p("M96 470V250L160 158L224 250V470Z", "#c25f3f") + l("M94 252L160 157L226 252", "#fff3dc", 6) + [[106, 236], [124, 210], [142, 184], [160, 156], [178, 184], [196, 210], [214, 236]].map(([x, y]) => p(`M${x - 4} ${y + 10}V${y - 10}L${x} ${y - 30}L${x + 4} ${y - 10}V${y + 10}Z`, "#f6d9a6")).join("") + r(96, 262, 128, 5, "#f6d9a6") + c(160, 226, 21, "#f6d9a6") + c(160, 226, 17, "#fff7dc") + l("M160 226V213M160 226l8 5", INK, 2.6) + [112, 148, 184].map((x) => p(`M${x - 3} 372V306Q${x - 3} 286 ${x + 12} 280Q${x + 27} 286 ${x + 27} 306V372Z`, "#f6d9a6") + p(`M${x + 1} 368V307Q${x + 1} 291 ${x + 12} 285Q${x + 23} 291 ${x + 23} 307V368Z`, GLOW) + l(`M${x + 12} 287V368M${x + 1} 330h22`, "#c25f3f", 2)).join("") + p("M134 470V420Q134 392 160 388Q186 392 186 420V470Z", "#f6d9a6") + p("M140 470V421Q140 399 160 395Q180 399 180 421V470Z", "#6d2b1f") + l("M160 397V470", "#f6d9a6", 1.5);
export const tree = (x: number, y: number, s: number) => g(x, y, s, r(-7, -18, 14, 18, "#6b4028") + [[0, 74, 60], [-40, 60, 56], [-78, 46, 50], [-110, 31, 44]].map(([dy, w, h]) => p(`M${-w} ${dy - 14}Q0 ${dy + 8} ${w} ${dy - 14}Q22 ${dy - 30} 0 ${dy - 14 - h}Q-22 ${dy - 30} ${-w} ${dy - 14}Z`, "#1f7a5a") + l(`M${-w + 6} ${dy - 15}Q0 ${dy + 6} ${w - 6} ${dy - 15}`, "#8fe0b0", 2, 'opacity=".5"')).join("") + range(20).map((i) => { const u = i / 20, w = 60 * (1 - u * .8); return c((rnd(i, 5) - .5) * 1.7 * w, -20 - u * 128, 4.2, bulbs[i % 5]); }).join("") + c(0, -172, 26, "url(#glow)") + p("M0 -188L5 -176L18 -175L8 -167L12 -154L0 -161L-12 -154L-8 -167L-18 -175L-5 -176Z", "#ffe066"));
export const city = (extra = "") => r(-20, -90, 400, 830, "url(#sky)") + 
  house(-22, 60, 300, "#e2a13f", "step", 3) + house(38, 58, 330, "#3f9c8f", "curl", 4) + hall() + house(224, 56, 312, "#d9578a", "curl", 6) + house(280, 52, 340, "#f0b54e", "peak", 7) + house(332, 60, 296, "#5a7fd0", "step", 8) +
  garland(-10, 210, 160, 236, 26, 10) + garland(160, 236, 372, 196, 30, 12) + garland(-10, 372, 372, 360, 28, 17) + p("M-20 468H380V740H-20Z", "#ffe9d2") + p("M-20 468Q180 482 380 468V486Q180 500 -20 486Z", "#e8b99a", 'opacity=".6"') + range(9).map((i) => el(20 + i * 42, 520 + (i % 3) * 44, 34, 4, "#f7c79f", 'opacity=".55"')).join("") + extra;

export const gnome = (hat: string, coat: string, o: { arms?: "up" | "fiddle" | "down"; kick?: boolean; bored?: boolean } = {}) => { const a = o.arms || "up"; return (el(0, 0, 26, 4, "#000", 'opacity=".2"') +
  (o.kick ? p("M-13 -26L-26 -8L-16 -2L-2 -24Z", "#4a3428") + p("M-30 -9q12 -4 16 4q-2 6 -12 4q-8 -2 -4 -8z", INK) + r(4, -24, 11, 20, "#4a3428", 3) : r(-13, -24, 11, 20, "#4a3428", 3) + r(3, -24, 11, 20, "#4a3428", 3) + p("M-20 0q0 -9 10 -9h8v9z", INK)) + p("M1 0v-9h9q10 0 10 9z", INK) +
  (a === "up" ? l("M-18 -60Q-34 -70 -38 -92M18 -60Q34 -70 38 -92", coat, 11) + c(-39, -97, 6, "#f0c7a3") + c(39, -97, 6, "#f0c7a3") : a === "fiddle" ? l("M-18 -58Q-34 -50 -36 -62", coat, 11) : l("M-18 -58Q-32 -46 -26 -34M18 -58Q32 -46 26 -34", coat, 11)) +
  p("M-22 -20Q-26 -62 0 -70Q26 -62 22 -20Q0 -12 -22 -20Z", coat) + r(-23, -36, 46, 7, "#3a2418") + r(-6, -38, 12, 11, "#ffd54a", 2) + c(0, -76, 17, "#f0c7a3") + p("M-19 -76Q-19 -34 0 -28Q19 -34 19 -76Q9 -66 0 -68Q-9 -66 -19 -76Z", "#fffaf0") + l("M-8 -60Q-10 -46 -4 -36M8 -60Q10 -46 4 -36", "#e3dccb", 1.5) + c(0, -73, 5, "#e58a6c") + l(o.bored ? "M-10 -80h6M4 -80h6" : "M-10 -80q3 -4 6 0M4 -80q3 -4 6 0", INK, 1.8) +
  p("M-21 -84Q-14 -112 8 -140Q16 -112 21 -84Q0 -94 -21 -84Z", hat) + l("M-22 -85Q0 -95 22 -85", "#fffaf0", 6) + c(9, -140, 5, "#fffaf0") +
  (a === "fiddle" ? p("M12 -64q14 -10 20 0q8 2 6 10q-4 10 -16 6q-14 -4 -10 -16z", "#a5522b") + l("M34 -62L52 -76", "#5a2a14", 3) + l("M-36 -62L38 -52", "#e8d9b0", 1.8) + l("M18 -58Q30 -44 46 -72", coat, 9) + c(-36, -62, 5, "#f0c7a3") + c(47, -73, 5, "#f0c7a3") : "")); };

// Служащий со спины: котелок, пальто, портфель.
export const clerk = (o: { reach?: boolean } = {}) => (el(0, 0, 34, 5, "#000", 'opacity=".28"') + r(-17, -50, 14, 48, "#252930") + r(3, -50, 14, 48, "#252930") + p("M-20 0v-5q8 -5 18 0v5zM2 0v-5q10 -5 18 0v5z", "#0f1115") + p("M-12 -158C-32 -154 -34 -134 -36 -104L-34 -34Q0 -24 34 -34L36 -104C34 -134 32 -154 12 -158Z", "url(#suit)") + l("M0 -152V-32M-20 -90Q-22 -60 -20 -36M20 -90Q22 -60 20 -36", "#1a1d23", 1.8) +
  (o.reach ? l("M28 -142Q48 -160 56 -192", "#3c424c", 14) + c(58, -198, 6.5, "#c8bfb4") : l("M31 -140Q42 -110 38 -72", "#3c424c", 13)) + l("M-31 -140Q-42 -110 -38 -72", "#3c424c", 13) + (o.reach ? "" : r(20, -66, 40, 28, "#15181d", 3) + l("M32 -66v-6h16v6", "#15181d", 3) + r(36, -56, 8, 5, "#8b929c")) + r(-9, -170, 18, 16, "#b9b0a5") + el(0, -180, 16, 17, "#8b8f95") + p("M-19 -184C-20 -216 20 -216 19 -184Z", "#23272e") + el(0, -184, 28, 6, "#2f343d") + l("M-18 -190Q0 -185 18 -190", "#565d68", 3) + l("M-10 -204Q-4 -209 4 -208", "#69717d", 2.4));

/* ---------- пятеро ---------- */
export const fridayBack = () => el(-14, 2, 170, 13, "#000", 'opacity=".4"') +
  p("M-40 -70L48 -70L70 2Q0 22 -66 4Z", "#7c1f3c") + range(34).map((i) => { const x = -52 + rnd(i, 3) * 112, y = -62 + rnd(i, 4) * 64, k = 1.4 + rnd(i, 6) * 2.4; return p(`M${x} ${y - k}L${x + k * .4} ${y}L${x} ${y + k}L${x - k * .4} ${y}Z`, "#ffe7b8"); }).join("") +
  p("M-22 -292C-52 -280 -50 -205 -66 -125C-80 -62 -122 -22 -186 -4C-120 16 -62 12 -40 5C-34 -40 -18 -72 -4 -96C12 -70 26 -40 34 5C66 13 104 10 136 -2C98 -24 80 -66 70 -125C56 -205 54 -280 24 -292Z", "url(#cloak)") +
  l("M-34 -200C-44 -120 -70 -44 -128 -6M-20 -196C-26 -120 -46 -50 -76 0M34 -200C44 -120 58 -44 96 -4M20 -196C26 -130 40 -60 60 2M-4 -190V-104", "#161a20", 2.6, 'opacity=".75"') + l("M-42 -190C-54 -112 -90 -38 -156 -6M27 -198C34 -120 50 -50 78 0", "#9aa3b1", 1.6, 'opacity=".6"');
export const fridayArm = () => p("M36 -280C66 -290 82 -322 92 -352L112 -344C108 -300 86 -250 54 -234Z", "url(#cape)") + l("M46 -262Q84 -290 101 -342", "#a5adba", 1.4, 'opacity=".6"') + l("M91 -352L113 -343", "#dfe4ea", 4) +
  l("M84 -206L128 -470", "#c9ced6", 3.2) + l("M85 -206L129 -470", "#6b727d", 1) + g(129, -472, 1, p("M-12 14Q-11 -8 0 -12Q11 -8 12 14Z", "url(#silver)") + c(0, -14, 3, "#e8ebef"), 9) + p("M94 -356q4 -14 16 -10q8 6 2 16q-8 8 -18 -6z", "#d5dae1") + l("M99 -362l12 5M97 -357l13 5", "#8d95a1", 1.2);
export const fridayFront = () => p("M-24 -294C-60 -286 -68 -240 -74 -206Q0 -172 74 -206C68 -240 60 -286 24 -294Z", "url(#cape)") + l("M-74 -206Q0 -172 74 -206", "#dfe4ea", 2.6) + l("M-74 -200Q0 -166 74 -200", "#dfe4ea", 1, 'stroke-dasharray="1 5"') + l("M-40 -278Q-48 -240 -50 -200M40 -278Q48 -240 50 -200M-18 -288Q-22 -240 -22 -188M18 -288Q22 -240 22 -188", "#20242b", 1.8, 'opacity=".6"') +
  p("M-26 -288C-36 -312 -32 -332 -42 -352Q0 -330 42 -352C32 -332 36 -312 26 -288Q0 -278 -26 -288Z", "#2a2f38") + l("M-42 -352Q0 -330 42 -352", "#dfe4ea", 2) +
  p("M-23 -338C-32 -376 -22 -402 0 -404C22 -402 32 -376 23 -338Q0 -326 -23 -338Z", "url(#hair)") + l("M-16 -340Q-22 -376 -6 -400M-6 -334Q-10 -372 -2 -402M6 -334Q12 -372 4 -402M16 -340Q22 -376 8 -400", "#767e89", 1.4) + el(0, -414, 19, 16, "url(#hair)") + l("M-14 -418Q0 -430 14 -414M-15 -410Q0 -422 12 -404", "#767e89", 1.3) + p("M16 -424a11 11 0 1 1 -2 18a13 13 0 0 0 2 -18z", "#f6f8fb") + c(-25, -334, 3, "#eef2f6") + c(25, -334, 3, "#eef2f6");

export const monday = () => el(0, 2, 70, 8, "#000", 'opacity=".4"') + r(-92, -236, 11, 236, "url(#brass)") + range(29).map((i) => l(`M-92 ${-6 - i * 8}h${i % 5 ? 4 : 8}`, "#4b3f22", 1)).join("") +
  r(-24, -192, 21, 186, "url(#suit)") + r(3, -192, 21, 186, "url(#suit)") + l("M-13.500 -186V-10M13.500 -186V-10", "#8b94a1", 1.2) + p("M-32 0v-8h28v8zM4 0v-8h28v8z", "#0d0f13") + l("M-30 -7h24M6 -7h24", "#5f6772", 1.4) +
  r(-60, -366, 19, 74, "url(#suit)") + p("M-60 -296h19L-76 -226l-14 -10Z", "url(#suit)") + el(-86, -234, 9, 8, "#e8e4da") +
  p("M-36 -374H36L46 -362V-176H-46V-362Z", "url(#suit)") + range(9).map((i) => l(`M${-40 + i * 10} -368V-178`, "#aeb6c2", .8, 'opacity=".45"')).join("") + p("M-17 -376H17L0 -270Z", "#fbfbf8") + p("M-4 -366H4L6 -290L0 -276L-6 -290Z", "#59616d") + l("M0 -364V-284", "#c3cad4", 1) + p("M-17 -376L-32 -356L-4 -262L0 -270ZM17 -376L32 -356L4 -262L0 -270Z", "#343a44") + l("M0 -262V-178", "#14171c", 2) + c(6, -240, 2.6, "#cdd2d9") + c(6, -216, 2.600, "#cdd2d9") + r(20, -334, 15, 2.500, "#fff") + r(21, -346, 2.500, 13, "#e8d59a") + r(26, -346, 2.500, 13, "#d9dee5") +
  r(38, -372, 56, 19, "url(#suit)") + r(76, -424, 18, 60, "url(#suit)") + r(75, -430, 20, 8, "#fbfbf8") +
  r(-9, -396, 18, 24, "#c4bbb0") + p("M-21 -424Q-24 -468 0 -470Q24 -468 21 -424Z", "#30353e") + l("M0 -470V-446", "#c4bbb0", 1.800) + l("M-4 -468Q-18 -464 -20 -440M4 -468Q18 -464 20 -440", "#5b636f", 1.4) +
  p("M-58 -396A58 58 0 0 1 58 -396V-388H-58Z", "url(#brass)") + range(19).map((i) => { const a = Math.PI * i / 18, k = i % 3 ? 50 : 44; return l(`M${-Math.cos(a) * 56} ${-396 - Math.sin(a) * 56}L${-Math.cos(a) * k} ${-396 - Math.sin(a) * k}`, "#40361c", 1.1); }).join("") + l("M-38 -396A38 38 0 0 1 38 -396", "#40361c", 1.200) + l("M0 -396V-432M0 -396L-27 -423M0 -396L27 -423", "#40361c", 1) + c(0, -396, 3, "#40361c") + t(0, -408, "90°", 10, "#40361c", SANS, 'font-weight="700"') +
  p("M62 -444q20 -8 32 4l-2 16h-16q-16 -4 -22 -12q0 -6 8 -8z", "#e8e4da") + l("M58 -434h18M58 -428h18", "#b1aa9c", 1.2);

export const wednesday = () => el(0, 2, 118, 11, "#000", 'opacity=".32"') + p("M-24 -424C-66 -380 -84 -190 -134 -2Q0 26 134 -2C84 -190 66 -380 24 -424Z", "#eef2f6", 'opacity=".2"') +
  el(-19, 1, 18, 7, "#c6c0b4") + el(19, 1, 18, 7, "#c6c0b4") + l("M-32 -1q12 -7 26 0M6 -1q12 -7 26 0", "#8d877b", 1.4) + p("M-22 -334C-38 -326 -40 -282 -31 -238C-42 -150 -62 -60 -88 -6Q0 12 88 -6C62 -60 42 -150 31 -238C40 -282 38 -326 22 -334Z", "url(#gown)") +
  range(11).map((i) => { const u = (i - 5) / 5; return l(`M${u * 27} -234C${u * 35} -150 ${u * 54} -60 ${u * 78} -2`, i % 2 ? "#4f5661" : "#e4e8ec", i % 2 ? 1.6 : 1, 'opacity=".6"'); }).join("") + p("M-32 -242Q0 -230 32 -242L31 -232Q0 -220 -31 -232Z", "#4d545f") + range(7).map((i) => c(0, -318 + i * 12, 1.900, "#eef1f4")).join("") +
  p("M-26 -332C-52 -324 -58 -330 -56 -352L-46 -384L-32 -380L-34 -352C-32 -338 -24 -330 -18 -312ZM26 -332C52 -324 58 -330 56 -352L46 -384L32 -380L34 -352C32 -338 24 -330 18 -312Z", "url(#gown)") +
  p("M-25 -400C-30 -440 -16 -456 0 -456C16 -456 30 -440 25 -400Z", "#3f454f") + l("M0 -456V-420M-6 -454Q-22 -444 -23 -410M6 -454Q22 -444 23 -410M-3 -455Q-12 -440 -13 -412M3 -455Q12 -440 13 -412", "#8c949f", 1.3) + el(0, -460, 12, 8, "#3f454f") + l("M-17 -464L18 -457", "#eef1f4", 2.2) +
  r(-65, -422, 134, 72, "#000", 2, 'opacity=".28"') + r(-68, -426, 136, 72, "#fbfaf5", 2) + r(-63, -421, 126, 62, "none", 0, 'stroke="#cfcabd"') +
  p("M-66 -360q-4 -14 4 -18q10 -2 10 8l-2 14zM66 -360q4 -14 -4 -18q-10 -2 -10 8l2 14z", "#e9e2d8") + l("M-62 -374v12M-57 -374v12M62 -374v12M57 -374v12", "#bdb3a4", 1);

export const thursday = () => p("M-100 0C-126 -100 -104 -196 -54 -230L54 -230C104 -196 126 -100 100 0Z", "url(#frock)") + l("M-60 -210C-84 -150 -86 -70 -76 0M60 -210C84 -150 86 -70 76 0", "#1d1b1e", 2) + [-1, 1].map((k) => range(4).map((i) => c(k * 26, -92 + i * 24, 4.6, "url(#silver)")).join("")).join("") + l("M26 -78Q56 -52 82 -80", "#d9dde2", 2.400, 'stroke-dasharray="4 3"') +
  p("M-14 -226C-60 -222 -62 -170 -56 -120Q-28 -112 0 -92Q28 -112 56 -120C62 -170 60 -222 14 -226Z", "#fbfaf6") + l("M-12 -216Q-34 -170 -34 -122M12 -216Q34 -170 34 -122M0 -212V-98", "#cbc8c0", 1.600) + l("M-52 -128Q-26 -120 0 -101Q26 -120 52 -128", "#a3a7ae", 1.200) +
  c(0, -282, 45, "#cbbcad") + p("M-46 -276q-9 -5 -7 8q2 9 8 7zM46 -276q9 -5 7 8q-2 9 -8 7z", "#bdae9f") + l("M-26 -318Q0 -334 24 -318M-24 -313Q0 -328 25 -312", "#77706a", 2) +
  l("M-92 -178C-134 -160 -134 -122 -96 -112", "#4a4548", 38) + l("M-126 -150Q-128 -124 -100 -116", "#827b7f", 3) + r(-102, -132, 14, 36, "#fbfaf6", 3, 'transform="rotate(-12 -95 -114)"') +
  l("M92 -186C146 -200 140 -262 104 -292", "#4a4548", 36) + l("M136 -214Q138 -250 118 -280", "#827b7f", 3) + r(82, -312, 32, 13, "#fbfaf6", 3, 'transform="rotate(40 98 -304)"') +
  range(26).map((i) => c(104 + rnd(i, 2) * 40, -286 + rnd(i, 3) * 84, .8 + rnd(i, 4) * 1.600, "#fff", 'opacity=".9"')).join("") +
  p("M-68 -248C-70 -318 -34 -346 0 -346C34 -346 70 -318 68 -248Z", "url(#silver)") + p("M-54 -254C-54 -304 -36 -328 -18 -334C-30 -314 -36 -288 -36 -254Z", "#fff", 'opacity=".75"') + r(-78, -252, 156, 11, "url(#silver)", 5) + l("M-74 -243H74", "#6f7782", 1.6) +
  g(16, -286, 1, el(0, 0, 25, 17, "#d98a4e") + p("M-24 -3C-24 -20 24 -20 24 -3C18 6 12 -1 6 5C0 9 -6 0 -12 5C-18 8 -22 3 -24 -3Z", "#f28fb4") + el(0, -3, 8, 4.600, "#7f8893") + l("M-14 -9l4 2M-3 -13l4 -1M10 -10l4 2M15 -4l-3 2", "#fff6c9", 2), -8, 'opacity=".72"') +
  c(0, -353, 8, "url(#silver)") + p("M-12 -364q14 -12 34 2q30 12 72 44l-10 18q-40 -26 -70 -34q-26 4 -30 -10z", "#fbfaf6") + l("M-6 -356h22M-4 -349h18", "#c9c6be", 1.4);

export const tuesday = () => { const body = "M-22 -304C-48 -298 -54 -270 -56 -232L-62 -128L-46 -124L-40 -160L-38 -64L-32 0H-3L0 -120L3 0H32L38 -64L40 -160L46 -124L62 -128L56 -232C54 -270 48 -298 22 -304L12 -312V-322C34 -340 28 -378 0 -380C-28 -378 -34 -340 -12 -322V-312Z"; return p(body, "url(#damask)") + p(body, "#fff", 'opacity=".07"') + l(body + "Z", "#666c75", 1.700, 'opacity=".75"') + l("M-12 -310L0 -262L12 -310M0 -262V-128M-40 -160L-42 -236M40 -160L42 -236M-30 -128H30M8 -222v1M8 -194v1M8 -166v1", "#6c727b", 1.600, 'opacity=".7"') + p("M0 -380C28 -378 34 -340 12 -322V-312L22 -304C48 -298 54 -270 56 -232L62 -128L46 -124L40 -160L38 -64L32 0H14L10 -200Z", "#30353d", 'opacity=".16"') + l("M-26 -362Q0 -390 26 -362", "#6c727b", 1.6, 'opacity=".7"') + g(-60, -112, 1, p("M-17 0C-18 -28 18 -28 17 0Z", "url(#damask)", 'stroke="#666c75" stroke-width="1.500" stroke-opacity=".7"') + el(0, 0, 26, 5, "#858a91", 'stroke="#666c75" stroke-opacity=".7"')); };

/* ---------- таблички ---------- */
export const banners = {
  friday: () => l("M-150 -4H150", "#c9ced6", 5) + c(-154, -4, 7, "url(#silver)") + c(154, -4, 7, "url(#silver)") + p("M-142 0H142V62Q124 84 106 64Q88 88 70 66Q52 92 34 68Q17 94 0 70Q-17 94 -34 68Q-52 92 -70 66Q-88 88 -106 64Q-124 84 -142 62Z", "url(#velvet)") + l("M-142 58Q-124 80 -106 60Q-88 84 -70 62Q-52 88 -34 64Q-17 90 0 66Q17 90 34 64Q52 88 70 62Q88 84 106 60Q124 80 142 58", "#cfd6e2", 2) + [-106, -34, 34, 106].map((x) => l(`M${x} 66v10`, "#cfd6e2", 2) + p(`M${x - 4} 76h8l2 14h-12z`, "#aeb7c6")).join("") + l("M-100 6V54M-50 6V60M50 6V60M100 6V54", "#0e1220", 5, 'opacity=".25"') + p("M-116 16a15 15 0 1 0 12 24a18 18 0 0 1 -12 -24z", "#eef2f8") + c(-94, 18, 1.700, "#fff") + c(-88, 30, 1.200, "#fff") + t(14, 29, "Отдел", 15, "#cfd6e2", SERIF, 'font-style="italic"') + t(14, 53, "раннего сна", 25, "#f4f6fa", SERIF, 'font-style="italic" letter-spacing=".5"'),
  monday: () => l("M-128 -300V0M128 -300V0", "#dfe4ea", 1.2) + r(-156, 0, 312, 54, "url(#brass)", 2) + r(-156, 0, 312, 54, "none", 2, 'stroke="#4b3f22" stroke-width="1.500"') + range(61).map((i) => l(`M${-150 + i * 5} 54v${i % 10 ? (i % 5 ? -5 : -8) : -12}`, "#40361c", 1)).join("") + t(0, 28, "ОТДЕЛ ПРЯМЫХ ЛИНИЙ", 20, "#2c2410", SANS, 'letter-spacing="2.500" font-weight="700"') + [-128, 128].map((x) => c(x, 10, 3, "#40361c")).join("") + [-128, 128].map((x) => l(`M${x} 54v26`, "#dfe4ea", 1.2) + p(`M${x - 6} 80h12v8l-6 14l-6 -14z`, "url(#brass)")).join(""),
  wednesday: () => r(-104, 6, 212, 78, "#000", 3, 'opacity=".22"') + r(-108, 0, 216, 78, "#f4f3ee", 3) + r(-100, 8, 200, 62, "none", 0, 'stroke="#dcd9d0"') + t(.8, 45.800, "отдел тишины", 22, "#fff", "Nunito", 'letter-spacing="4"') + t(0, 45, "отдел тишины", 22, "#a4a198", "Nunito", 'letter-spacing="4"') + l("M-12 58h24", "#bdb9ae", 1),
  thursday: () => el(3, 50, 140, 54, "#000", 'opacity=".25"') + el(0, 44, 140, 54, "#fbfaf6") + el(0, 44, 132, 48, "none", 'stroke="#8d95a1" stroke-width="2.500"') + el(0, 44, 126, 44, "none", 'stroke="#8d95a1" stroke-width=".8"') + el(0, 44, 104, 33, "#efede6") + t(0, 36, "ОТДЕЛ", 12, "#565c66", "Yeseva One", 'letter-spacing="5"') + t(0, 59, "правильной еды", 24, "#2f343c", "Yeseva One", 'font-weight="700"') + g(-152, 44, 1, l("M0 -46V44", "url(#silver)", 5) + r(-2.500, -10, 5, 54, "#bcc3cc", 2) + p("M-8 -50v18q0 10 8 10t8 -10v-18h-3v16h-3v-16h-4v16h-3v-16z", "#d9dee4")) + g(152, 44, 1, r(-2.500, -14, 5, 58, "#bcc3cc", 2) + el(0, -32, 9, 18, "#d9dee4")),
  tuesday: () => r(-134, 4, 270, 60, "#000", 2, 'opacity=".12"') + r(-136, 0, 272, 60, "#8b9097", 2) + r(-130, 6, 260, 48, "none", 0, 'stroke="#979ca3"') + t(0, 38, "Отдел серого цвета", 25, "url(#sweep)", "Old Standard TT") + [[-126, 10], [126, 10], [-126, 50], [126, 50]].map(([x, y]) => c(x, y, 2.4, "#7b8088")).join(""),
};


/* ---------- комнаты: только стены и мебель, люди и таблички ставятся в film.ts ---------- */
const drape = (x: number, w: number, col: string) => range(4).map((i) => p(`M${x + i * w / 4} -90h${w / 4 + 1}V600q${-w / 8} 10 ${-w / 4 - 1} 0Z`, col) + l(`M${x + i * w / 4} -90V600`, "#0d0f14", 3, 'opacity=".5"') + l(`M${x + i * w / 4 + w / 9} -90V590`, "#8c95a5", 1.6, 'opacity=".35"')).join("");
const clock = (x: number, y: number, R: number) => c(x + 2, y + 3, R, "#000", 'opacity=".3"') + c(x, y, R, "#3a414c") + c(x, y, R * .82, "#e6e8ea") + range(12).map((i) => { const a = i * Math.PI / 6; return l(`M${x + Math.sin(a) * R * .72} ${y - Math.cos(a) * R * .72}L${x + Math.sin(a) * R * .6} ${y - Math.cos(a) * R * .6}`, INK, 1.2); }).join("") + l(`M${x} ${y}V${y - R * .6}M${x} ${y}L${x - R * .24} ${y + R * .4}`, INK, 2);
/** The one who stands grey in the corner of the other rooms. */
const inCorner = (x: number, y: number, s = .34) => `<g opacity=".34">${g(x, y, s, p("M-22 -304C-48 -298 -54 -270 -56 -232L-60 -128L-38 -124L-32 0H32L38 -124L60 -128L56 -232C54 -270 48 -298 22 -304L12 -322C34 -340 28 -378 0 -380C-28 -378 -34 -340 -12 -322Z", "#767d87"))}</g>`;

const nightHouses = range(11).map((i) => ({ x: -10 + i * 36, h: 50 + rnd(i, 11) * 74 }));
/** Windows of the night city; she puts them out one by one. */
export const nightWindows = nightHouses.flatMap(({ x, h }, i) => range(3).flatMap((j) => range(2).map((k) => ({ x: x + 7 + k * 14, y: 520 - h + 8 + j * 20, lit: rnd(i * 9 + j * 3 + k, 11) < .62 })))).filter(({ x, y }) => x > 62 && x < 292 && y < 500);
export const MOON = { x: 236, y: 178, r: 27 };

export const fridayRoom = () => r(-20, -90, 400, 830, "#1d222b") + p("M58 520V230Q58 90 180 78Q302 90 302 230V520Z", "url(#night)") + nightHouses.map(({ x, h }) => p(`M${Math.max(x, 60)} 520V${520 - h}L${x + 18} ${498 - h}L${Math.min(x + 36, 300)} ${520 - h}V520Z`, "#1a1f28")).slice(1, 9).join("") + nightWindows.map(({ x, y }) => r(x, y, 7, 10, "#2a303a")).join("") + l("M180 78V520M58 270H302M58 400H302M58 230Q58 90 180 78Q302 90 302 230V520", "#59616e", 5) + r(-20, 516, 400, 10, "#59616e") + r(-20, 526, 400, 214, "url(#floorD)") + p("M120 526L240 526L350 740H20Z", "url(#cold)", 'opacity=".4"') + drape(-22, 84, "#2a3040") + drape(298, 84, "#2a3040") + clock(29, 300, 19) + clock(332, 338, 15) + clock(24, 372, 13) + inCorner(326, 536);

export const mondayRoom = () => r(-20, -90, 400, 830, "#dfe4ea") + range(47).map((i) => l(`M-20 ${-90 + i * 18}H380`, "#c6ced9", .7)).join("") + range(23).map((i) => l(`M${-18 + i * 18} -90V740`, "#c6ced9", .7)).join("") + p("M-20 470H380V740H-20Z", "#c3cad3") + range(13).map((i) => l(`M180 330L${-545 + i * 121} 740`, "#7b8592", 1.2)).join("") + range(9).map((i) => l(`M-20 ${470 + i * i * 5.3}H380`, "#7b8592", 1)).join("") + p("M-20 470V210H40V240H78V280H108V312H132V470ZM380 470V210H320V240H282V280H252V312H228V470Z", "#aab3be") + range(24).map((i) => { const s = i < 12 ? 1 : -1, k = i % 12, x = (s > 0 ? -8 : 354) + s * (k % 4) * 28, y = 330 + Math.floor(k / 4) * 44; return r(x, y, 14, 22, "#e9edf1", 0, 'stroke="#7b8592"'); }).join("") + p("M132 470L176 330H184L228 470Z", "#eef1f4", 'stroke="#59616d"') + l("M180 334V470", "#59616d", 1.6, 'stroke-dasharray="9 7"') + inCorner(300, 500, .3);
export const cat = () => el(0, 1, 34, 4, "#000", 'opacity=".25"') + p("M-26 0V-22Q-26 -34 -12 -34H14V-48L20 -40H28L34 -48V-28Q34 -20 26 -20V0H18V-14H-16V0Z", "#4a515c") + c(23, -33, 1.5, "#fff") + c(30, -33, 1.5, "#fff");

export const wednesdayRoom = () => r(-20, -90, 400, 830, "#8d949e") + range(17).map((j) => range(9).map((i) => { const x = i * 48 - 20 + (j % 2) * 24, y = j * 40 - 90; return p(`M${x} ${y - 38}L${x + 23} ${y}L${x} ${y + 38}L${x - 23} ${y}Z`, (i + j) % 2 ? "#979ea8" : "#a1a8b1") + c(x, y + 40, 2.6, "#6c737d"); }).join("")).join("") + p("M100 -90H260L330 600H30Z", "url(#cold)") + r(-20, 512, 400, 10, "#747b86") + r(-20, 522, 400, 218, "#a9afb7") + el(180, 596, 156, 26, "#c4c9cf") + g(66, 540, 1, r(-60, -96, 86, 96, "#3b414b", 3) + r(-60, -58, 92, 12, "#23272e") + range(9).map((i) => r(-56 + i * 9, -56, 8, 8, "#f3f1ea")).join("") + l("M-60 -78L26 -38M-60 -38L26 -78", "#d8d2c3", 4) + el(-17, -58, 9, 6, "#d8d2c3")) + inCorner(318, 528);
/** A bell that is tied up; 0,0 is where it hangs from. */
export const bell = () => l("M0 -160V214", "#59616d", 2) + g(0, 240, 1, p("M-24 12Q-18 -28 0 -30Q18 -28 24 12Z", "#cfc8ba") + l("M-22 2L20 -18M-20 -14L24 6M-24 12H24", "#968f80", 2));

export const thursdayRoom = () => r(-20, -90, 400, 830, "#4c4a4e") + range(9).map((i) => r(-20 + i * 46, -90, 23, 570, "#545257")).join("") + r(-20, 420, 400, 8, "#6d6a70") + p("M-20 428H380V500H-20Z", "#3b393d") + inCorner(326, 470);
/** The lamp of spoons; 0,0 is the ceiling. */
export const spoons = () => l("M0 -160V126", "#9aa1ab", 3) + el(0, 168, 118, 16, "none", 'stroke="#b9bfc8" stroke-width="4"') + range(13).map((i) => { const a = i * 6.283 / 13, x = Math.cos(a) * 118, y = 168 + Math.sin(a) * 16; return l(`M${x} ${y}v20`, "#cfd4da", 2) + el(x, y + 27, 4.5, 8, "url(#silver)"); }).join("") + l("M0 126L-116 166M0 126L116 166M0 126V152", "#9aa1ab", 1.6);
export const table = () => p("M-20 520Q180 500 380 520V740H-20Z", "#e9e8e4") + p("M-20 520Q180 500 380 520V532Q180 512 -20 532Z", "#fff") + range(9).map((i) => l(`M${8 + i * 43} 536Q${i * 43} 620 ${10 + i * 43} 735`, "#c5c4bf", 2)).join("");
export const bowl = () => el(0, 12, 30, 7, "#000", 'opacity=".15"') + p("M-28 -8Q-22 16 0 16Q22 16 28 -8Z", "#b9bdc3") + el(0, -8, 28, 8, "#d9dcdf") + el(0, -7, 23, 5.5, "#8f9399") + l("M-12 -8q6 -3 12 0t10 -1", "#a7abb0", 2);
export const lid = () => p("M-29 -8C-29 -36 -14 -42 0 -42C14 -42 29 -36 29 -8Z", "url(#silver)") + r(-32, -10, 64, 5, "url(#silver)", 2) + c(0, -45, 4, "url(#silver)") + p("M-21 -12C-21 -28 -14 -36 -8 -37C-13 -28 -14 -20 -14 -12Z", "#fff", 'opacity=".7"');

const jars = ["#c9483f", "#e5b83a", "#4d9a63", "#3f74bd", "#8a56a8", "#e08fb0", "#3fa7a5", "#d8d8d2", "#a5632f", "#7fb8e2", "#94b93a", "#c23b7a", "#e8cf8a", O];
export const tuesdayRoom = () => r(-20, -90, 400, 830, "url(#damask)") + r(-20, 500, 400, 14, "#7d828a") + r(-20, 514, 400, 226, "#6c717a") + range(7).map((i) => l(`M${-190 + i * 122} 740L${20 + i * 54} 514`, "#5f646d", 1.6)).join("") + [198, 270].map((y, j) => r(18, y, 324, 7, "#767b83") + r(18, y + 7, 324, 4, "#000", 0, 'opacity=".18"') + range(7).map((i) => { const x = 42 + i * 46, col = jars[i + j * 7]; return c(x, y - 24, 26, col, `opacity="${col === O ? .5 : .14}"`) + r(x - 13, y - 42, 26, 42, "#aeb3b9", 5, 'opacity=".55"') + r(x - 11, y - 30, 22, 28, col, 4, `opacity="${col === O ? 1 : .55}"`) + r(x - 10, y - 48, 20, 8, "#666c75", 2) + r(x - 9, y - 21, 18, 10, "#e4e3dd") + l(`M${x - 6} ${y - 16}h12`, "#666c75", 1.4) + l(`M${x - 8} ${y - 38}v26`, "#fff", 1.6, 'opacity=".5"'); }).join("")).join("");
/** 0,0 is the floor under the chair. */
export const chair = () => el(0, 0, 44, 6, "#000", 'opacity=".3"') + l("M-26 0V-58M26 0V-58M-20 -4V-56M20 -4V-56", "#3e434c", 6) + r(-32, -66, 64, 11, "#4c525c", 3) + p("M-29 -66Q-34 -150 0 -154Q34 -150 29 -66H20Q22 -136 0 -140Q-22 -136 -20 -66Z", "#4c525c") + r(-24, -74, 48, 9, "#6d747f", 4) + r(-21, -71, 42, 25, PAPER, 1) + t(0, -61, "Начальник", 7.5, INK, SANS) + t(0, -51, "вышел?", 7.5, INK, SANS);
/** 0,0 is the ceiling: the lamp swings from there. */
export const lamp = () => p("M-21 300L21 300L89 586H-111Z", "url(#beam)") + p("M-25 306q4 -20 25 -22q21 2 25 22z", "#4c525c") + l("M0 -160V286", "#4c525c", 2);

/* ---------- лифт и город сверху ---------- */
/** The cage that grows out of the pavement; 0,0 is the ground. */
export const cage = () => r(-96, -368, 192, 368, "url(#iron)", 4) + p("M-104 -364Q0 -474 104 -364Z", "#20242b") + l("M-104 -364Q0 -474 104 -364", "#cfd4da", 3) + t(0, -382, "БЮРО СКУКИ", 20, "#eef0f2", SANS, 'letter-spacing="2" font-weight="700"') + r(-82, -354, 164, 346, "#4a4b4c");
/** One leaf of the lattice, w wide; from top to bottom of any screen. */
export const lattice = (w = 176) => r(0, -90, w, 830, "#1a1d23", 0, 'opacity=".5"') + range(17).map((j) => { const y = -100 + j * 52; return range(4).map((i) => { const x = i * w / 4, q = w / 4; return l(`M${x} ${y}L${x + q} ${y + 26}L${x} ${y + 52}M${x + q} ${y}L${x} ${y + 26}L${x + q} ${y + 52}`, "#5a626e", 2.6) + c(x + q / 2, y + 13, 2.8, "#c9ced6"); }).join(""); }).join("") + r(0, -90, 3, 830, "url(#silver)") + r(w - 3, -90, 3, 830, "url(#silver)");
export const dial = () => p("M-62 30A62 44 0 0 1 62 30Z", "#e6e8ea") + range(5).map((i) => { const a = Math.PI * (i + .5) / 5; return t(-Math.cos(a) * 47, 30 - Math.sin(a) * 31 + 5, i + 1, 15, INK, SANS, 'font-weight="700"'); }).join("");

export const emblems = {
  friday: p("M4 -9a9 9 0 1 0 5 14a11 11 0 0 1 -5 -14z", "#f4f6fa"),
  monday: l("M-9 0H9M-9 -5V5M9 -5V5", "#f4f6fa", 2.4),
  wednesday: r(-9, -6, 18, 12, "#f4f6fa", 1),
  thursday: p("M-10 5A10 10 0 0 1 10 5ZM-12 6h24v2h-24z", "#f4f6fa") + c(0, -6, 2, "#f4f6fa"),
  tuesday: r(-7, -7, 14, 14, "#8b9097"),
};
/** The house of a department from outside; 0,0 is the middle of its sign. */
export const tower = (emblem: string) => r(-20, -18, 40, 100, "#2c3139") + p("M-24 -18L0 -52L24 -18Z", "#1b1f25") + c(0, 0, 15, "#474e59") + emblem + range(6).map((i) => r(-13 + (i % 2) * 17, 24 + Math.floor(i / 2) * 18, 9, 11, "#525a66")).join("");
/** The lamp on the Market with the last paper; 0,0 is the pavement. */
export const streetLamp = () => el(0, 0, 32, 6, "#000", 'opacity=".3"') + p("M-16 0q0 -10 8 -12l3 -24h10l3 24q8 2 8 12z", "#23272e") + r(-4, -250, 8, 220, "#23272e") + p("M-15 -252h30l8 -46h-46z", "#ffe6a6", 'stroke="#23272e" stroke-width="4"') + p("M-28 -298Q0 -330 28 -298Z", "#23272e");
export const snowman = (still = false) => el(0, 0, 40, 5, "#000", 'opacity=".16"') + c(0, -32, 33, "#fff") + c(0, -82, 24, "#fff") + c(0, -118, 17, "#fff") + p("M0 -118L26 -113L0 -111Z", O) + c(-6, -122, 2, INK) + c(6, -122, 2, INK) + l("M-18 -102Q0 -92 18 -102", "#e9524d", 8) + l(still ? "M-23 -86L-31 -40M23 -86L31 -40" : "M-22 -86L-50 -104M22 -86L52 -106", "#6b4028", 4) + r(-15, -148, 30, 18, "#3f74bd", 3) + r(-22, -134, 44, 5, "#3f74bd", 2);
export const donut = (icing: string) => el(0, 0, 17, 15, "#d98a4e") + p("M-16 -2C-15 -17 15 -17 16 -2C11 5 7 -1 3 4C-2 7 -7 0 -11 4C-14 4 -16 1 -16 -2Z", icing) + el(0, -2, 5, 4, "#8b3f5a") + l("M-9 -8l3 2M4 -11l3 1M9 -5l3 -1", "#fff", 1.6);
export const stamp = (word: string) => r(-86, -24, 172, 48, "none", 4, 'stroke="#ff5a52" stroke-width="4"') + t(0, 10, word, 26, "#ff5a52", SANS, 'font-weight="700" letter-spacing="2"');

/* ---------- люди с зонтами: лица нет, котелок надвинут ---------- */
/** Where he hangs from and where his free arm turns. */
export const CANOPY = { x: 26, y: -344 }, SHOULDER = { x: -29, y: -143 };
export const umbrella = () => l("M26 -352V-200", "#0d0f13", 3.4) + p("M-62 -304Q-50 -384 26 -392Q102 -384 114 -304Q100 -318 84 -304Q70 -320 55 -305Q41 -322 26 -306Q11 -322 -3 -305Q-18 -320 -32 -304Q-48 -318 -62 -304Z", "#1a1d24") + p("M26 -392Q-6 -370 -3 -305Q-18 -320 -32 -304Q-34 -372 26 -392Z", "#2b303a") + p("M26 -392Q58 -370 55 -305Q41 -322 26 -306Z", "#343a46") + l("M26 -392Q-34 -372 -32 -304M26 -392Q-6 -370 -3 -305M26 -392V-306M26 -392Q58 -370 55 -305M26 -392Q86 -372 84 -304", "#59616e", 1.2) + l("M26 -392V-402", "#0d0f13", 3.4) + l("M-50 -326Q-34 -374 12 -386", "#8b94a3", 2, 'opacity=".5"');
export const agent = () => r(-19, -52, 15, 50, "#1c1f26") + r(4, -52, 15, 50, "#1c1f26") + p("M-26 0q0 -9 12 -9h10v9zM26 0q0 -9 -12 -9h-10v9z", "#0b0c10") + l("M-22 -5q4 -3 9 -3M22 -5q-4 -3 -9 -3", "#59616e", 1.4) +
  l("M27 -142Q46 -164 30 -204", "#2c313b", 15) + c(27, -206, 7.5, "#e9e8e4") +
  p("M-13 -160C-32 -156 -36 -138 -37 -108L-46 -34Q0 -22 46 -34L37 -108C36 -138 32 -156 13 -160Z", "url(#suit)") + p("M-13 -160L0 -122L13 -160L9 -168H-9Z", "#e9e8e4") + p("M-4 -158h8l-2 7l4 26l-6 8l-6 -8l4 -26z", "#0f1115") + p("M-14 -162L-22 -146L-14 -140L-18 -134L0 -106L0 -120ZM14 -162L22 -146L14 -140L18 -134L0 -106L0 -120Z", "#3a404c") + l("M0 -106V-28", "#14161b", 1.8) + [-94, -74, -54].map((y) => c(-9, y, 2.4, "#aeb5be") + c(9, y, 2.4, "#aeb5be")).join("") + l("M-30 -76h13M17 -76h13", "#14161b", 2) + l("M-40 -46Q-37 -90 -33 -118", "#6d7583", 1.6, 'opacity=".6"') +
  p("M-14 -186V-172Q-12 -156 0 -155Q12 -156 14 -172V-186Z", "#a9aaac") + p("M-14 -186H14V-172Q0 -166 -14 -172Z", "#1b1e24", 'opacity=".55"') + p("M-20 -180C-23 -218 23 -218 20 -180Z", "#23272e") + p("M-31 -178Q-34 -186 -22 -183Q0 -176 22 -183Q34 -186 31 -178Q0 -164 -31 -178Z", "#15181d") + l("M-20 -187Q0 -181 20 -187", "#59616e", 3.4) + l("M-11 -203Q-5 -209 5 -208", "#8b94a3", 2.4);
/** Hangs down from the shoulder at 0,0. */
export const agentArm = () => l("M0 0Q-9 28 -4 56", "#2c313b", 15) + l("M-7 48h7", "#e9e8e4", 5) + p("M-12 56q8 -6 16 0l2 12q-1 11 -9 12q-9 -1 -10 -12z", "#f3f2ee") + l("M-5 66v11M0 66v11", "#c5c4bf", 1.2);
export const cork = () => p("M-13 -22H13L10 0H-10Z", "#a8957a") + r(-14, -26, 28, 6, "#c2ae90", 2) + c(-4, -12, 1.6, "#7d6c54") + c(5, -8, 1.3, "#7d6c54");
/** A big sleeve with a white glove; it holds the cork, whose bottom is at 0,0. */
export const glove = () => p("M40 -120L96 -150L190 -330L96 -376L14 -160Z", "url(#suit)") + p("M10 -146L70 -118L62 -98L0 -128Z", "#f6f4ec") + c(54, -114, 4, "url(#brass)") + p("M-2 -124Q-30 -104 -28 -66L-24 -26Q-20 -16 -13 -20L-10 -46L-2 -22Q6 -14 11 -22L10 -46L18 -26Q26 -20 28 -30L26 -62Q52 -78 58 -102Z", "#f3f2ee") + l("M-11 -46Q-10 -62 -4 -70M10 -46Q10 -60 14 -68M-14 -92Q4 -84 26 -86", "#c5c4bf", 2);

/* ---------- дом Бюро снаружи: по шахте едет лифт ---------- */
const stone = "#59606b";
/** The windows of a floor, left and right of the shaft; the floor's own bottom is at 0. */
export const FACADE = { ground: 620, first: 590, floor: 100, roof: 84, shaft: 146, shaftW: 68, windows: [48, 80, 112, 226, 258, 290] };
export const facade = () => el(180, 622, 190, 10, "#000", 'opacity=".35"') + r(26, 84, 308, 538, stone) + r(26, 84, 14, 538, "#6d7480") + r(320, 84, 14, 538, "#434a55") +
  range(5).map((f) => { const y = 590 - f * 100; return r(26, y - 6, 308, 7, "#7b8390") + r(26, y + 1, 308, 4, "#2c3139", 0, 'opacity=".5"') + FACADE.windows.map((x) => r(x - 4, y - 82, 30, 58, "#444b56", 2) + r(x, y - 78, 22, 50, "#1f242c") + l(`M${x + 11} ${y - 78}v50M${x} ${y - 58}h22`, "#444b56", 2) + r(x - 6, y - 26, 34, 5, "#8b93a0") + p(`M${x - 5} ${y - 27}q16 -8 32 0z`, "#eef1f4")).join(""); }).join("") +
  r(20, 74, 320, 14, "#7b8390") + range(20).map((i) => r(26 + i * 16, 88, 8, 7, "#7b8390")).join("") + p("M20 74q80 -7 160 -2t160 0v4h-320z", "#eef1f4") +
  r(140, 84, 80, 538, "#2c3139") + r(146, 84, 68, 538, "#12151a") + range(9).map((i) => l(`M146 ${110 + i * 60}L214 ${140 + i * 60}M214 ${110 + i * 60}L146 ${140 + i * 60}`, "#2f353f", 2)).join("") + l("M180 84V620", "#444b56", 2) + l("M146 84V620M214 84V620", "#8b93a0", 2.4) +
  r(76, 594, 208, 28, "#1b1e24", 2) + r(72, 588, 216, 8, "#8b93a0") + p("M72 588q100 -8 216 0z", "#eef1f4") + t(180, 615, "БЮРО СКУКИ", 20, "#eef0f2", SANS, 'letter-spacing="4" font-weight="700"');
export const roof = () => p("M22 76L70 -24H290L338 76Z", "#343a45") + range(5).map((j) => range(17 - j).map((i) => { const y = 62 - j * 19, x0 = 30 + j * 9.2, w = (300 - j * 18.4) / (17 - j); return p(`M${x0 + i * w} ${y - 8}h${w - 1.4}v11q${-w / 2} 9 ${-w + 1.4} 0z`, (i + j) % 3 ? "#434a56" : "#4e5663"); }).join("")).join("") + r(64, -32, 232, 10, "#6d7480") + p("M62 -30q60 -12 118 -5t118 3v3h-236z", "#eef1f4") + p("M24 74Q60 58 96 73T170 71T250 73T336 74Z", "#eef1f4") + [84, 262].map((x) => r(x, -76, 22, 48, "#59606b") + r(x - 3, -80, 28, 7, "#7b8390") + p(`M${x - 3} -80q14 -9 28 0z`, "#eef1f4")).join("");
/** What is left of the roof where the lift went out. */
export const hole = () => p("M128 78L136 40L122 18L142 6L138 -22L160 -30L176 -26L196 -34L212 -22L224 4L240 14L226 38L236 78Z", "#0c0e12") + p("M146 78L152 20L164 -8L196 -10L206 22L214 78Z", "#ffe6ab", 'opacity=".55"') + l("M128 78L150 44M122 18L150 22M138 -22L156 4M212 -22L198 2M240 14L210 24M236 78L212 46", "#7a6a58", 6) + l("M128 78L150 44M122 18L150 22M138 -22L156 4M212 -22L198 2M240 14L210 24M236 78L212 46", "#a08d76", 2);
/** The cabin; 0,0 is the middle of its floor. */
export const cabin = () => p("M-33 -84Q0 -112 33 -84Z", "#20242b") + l("M-33 -84Q0 -112 33 -84", "#cfd4da", 2.4) + r(-5, -112, 10, 12, "#8b93a0", 2) + r(-32, -86, 64, 86, "#20242b", 2) + r(-27, -80, 54, 74, "#fff0c4") + p("M-27 -80h54v20q-27 12 -54 0z", "#ffd98a") + range(3).map((i) => l(`M${-27 + i * 18} -80l18 25l-18 25l18 24M${-9 + i * 18} -80l-18 25l18 25l-18 24`, "#59616e", 1.6)).join("") + r(-1.5, -80, 3, 74, "#cfd4da") + r(-34, -8, 68, 8, "#59616e", 2);
/** The grey town round the Bureau, wide enough for the far view. */
export const town = () => { const cols = ["#e2a13f", "#3f9c8f", "#d9578a", "#f0b54e", "#5a7fd0"], kinds = ["step", "curl", "peak"] as const; return range(13).map((i) => house(-190 + i * 58, 60, 330 - rnd(i, 41) * 70, cols[(i * 2) % 5], kinds[(i * 2) % 3], 20 + i, 560)).join("") + r(-220, 540, 800, 90, "#8d6f5a") + range(12).map((i) => house(-206 + i * 66, 68, 424 - rnd(i, 43) * 50, cols[(i * 3 + 1) % 5], kinds[i % 3], 40 + i, 622)).join("") + r(-220, 618, 800, 320, "#ffe9d2"); };
