/*
 * Drawings of the toy city as SVG strings: the ground goes into a canvas as a picture,
 * the places over it are put into <g>. All of it is our own markup, nothing typed by anybody.
 * A drawing stands on (0, 0) and is about 50 units tall.
 */
import { toyMap, toyView } from "../../../data/toyMap";

const window_ = (x: number, y: number, w = 4, h = 6) =>
  `<rect class="ct-window" x="${x}" y="${y}" width="${w}" height="${h}" rx="1.6" fill="#6f8fa8"/>`;

function house(x: number, w: number, h: number, wall: string, roof: string) {
  const top = `M${x - 2} ${-h}L${x + w / 2} ${-h - w * 0.62}L${x + w + 2} ${-h}`;
  return (
    `<rect x="${x}" y="${-h}" width="${w}" height="${h}" fill="${wall}"/>` +
    `<rect x="${x + w * 0.72}" y="${-h}" width="${w * 0.28}" height="${h}" fill="#000" opacity=".1"/>` +
    `<path d="${top}Z" fill="${roof}"/>` +
    `<path d="${top}Q${x + w * 0.8} ${-h - 3} ${x + w * 0.68} ${-h - w * 0.24}Q${x + w / 2} ${-h - w * 0.22} ${x + w * 0.36} ${-h - w * 0.3}Q${x + w * 0.2} ${-h - 3} ${x - 2} ${-h}Z" fill="#fff"/>`
  );
}
const shadow = (r = 25) => `<ellipse cy="1" rx="${r}" ry="${r / 5}" fill="#3b4a6b" opacity=".22"/>`;
const door = (w = 4, color = "#7a4d33") => `<path d="M${-w} 0v-${w * 2}a${w} ${w} 0 01${w * 2} 0v${w * 2}z" fill="${color}"/>`;

type Look = { art: string; /** Height, where a pin or balloons begin. */ top: number; w: number };

