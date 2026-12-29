import { drawSprout } from "../film/stranger";
import { clamp, mix, type Stage } from "../bureauFinal/stage";
import { rnd } from "../siegeFilm/lens";
import { limb, trail, type Rig } from "../strikeFilm/life";
import { GLOVE, type Hands } from "./hands";
import { spline, tubeOf, type Kit, type P } from "./kit";

/*
 * The boss in his last film: a heavy worn coat of brown wool with real seams, a red scarf, a hat
 * that hides everything under it. Nobody sees a face here: under the brim there is only the dark.
 * Rules: no nuts, no shells — till the finale everything points at Tim. The one sprout is on his hat, as in the
 * earlier films (the author asked); when the coat is torn off it is gone with him, and the impostor has thread there.
 */

const WOOL = ["#4a3020", "#2e1c12", "#170d08"] as const;
const RED = ["#c12f35", "#8c1a22", "#470a10"] as const;

export type Seated = {
  t: number;
  /** The boots: 0 on the table … 1 raised over it. */
  lift?: number;
  /** The fingers on the arm of the chair, from the smallest: 0 down … 1 up. */
  taps?: readonly number[];
  /** The collar goes up as he yawns, 0…1. */
  yawn?: number;
  /** Snow on the soles, 0…1. */
  snow?: number;
  breath?: number;
};

export type Standing = {
  t: number;
  /** 0 it stands full … 1 it lies in a heap. */
  fall?: number;
  /** Where the hands are, from the middle of the hem: units; null: the sleeve hangs empty. */
  left?: P | null; right?: P | null;
  curlL?: readonly number[]; curlR?: readonly number[];
  /** Wind and jerks in the skirts, −1…1. */
  wind?: number;
  /** The hat: where it is from its place, and its turn; null: no hat. */
  hat?: { x?: number; y?: number; turn?: number; sway?: number } | null;
  /** The impostor: small boots, two pairs of them. */
  four?: number;
  /** The skirts are blown up over the boots, 0…1. */
  hem?: number;
  /** The scarf is on. */
  scarf?: boolean;
  /** The button that will be torn off is still here. */
  button?: boolean;
  /** What is seen between the collars instead of the dark. */
  inside?: () => void;
  /** Two bodies inside move not quite together, 0…1. */
  two?: number;
  /** How the body in it is bent just now (strikeFilm/life.ts). */
  rig?: Rig;
  boots?: boolean;
  gloves?: boolean;
  /** Something round his sleeves: gets the shoulder and the elbow of each. */
  band?: (arms: readonly { elbow: P; shoulder: P }[]) => void;
};

