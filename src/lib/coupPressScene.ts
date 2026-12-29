import { clamp, easeOut, part } from "./bureauFinal/stage";
import { makeSet } from "./riotFilm/set";

/* The cellar with the printing press: where the proof comes under the door, and where the night runs out. */

export type PressView = {
  /** "door": the sheet slides in. "night": the candle is nearly gone and the shadow has grown. */
  look: "door" | "night";
  /** Seconds since the scene opened. */
  since: number;
};

const TABLE = 262;

export function makePressScene() {
  const { s, k, room } = makeSet();

  return function draw(c: CanvasRenderingContext2D, t: number, width: number, height: number, v: PressView) {
    s.frame(c, width, height, () => {
      const night = v.look === "night";
      const flick = k.flicker(t);
      s.fill("#0b0603");
      s.at(180, 430, 1, 0, () => { room.wall(); room.vault(); });
      k.pool(150, 190, 300 * flick * (night ? 0.8 : 1), 0.93);

      if (night)
        k.faded(0.78, () =>
          s.at(188 + Math.sin(t * 0.7) * 4, TABLE, 1.3, 0, () =>
            k.shape("#040201", () => {
              c.moveTo(-86, 0); c.bezierCurveTo(-84, -54, -56, -68, -34, -74); c.lineTo(-25, -112);
              c.bezierCurveTo(-50, -110, -74, -114, -74, -122); c.bezierCurveTo(-60, -132, -44, -128, -34, -130);
              c.bezierCurveTo(-36, -168, -28, -184, -14, -182); c.quadraticCurveTo(0, -172, 14, -182); c.bezierCurveTo(30, -184, 38, -168, 34, -130);
              c.bezierCurveTo(44, -128, 60, -132, 74, -122); c.bezierCurveTo(74, -114, 50, -110, 25, -112); c.lineTo(34, -74);
              c.bezierCurveTo(56, -68, 84, -54, 86, 0); c.closePath();
            }),
          ),
        );

      room.top(TABLE);
      k.pool(170, TABLE + 70, 300 * flick, night ? 0.87 : 0.78);
      press(night ? 0 : Math.sin(t * 0.8) * 0.04);

      room.candle(46, TABLE + 76, 1.5, t, 1, 1, night ? 0.6 : 0, night ? 8 : 34);

      // the proof, folded in three, slides over the boards towards her
      if (!night) {
        const come = easeOut(part(v.since, 0.5, 1.8));
        s.at(470 - come * 250, TABLE + 122, 1, -24 + come * 18, () => {
          k.shape("rgba(0,0,0,.45)", () => c.roundRect(-44, -24, 96, 58, 2));
          k.shape("#e9dfc2", () => c.roundRect(-48, -30, 96, 58, 2));
          k.path("rgba(60,45,20,.4)", 1, () => { c.moveTo(-16, -30); c.lineTo(-16, 28); c.moveTo(16, -30); c.lineTo(16, 28); });
          c.fillStyle = "#2a1c10"; c.font = "700 9px Georgia, serif"; c.textAlign = "center";
          c.fillText("ПРОБА", 0, -14);
          k.shape("#6b5a3e", () => { for (let i = 0; i < 5; i += 1) c.rect(-40, -6 + i * 6, i % 3 === 2 ? 50 : 76, 1.4); });
        });
        k.add(() => s.glow(470 - come * 250, TABLE + 122, 80, "#ffb45c", 0.1 * clamp(come)));
      }

      for (let i = 0; i < 14; i += 1) {
        const x = 40 + ((i * 97) % 290) + Math.sin(t * 0.4 + i) * 10;
        const y = 60 + ((((i * 53 + 300 - t * (5 + (i % 4))) % 300) + 300) % 300);
        k.add(() => s.glow(x, y, 3, "#ffd9a0", 0.2));
      }
      s.vignette(0.8);
    });

    /** A screw press of black iron on the table, a sheet under its plate. */
    function press(turn: number) {
      const iron = c.createLinearGradient(90, 0, 280, 0);
      iron.addColorStop(0, "#141114"); iron.addColorStop(0.35, "#4a4248"); iron.addColorStop(0.55, "#262125"); iron.addColorStop(1, "#0c0a0c");
      k.shape("rgba(0,0,0,.5)", () => c.ellipse(180, TABLE + 56, 118, 16, 0, 0, 7));
      for (const x of [96, 248]) k.shape(iron, () => c.roundRect(x, TABLE - 148, 17, 200, 6));
      k.shape(iron, () => c.roundRect(86, TABLE - 162, 189, 30, 12));
      k.shape(iron, () => c.roundRect(168, TABLE - 134, 25, 66, 4));
      k.path("#8a7a62", 2, () => { for (let i = 0; i < 6; i += 1) { c.moveTo(168, TABLE - 126 + i * 10); c.lineTo(193, TABLE - 120 + i * 10); } });
      s.at(180, TABLE - 100, 1, turn * 57, () => {
        k.tube("#6a5434", [[-92, 6], [0, 0], [92, -6]], [8, 11, 8]);
        for (const side of [-1, 1]) k.shape("#3a2a18", () => c.arc(side * 94, -side * 6, 9, 0, 7));
      });
      k.shape(iron, () => c.roundRect(110, TABLE - 70, 141, 24, 5));
      k.shape("#e9dfc2", () => { c.moveTo(118, TABLE - 8); c.lineTo(244, TABLE - 8); c.lineTo(262, TABLE + 24); c.lineTo(100, TABLE + 24); c.closePath(); });
      k.shape("#5a4a32", () => { for (let i = 0; i < 4; i += 1) c.rect(128 - i * 5, TABLE - 3 + i * 7, 104 + i * 10, 1.6); });
      k.shape(iron, () => c.roundRect(92, TABLE + 26, 177, 28, 6));
      for (const x of [104, 180, 257]) k.shape("#b08d52", () => c.arc(x, TABLE + 40, 3.4, 0, 7));
    }
  };
}
