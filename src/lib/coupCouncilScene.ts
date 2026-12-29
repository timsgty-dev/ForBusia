import { easeOut, part } from "./bureauFinal/stage";
import { makeSet } from "./riotFilm/set";

/* The war council in the cellar: the map of the Rynek, the phone put away, the envelope of the boss. */

export type CouncilLook = "rolled" | "map" | "away" | "letter";

const TABLE = 250;
const PIECES = ["#8c4a9e", "#6d778f", "#9a6544", "#4a76c0", "#7d5fae", "#3d9a8c", "#a05ea8", "#3f86ad"];

export function makeCouncilScene() {
  const { s, k, room } = makeSet();

  return function draw(c: CanvasRenderingContext2D, t: number, width: number, height: number, look: CouncilLook, since: number) {
    s.frame(c, width, height, () => {
      const dim = look === "away";
      const flick = k.flicker(t);
      s.fill("#0b0603");
      s.at(180, 420, 1, 0, () => { room.wall(); room.vault(); });
      k.pool(180, 200, 300 * flick * (dim ? 0.7 : 1), 0.93);
      room.top(TABLE);
      k.pool(180, TABLE + 80, 310 * flick, dim ? 0.9 : 0.78);

      if (look === "rolled") roll();
      if (look === "map") sheet(easeOut(part(since, 0.2, 1.4)));
      if (look === "away") phone(easeOut(part(since, 0.2, 1.2)));
      if (look === "letter") letter();

      room.candle(34, TABLE + 70, 1.4, t, 1);
      room.candle(330, TABLE + 56, 1.1, t, 4, look === "away" ? 0 : 1);
      for (let i = 0; i < 14; i += 1) {
        const x = 40 + ((i * 97) % 290) + Math.sin(t * 0.4 + i) * 10;
        const y = 60 + ((((i * 53 + 300 - t * (5 + (i % 4))) % 300) + 300) % 300);
        k.add(() => s.glow(x, y, 3, "#ffd9a0", 0.2));
      }
      s.vignette(0.8);
    });

    /** The map, still rolled and tied with a red thread. */
    function roll() {
      k.shape("rgba(0,0,0,.45)", () => c.ellipse(180, TABLE + 92, 112, 13, 0, 0, 7));
      const paper = c.createLinearGradient(0, TABLE + 56, 0, TABLE + 92);
      paper.addColorStop(0, "#f2e2bc"); paper.addColorStop(1, "#8c7044");
      k.shape(paper, () => c.roundRect(76, TABLE + 56, 208, 34, 15));
      for (const x of [78, 282]) { k.shape("#c9ae78", () => c.ellipse(x, TABLE + 73, 8, 17, 0, 0, 7)); k.path("#6b5230", 1, () => c.ellipse(x, TABLE + 73, 3.5, 8, 0, 0, 7)); }
      k.path("#a3161f", 4, () => { c.moveTo(178, TABLE + 56); c.lineTo(182, TABLE + 90); });
      k.path("#a3161f", 2, () => { c.moveTo(181, TABLE + 72); c.quadraticCurveTo(196, TABLE + 82, 192, TABLE + 104); c.moveTo(181, TABLE + 72); c.quadraticCurveTo(168, TABLE + 86, 170, TABLE + 102); });
    }

    /** The Rynek drawn on a sheet that unrolls: the town hall, four streets out, the pieces of the loyal. */
    function sheet(open: number) {
      const w = 40 + 230 * open;
      s.at(180, TABLE + 72, 0.8, -2, () => {
        k.shape("rgba(0,0,0,.45)", () => c.roundRect(-w / 2 + 6, -84, w, 176, 4));
        k.shape("#e8d6ab", () => c.roundRect(-w / 2, -90, w, 176, 4));
        c.save();
        c.beginPath(); c.rect(-w / 2, -90, w, 176); c.clip();
        k.path("rgba(90,62,30,.55)", 7, () => { c.moveTo(0, -90); c.lineTo(0, 86); c.moveTo(-135, 0); c.lineTo(135, 0); });
        k.path("rgba(90,62,30,.6)", 1.5, () => c.rect(-92, -62, 184, 120));
        k.shape("#a3513e", () => { c.rect(-34, -30, 68, 30); c.rect(-34, 0, 34, 28); });
        c.fillStyle = "#4a2c12"; c.textAlign = "center"; c.font = "700 9px Georgia, serif";
        c.fillText("РАТУША", 0, -13);
        for (const [x, y] of [[0, -74], [0, 72], [-112, 3], [112, 3]] as const) {
          k.path("#a3161f", 2.5, () => c.arc(x, y - 3, 12, 0, 7));
        }
        k.shape("#a3161f", () => { for (let i = 0; i < 10; i += 1) { const a = (i / 10) * 6.283 - 1.571; const r = i % 2 ? 4 : 10; c.lineTo(52 + Math.cos(a) * r, 30 + Math.sin(a) * r); } c.closePath(); });
        c.restore();
      });
      if (open >= 1)
        PIECES.slice(0, 5).forEach((color, i) => {
          const x = 108 + i * 36;
          const y = TABLE + 92 + (i % 2) * 8 - Math.max(0, Math.sin(t * 2 + i)) * 2;
          k.shape("rgba(0,0,0,.45)", () => c.ellipse(x, y + 12, 17, 5, 0, 0, 7));
          k.shape(color, () => { c.moveTo(x - 13, y + 12); c.quadraticCurveTo(x - 14, y - 6, x, y - 8); c.quadraticCurveTo(x + 14, y - 6, x + 13, y + 12); c.closePath(); });
          k.shape("#f4c7a0", () => c.arc(x, y - 10, 7, 0, 7));
          k.shape("#eee3cc", () => { c.moveTo(x - 7, y - 9); c.quadraticCurveTo(x, y + 8, x + 7, y - 9); c.quadraticCurveTo(x, y - 4, x - 7, y - 9); });
          k.shape(color, () => { c.moveTo(x - 10, y - 13); c.lineTo(x + 2, y - 34); c.lineTo(x + 10, y - 13); c.closePath(); });
        });
    }

    /** Her phone, laid face down on the boards. */
    function phone(down: number) {
      s.at(180, TABLE + 110 - (1 - down) * 70, 1 + (1 - down) * 0.25, -8, () => {
        k.shape("rgba(0,0,0,.55)", () => c.roundRect(-40, -72, 90, 158, 16));
        const back = c.createLinearGradient(-45, -80, 45, 80);
        back.addColorStop(0, "#4b4550"); back.addColorStop(1, "#141118");
        k.shape(back, () => c.roundRect(-45, -80, 90, 158, 16));
        k.path("#ffffff33", 1.2, () => c.roundRect(-45, -80, 90, 158, 16));
        k.shape("#0c0a10", () => c.roundRect(-35, -70, 30, 34, 8));
        for (const y of [-62, -46]) k.shape("#2c3444", () => c.arc(-26, y, 6, 0, 7));
      });
    }

    /** The envelope of the boss, still sealed. */
    function letter() {
      const up = Math.sin(t * 1.3) * 3;
      k.shape("rgba(0,0,0,.45)", () => c.ellipse(180, TABLE + 122, 86 - up, 14, 0, 0, 7));
      k.add(() => s.glow(180, TABLE + 84, 120, "#ff8a3c", 0.13 + 0.05 * Math.sin(t * 2.2)));
      s.at(180, TABLE + 82 - up, 1.45, -4, () => {
        const paper = c.createLinearGradient(-52, -33, 52, 33);
        paper.addColorStop(0, "#f2e2bc"); paper.addColorStop(1, "#b89a68");
        k.shape(paper, () => c.roundRect(-52, -33, 104, 66, 3));
        k.shape("#d9c08c", () => { c.moveTo(-52, -33); c.lineTo(0, 8); c.lineTo(52, -33); c.closePath(); });
        k.path("rgba(70,45,15,.6)", 1, () => { c.moveTo(-52, -33); c.lineTo(0, 8); c.lineTo(52, -33); });
        k.shape("#9c141d", () => { for (let i = 0; i < 14; i += 1) { const a = (i / 14) * 6.283; const r = 16 + (i % 2) * 2.4; c.lineTo(Math.cos(a) * r, 7 + Math.sin(a) * r); } c.closePath(); });
        k.shape("#2a0306", () => { c.ellipse(0, 11, 9, 2.6, 0, 0, 7); c.moveTo(-5, 10); c.bezierCurveTo(-6, 0, -3, -1, 0, 1); c.bezierCurveTo(3, -1, 6, 0, 5, 10); });
      });
    }
  };
}