export const looks: Record<string, Look> = {
  townhall: {
    top: 62, w: 52,
    art: shadow() + house(-24, 15, 20, "#e9b45c", "#b5523b") + window_(-19, -15) + house(-10, 22, 27, "#d98a55", "#a8452f") +
      window_(-5, -22) + window_(3, -22) + `<circle cx="1" cy="-32" r="4" fill="#fff6e2" stroke="#7a4d33"/><path d="M1-34.5v2.5l1.8 1" stroke="#7a4d33" fill="none"/>` +
      `<rect x="13" y="-48" width="11" height="48" fill="#cf7b4b"/><rect x="20" y="-48" width="4" height="48" opacity=".12"/><path d="M11-48L18.5-70 26-48Z" fill="#4f9c8b"/><path d="M14.3-58L18.5-70 22.7-58Q18.5-54 14.3-58Z" fill="#fff"/>` +
      window_(16, -42) + window_(16, -30) + door(),
  },
  cathedral: {
    top: 66, w: 42,
    art: shadow() + `<rect x="-9" y="-26" width="18" height="26" fill="#c96f4f"/>` +
      [-19, 8].map((x) => `<rect x="${x}" y="-38" width="11" height="38" fill="#d98563"/><rect x="${x + 7}" y="-38" width="4" height="38" opacity=".1"/><path d="M${x - 1}-38L${x + 5.5}-66 ${x + 12}-38Z" fill="#4f9c8b"/><path d="M${x + 3}-55L${x + 5.5}-66 ${x + 8}-55Q${x + 5.5}-52 ${x + 3}-55Z" fill="#fff"/>${window_(x + 3.5, -32)}`).join("") +
      `<circle cy="-17" r="4.5" fill="#f4d58a"/>` + door(4, "#6b3e2c"),
  },
  hall: {
    top: 32, w: 64,
    art: shadow(32) + `<path d="M-30 0v-9h60v9z" fill="#e8dcc4"/><path d="M-24-9v-6h48v6z" fill="#d9c9aa"/><path d="M-19-15c0-15 38-15 38 0z" fill="#c9d3d6"/><path d="M-12-23c6-6 18-6 24 0-8-2-16-2-24 0z" fill="#fff"/><path d="M-4-26h8v-5h-8z" fill="#e8dcc4"/>` +
      [-25, -16, -7, 3, 12, 21].map((x) => window_(x, -7, 4, 5)).join("") + `<path d="M36 0L38-52 40 0z" fill="#93a7b5"/>`,
  },
  zoo: {
    top: 22, w: 34,
    art: shadow(18) + `<path d="M-12 0v-11c0-9 21-11 25-2 4-1 7 2 7 6v5h-4v-5l-3 1v6h-5v-5h-9v5z" fill="#8fa3b8"/><path d="M8-14c-6-3-8 5-3 7 4 1 6-3 3-7z" fill="#74899f"/><circle cx="14" cy="-9" r="1.2" fill="#26324a"/><path d="M-12-11c2-8 17-9 22-4-7-1-15 0-22 4z" fill="#fff"/>`,
  },
  station: {
    top: 34, w: 68,
    art: shadow(34) + `<path d="M-30 0v-17h60v17z" fill="#ef9a3d"/><path d="M-10 0v-25h20v25z" fill="#f7ae52"/>` +
      [-32, -14, 10, 28].map((x) => `<path d="M${x - 1} 0v-29h6v29z" fill="#e2852c"/><path d="M${x - 2}-29q4-5 8 0z" fill="#fff"/>`).join("") +
      `<circle cy="-18" r="4" fill="#fff6e2" stroke="#7a4d33"/>` + [-25, -19, 16, 22].map((x) => window_(x, -12, 4, 7)).join("") + door(5),
  },
  sky: {
    top: 80, w: 40,
    art: shadow() + `<path d="M-10 0v-74q10-9 20 0v74z" fill="#7fa9c9"/><path d="M3 0v-79q4 1 7 5v74z" fill="#5f89ac"/><path d="M-10-74q10-9 20 0-10-4-20 0z" fill="#fff"/>` +
      [0, 1, 2, 3, 4, 5].map((i) => window_(-7, -66 + i * 10, 4, 5) + window_(-1, -66 + i * 10, 3, 5)).join("") + `<path d="M-20 0v-18h11v18zM10 0v-12h12v12z" fill="#94b8d2"/>`,
  },
  stadium: {
    top: 24, w: 62,
    art: shadow(32) + `<ellipse cy="-9" rx="30" ry="11" fill="#d5dfe4"/><ellipse cy="-13" rx="30" ry="10" fill="#fff"/><ellipse cy="-13" rx="20" ry="6" fill="#6cb36a"/><path d="M0-19v12M-20-13h40" stroke="#fff"/>`,
  },
  tower: {
    top: 66, w: 28,
    art: shadow(16) + `<path d="M-8 0l2-34h12l2 34z" fill="#c9765a"/><path d="M-11-34v-13h22v13z" fill="#dc8f6c"/><path d="M-13-47L0-66 13-47z" fill="#4f9c8b"/><path d="M-6-57L0-66 6-57q-6 4-12 0z" fill="#fff"/>` + window_(-6, -43) + window_(2, -43) + window_(-2, -24),
  },
  bridge: {
    top: 28, w: 54,
    art: `<path d="M-26 2q26-9 52 0" stroke="#8a5a3c" stroke-width="5" fill="none"/>` + [-17, 12].map((x) => `<path d="M${x}-1v-22h6v22z" fill="#a9a5b0"/><path d="M${x - 1}-23l4-5 4 5z" fill="#fff"/>`).join("") + `<path d="M-26 0Q-20-10-14-22Q0-6 15-22Q20-10 26 0" stroke="#4a6fa0" stroke-width="1.8" fill="none"/>`,
  },
  cinema: {
    top: 42, w: 40,
    art: shadow() + house(-17, 34, 24, "#e9ddf2", "#5f3390") + `<rect x="-15" y="-23" width="30" height="13" rx="2" fill="#2a1840"/><path d="M-4-20.5v8l7-4z" fill="#ffd66b"/>` + [-12, -6, 0, 6, 12].map((x) => `<circle class="ct-window" cx="${x}" cy="-25" r="1.3" fill="#ffd66b"/>`).join("") + door(4),
  },
  school: {
    top: 46, w: 44,
    art: shadow() + `<rect x="-21" y="-16" width="42" height="16" fill="#e7d3a1"/><path d="M-23-16h46v-3h-46z" fill="#fff"/>` + house(-10, 20, 24, "#f0dfb4", "#9c5a3c") + [-18, 14].map((x) => window_(x, -12)).join("") + window_(-7, -21) + window_(3, -21) + `<path d="M0-36v-11l9 3.5-9 3.5" fill="#3e9be0" stroke="#7a4d33"/>` + door(),
  },
  cafe: {
    top: 38, w: 38,
    art: shadow() + house(-16, 32, 20, "#f3e3cf", "#6b4a3a") + `<path d="M-18-14h36l-2 5h-32z" fill="#b5523b"/><path d="M-10-14h6l-1 5h-6zM4-14h6l1 5h-6z" fill="#fff6e2"/>` + window_(-12, -7, 8, 5) + window_(4, -7, 8, 5) + `<path d="M-3 0v-7h6v7z" fill="#7a4d33"/>`,
  },
  hq: {
    top: 44, w: 40,
    art: house(-17, 34, 27, "#5a7f79", "#2f4644") + window_(-12, -10, 8, 7) + window_(4, -10, 8, 7) + `<rect x="-13" y="-22" width="26" height="8" rx="2" fill="#b3202c"/><circle cx="-1" cy="-18.5" r="2.3" fill="none" stroke="#fff6e2" stroke-width="1.2"/><path d="M1-17l3 2" stroke="#fff6e2" stroke-width="1.4"/>`,
  },
  office: {
    top: 46, w: 40,
    art: shadow() + `<rect x="-17" y="-32" width="34" height="32" fill="#9a9ea6"/><rect x="9" y="-32" width="8" height="32" opacity=".12"/><rect x="-19" y="-35" width="38" height="4" fill="#6d7178"/>` + window_(-13, -27) + window_(-2, -27) + window_(9, -27) + window_(-13, -12) + window_(9, -12) + door(4, "#4b4f56") + `<path d="M-7-36q0-10 7-10t7 10z" fill="#5a5f68"/><path d="M-11-35.5q11-3 22 0z" fill="#4b4f56"/>`,
  },
  bench: {
    top: 26, w: 40,
    art: shadow(20) + `<path d="M-18-15h36v3h-36zM-18-10h36v3h-36z" fill="#7b5a41"/><path d="M-20-6h40v3h-40z" fill="#8d6a4d"/><path d="M-15-15V0M15-15V0" stroke="#3f444c" stroke-width="2.4"/><path d="M-11-5c0-9 2-13 6-13s6 4 6 13z" fill="#6f7480"/><path d="M-13-8q8-3 16 0l1 5q-9 2-18 0z" fill="#8c3f46"/><path d="M-9-3h3v3h-3zM-4-3h3v3h-3z" fill="#4a4e57"/><circle cx="-5" cy="-21" r="4" fill="#ecc9ab"/><path d="M-9-21c-1-7 9-7 8 0-2-3-6-3-8 0z" fill="#eef0f2"/><rect x="6" y="-9" width="8" height="3.4" fill="#a5492f"/>`,
  },
  notice: {
    top: 42, w: 26,
    art: shadow(12) + `<path d="M-1.5 0v-36h3V0z" fill="#4b4f56"/><path d="M-5-36h10l-2-6h-6z" fill="#8b8f96"/><rect x="-8" y="-28" width="16" height="17" fill="#f7f6f1" stroke="#8b8f96"/><path d="M-5-24h10M-5-21h10M-5-18h6" stroke="#5a5f68" stroke-width="1.2"/><circle cx="4" cy="-15" r="2.2" fill="#b3202c"/>`,
  },
  paper: {
    top: 42, w: 40,
    art: house(-16, 32, 24, "#a9c4d8", "#3e5a78") + `<rect x="-11" y="-22" width="22" height="13" rx="1" fill="#fff6e2"/><path d="M-9-19h18M-9-16h8M-9-13h8" stroke="#3e5a78" stroke-width="1.3"/><rect x="2" y="-16.5" width="7" height="5" fill="#b3202c"/>` + window_(-11, -7, 6, 5) + window_(5, -7, 6, 5),
  },
  bakery: {
    top: 42, w: 40,
    art: house(-16, 32, 21, "#f4c98c", "#c4614a") + `<path d="M8-34v-9h5v9z" fill="#9a5a45"/><circle cy="-15" r="5" fill="#c98a4b"/><circle cx="-1.5" cy="-16.5" r="1" fill="#5b3420"/><circle cx="2" cy="-14" r="1" fill="#5b3420"/><circle cx="-2" cy="-12.8" r=".8" fill="#5b3420"/>` + window_(-13, -8, 6, 5) + window_(7, -8, 6, 5),
  },
  tram: {
    top: 24, w: 44,
    art: `<rect x="-20" y="-18" width="40" height="16" rx="4" fill="#c9323c"/><rect x="-20" y="-8" width="40" height="2.5" fill="#fff6e2"/><path d="M-20-17q20-7 40 0z" fill="#fff"/>` + [-16, -8, 0, 8].map((x) => window_(x, -15, 6, 5)).join("") + `<circle cx="-11" cy="-1.5" r="2.5" fill="#3a2a22"/><circle cx="11" cy="-1.5" r="2.5" fill="#3a2a22"/><path d="M0-20l-5-5h10" stroke="#3a2a22" fill="none" stroke-width="1.3"/>`,
  },
  screen: {
    top: 32, w: 44,
    art: `<rect x="-20" y="-31" width="40" height="24" rx="2" fill="#fffdf5" stroke="#7a4d33" stroke-width="2"/><path d="M-6-25v12l11-6z" fill="#e84393"/><path d="M-22 0v-6q0-3 4-3h36q4 0 4 3v6z" fill="#8c5a86"/><path d="M-15-9h14v5h-14zM1-9h14v5H1z" fill="#a874a1"/>`,
  },
  lamp: {
    top: 34, w: 40,
    art: `<path d="M-20-10h40v3h-40z" fill="#8a5a3c"/><path d="M-17-7h3V0h-3zM14-7h3V0h-3z" fill="#6b432b"/><circle cx="-6" cy="-18" r="14" fill="#ffd66b" opacity=".35"/><path d="M-7-10v-9h2v9z" fill="#4a3428"/><path d="M-14-18l4-10h8l4 10z" fill="#4f9c6f"/><path d="M4-10l1-3 9 1v2z" fill="#fff6e2"/>`,
  },
};

