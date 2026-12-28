import { makeSet } from "./riotFilm/set";

/* The orders, after the talk with Papa: the same cellar. The shadow of the new boss on the wall, four envelopes on the table. */

export type OrderView = {
  /** How many orders are solved. */
  done: number;
  /** The next one is not due yet: the candle is out till morning. */
  asleep: boolean;
};

/** The far edge of the table. */
const TABLE = 250;

export function makeOrderScene() {
  const { s, k, room } = makeSet();

  return function draw(c: CanvasRenderingContext2D, t: number, width: number, height: number, v: OrderView) {
    s.frame(c, width, height, () => {
      const flick = v.asleep ? 1 : k.flicker(t);
      s.fill("#0b0603");
      s.at(180, 420, 1, 0, () => { room.wall(); room.vault(); });
      k.pool(180, 190, 300 * flick * (v.asleep ? 0.7 : 1), 0.93);

      // the shadow of a hat and a high collar: whoever writes these stands behind the candle
      const sway = Math.sin(t * 0.7) * 3 + (flick - 0.95) * 30;
      if (!v.asleep) k.add(() => s.glow(180 - sway, 150, 190 * flick, "#ff9238", 0.2));
      k.faded(v.asleep ? 0.45 : 0.8, () =>
        s.at(180 + sway, TABLE + 4, 1.12, 0, () =>
          k.shape("#050201", () => {
            c.moveTo(-86, 0); c.bezierCurveTo(-84, -54, -56, -68, -34, -74); c.lineTo(-40, -104); c.lineTo(-24, -96);
            c.lineTo(-25, -112); c.bezierCurveTo(-50, -110, -74, -114, -74, -122); c.bezierCurveTo(-66, -130, -44, -128, -34, -130);
            c.bezierCurveTo(-36, -168, -28, -184, -14, -182); c.quadraticCurveTo(0, -172, 14, -182); c.bezierCurveTo(30, -184, 38, -168, 34, -130);
            c.bezierCurveTo(46, -128, 66, -132, 74, -122); c.bezierCurveTo(74, -114, 50, -110, 25, -112); c.lineTo(24, -96); c.lineTo(40, -104);
            c.lineTo(34, -74); c.bezierCurveTo(56, -68, 84, -54, 86, 0); c.closePath();
          }),
        ),
      );

      room.top(TABLE);
      k.pool(180, TABLE + 60, 310 * flick, v.asleep ? 0.9 : 0.8);

      // the three small ones: opened and crossed out, or still sealed
      const others = [0, 1, 2, 3].filter((i) => i !== v.done);
      others.forEach((i, n) => {
        const open = i < v.done;
        s.at(others.length > 3 ? 63 + n * 78 : 66 + n * 114, TABLE + (others.length > 3 ? 150 : 26) + (n % 2) * 6, others.length > 3 ? 0.66 : 0.52, (i % 2 ? 7 : -6), () => envelope(open, open ? 1 : 0.6, i + 1));
      });
      // the one that is looked for now
      if (v.done < 4) {
        const up = v.asleep ? 0 : Math.sin(t * 1.3) * 3;
        k.shape("rgba(0,0,0,.45)", () => c.ellipse(180, TABLE + 118, 80 - up, 13, 0, 0, 7));
        if (!v.asleep) k.add(() => s.glow(180, TABLE + 82, 108, "#ff8a3c", 0.13 + 0.05 * Math.sin(t * 2.2)));
        s.at(180, TABLE + 82 - up, 1.3, -3, () => envelope(false, v.asleep ? 0.65 : 1, v.done + 1));
      }

      room.candle(40, TABLE + 108, 1.5, t, 1, v.asleep ? 0 : 1);
      room.candle(326, TABLE + 96, 1.15, t, 4, v.asleep ? 0 : 1);
      if (v.asleep) room.smoke(40, TABLE + 56, (t * 0.35) % 1, 1.4);
      else
        for (let i = 0; i < 16; i += 1) {
          const x = 40 + ((i * 97) % 290) + Math.sin(t * 0.4 + i) * 10;
          const y = 60 + ((i * 53 + 300 - t * (5 + (i % 4))) % 300 + 300) % 300;
          k.add(() => s.glow(x, y, 3, "#ffd9a0", 0.22));
        }
      s.vignette(0.8);
    });

    /** The middle is 0,0; 104 wide. Sealed with red wax and the hat; an opened one is crossed out. */
    function envelope(open: boolean, light: number, number: number) {
      k.faded(light, () => {
        k.shape("rgba(0,0,0,.4)", () => c.roundRect(-49, -28, 104, 66, 3));
        const paper = c.createLinearGradient(-52, -33, 52, 33);
        paper.addColorStop(0, "#f2e2bc"); paper.addColorStop(1, "#b89a68");
        k.shape(paper, () => c.roundRect(-52, -33, 104, 66, 3));
        k.path("rgba(70,45,15,.55)", 1, () => { c.moveTo(-52, 33); c.lineTo(-8, 2); c.moveTo(52, 33); c.lineTo(8, 2); });
        if (open) {
          k.shape("#8a6c44", () => { c.moveTo(-52, -33); c.lineTo(0, -58); c.lineTo(52, -33); c.closePath(); });
          k.path("#a3161f", 7, () => { c.moveTo(-30, -20); c.lineTo(30, 22); c.moveTo(30, -20); c.lineTo(-30, 22); });
          return;
        }
        k.shape("#d9c08c", () => { c.moveTo(-52, -33); c.lineTo(0, 8); c.lineTo(52, -33); c.closePath(); });
        k.path("rgba(70,45,15,.6)", 1, () => { c.moveTo(-52, -33); c.lineTo(0, 8); c.lineTo(52, -33); });
        k.shape("#9c141d", () => { for (let i = 0; i < 14; i += 1) { const a = (i / 14) * 6.283; const r = 16 + (i % 2) * 2.4; c.lineTo(Math.cos(a) * r, 7 + Math.sin(a) * r); } c.closePath(); });
        k.shape("#c4303a", () => c.arc(0, 7, 12.5, 0, 7));
        k.shape("#2a0306", () => { c.ellipse(0, 11, 9, 2.6, 0, 0, 7); c.moveTo(-5, 10); c.bezierCurveTo(-6, 0, -3, -1, 0, 1); c.bezierCurveTo(3, -1, 6, 0, 5, 10); });
        c.fillStyle = "#4a2c12"; c.font = "700 15px Georgia, serif"; c.textAlign = "center"; c.fillText(String(number), -38, 27);
      });
    }
  };
}
