import type { Kit } from "./kit";
import { clamp, mix } from "./stage";

/*
 * The chief's chair as a solid thing: it is counted, not painted, so it can really turn.
 * a — radians: 0 — its front looks at us, Math.PI — its back. The seat is 92 over the floor, the top is 352.
 */
type P3 = [x: number, y: number, z: number];
const SLICES = 18;
const LEVELS = [0, 0.14, 0.3, 0.5, 0.7, 0.86, 1];

const color = (v: number, [r, g, b]: readonly [number, number, number]) => `rgb(${Math.round(clamp(r * v, 0, 255))},${Math.round(clamp(g * v, 0, 255))},${Math.round(clamp(b * v, 0, 255))})`;
const OUTER = [74, 80, 92] as const, INNER = [112, 120, 134] as const, BRASS = [214, 188, 124] as const, DARK = [52, 57, 66] as const;

export function makeChair({ at, poly, stroke, shadow }: Kit) {
  /** body draws what sits in the chair, between its back and its arms; 0,0 is the middle of the seat. */
  return (x: number, y: number, s: number, a: number, body?: () => void, light = 1) => {
    const cos = Math.cos(a), sin = Math.sin(a);
    const turn = ([px, py, pz]: P3): P3 => [px * cos + pz * sin, py, pz * cos - px * sin];
    // the eye is a little higher than the seat, near things are a little larger
    const flat = (p: P3): [number, number] => { const [px, py, pz] = turn(p); const k = 1 + pz * 0.0016; return [px * k, -py * k + pz * 0.2]; };
    const depth = (p: P3) => turn(p)[2];
    /** How much light falls on a side that looks along nx, nz: the lamp hangs before the chair, on the left. */
    const lit = (nx: number, nz: number) => { const [vx, , vz] = turn([nx, 0, nz]); return light * (0.62 + 0.42 * Math.max(0, vz * 0.75 - vx * 0.65) + 0.16 * Math.max(0, vx)); };
    const parts: { z: number; draw: () => void }[] = [];
    const face = (points: P3[], fill: string, z?: number) => {
      const flatPoints = points.map(flat);
      parts.push({ z: z ?? points.reduce((sum, p) => sum + depth(p), 0) / points.length, draw: () => { poly(flatPoints, fill); stroke([...flatPoints, flatPoints[0]], fill, 0.8); } });
    };

    /* ---------- the back: a curved shell with wings ---------- */
    const wide = (v: number) => mix(62, 76, Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.6));
    const high = (u: number, v: number) => 84 + v * (262 - 44 * Math.abs(u) ** 4);
    const deep = (u: number, v: number) => -44 + 46 * Math.abs(u) ** 2.6 * (0.7 + 0.5 * v) - v * 12;
    const shell = (u: number, v: number, thick: number): P3 => [u * (wide(v) + thick * 0.5) * (v > 0.95 ? 0.97 : 1), high(u, v) + (v === 1 ? thick * 0.5 : 0), deep(u, v) - thick * (1 - 0.25 * Math.abs(u))];
    for (let i = 0; i < SLICES; i += 1) {
      const u0 = (i / SLICES) * 2 - 1, u1 = ((i + 1) / SLICES) * 2 - 1, u = (u0 + u1) / 2;
      const slope = (deep(u1, 0.5) - deep(u0, 0.5)) / ((u1 - u0) * 70);
      const long = Math.hypot(slope, 1);
      const [nx, nz] = [-slope / long, 1 / long];
      const strip = (thick: number) => [...LEVELS.map((v) => shell(u0, v, thick)), ...[...LEVELS].reverse().map((v) => shell(u1, v, thick))];
      const inside = turn([nx, 0, nz])[2] > 0;
      const mid = depth(shell(u, 0.5, 0));
      if (inside) face(strip(0), color(lit(nx, nz), INNER), mid);
      else face(strip(17), color(lit(-nx, -nz), OUTER), mid + 0.1);
      face([shell(u0, 1, 0), shell(u1, 1, 0), shell(u1, 1, 17), shell(u0, 1, 17)], color(light * 1.05, DARK), mid + (inside ? 0.2 : -0.2));
    }
    for (const side of [-1, 1]) {
      const rim = [...LEVELS.map((v) => shell(side, v, 0)), ...[...LEVELS].reverse().map((v) => shell(side, v, 17))];
      face(rim, color(lit(side, 0.3) * 1.1, DARK), depth(shell(side, 0.5, 0)) + 1);
    }
    const looks = Math.cos(a);
    const backZ = depth([0, 200, -44]);
    // buttons, and a thread between them
    const buttons = (thick: number, tint: string, thread: string) => {
      for (let row = 0; row < 5; row += 1) for (let n = 0; n < 5 - (row % 2); n += 1) {
        const u = (n - (4 - (row % 2)) / 2) * 0.38, v = 0.2 + row * 0.165;
        const p = shell(u, v, thick);
        if (row < 4) for (const go of [-0.19, 0.19]) if (Math.abs(u + go) < 0.8) stroke([flat(p), flat(shell(u + go, v + 0.165, thick))], thread, 1.5, 0.75);
        const slope = 46 * 2.6 * Math.abs(u) ** 1.6 * Math.sign(u) / 70;
        if (turn([-slope, 0, 1])[2] * (thick > 0 ? -1 : 1) < 0.12) continue;
        const [bx, by] = flat(p);
        stroke([[bx, by], [bx, by + 0.1]], tint, 6.4);
        stroke([[bx - 1, by - 1.2], [bx - 1, by - 1.1]], "#b7bec9", 1.8, 0.8);
      }
    };
    const edge = (thick: number) => Array.from({ length: 41 }, (_, i) => { const k = i / 40; return k < 0.3 ? shell(-0.93, (k / 0.3) * 0.96, thick) : k > 0.7 ? shell(0.93, ((1 - k) / 0.3) * 0.96, thick) : shell(mix(-0.93, 0.93, (k - 0.3) / 0.4), 0.96, thick); });
    /** Only the part of the edge that is turned to us. */
    const trim = (thick: number, tint: string, width: number) => { const line = edge(thick); line.slice(1).forEach((p, i) => { const u = p[0] / 72; const slope = (46 * 2.6 * Math.abs(u) ** 1.6 * Math.sign(u)) / 70; if (turn([-slope, 0, 1])[2] * (thick > 0 ? -1 : 1) > 0.05) stroke([flat(line[i]), flat(p)], tint, width, 0.9 * light); }); };
    if (looks > 0.16) parts.push({ z: backZ + 30, draw: () => { buttons(-1, "#3a404a", "#4a515d"); trim(-1, "#c8ab68", 2.2); } });
    if (looks < -0.16) parts.push({ z: depth([0, 200, -80]) + 30, draw: () => {
      buttons(18, "#23272e", "#2c313a");
      trim(18, "#c8ab68", 2.4);
      // a brass square: the sign of the office
      const plate = (r: number, tone: string) => poly([[-r, r], [r, r], [r, -r], [-r, -r]].map(([px, py]) => flat([px, 134 + py, -66])), tone);
      plate(17, "#8a7748"); plate(14, "#d9bd7c"); plate(9, "#7d838d");
    } });
    // the crown of the back
    const crown = flat([0, 356, -64]);
    parts.push({ z: backZ + (looks > 0 ? 2 : -2), draw: () => { poly([[-13, 4], [13, 4], [8, -9], [-8, -9]].map(([px, py]) => [crown[0] + px * (0.45 + 0.55 * Math.abs(cos)), crown[1] + py]), color(light, BRASS)); stroke([[crown[0], crown[1] - 16], [crown[0], crown[1] - 15.9]], color(light, BRASS), 15); stroke([[crown[0] - 2, crown[1] - 18], [crown[0] - 2, crown[1] - 17.9]], "#fff3d0", 4, 0.9 * light); } });

    /* ---------- the seat ---------- */
    const pad = (h: number, grow = 0) => Array.from({ length: 28 }, (_, i): P3 => { const q = (i / 28) * Math.PI * 2; const c = Math.cos(q), d = Math.sin(q); return [Math.sign(c) * Math.abs(c) ** 0.6 * (62 + grow), h, Math.sign(d) * Math.abs(d) ** 0.6 * (50 + grow) + 4]; });
    parts.push({ z: -6, draw: () => {
      for (let h = 70; h < 92; h += 2) poly(pad(h, h < 76 ? -4 : 0).map(flat), color(light * mix(0.7, 1.15, (h - 70) / 22), DARK));
      poly(pad(93, -1).map(flat), color(light * 1.12, INNER));
      poly(pad(94, -12).map(flat), color(light * 1.22, INNER));
    } });
    if (body) parts.push({ z: 2, draw: () => { const [bx, by] = flat([0, 94, 12]); at(bx, by, 1, 0, body); } });

    /* ---------- the arms ---------- */
    for (const side of [-1, 1]) {
      const px = side * 72;
      parts.push({ z: depth([px, 120, 6]) + side * 0.01, draw: () => {
        const v = lit(side * 0.4, 0.8);
        const box = (z0: number, z1: number, h0: number, h1: number, w: number, tint: readonly [number, number, number], k: number) => {
          const sides: [P3[], number][] = [
            [[[px - w, h0, z1], [px + w, h0, z1], [px + w, h1, z1], [px - w, h1, z1]], lit(0, 1)], [[[px - w, h0, z0], [px + w, h0, z0], [px + w, h1, z0], [px - w, h1, z0]], lit(0, -1)],
            [[[px - w, h0, z0], [px - w, h0, z1], [px - w, h1, z1], [px - w, h1, z0]], lit(-1, 0)], [[[px + w, h0, z0], [px + w, h0, z1], [px + w, h1, z1], [px + w, h1, z0]], lit(1, 0)],
          ];
          sides.sort((one, two) => one[0].reduce((sum, p) => sum + depth(p), 0) - two[0].reduce((sum, p) => sum + depth(p), 0)).slice(2).forEach(([points, shade]) => poly(points.map(flat), color(shade * k, tint)));
          poly(([[px - w, h1, z0], [px + w, h1, z0], [px + w, h1, z1], [px - w, h1, z1]] as P3[]).map(flat), color(light * 1.1 * k, tint));
        };
        box(-34, 40, 74, 134, 8, OUTER, 1);
        const [ax, ay] = flat([px, 142, -34]), [bx, by] = flat([px, 142, 46]);
        stroke([[ax, ay], [bx, by]], color(v * 0.85, OUTER), 23);
        stroke([[ax, ay - 4], [bx, by - 4]], color(v * 1.15, INNER), 13);
        if (looks > 0) { const [kx, ky] = flat([px, 141, 57]); stroke([[kx, ky], [kx, ky + 0.1]], color(light, BRASS), 9); }
      } });
    }

    shadow(x, y + 2, 78 * s, 0.4);
    at(x, y, s, 0, () => {
      // a star on five wheels; it turns too
      const legs = Array.from({ length: 5 }, (_, i) => { const q = (i / 5) * Math.PI * 2 + 0.3; return [Math.cos(q) * 58, 9, Math.sin(q) * 58] as P3; }).sort((one, two) => depth(one) - depth(two));
      const leg = (p: P3) => { const [lx, ly] = flat(p); stroke([flat([0, 24, 0]), [lx, ly - 3]], color(light, DARK), 10); stroke([[0, -26], [lx, ly - 6]], color(light * 1.5, DARK), 3); stroke([[lx, ly + 2], [lx, ly + 2.1]], "#15181d", 13); stroke([[lx - 1, ly], [lx - 1, ly + 0.1]], "#59616e", 5); };
      legs.slice(0, 3).forEach(leg);
      stroke([[0, -20], [0, -72]], "#23272e", 17);
      stroke([[-3, -24], [-3, -70]], "#8b94a3", 3.4, light);
      legs.slice(3).forEach(leg);
      parts.sort((one, two) => one.z - two.z).forEach(({ draw }) => draw());
    });
  };
}