/** The road sign at a made-up house: nobody should go in there. */
export const noEntry = `<path d="M19 2v-14" stroke="#6b5a4e" stroke-width="2"/><circle cx="19" cy="-15" r="8" fill="#d8232f" stroke="#fff" stroke-width="1.6"/><rect x="14" y="-16.8" width="10" height="3.6" rx=".8" fill="#fff"/>`;

/** Balloons over the roof: whatever hangs on them is not a place to go to. */
export function balloons(top: number) {
  const y = -top - 22;
  const set: [number, number, string][] = [[-13, y + 5, "#e5788f"], [13, y + 5, "#6fb3d9"], [-6, y - 5, "#f4bf55"], [7, y - 6, "#7fc08d"], [0, y + 6, "#b596d9"]];
  return (
    `<ellipse cy="12" rx="17" ry="3.5" fill="#3b4a6b" opacity=".16"/>` +
    set.map(([x, by]) => `<path d="M${x} ${by + 9}L0 ${-top + 4}" stroke="#6b5a4e" stroke-width=".8"/>`).join("") +
    set.map(([x, by, c]) => `<ellipse cx="${x}" cy="${by}" rx="7.5" ry="9" fill="${c}"/><ellipse cx="${x - 2.5}" cy="${by - 3.5}" rx="1.8" ry="2.6" fill="#fff" opacity=".6"/>`).join("")
  );
}

