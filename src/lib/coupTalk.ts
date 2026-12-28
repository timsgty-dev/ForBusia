import { onTable, type PapaMood } from "../config/questPapaTalk";
import { clamp, easeOut, part } from "./bureauFinal/stage";
import { makeSet } from "./riotFilm/set";
import type { Pose } from "./riotFilm/gnomes";

/* Papa across the table: the cellar, the figure and the candles of «Бунт», seen close. */

export type TalkView = {
  node: string;
  mood: PapaMood;
  talking: boolean;
  ally?: boolean;
  /** Seconds since the match, and since this node began. −1: the match is not struck yet. */
  lit: number;
  since: number;
};

const MOODS: Record<PapaMood, Partial<Pose>> = {
  calm: { heavy: 0.15 },
  stern: { angry: 0.45 },
  angry: { angry: 1 },
  sad: { heavy: 0.4, afraid: 0.2, nod: 4 },
  sly: { heavy: 0.3, tilt: 7, look: [0.6, 0.15] },
  warm: { heavy: 0.1, tilt: -5 },
};

/** The far edge of the table, and where his boots stand behind it. */
const TABLE = 340;
const BOOTS = 446;

export function makeTalkScene() {
  const { s, k, room, crowd } = makeSet();

  return function draw(c: CanvasRenderingContext2D, t: number, width: number, height: number, v: TalkView) {
    s.frame(c, width, height, () => {
      if (v.lit < 0) return;
      const up = easeOut(part(v.lit, 0, 1.4));
      const second = v.node === "yes" ? easeOut(part(v.since, 0.9, 1.9)) : 0;
      const flick = k.flicker(t);
      const breathe = Math.sin(t * 0.7) * 1.2;

      // the cellar behind him, far and dim
      s.at(180, BOOTS + 20, 1, 0, () => { room.wall(); room.vault(); });
      k.pool(150 + second * 40, 300, (290 + second * 130) * flick * (0.4 + up * 0.6), 0.95);

      const speaking = v.talking ? 0.2 + 0.55 * Math.abs(Math.sin(t * 11) * Math.sin(t * 3.3 + 1)) : 0;
      // he leans in when he begins to speak
      const lean = v.talking ? easeOut(part(v.since, 0, 0.5)) : 1 - part(v.since, 0, 0.5);
      const mood = MOODS[v.mood];
      k.lit({ x: 80 + second * 90, y: 330, r: 330 + second * 90, dark: 0.9 - up * 0.14 - second * 0.12, warm: 0.16, rim: [-1.2, -0.6], power: 0.85 * up }, () => {
        crowd.gnome(180, BOOTS + breathe, 2.05 + easeOut(clamp(lean)) * 0.05, 7, {
          t, who: "papa", face: 0, curl: 0.3, mouth: speaking,
          left: [-44, -68], right: [44, -68],
          look: v.node === "yes" && v.since < 2.4 ? [0.8, 0.7] : [0, 0.15],
          ...mood,
          nod: (mood.nod ?? 0) + (v.talking ? Math.sin(t * 5.5) * 1.4 : 0),
        });
      });

      room.top(TABLE);
      k.pool(180, TABLE + 70, 330 * flick, 0.82);
      room.candle(58, TABLE + 44, 1.5, t, 1, up);

      if (onTable.button.includes(v.node)) {
        // his fingers put it down and it rocks before it lies still
        const fall = v.node === "button" ? part(v.since, 0.5, 1.1) : 1;
        if (fall > 0) {
          const rock = v.node === "button" ? Math.sin(v.since * 22) * Math.max(0, 1 - part(v.since, 1.1, 2.2)) : 0;
          k.shape("rgba(0,0,0,.5)", () => c.ellipse(186, TABLE + 49, 17, 5, 0, 0, 7));
          k.button(184, TABLE + 44 - (1 - easeOut(fall)) * 46, 13, rock * 14);
          k.add(() => s.glow(180, TABLE + 40, 22, "#ffcf8a", 0.18 + 0.12 * Math.sin(t * 2)));
        }
      }

      if (onTable.candle.includes(v.node)) {
        const come = v.node === "offer" ? easeOut(part(v.since, 0.2, 0.9)) : 1;
        room.candle(302 + (1 - come) * 90, TABLE + 44, 1.5, t, 4, second);
        // a match travels from the first flame to the second wick
        if (v.node === "yes" && v.since < 1.2) {
          const go = easeOut(part(v.since, 0, 0.9));
          const x = 58 + (302 - 58) * go;
          const y = TABLE - 22 - Math.sin(go * Math.PI) * 60;
          k.tube("#c9a06a", [[x + 4, y + 2], [x + 26, y + 24]], [4, 3]);
          k.add(() => { s.glow(x, y, 46, "#ff9a3c", 0.5); s.glow(x, y - 4, 13, "#fff2c4", 0.9); });
        }
      }

      if (v.ally === false && v.node === "no") {
        const slide = easeOut(part(v.since, 0.3, 1.3));
        s.at(232, TABLE + 62 - (1 - slide) * 60, 1, -8 + (1 - slide) * 20, () => {
          k.faded(slide, () => {
            k.shape("rgba(0,0,0,.45)", () => c.roundRect(-38, -18, 80, 48, 3));
            k.shape("#e6d3a8", () => c.roundRect(-40, -24, 80, 48, 3));
            k.path("rgba(90,60,25,.6)", 1.2, () => { c.moveTo(-40, -24); c.lineTo(0, 4); c.lineTo(40, -24); });
            k.shape("#a3161f", () => c.arc(0, 4, 8, 0, 7));
          });
        });
      }

      // the dark takes the edges, and the first second of the light
      s.vignette(0.75);
      s.fill("#050201", 1 - up);
    });
  };
}