export function makeBoss(s: Stage, k: Kit, hand: Hands) {
  const cloth = (from: P, to: P) => {
    const g = s.c.createLinearGradient(from[0], from[1], to[0], to[1]);
    g.addColorStop(0, WOOL[0]); g.addColorStop(0.5, WOOL[1]); g.addColorStop(1, WOOL[2]);
    return g;
  };
  const inside = (draw: () => void, body: () => void) => s.clipTo(draw, body);

  /**
   * The mark of the impostor: the hat is too big for a gnome, so it is taken in with coarse white thread.
   * It is where the boss had something else in the ribbon, and it points at no gnome in particular
   * (not a pin: Popowicjusz gives one). sway: the loose end of the thread, −1…1.
   */
  const stitches = (sway: number) => {
    const { c } = s;
    // the felt is pulled together into a crooked pleat, through the ribbon and up
    const seam: readonly P[] = [[8, 3], [10, -6], [9, -16], [13, -27], [12, -37]];
    k.tube("rgba(0,0,0,.6)", seam, [3, 5, 5, 4, 1]);
    k.path("rgba(255,205,150,.28)", 1, () => { c.moveTo(4.6, 2); c.bezierCurveTo(7, -9, 4.6, -18, 9.6, -34); });
    // seven stitches, none like another
    ([[1, 1, 16, -2], [3, -7, 17, -4], [2, -12, 16, -15], [4, -20, 18, -17], [5, -24, 19, -27], [7, -32, 19, -29], [8, -36, 17, -39]] as const).forEach(([x1, y1, x2, y2]) => {
      const line = () => { c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 - 1.4, x2, y2); };
      s.at(0.7, 1.3, 1, 0, () => k.path("rgba(0,0,0,.7)", 2.8, line));
      k.path("#d9ceb6", 2, line); k.path("rgba(255,252,238,.8)", 0.7, line);
      for (const [x, y] of [[x1, y1], [x2, y2]] as const) k.shape("#0a0403", () => c.arc(x, y, 1.1, 0, 7));
    });
    // a knot and an end of the thread that nobody cut
    const end = () => { c.moveTo(16, -2); c.bezierCurveTo(22 + sway * 2, 1, 19 + sway * 5, 9, 23 + sway * 8, 16); c.moveTo(16, -2); c.quadraticCurveTo(20, -7, 24 + sway * 2, -5); };
    k.path("rgba(0,0,0,.6)", 2.4, end); k.path("#e6dcc6", 1.4, end); k.shape("#f0e8d4", () => c.arc(16, -2, 2.1, 0, 7));
  };
  /** The hat: the middle of its brim is 0,0; the brim is 108 wide. mark: the boss's own hat has the sprout of the earlier films; a number: the impostor's, and how the thread sways. */
  const hat = (x: number, y: number, size: number, turn: number, low = 0, mark?: number | "sprout") => {
    const { c } = s;
    s.at(x, y, size, turn, () => {
      const brim = () => { c.moveTo(-57, 3); c.bezierCurveTo(-50, -9, -30, -8, 0, -7); c.bezierCurveTo(30, -8, 48, -12, 55, -5); c.bezierCurveTo(52, 9, 30, 15, 0, 15 + low); c.bezierCurveTo(-28, 15, -50, 13, -57, 3); c.closePath(); };
      const crown = () => { c.moveTo(-31, 0); c.bezierCurveTo(-34, -22, -31, -43, -21, -47); c.bezierCurveTo(-14, -50, -7, -44, 1, -42); c.bezierCurveTo(9, -45, 17, -50, 24, -45); c.bezierCurveTo(33, -38, 33, -18, 31, 0); c.quadraticCurveTo(0, 9, -31, 0); c.closePath(); };
      // the underside is black
      k.shape("#060302", brim);
      const felt = c.createLinearGradient(-40, -50, 40, 10);
      felt.addColorStop(0, "#5a3c28"); felt.addColorStop(0.45, "#332015"); felt.addColorStop(1, "#140b07");
      k.shape(felt, () => { c.moveTo(-57, 3); c.bezierCurveTo(-50, -9, -30, -8, 0, -7); c.bezierCurveTo(30, -8, 48, -12, 55, -5); c.bezierCurveTo(46, 1, 25, 8, 0, 8); c.bezierCurveTo(-26, 8, -48, 6, -57, 3); });
      k.shape(felt, crown);
      k.wool(crown, 7, 0.55);
      inside(crown, () => {
        k.fold([[-3, -50], [2, -36], [0, -22]], 7, 1.5);
        k.fold([[-24, -46], [-15, -36], [-17, -24]], 5, 1.1);
        k.fold([[24, -44], [16, -34], [17, -22]], 5, 1.1);
        k.shape("rgba(255,205,150,.09)", () => c.ellipse(-20, -30, 7, 15, 0.1, 0, 7));
        // the ribbon with its bow
        const silk = c.createLinearGradient(-32, 0, 32, 0);
        silk.addColorStop(0, RED[0]); silk.addColorStop(0.5, RED[1]); silk.addColorStop(1, RED[2]);
        const band = () => { c.moveTo(-34, -13); c.quadraticCurveTo(0, -4, 34, -13); c.lineTo(34, 0); c.quadraticCurveTo(0, 9, -34, 0); c.closePath(); };
        k.shape(silk, band);
        k.path("rgba(0,0,0,.55)", 1, () => { c.moveTo(-34, -13); c.quadraticCurveTo(0, -4, 34, -13); });
        k.path("rgba(255,180,160,.28)", 0.7, () => { c.moveTo(-34, -10.6); c.quadraticCurveTo(0, -1.6, 34, -10.6); });
      });
      k.shape(RED[1], () => { c.moveTo(20, -11); c.lineTo(31, -15); c.lineTo(32, 0); c.lineTo(21, -1); c.closePath(); });
      k.shape(RED[2], () => c.roundRect(18, -11, 5, 11, 1.5));
      // the bound edge of the brim
      k.path("rgba(0,0,0,.65)", 1.6, () => { c.moveTo(-57, 3); c.bezierCurveTo(-48, 6, -26, 8, 0, 8); c.bezierCurveTo(25, 8, 46, 1, 55, -5); });
      k.path("rgba(255,205,150,.3)", 0.7, () => { c.moveTo(-55, 1.8); c.bezierCurveTo(-46, 4.6, -26, 6.4, 0, 6.4); c.bezierCurveTo(25, 6.4, 44, 0, 53, -5.4); });
      if (mark === "sprout") drawSprout(c, 25, -11, 0.9);
      else if (mark !== undefined) stitches(mark);
    });
  };

  /** A tall laced boot in profile, its toe to the left; the ankle is 0,0, the sole at y = 26. */
  const boot = (x: number, y: number, size: number, turn: number, snow = 0) => {
    const { c } = s;
    s.at(x, y, size, turn, () => {
      const upper = () => { c.moveTo(-14, -52); c.quadraticCurveTo(2, -56, 17, -52); c.bezierCurveTo(16, -30, 17, -14, 20, 2); c.quadraticCurveTo(22, 12, 20, 19); c.lineTo(-44, 19); c.bezierCurveTo(-53, 14, -51, 2, -39, -1); c.bezierCurveTo(-24, -4, -17, -13, -15, -24); c.closePath(); };
      const hide = c.createLinearGradient(-30, -50, 20, 24);
      hide.addColorStop(0, "#5b3d2a"); hide.addColorStop(0.4, "#2c1b12"); hide.addColorStop(1, "#0d0705");
      k.path("#050302", 2.4, upper);
      k.shape(hide, upper);
      inside(upper, () => {
        k.shape("rgba(255,214,170,.2)", () => c.ellipse(-36, 5, 10, 4, -0.35, 0, 7));
        k.shape("rgba(255,214,170,.1)", () => c.ellipse(11, -30, 3, 17, 0, 0, 7));
        for (const [a, b] of [[-12, -20], [-8, -8], [-20, -1]]) k.fold([[a - 6, b - 4], [a + 5, b + 1], [a + 18, b - 4]], 3, 1.4);
        k.seam([[-32, -2], [-29, 9], [-31, 19]]); k.seam([[8, -54], [5, -20], [9, 18]]);
      });
      // laces on hooks
      for (let i = 0; i < 6; i += 1) {
        const ly = -46 + i * 7.6; const lx = -13 - Math.max(0, i - 3) * 2.6;
        k.path("#0a0604", 2.4, () => { c.moveTo(lx - 1, ly); c.lineTo(lx + 9, ly + 5); });
        k.path("#8f7351", 1.3, () => { c.moveTo(lx - 1, ly - 0.6); c.lineTo(lx + 9, ly + 4.4); });
        k.shape("#c9a467", () => c.arc(lx + 9, ly + 4.4, 1.2, 0, 7));
      }
      k.path("#8f7351", 1.2, () => { c.moveTo(-13, -46); c.quadraticCurveTo(-24, -44, -21, -35); c.moveTo(-13, -46); c.quadraticCurveTo(-19, -52, -25, -46); });
      // the welt, the sole and the heel with its iron
      k.shape("#a57a4c", () => c.roundRect(-51, 17, 73, 3.4, 1.5));
      k.shape("#120a07", () => { c.moveTo(-51, 20); c.lineTo(22, 20); c.lineTo(22, 30); c.lineTo(3, 30); c.lineTo(1, 25); c.lineTo(-46, 26); c.quadraticCurveTo(-52, 25, -51, 20); });
      for (let i = 0; i < 9; i += 1) k.shape("#2e1f16", () => c.rect(-46 + i * 5.2, 24, 2.6, 3));
      k.path("#8b8f99", 1.2, () => { c.moveTo(4, 30); c.lineTo(21, 30); });
      if (snow > 0) k.faded(snow, () => { for (const [color, d] of [["#9fb2cf", 1.6], ["#e6eef9", 0]] as const) k.shape(color, () => { c.moveTo(-50, 21 + d); for (let i = 0; i <= 30; i += 1) c.lineTo(-50 + i * 2.4, 24.5 + d + rnd(i) * 4.2 + Math.sin(i * 0.9) * 1.6); c.lineTo(22, 21 + d); }); for (let i = 0; i < 8; i += 1) k.shape("#e6eef9", () => c.arc(-40 + rnd(i) * 52, 12 + rnd(i + 5) * 8, 0.6 + rnd(i + 2) * 1.3, 0, 7)); });
    });
  };

  /** The scarf round the neck: a soft roll with ribs. */
  const roll = (points: readonly P[], w: number, seed = 0) => {
    const { c } = s;
    k.tube("#260508", points, [w * 0.7, w * 1.12, w * 1.12, w * 0.7]);
    const [a, b] = [points[0], points[points.length - 1]];
    const g = c.createLinearGradient(a[0], a[1] - w, b[0], b[1] + w);
    g.addColorStop(0, RED[0]); g.addColorStop(0.55, RED[1]); g.addColorStop(1, RED[2]);
    k.tube(g, points, [w * 0.6, w, w, w * 0.6]);
    const line = spline(points, 9);
    for (let i = 2; i < line.length - 1; i += 1) {
      const [x, y] = line[i];
      k.path("rgba(30,0,4,.34)", 1, () => { c.moveTo(x - 2.4, y - w * 0.42); c.quadraticCurveTo(x + 2.6 + rnd(i + seed), y, x - 1.4, y + w * 0.42); });
      k.path("rgba(255,150,130,.13)", 0.7, () => { c.moveTo(x - 0.8, y - w * 0.42); c.quadraticCurveTo(x + 4.2, y, x + 0.2, y + w * 0.42); });
    }
  };
  /** The end of the scarf with its fringe. */
  const tail = (points: readonly P[], w: number) => {
    const { c } = s;
    const g = c.createLinearGradient(points[0][0] - w, 0, points[0][0] + w, 0);
    g.addColorStop(0, RED[0]); g.addColorStop(0.5, RED[1]); g.addColorStop(1, RED[2]);
    k.tube("#260508", points, [w * 0.9, w * 1.12, w * 1.16]); k.tube(g, points, [w * 0.8, w, w * 1.04]);
    const line = spline(points, 9);
    for (let i = 1; i < line.length; i += 1) k.path("rgba(30,0,4,.3)", 0.9, () => { const [x, y] = line[i]; c.moveTo(x - w * 0.46, y - 1); c.quadraticCurveTo(x, y + 2, x + w * 0.46, y - 1); });
    const [ex, ey] = points[points.length - 1];
    for (let i = -3; i <= 3; i += 1) k.path(i % 2 ? RED[1] : RED[0], 1.3, () => { c.moveTo(ex + (i * w) / 7, ey - 1); c.quadraticCurveTo(ex + (i * w) / 6 + 1, ey + 5, ex + (i * w) / 6, ey + 10); });
  };

  /** The big chair of the boss from the side, its feet on y = 0. */
  const chairBack = () => {
    const { c } = s;
    const wood = c.createLinearGradient(60, -300, 210, 0);
    wood.addColorStop(0, "#7a4a28"); wood.addColorStop(0.4, "#43240f"); wood.addColorStop(1, "#1a0c05");
    k.tube("#0b0502", [[186, 2], [172, -70], [184, -180], [208, -306]], [19, 18, 17, 14]);
    k.tube(wood, [[186, 0], [172, -70], [184, -180], [208, -304]], [15, 14, 13, 10]);
    // a carved top: a fir cone, a crown would be too much
    k.shape("#0b0502", () => c.ellipse(210, -318, 12, 17, 0.2, 0, 7));
    k.shape(wood, () => c.ellipse(210, -318, 10, 15, 0.2, 0, 7));
    for (let i = 0; i < 4; i += 1) k.path("rgba(0,0,0,.5)", 1.2, () => { c.moveTo(201 + i, -326 + i * 6); c.quadraticCurveTo(210, -319 + i * 6, 219 - i, -326 + i * 6); });
    // the padded back, buttoned
    k.tube("#0c0303", [[168, -86], [172, -170], [192, -276], [195, -292]], [24, 34, 28, 6]);
    const pad = c.createLinearGradient(150, 0, 200, 0);
    pad.addColorStop(0, "#7d2a24"); pad.addColorStop(0.5, "#47130f"); pad.addColorStop(1, "#1b0504");
    k.tube(pad, [[167, -88], [171, -170], [191, -275], [194, -288]], [20, 30, 24, 4]);
    for (let i = 0; i < 6; i += 1) { const y = -110 - i * 31; const x = 163 + i * 3.4 + i * i * 0.35; k.fold([[x - 14, y + 12], [x - 2, y], [x + 12, y + 8]], 3, 1.5); k.shape("#c49a55", () => c.arc(x - 1, y, 1.8, 0, 7)); }
  };
  const chairFront = () => {
    const { c } = s;
    const wood = c.createLinearGradient(60, -160, 190, 0);
    wood.addColorStop(0, "#8a562f"); wood.addColorStop(0.45, "#4b2812"); wood.addColorStop(1, "#1a0c05");
    // the post and the scrolled arm
    k.tube("#0b0502", [[86, -140], [90, -112], [82, -78]], [12, 9, 14]); k.tube(wood, [[86, -140], [90, -112], [82, -78]], [9, 6, 11]);
    k.tube("#0b0502", [[186, -156], [130, -146], [78, -148]], [15, 15, 17]);
    k.tube(wood, [[186, -156], [130, -146], [78, -148]], [11, 11, 13]);
    k.shape("#0b0502", () => c.arc(76, -145, 11, 0, 7)); k.shape(wood, () => c.arc(76, -145, 9, 0, 7));
    k.path("rgba(0,0,0,.6)", 1.6, () => { for (let i = 0; i < 26; i += 1) { const a = i * 0.45; c.lineTo(76 + Math.cos(a) * (8 - i * 0.29), -145 + Math.sin(a) * (8 - i * 0.29)); } });
    k.path("rgba(255,206,150,.4)", 0.9, () => { c.moveTo(178, -160); c.quadraticCurveTo(130, -152, 80, -154); });
  };
  const seat = () => {
    const { c } = s;
    const wood = c.createLinearGradient(60, -90, 190, 0);
    wood.addColorStop(0, "#7a4a28"); wood.addColorStop(0.5, "#3e210f"); wood.addColorStop(1, "#160a04");
    for (const [x, d] of [[84, -5], [100, 0]] as const) { k.tube("#0b0502", [[x, -72], [x + d - 3, -40], [x + d + 2, 0]], [17, 11, 14]); k.tube(wood, [[x, -72], [x + d - 3, -40], [x + d + 2, -1]], [13, 7, 10]); }
    k.shape("#0b0502", () => c.roundRect(70, -84, 114, 20, 5)); k.shape(wood, () => c.roundRect(72, -82, 110, 16, 4));
    for (let i = 0; i < 9; i += 1) k.shape("#c49a55", () => c.arc(78 + i * 12, -79, 1.3, 0, 7));
    k.shape("#47130f", () => c.roundRect(70, -98, 104, 17, 8)); k.shape("rgba(255,160,130,.12)", () => c.roundRect(74, -97, 90, 4, 2));
  };

  /**
   * He sprawls in the chair, turned to the left, his boots on a table whose top is y = −112.
   * The floor is y = 0; from the boots to the back about 290 wide, 320 tall.
   */
  const seated = ({ t, lift = 0, taps = [0, 0, 0, 0], yawn = 0, snow = 0, breath = 1 }: Seated) => {
    const { c } = s;
    const b = Math.sin(t * 1.55) * breath;
    const up = b * 1.8;
    chairBack();
    seat();
    // the far skirt hangs behind the legs
    const far = () => { c.moveTo(132, -112); c.bezierCurveTo(90, -120, 56, -122, 38, -110); c.bezierCurveTo(32, -80, 42, -46, 34, -20); c.quadraticCurveTo(66, -10, 96, -18); c.bezierCurveTo(110, -50, 120, -80, 132, -112); c.closePath(); };
    k.shape("#120a06", far);
    k.wool(far, 13, 0.4);
    // the legs: heavy trousers, one over the other
    const kick = lift * 44;
    const leg = (dy: number, color: readonly [string, string]) => {
      const pts: P[] = [[134, -104], [82, -138 + dy - kick * 0.3], [26, -156 + dy - kick * 0.7], [-18, -140 + dy - kick], [-60, -127 + dy - kick * 1.25]];
      const g = c.createLinearGradient(0, -176, 0, -110);
      g.addColorStop(0, color[0]); g.addColorStop(1, color[1]);
      k.tube("#050303", pts, [43, 39, 32, 26, 23]); k.tube(g, pts, [40, 36, 29, 23, 20]);
      k.fold([[34, -172 + dy - kick * 0.7], [22, -158 + dy - kick * 0.7], [26, -143 + dy - kick * 0.7]], 5, 1.5);
      k.fold([[48, -166 + dy - kick * 0.6], [36, -154 + dy - kick * 0.6], [40, -142 + dy - kick * 0.6]], 4, 1.2);
      k.fold([[-34, -146 + dy - kick * 1.1], [-26, -134 + dy - kick * 1.1], [-32, -124 + dy - kick * 1.1]], 4, 1.3);
    };
    const twitch = Math.sin(t * 2.1) > 0.86 ? Math.sin(t * 19) * 2.2 : 0;
    leg(3, ["#1d1a1c", "#0a0809"]);
    boot(-70, -131 - kick * 1.25, 0.94, 84 - lift * 8, snow);
    leg(-9, ["#38333a", "#121013"]);
    boot(-58, -143 - kick * 1.3, 1, 79 + twitch - lift * 10, snow);

    // the body lies back in the chair
    const body = () => { c.moveTo(168, -94); c.bezierCurveTo(182, -130, 190, -186, 178, -217 - up); c.bezierCurveTo(170, -232 - up, 150, -236 - up, 132, -228 - up); c.bezierCurveTo(116, -214 - up, 104, -186 - up, 97 - b * 1.6, -160); c.bezierCurveTo(92, -138, 88, -118, 92, -96); c.closePath(); };
    k.path("#080403", 2.6, body);
    k.shape(cloth([92, -200], [186, -130]), body);
    k.wool(body);
    inside(body, () => {
      k.fold([[174, -206], [160, -176], [164, -138]], 9, 1.2);
      k.fold([[102, -150], [122, -142], [146, -148]], 6, 1.2); k.fold([[96, -128], [118, -122], [148, -130]], 7, 1.3); k.fold([[128, -190], [134, -170], [128, -152]], 5, 0.9);
    });
    // the front edge of the coat, a double row of buttons
    const edge: P[] = [[126, -222 - up], [110, -194 - up], [101, -162], [97, -128], [98, -100]];
    k.seam(edge, "rgba(226,180,128,.6)", 3.4);
    // the lapel
    const lapel = () => { c.moveTo(133, -230 - up); c.quadraticCurveTo(116, -208 - up, 108, -186 - up); c.lineTo(125, -192 - up); c.lineTo(122, -199 - up); c.lineTo(139, -204 - up); c.quadraticCurveTo(143, -220 - up, 145, -230 - up); c.closePath(); };
    k.shape("rgba(0,0,0,.5)", () => { s.c.save(); s.c.translate(2.4, 3); lapel(); s.c.restore(); });
    k.shape(cloth([112, -230], [146, -188]), lapel); k.wool(lapel, 11, 0.9);
    k.path("rgba(255,204,150,.26)", 0.8, lapel);
    // the belt with a brass buckle
    k.tube("#080403", [[90, -124], [130, -121], [180, -132]], [13, 13, 12]); k.tube("#4c2f1d", [[91, -124], [130, -121], [179, -132]], [10, 10, 9]);
    k.seam([[92, -127], [130, -124], [178, -135]], "rgba(226,180,128,.5)", 0);
    k.path("#e0ad5c", 2, () => c.roundRect(99, -130, 14, 14, 2)); k.path("#e0ad5c", 1.5, () => { c.moveTo(106, -123); c.lineTo(114, -122); });
    for (const [x, y] of [[118, -182 - up], [112, -160], [141, -184 - up]] as const) k.button(x, y, 4.6, x);
    // one button hangs by a thread
    const swing = Math.sin(t * 2.6) * 0.45 + b * 0.1;
    k.path("#b08d62", 0.8, () => { c.moveTo(136, -163); c.quadraticCurveTo(136.5 + swing * 2, -158, 136 + Math.sin(swing) * 11, -163 + Math.cos(swing) * 11); });
    k.button(136 + Math.sin(swing) * 14.5, -163 + Math.cos(swing) * 14.5, 4.6, swing * 60);

    // the near skirt is thrown over the thigh and falls to the floor
    const sway = Math.sin(t * 0.9) * 1.6;
    const skirt = () => { c.moveTo(160, -118); c.bezierCurveTo(118, -132, 84, -156, 52, -170); c.bezierCurveTo(34, -170, 26, -150, 32, -128); c.bezierCurveTo(42, -96, 38 + sway, -58, 30 + sway, -26); c.quadraticCurveTo(44 + sway, -15, 60 + sway, -22); c.quadraticCurveTo(78 + sway, -8, 100 + sway, -14); c.quadraticCurveTo(122, -4, 146, -14); c.bezierCurveTo(160, -50, 166, -90, 160, -118); c.closePath(); };
    k.path("#080403", 2.6, skirt);
    k.shape(cloth([30, -150], [160, -40]), skirt);
    k.wool(skirt);
    inside(skirt, () => {
      k.fold([[52, -166], [66, -110], [58 + sway, -18]], 12, 1.35); k.fold([[84, -150], [92, -90], [80 + sway, -10]], 13, 1.3); k.fold([[116, -132], [120, -70], [112, -6]], 12, 1.3); k.fold([[144, -118], [146, -70], [140, -8]], 9, 1.1); k.fold([[36, -146], [44, -90], [40 + sway, -22]], 7, 1);
      k.fold([[150, -110], [110, -124], [70, -146]], 6, 0.9);
      // the turned hem
      k.seam([[24 + sway, -33], [60 + sway, -29], [100 + sway, -21], [150, -21]]);
    });
    chairFront();

    // the near arm: a heavy sleeve with a patch on the elbow, the glove on the arm of the chair
    const arm: P[] = [[163, -212 - up], [166, -184], [146, -162], [112, -159], [96, -159]];
    k.tube("#080403", arm, [40, 40, 37, 31, 31]);
    const sg = c.createLinearGradient(120, -210, 170, -146);
    sg.addColorStop(0, "#573926"); sg.addColorStop(0.5, WOOL[1]); sg.addColorStop(1, WOOL[2]);
    const sleeve = () => k.trace(tubeOf(arm, [37, 37, 34, 28, 28]));
    k.shape(sg, sleeve); k.wool(sleeve);
    inside(sleeve, () => {
      k.fold([[142, -186], [156, -176], [172, -180]], 6, 1.5); k.fold([[138, -178], [150, -166], [160, -150]], 6, 1.4); k.fold([[124, -176], [128, -160], [122, -144]], 5, 1.2); k.fold([[148, -206], [158, -196], [178, -200]], 5, 1); k.fold([[108, -174], [112, -160], [108, -146]], 4, 1);
      // the patch, sewn on by hand
      s.at(160, -168, 1, 24, () => {
        const patch = () => c.ellipse(0, 0, 16, 12, 0, 0, 7);
        k.shape("rgba(0,0,0,.5)", () => c.ellipse(1, 1.6, 17, 13, 0, 0, 7)); k.shape("#7a5232", patch); k.wool(patch, 9, 0.8);
        c.save(); c.setLineDash([2.4, 2]); k.path("#dcb27c", 0.9, () => c.ellipse(0, 0, 13.6, 9.8, 0, 0, 7)); c.restore();
      });
    });
    // the cuff with a strap
    k.tube("#080403", [[113, -159], [96, -159]], [35, 35]); k.tube("#3f2819", [[112, -159], [97, -159]], [32, 32]); k.wool(() => c.rect(96, -175, 17, 32), 10, 0.8);
    k.seam([[109, -174], [109, -159], [109, -144]]); k.button(103, -166, 3.4); k.button(103, -156, 3.4);
    const tap = (i: number) => 0.56 - 0.56 * taps[i];
    hand(97, -157, 0.46, -94, GLOVE, { curl: [tap(3), tap(2), tap(1), tap(0)], thumb: 0.5, mirror: true });
    // the shoulder strap
    k.seam([[150, -230 - up], [148, -212 - up], [156, -196 - up]]);
    k.tube("#1a0f09", [[146, -231 - up], [174, -222 - up]], [9, 8]); k.tube("#543722", [[147, -231.6 - up], [173, -223 - up]], [7, 6]); k.button(150, -230 - up, 2.6);

    /* the head: nothing but the dark between the hat and the scarf */
    const h = -yawn * 7;
    k.shape("#030202", () => c.ellipse(132, -246 - up + h, 24, 24, 0.1, 0, 7));
    roll([[116, -231 - up], [128, -223 - up], [146, -223 - up], [160, -231 - up]], 17);
    roll([[114, -239 - up + h * 0.4], [126, -232 - up + h * 0.4], [146, -233 - up + h * 0.4], [162, -243 - up + h * 0.4]], 15, 9);
    tail([[128, -224 - up], [123, -204 - up], [126 + Math.sin(t * 1.3) * 1.2, -182 - up]], 14);
    const rise = yawn * 15;
    const collar = () => { c.moveTo(179, -219 - up); c.bezierCurveTo(182, -234 - up, 179, -248 - up - rise, 172, -255 - up - rise); c.bezierCurveTo(158, -246 - up - rise, 142, -239 - up - rise, 121, -243 - up - rise * 1.1); c.lineTo(133, -224 - up); c.quadraticCurveTo(156, -210 - up, 179, -219 - up); c.closePath(); };
    k.path("#080403", 2.4, collar);
    k.shape(cloth([118, -262], [180, -222]), collar); k.wool(collar, 11);
    inside(collar, () => { k.fold([[168, -254 - rise], [160, -236], [164, -214]], 5, 1.1); k.fold([[144, -242 - rise], [146, -232], [152, -218]], 4, 1); });
    k.seam([[171, -249 - up - rise], [150, -239 - up - rise], [127, -238 - up - rise]], "rgba(232,188,136,.65)", 0);
    hat(134, -264 - up + h * 0.7, 1, -7 + yawn * 6, 5, "sprout");
  };

  /**
   * The coat from the front, 300 tall, the floor is y = 0. Every point goes through `q`, so the same
   * coat can stand, hang on somebody too small, fall in a heap and rise from it.
   */
  const standing = (o: Standing) => {
    const { c } = s;
    const { t, fall = 0, wind = 0, two = 0, four = 0, rig } = o;
    const breath = Math.sin(t * 1.6) * (1 - fall);
    const q = (x: number, y: number): P => {
      const up = clamp(-y / 240);
      const wave = Math.sin(y * 0.09 + x * 0.03 + 1) * 9 * fall;
      const shake = two * (Math.sin(t * 2.3) * 3.4 * up + (up > 0.45 ? Math.sin(t * 3.7) * 2.6 : 0));
      const low = 1 - up;
      // the one below shifts his weight, and the one above answers later
      const bend = rig ? mix(rig.hips * (1 - low * low), rig.top[0], up * up) : 0; const tip = rig ? (x * Math.sin((rig.roll * Math.PI) / 180) + rig.top[1]) * up * up : 0;
      return [
        bend + (rig ? rig.drag[0] * 0.5 * low * low : 0) + x * (1 + fall * (0.16 + 0.5 * low)) + wave + shake + wind * low * low * (x > 0 ? 34 : 24) + breath * Math.sign(x) * 0.7,
        (y - (o.hem ?? 0) * 26 * low * low) * (1 - fall * 0.76) + Math.sin(x * 0.07 + 2) * 5 * fall * up + (y < -150 ? -breath * 1.4 : 0) - Math.abs(wind) * low * low * 9 + tip,
      ];
    };
    const line = (...pts: P[]) => spline(pts.map(([x, y]) => q(x, y)), 8);
    const closed = (...pts: P[]) => () => k.trace(spline(pts.map(([x, y]) => q(x, y)), 8));
    const crease = (pts: P[], w: number, p = 1, side = 1) => k.fold(pts.map(([x, y]) => q(x, y)), w * (1 + fall * 0.3), p, undefined, side);

    // the boots under it
    if (o.boots !== false && fall < 0.6) {
      if (four > 0) {
        // two stand, and two more hang between them: that is all we are told
        for (const side of [-1, 1]) s.at(0, 0, 1, 0, () => boot(-8, -33 - 4 * Math.sin(t * 5 + side), 0.5, -10, 0), -side);
        for (const side of [-1, 1]) s.at(0, 0, 1, 0, () => boot(-36, -15, 0.56, 0), -side);
      } else for (const side of [-1, 1]) s.at(0, 0, 1, 0, () => boot(-20, -24, 0.86, 0), -side * 0.78);
    }
    const sleeve = (side: 1 | -1, target: P | null | undefined, curl: readonly number[] | undefined) => {
      const shoulder = q(side * 47, -212 - (rig ? rig.lifts[side < 0 ? 0 : 1] : 0));
      const hangs = target === null || target === undefined;
      let to: P = hangs ? q(side * (70 + fall * 26), -104 + fall * 6) : target;
      const far = Math.hypot(to[0] - shoulder[0], to[1] - shoulder[1]);
      if (far > 126) to = [shoulder[0] + ((to[0] - shoulder[0]) * 126) / far, shoulder[1] + ((to[1] - shoulder[1]) * 126) / far];
      const reach = Math.min(far, 126);
      const bend = Math.sqrt(Math.max(0, 62 ** 2 - (reach / 2) ** 2)) * 0.9;
      const nx = -(to[1] - shoulder[1]) / (reach || 1);
      const ny = (to[0] - shoulder[0]) / (reach || 1);
      const out = Math.sign(nx * side || 1);
      let elbow: P = [(shoulder[0] + to[0]) / 2 + nx * bend * out, (shoulder[1] + to[1]) / 2 + ny * bend * out];
      let late = 0;
      if (rig && !hangs) { const n = side < 0 ? 0 : 1; const now = limb(shoulder, to, 64, rig.poles[n]); elbow = now.elbow; to = now.end; late = trail(rig.flow[n], elbow, to) * 0.8; }
      const wrist: P = [mix(elbow[0], to[0], 0.86), mix(elbow[1], to[1], 0.86)];
      const top = q(side * 40, -231);
      const pts = [top, shoulder, elbow, wrist];
      const flat = hangs ? 0.82 : 1;
      const turn = (Math.atan2(to[0] - elbow[0], -(to[1] - elbow[1])) * 180) / Math.PI;
      if (!hangs || o.gloves) hand(wrist[0] + Math.sin((turn * Math.PI) / 180) * 5, wrist[1] - Math.cos((turn * Math.PI) / 180) * 5, 0.46, turn + late, GLOVE, { curl: curl ?? [0.35, 0.3, 0.3, 0.3], mirror: side > 0 });
      k.tube("#080403", pts, [16, 45, 38 * flat, 35 * flat]);
      const g = c.createLinearGradient(shoulder[0] - 20, shoulder[1], shoulder[0] + 24, shoulder[1] + 20);
      g.addColorStop(0, "#573926"); g.addColorStop(0.5, WOOL[1]); g.addColorStop(1, WOOL[2]);
      const shape = () => k.trace(tubeOf(pts, [13, 42, 35 * flat, 32 * flat]));
      k.shape(g, shape); k.wool(shape);
      inside(shape, () => {
        const [ex, ey] = elbow;
        k.fold([[ex - 18, ey - 9], [ex, ey - 2], [ex + 18, ey - 9]], 5, 1.4); k.fold([[ex - 18, ey + 5], [ex + 2, ey + 1], [ex + 18, ey + 8]], 4, 1.1);
        k.fold([[shoulder[0] - 6, shoulder[1] - 6], [mix(shoulder[0], ex, 0.5) - 5, mix(shoulder[1], ey, 0.5)], [ex - 6, ey]], 6, 1);
      });
      // the cuff
      const cuff: P[] = [[mix(elbow[0], wrist[0], 0.76), mix(elbow[1], wrist[1], 0.76)], wrist];
      k.tube("#080403", cuff, [38 * flat, 38 * flat]); k.tube("#422a1a", cuff, [35 * flat, 35 * flat]);
      k.button(mix(cuff[0][0], wrist[0], 0.5) + side * 8, mix(cuff[0][1], wrist[1], 0.5), 3);
      return { elbow, shoulder };
    };
    // the lining at the back of the neck, and the dark
    k.shape("#0b0504", closed([-26, -232], [-22, -262], [0, -268], [22, -262], [26, -232], [0, -222]));
    if (fall < 0.45 && o.hat !== null && !o.inside) k.shape("#020101", () => { const [x, y] = q(0, -250); c.ellipse(x, y, 25, 27 * (1 - fall), 0, 0, 7); });
    o.inside?.();

    const coat = closed([0, -236], [-30, -234], [-52, -222], [-56, -196], [-46, -156], [-50, -110], [-72, -38], [-66, -26], [-34, -20], [0, -24], [36, -19], [68, -27], [73, -39], [50, -110], [46, -156], [56, -196], [52, -222], [30, -234]);
    k.path("#080403", 3, coat);
    const g = c.createLinearGradient(-70, 0, 74, 0);
    g.addColorStop(0, WOOL[2]); g.addColorStop(0.22, "#4b3121"); g.addColorStop(0.5, WOOL[1]); g.addColorStop(0.8, "#382316"); g.addColorStop(1, WOOL[2]);
    k.shape(g, coat); k.wool(coat);
    inside(coat, () => {
      crease([[-36, -146], [-46, -90], [-56, -22]], 13, 1.3); crease([[-14, -146], [-18, -90], [-26, -20]], 12, 1.1); crease([[26, -146], [34, -88], [42, -18]], 13, 1.3, -1); crease([[42, -140], [56, -84], [64, -26]], 9, 1.1, -1); crease([[8, -120], [12, -70], [14, -20]], 8, 0.8);
      crease([[-40, -166], [-18, -160], [2, -164]], 6, 1.1); crease([[40, -168], [22, -161], [6, -165]], 6, 1.1); crease([[-50, -206], [-34, -190], [-28, -168]], 6, 0.9); crease([[50, -206], [36, -190], [30, -168]], 6, 0.9, -1);
      if (fall > 0.1) for (let i = 0; i < 7; i += 1) crease([[-60 + i * 18, -210 + rnd(i) * 40], [-50 + i * 17, -150], [-62 + i * 20, -60 - rnd(i + 3) * 40]], 14, fall * 1.6, i % 2 ? 1 : -1);
      const shade = c.createLinearGradient(0, q(0, -140)[1], 0, 0);
      shade.addColorStop(0, "rgba(0,0,0,0)"); shade.addColorStop(1, "rgba(4,2,1,.5)");
      k.shape(shade, coat);
    });
    k.seam(line([10, -196], [12, -150], [10, -90], [14, -22]), "rgba(226,180,128,.55)", -3);
    k.seam(line([-68, -34], [-34, -28], [0, -31], [36, -27], [69, -35]), "rgba(226,180,128,.4)", 0);
    // the pockets
    for (const side of [-1, 1]) { const flap = closed([side * 22, -116], [side * 44, -119], [side * 46, -106], [side * 23, -103]); k.shape("rgba(0,0,0,.45)", closed([side * 22, -113], [side * 45, -116], [side * 47, -102], [side * 23, -99])); k.shape("#402819", flap); k.wool(flap, 10, 0.8); k.seam(line([side * 24, -106], [side * 44, -109]), undefined, 0); }
    // the belt
    if (fall < 0.8) {
      k.tube("#080403", [q(-47, -153), q(0, -147), q(47, -153)], [14, 14, 14]); k.tube("#4c2f1d", [q(-47, -153), q(0, -147), q(47, -153)], [11, 11, 11]);
      const [bx, by] = q(2, -147);
      k.path("#e0ad5c", 2.2, () => c.roundRect(bx - 9, by - 8, 18, 16, 2)); k.path("#e0ad5c", 1.6, () => { c.moveTo(bx, by); c.lineTo(bx + 11, by + 1); });
      k.tube("#3a2316", [q(12, -146), q(20, -128 - wind * 6), q(16 + wind * 16, -108)], [8, 9, 8]);
    }
    const buttons: P[] = [[-14, -196], [22, -196], [-15, -174], [23, -174], [-13, -128], [21, -128]];
    buttons.forEach(([x, y], i) => { const [bx, by] = q(x, y); if (i !== 3 || o.button) k.button(bx, by, 4.7, i * 40); else k.path("#b08d62", 0.8, () => { c.moveTo(bx - 1, by); c.quadraticCurveTo(bx + 3, by + 3, bx + 1, by + 8); c.moveTo(bx, by); c.lineTo(bx + 4, by + 5); }); });
    const arms = [sleeve(-1, o.left, o.curlL), sleeve(1, o.right, o.curlR)] as const;
    o.band?.(arms);
    // lapels
    for (const side of [-1, 1]) {
      const lapel = closed([side * 12, -236], [side * 6, -212], [side * 4, -194], [side * 26, -206], [side * 23, -213], [side * 38, -219], [side * 32, -236]);
      k.shape("rgba(0,0,0,.42)", closed([side * 12, -233], [side * 7, -209], [side * 5, -190], [side * 28, -203], [side * 25, -210], [side * 40, -216], [side * 32, -233]));
      k.shape(cloth(q(-30, -236), q(34, -200)), lapel); k.wool(lapel, 11, 0.9); k.path("rgba(255,204,150,.2)", 0.8, lapel);
    }
    if (o.scarf !== false) {
      tail([q(-10, -230), q(-15, -204), q(-13 + wind * 26, -170)], 15);
      roll([q(-27, -240), q(-10, -229), q(10, -229), q(27, -240)], 18);
      if (fall < 0.6) roll([q(-25, -249), q(-8, -240), q(8, -240), q(25, -249)], 13, 5);
    }
    // the collar stands up to the hat
    for (const side of [-1, 1]) {
      const collar = closed([side * 10, -222], [side * 24, -240], [side * 27, -272], [side * 38, -262], [side * 45, -238], [side * 40, -222], [side * 24, -216]);
      k.path("#080403", 2.2, collar); k.shape(cloth(q(-44, -270), q(46, -220)), collar); k.wool(collar, 11);
      k.seam(line([side * 27, -266], [side * 37, -255], [side * 41, -238]), "rgba(232,188,136,.6)", 0);
    }
    if (o.hat) { const [hx, hy] = q(0, -270); hat(hx + (o.hat.x ?? 0) + (rig?.head[0] ?? 0), hy + (o.hat.y ?? 0) + (rig?.head[1] ?? 0) * 0.5, 1, (o.hat.turn ?? 0) + (rig?.turn ?? 0) + two * Math.sin(t * 2.3) * 2, 7, four ? (o.hat.sway ?? 0) + Math.sin(t * 1.9) * 0.35 + wind * 0.6 : "sprout"); }
    return q;
  };

  return { seated, standing, hat, boot, roll, tail };
}

export type Boss = ReturnType<typeof makeBoss>;