export const GNOME_TOP = 32;
export const gnome = (hat: string) =>
  `<ellipse cy="1" rx="13" ry="3" fill="#3b4a6b" opacity=".22"/><path d="M-8 0q-1-12 8-12t8 12z" fill="${hat}"/><circle cy="-13" r="5.5" fill="#f3c9a5"/><path d="M-6-12.5q0 10 6 11 6-1 6-11-6 3-12 0z" fill="#fff"/><path d="M-7-15Q-3-19 1-31 5-22 7-15 0-18-7-15z" fill="${hat}"/><path d="M-7-15q7-3 14 0" stroke="#000" opacity=".18" fill="none"/><circle cy="-12" r="1.7" fill="#e79a7c"/><circle cx="-2.5" cy="-14" r=".8" fill="#3a2a22"/><circle cx="2.5" cy="-14" r=".8" fill="#3a2a22"/>`;

/** Only the shape and the tip of his hat: who it is she learns on the spot. */
export const hiddenGnome = (hat: string) =>
  `<path d="M-8 0q-1-12 8-12t8 12z" fill="#8295ab"/><circle cy="-11" r="6" fill="#8295ab"/><path d="M-7-15Q-3-19 1-31 5-22 7-15 0-18-7-15z" fill="${hat}"/>`;

