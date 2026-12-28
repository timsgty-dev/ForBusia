import { clamp, mix, type Stage } from "../bureauFinal/stage";
import type { Kit, P } from "./kit";

/* A hand with real fingers: the wrist at 0,0, the fingers go up; about 60 wide and 100 tall. */

export type HandLook = { skin: string; dark: string; light: string; glove?: boolean };
export const GLOVE: HandLook = { skin: "#241d20", dark: "#070506", light: "#6d5c58", glove: true };
export const SKIN: HandLook = { skin: "#b98052", dark: "#5e351c", light: "#f0bd87" };
export const SKINS: readonly HandLook[] = [SKIN, { skin: "#a26a44", dark: "#4c2915", light: "#dda16c" }, { skin: "#c79264", dark: "#6a4024", light: "#f7cf9d" }, { skin: "#8d5a3a", dark: "#3d2011", light: "#cf9562" }];

export type HandPose = {
  /** How far each finger is bent, 0…1, from the little one to the index. */
  curl?: readonly number[];
  thumb?: number; spread?: number; mirror?: boolean;
  /** Bare hands have a wrist that goes down into the sleeve: draw the hand first, the sleeve over it. */
  wrist?: boolean;
};

export function makeHands(s: Stage, k: Kit) {
  return (x: number, y: number, size: number, turn: number, look: HandLook, { curl = [0.1, 0, 0, 0.1], thumb = 0, spread = 1, mirror = false, wrist = !look.glove }: HandPose = {}) => {
    const { c } = s;
    s.at(x, y, size, turn, () => {
      const fingers = [-19, -6.5, 6.5, 19].map((fx, i) => {
        const bend = clamp(curl[i] ?? 0, -0.2, 1);
        const long = [33, 42, 44, 38][i] * (1 - 0.1 * Math.abs(bend));
        const lean = (i - 1.5) * 0.12 * spread;
        const base: P = [fx, -43 - [0, 4, 4, 0][i]];
        // a bent finger comes towards the eye and folds down over the palm
        const k1: P = [base[0] + Math.sin(lean) * long * 0.5, base[1] - Math.cos(lean) * long * mix(0.48, 0.2, bend)];
        const k2: P = [k1[0] + Math.sin(lean * 1.3) * long * 0.3, k1[1] - long * mix(0.32, -0.16, bend)];
        const tip: P = [k2[0] + Math.sin(lean * 1.4) * long * 0.2, k2[1] - long * mix(0.22, -0.36, bend)];
        return { pts: [[base[0], base[1] + 12] as P, base, k1, k2, tip], bend };
      });
      const thumbTip: P = [mix(47, 8, thumb), mix(-50, -40, thumb)];
      const thumbs: P[] = [[14, -8], [mix(33, 30, thumb), -20], [mix(43, 27, thumb), mix(-36, -36, thumb)], thumbTip];
      const palm = () => { c.moveTo(-17, 5); c.bezierCurveTo(-29, -14, -29, -40, -26, -50); c.quadraticCurveTo(0, -60, 26, -50); c.bezierCurveTo(30, -36, 27, -12, 17, 5); c.closePath(); };
      const fingerW = [14, 14.5, 13, 12, 9];
      const grow = (d: number) => fingerW.map((w) => w + d);
      const round = (color: string, [tx, ty]: P, r: number) => k.shape(color, () => c.arc(tx, ty, r, 0, 7));
      // the outline
      for (const { pts } of fingers) { k.tube(look.dark, pts, grow(3)); round(look.dark, pts[4], 6); }
      if (wrist) k.tube(look.dark, [[0, 25], [0, 14], [0, -8]], [31, 29, 40]);
      k.path(look.dark, 3, palm);
      const body = c.createLinearGradient(-30, -70, wrist ? 40 : 30, wrist ? 34 : 10);
      body.addColorStop(0, look.light); body.addColorStop(0.3, look.skin); body.addColorStop(1, look.dark);
      k.shape(body, palm);
      if (wrist) {
        const bone = c.createLinearGradient(-14, 0, 15, 0);
        bone.addColorStop(0, look.light); bone.addColorStop(0.35, look.skin); bone.addColorStop(1, look.dark);
        k.tube(bone, [[0, 25], [0, 14], [0, 2], [-1, -14]], [27, 25, 31, 34]);
        k.path("rgba(0,0,0,.28)", 1.2, () => { c.moveTo(-11, 9); c.quadraticCurveTo(0, 12, 11, 9); });
      }
      for (const { pts, bend } of fingers) {
        const g = c.createLinearGradient(pts[1][0] - 7, 0, pts[1][0] + 7, 0);
        g.addColorStop(0, look.light); g.addColorStop(0.4, look.skin); g.addColorStop(1, look.dark);
        k.tube(look.dark, pts, grow(1.6));
        k.tube(g, pts, fingerW); round(look.skin, pts[4], 4.5);
        // the joints
        for (const j of [2, 3]) k.path("rgba(0,0,0,.4)", 1, () => { const [jx, jy] = pts[j]; c.moveTo(jx - 5, jy + 1); c.quadraticCurveTo(jx, jy - 2, jx + 5, jy + 1); });
        if (look.glove) k.path("rgba(190,165,150,.35)", 0.8, () => { c.moveTo(pts[1][0], pts[1][1] + 10); c.lineTo(pts[2][0], pts[2][1] + 3); });
        else if (bend < 0.45) k.shape("rgba(255,226,190,.5)", () => c.ellipse(pts[4][0], pts[4][1] - 0.5, 2.7, 3.7, 0, 0, 7));
        k.path("rgba(255,255,255,.1)", 2, () => { c.moveTo(pts[2][0] - 3, pts[2][1]); c.lineTo(pts[3][0] - 3, pts[3][1]); });
      }
      // knuckles
      for (const { pts } of fingers) k.shape("rgba(255,225,190,.12)", () => c.ellipse(pts[1][0], pts[1][1] + 1, 5, 4, 0, 0, 7));
      k.tube(look.dark, thumbs, [22, 18, 15, 11]); round(look.dark, thumbTip, 6.2);
      const tg = c.createLinearGradient(10, -40, 46, -20);
      tg.addColorStop(0, look.light); tg.addColorStop(0.45, look.skin); tg.addColorStop(1, look.dark);
      k.tube(tg, thumbs, [19, 15.5, 12.5, 8.5]); round(look.skin, thumbTip, 4.7);
      if (look.glove) {
        // the cuff of the glove, its strap and stitches
        k.shape(look.dark, () => c.roundRect(-20, 0, 40, 15, 4));
        k.shape(look.skin, () => c.roundRect(-18.5, 1, 37, 12, 3));
        k.path("rgba(190,165,150,.4)", 0.8, () => { c.moveTo(-17, 11); c.lineTo(17, 11); });
        for (const fx of [-9, 0, 9]) k.path("rgba(0,0,0,.55)", 1.6, () => { c.moveTo(fx * 0.7, -10); c.lineTo(fx * 1.3, -42); });
        for (const fx of [-9, 0, 9]) k.path("rgba(200,175,160,.22)", 0.8, () => { c.moveTo(fx * 0.7 - 1.4, -12); c.lineTo(fx * 1.3 - 1.4, -42); });
      }
    }, mirror ? -size : size);
  };
}
export type Hands = ReturnType<typeof makeHands>;