export const cloud = `<path d="M-24 4a8 8 0 012-15 12 12 0 0122-5 10 10 0 0117 6 7 7 0 013 14z" fill="#f4f8fb"/><path d="M-24 4a8 8 0 01-5-8q12 6 49 3a7 7 0 010 5z" fill="#cddbe6"/>`;

/* ---------- the ground, a picture drawn once ---------- */

/** Land and roofs by the paint of a district; neighbours always differ. */
const lands: [land: string, roof: string][] = [
  ["#fbd38a", "#c0603c"],
  ["#f4ab94", "#b04c3c"],
  ["#bfe0a0", "#5f8f4c"],
  ["#cfb9ec", "#7a5bab"],
  ["#f6b9cb", "#b4506f"],
  ["#aedfc8", "#3f8a6c"],
  ["#f3ea9c", "#a8862c"],
];
const paintOf = new Map(toyMap.districts.map((d) => [d.id, lands[d.paint]]));

/** `grey` — the city is under the Bureau: what is not lit is grey, houses and all, instead of fog. */
export function groundSvg(lit: ReadonlySet<string>, night: boolean, width: number, places: readonly { x: number; y: number }[] = [], grey = false): string {
  // toy houses and trees only fill the empty land, they never crowd a real place
  const free = (bx: number, by: number) => !places.some((p) => Math.abs(p.x - bx) < 26 && by > p.y - 34 && by < p.y + 26);
  const { x, y, w, h } = toyView;
  const things = [
    ...toyMap.houses.filter((b) => (grey || lit.has(b[5])) && free(b[0], b[1])).map(([bx, by, bw, bh, , owner]) => ({
      y: by,
      art: `<g transform="translate(${bx} ${by}) scale(.5)"><ellipse cy="1" rx="${bw * 0.7}" ry="3" fill="#3b4a6b" opacity=".2"/>${lit.has(owner) ? house(-bw / 2, bw, bh, "#fff3dc", paintOf.get(owner)![1]) : house(-bw / 2, bw, bh, "#d2d2d4", "#7d8087")}${window_(-bw / 4 - 1, -bh + 3, 3.5, 4)}${window_(bw / 8, -bh + 3, 3.5, 4)}</g>`,
    })),
    ...toyMap.trees.filter(([tx, ty]) => free(tx, ty)).map(([tx, ty, s]) => ({
      y: ty,
      art: `<g transform="translate(${tx} ${ty}) scale(${s})"><path d="M-1 0h2v-4h-2z" fill="#7a4d33"/><path d="M-6-3L0-18 6-3z" fill="#5f9a78"/><path d="M-3-10.5L0-18 3-10.5Q0-8.5-3-10.5z" fill="#fff"/></g>`,
    })),
  ].sort((a, b) => a.y - b.y);
  const line = (d: string, color: string, width: number) => `<path d="${d}" stroke="${color}" stroke-width="${width}"/>`;
  // one unbroken ribbon: a dark bank under the light water
  // small rivers thin, the Odra the widest: all the banks first, so that the waters run together
  const waters: [string, number][] = [[toyMap.stream, 2.4], [toyMap.canal, 4.5], [toyMap.odra, 8]];
  const ring = toyMap.moat + toyMap.moatLinks;
  const water = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${waters.map(([d, size]) => line(d, "#4f93bd", size + 2)).join("")}${line(ring, "#4f93bd", 5.4)}<path d="${toyMap.water}" fill="#86c5e3" stroke="#4f93bd"/>${waters.map(([d, size]) => line(d, "#86c5e3", size)).join("")}<path d="${toyMap.moat}" fill="#86c5e3"/>${line(ring, "#86c5e3", 3.4)}</g>`;
  const roads = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${line(toyMap.roads, "#b9863a", 4)}${line(toyMap.motorway, "#a9502b", 5.4)}${line(toyMap.roads, "#ffdf7e", 2.6)}${line(toyMap.motorway, "#f08a4b", 3.8)}</g>`;
  // the rails of line 2 with its two terminals
  const ends = [toyMap.tram[0], toyMap.tram[toyMap.tram.length - 1]];
  const rails = `<path d="M${toyMap.tram.map((q) => q.join(" ")).join("L")}" fill="none" stroke="#a8323b" stroke-width=".9" stroke-linejoin="round"/>${ends.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="2.4" fill="#fff" stroke="#a8323b" stroke-width="1.2"/>`).join("")}`;
  const sign = (name: string, x: number, y: number, turn: number, style: string) =>
    `<text transform="translate(${x} ${y}) rotate(${turn})" text-anchor="middle" font-family="Nunito,Arial,sans-serif" font-weight="700" stroke-width="2.2" stroke-linejoin="round" paint-order="stroke" ${style}>${name}</text>`;
  const names = [
    ...toyMap.shields.map((n) => `<g transform="translate(${n.x} ${n.y})"><rect x="-8" y="-5.5" width="16" height="11" rx="2.5" fill="#1f6fd1" stroke="#fff"/><text y="2.8" text-anchor="middle" font-family="Nunito,Arial,sans-serif" font-weight="800" font-size="8" fill="#fff">${n.name}</text></g>`),
    ...toyMap.riverNames.map((n) => sign(n.name, n.x, n.y, n.turn, 'font-size="9" font-style="italic" fill="#1f669a" stroke="#e8f5fb"')),
  ].join("");
  const art = things.map((t) => t.art).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${width}" height="${Math.round((width * h) / w)}">
<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#dcecf2"/>
<path d="${toyMap.city}" fill="#b7cdd9" transform="translate(0 6)"/><path d="${toyMap.city}" fill="#f6efdf"/>
${toyMap.districts.map((d) => {
    const land = lit.has(d.id) ? lands[d.paint][0] : grey ? "#aeb0b5" : "#d3dce4";
    return `<path d="${d.d}" fill="${land}" stroke="${land}" stroke-width="1.5"/>`;
  }).join("")}
<path d="${toyMap.borders}" stroke="#fffdf6" stroke-width="1.8" opacity=".85" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
${water}
${roads}
${rails}
${night ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#1c2f80" opacity=".22"/>${art.replaceAll('fill="#6f8fa8"', 'fill="#ffd66b"')}` : art}
${names}</svg>`;
}
