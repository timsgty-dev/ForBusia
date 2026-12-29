import { clamp, ease, mix, part, spring } from "./bureauFinal/stage";
import { makeSet } from "./riotFilm/set";
import { rnd } from "./siegeFilm/lens";

/*
 * The end of the chapter: the hall of the headquarters late at night. She hangs the coat of the films on the stand herself,
 * then the hat, then gives it back the button Papa laid on the table when it all began. Only then Орешек speaks.
 * The coat is empty now: nobody to hide in it.
 */

export type Point = { x: number; y: number };
export type Thing = "coat" | "hat" | "button";

export type EndView = {
  /** 0 the coat, 1 the hat, 2 the button, 3–7 his five lines, 8 the feast. */
  step: number;
  /** Seconds since this step began. */
  since: number;
  /** Where her finger holds the thing of this step, or where it was let go. */
  from: Point | null;
  holding: boolean;
  /** Two candles if she lit the second one for Papa. */
  ally: boolean;
};

const FEAST = 8;

export const things: readonly Thing[] = ["coat", "hat", "button"];

const SIZE = 0.98;
const HEAP = 0.72;
/** Where each thing waits and where it belongs: the point her finger holds. */
export const places: Record<Thing, { wait: Point; home: Point }> = {
  coat: { wait: { x: 84, y: 420 }, home: { x: 180, y: 190 } },
  hat: { wait: { x: 290, y: 372 }, home: { x: 180, y: 158 } },
  button: { wait: { x: 268, y: 396 }, home: { x: 202.5, y: 276.5 } },
};

/** How long a thing flies to its place. */
const FLY = 0.9;

export function makeEndScene() {
  const { s, k, room, boss } = makeSet();

  return function draw(c: CanvasRenderingContext2D, t: number, width: number, height: number, v: EndView) {
    s.frame(c, width, height, () => {
      const talk = v.step >= 3;
      // the feast: the lamp opens up again, the garland lights, rockets over the Market
      const feast = v.step >= FEAST ? v.since : 0;
      const warm = ease(part(feast, 0, 1.4));
      const dim = talk ? ease(part(v.step > 3 ? 9 : v.since, 0, 1.6)) * (1 - warm) : 0;
      const flick = k.flicker(t);

      wall();
      window_();
      if (feast > 0) rockets(feast);
      lampCord();
      // the warm circle of the lamp narrows when he begins to speak
      k.pool(180, 250, mix(430, 300, dim) * (0.97 + flick * 0.03), mix(0.82, 0.93, dim));
      k.add(() => s.glow(180, 96, 150, "#ffb259", 0.3 * flick));
      k.add(() => s.glow(180, 270, 210, "#ff9a3c", 0.1 * (1 - dim * 0.5)));

      floor();
      // the shadow of the stand with what hangs on it: the more she hangs, the more of a man it looks
      k.faded(0.3, () => {
        k.tube("#050201", [[216, 462], [208, 380], [214, 160]], [7, 7, 6]);
        if (v.step > 0) s.at(214, 447, SIZE * 1.05, 0, () => k.shape("#050201", () => { c.moveTo(-52, -222); c.bezierCurveTo(-60, -160, -52, -90, -70, -30); c.lineTo(70, -30); c.bezierCurveTo(52, -90, 60, -160, 52, -222); c.quadraticCurveTo(0, -250, -52, -222); }));
        if (v.step > 1) { k.shape("#050201", () => c.ellipse(214, 158, 56, 9, 0, 0, 7)); k.shape("#050201", () => { c.moveTo(186, 158); c.bezierCurveTo(182, 118, 196, 108, 214, 122); c.bezierCurveTo(232, 108, 246, 118, 242, 158); c.closePath(); }); }
      });

      stand();
      table(v.ally, t);

      // where the thing of this step belongs
      const thing = things[v.step];
      if (thing) {
        const { home } = places[thing];
        const beat = 0.5 + 0.5 * Math.sin(t * 3.2);
        k.add(() => s.glow(home.x, home.y, (v.holding ? 52 : 36) + beat * 8, "#ffd27a", v.holding ? 0.45 : 0.16 + beat * 0.18));
      }

      coat(t, v);
      hat(t, v);
      button(t, v);

      if (v.step >= 4) {
        const age = v.step === 4 ? v.since : 9;
        envelope(t, ease(part(age, 0.1, 1.3)), age);
      }
      if (v.step >= 5) {
        const age = v.step === 5 ? v.since : 9;
        photo(ease(part(age, 0, 0.7)));
        thread(ease(part(age, 0.7, 2.6)), t);
      }

      if (feast > 0) { garland(t, feast); confetti(feast); }

      // motes in the light
      k.add(() => { for (let i = 0; i < 20; i += 1) { const q = (t * (0.02 + rnd(i) * 0.03) + rnd(i + 3)) % 1; s.glow(180 + (rnd(i + 8) - 0.5) * 260 + Math.sin(t * 0.5 + i) * 10, 440 - q * 330, 1.2 + rnd(i + 5) * 1.6, "#ffd9a0", 0.5 * Math.sin(q * Math.PI)); } });
      s.vignette(0.75);

      /* ---------- the room ---------- */

      function wall() {
        const paint = c.createLinearGradient(0, -200, 0, 460);
        paint.addColorStop(0, "#1d2a2e"); paint.addColorStop(0.6, "#35484a"); paint.addColorStop(1, "#263437");
        k.shape(paint, () => c.rect(-600, -600, 1600, 1062));
        // the striped paper of an old hall
        for (let x = -300; x < 660; x += 26) k.shape("rgba(255,224,170,.035)", () => c.rect(x, -600, 10, 940));
        // the wooden panels below
        const wood = c.createLinearGradient(0, 340, 0, 462);
        wood.addColorStop(0, "#5a3820"); wood.addColorStop(1, "#22130a");
        k.shape(wood, () => c.rect(-600, 340, 1600, 122));
        k.shape("#7a5130", () => c.rect(-600, 336, 1600, 9));
        for (let x = -318; x < 660; x += 72) {
          k.path("rgba(0,0,0,.45)", 2, () => c.roundRect(x + 8, 356, 56, 92, 3));
          k.path("rgba(255,205,150,.14)", 1, () => c.roundRect(x + 10, 358, 56, 92, 3));
        }
      }

      function window_() {
        const arch = () => { c.moveTo(28, 196); c.lineTo(28, 104); c.quadraticCurveTo(62, 58, 96, 104); c.lineTo(96, 196); c.closePath(); };
        const night = c.createLinearGradient(0, 60, 0, 196);
        night.addColorStop(0, "#0d1434"); night.addColorStop(1, "#2a3a6c");
        k.shape(night, arch);
        s.clipTo(arch, () => {
          // the roofs of the Market and the snow over them
          k.shape("#0a0e22", () => { c.moveTo(20, 196); c.lineTo(28, 160); c.lineTo(46, 144); c.lineTo(58, 164); c.lineTo(70, 130); c.lineTo(82, 164); c.lineTo(100, 150); c.lineTo(104, 196); });
          for (const [x, y] of [[44, 172], [70, 156], [74, 176]]) k.shape("#ffc46a", () => c.rect(x, y, 4, 6));
          for (let i = 0; i < 26; i += 1) {
            const q = (t * (0.07 + rnd(i) * 0.06) + rnd(i + 4)) % 1;
            k.shape("rgba(236,244,255,.85)", () => c.arc(28 + rnd(i + 9) * 68 + Math.sin(t + i) * 3, 60 + q * 140, 0.6 + rnd(i + 2), 0, 7));
          }
        });
        k.path("#6b4326", 6, arch);
        k.path("#6b4326", 2.5, () => { c.moveTo(62, 82); c.lineTo(62, 196); c.moveTo(28, 140); c.lineTo(96, 140); });
        k.shape("#8a5a34", () => c.roundRect(20, 194, 84, 9, 2));
        k.shape("#e8f0fb", () => c.ellipse(62, 194, 34, 3.4, 0, Math.PI, 0));
      }

/** Rockets over the roofs, seen through the window; their light falls into the room. */
      function rockets(age: number) {
        const arch = () => { c.moveTo(31, 193); c.lineTo(31, 105); c.quadraticCurveTo(62, 64, 93, 105); c.lineTo(93, 193); c.closePath(); };
        const colors = ["#ffd45a", "#ff6a78", "#7fe0b0", "#8fc0ff"];
        for (let n = 0; n < 4; n += 1) {
          const q = (age * 0.55 + n * 0.29) % 1;
          const x = 46 + ((n * 23) % 34);
          const y = 104 + (n % 2) * 24;
          const color = colors[(n + Math.floor(age * 0.55 + n * 0.29)) % colors.length];
          s.clipTo(arch, () => {
            if (q < 0.25) k.path(color, 1.6, () => { const at = 190 - (190 - y) * (q / 0.25); c.moveTo(x, at); c.lineTo(x, at + 12); });
            else {
              const u = (q - 0.25) / 0.75;
              for (let i = 0; i < 16; i += 1) {
                const a = (i / 16) * 6.283;
                const far = 30 * (1 - (1 - u) ** 3) * (i % 2 ? 1 : 0.7);
                k.faded(1 - u, () => k.shape(color, () => c.arc(x + Math.cos(a) * far, y + Math.sin(a) * far + u * u * 14, 1.6, 0, 7)));
              }
            }
          });
          if (q > 0.25) k.add(() => s.glow(62, 130, 120, color, 0.22 * (1 - (q - 0.25) / 0.75)));
        }
        // the frame stays over them
        k.path("#6b4326", 2.5, () => { c.moveTo(62, 82); c.lineTo(62, 196); c.moveTo(28, 140); c.lineTo(96, 140); });
      }

      /** It drops from under the ceiling and lights up bulb by bulb. */
      function garland(time: number, age: number) {
        const down = spring(clamp(age / 1.2));
        const at = (u: number) => ({ x: -10 + u * 380, y: -40 + down * (76 + Math.abs(Math.sin(u * Math.PI * 3)) * 26) });
        k.path("#14100c", 1.6, () => { for (let i = 0; i <= 60; i += 1) { const { x, y } = at(i / 60); c.lineTo(x, y); } });
        const colors = ["#ff8a5c", "#ffd57a", "#8fd0a0", "#8ab4ff"];
        for (let i = 0; i < 19; i += 1) {
          if (age < 0.5 + i * 0.07) continue;
          const { x, y } = at((i + 0.5) / 19);
          const color = colors[i % 4];
          k.add(() => s.glow(x, y + 6, 17, color, 0.45 + 0.25 * Math.sin(time * 3 + i * 1.7)));
          k.shape(color, () => c.ellipse(x, y + 6, 3, 4.4, 0, 0, 7));
        }
      }

      /** A burst from both sides, then it keeps coming down, turning. */
      function confetti(age: number) {
        const colors = ["#ffd45a", "#ff6a78", "#7fe0b0", "#8fc0ff", "#f4ecd8"];
        for (let i = 0; i < 90; i += 1) {
          const late = rnd(i + 11) * 1.6;
          if (age < late) continue;
          const fall = ((age - late) * (0.1 + rnd(i) * 0.09) + rnd(i + 5) * 0.2) % 1;
          const x = rnd(i + 2) * 380 - 10 + Math.sin(age * 1.4 + i) * 14;
          const y = -60 + fall * 620;
          s.at(x, y, 1, age * (60 + rnd(i + 7) * 120) + i * 40, () => k.shape(colors[i % 5], () => c.rect(-3, -1.6 * Math.abs(Math.sin(age * 4 + i)) - 0.4, 6, 3.2 * Math.abs(Math.sin(age * 4 + i)) + 0.8)));
        }
      }

      function lampCord() {
        k.path("#0c1012", 2, () => { c.moveTo(180, -600); c.lineTo(180, 66); });
        k.shape("#2f5c4a", () => { c.moveTo(146, 98); c.quadraticCurveTo(180, 46, 214, 98); c.closePath(); });
        k.shape("#ffe9ae", () => c.ellipse(180, 98, 30, 5, 0, 0, 7));
      }

      function floor() {
        const boards = c.createLinearGradient(0, 462, 0, 660);
        boards.addColorStop(0, "#4a2f1c"); boards.addColorStop(1, "#1c0f07");
        k.shape(boards, () => c.rect(-600, 462, 1600, 900));
        for (let i = -6; i <= 6; i += 1) k.path("rgba(0,0,0,.35)", 1.4, () => { c.moveTo(180 + i * 46, 462); c.lineTo(180 + i * 150, 760); });
        k.shape("rgba(0,0,0,.4)", () => c.rect(-600, 460, 1600, 5));
      }

      function stand() {
        const wood = c.createLinearGradient(170, 0, 190, 0);
        wood.addColorStop(0, "#a06a3c"); wood.addColorStop(0.5, "#5e3a1e"); wood.addColorStop(1, "#24130a");
        k.shape("rgba(0,0,0,.45)", () => c.ellipse(182, 470, 62, 10, 0, 0, 7));
        for (const side of [-1, 0, 1]) k.tube(wood, [[180, 430], [180 + side * 24, 448], [180 + side * 46, 470 + (side ? 0 : 6)]], [10, 8, 6]);
        k.tube("#120803", [[180, 444], [180, 150]], [13, 11]);
        k.tube(wood, [[180, 444], [180, 150]], [9, 7]);
        for (const side of [-1, 1]) {
          k.tube("#120803", [[180, 208], [180 + side * 24, 196], [180 + side * 34, 178]], [9, 7, 6]);
          k.tube(wood, [[180, 208], [180 + side * 24, 196], [180 + side * 34, 178]], [6, 4, 4]);
          k.shape("#c49a55", () => c.arc(180 + side * 34, 177, 4, 0, 7));
        }
        k.shape("#c49a55", () => c.arc(180, 147, 7, 0, 7));
      }

      /** The little table on the right, with the candle of the chapter, or both of them. */
      function table(ally: boolean, time: number) {
        k.shape("rgba(0,0,0,.4)", () => c.ellipse(296, 468, 54, 8, 0, 0, 7));
        k.tube("#24130a", [[294, 406], [292, 466]], [10, 8]);
        for (const side of [-1, 1]) k.tube("#24130a", [[293, 438], [293 + side * 30, 466]], [7, 5]);
        k.shape("#3a2213", () => c.ellipse(294, 408, 58, 13, 0, 0, 7));
        const top = c.createLinearGradient(236, 390, 352, 414);
        top.addColorStop(0, "#9a653a"); top.addColorStop(1, "#4a2c16");
        k.shape(top, () => c.ellipse(294, 403, 58, 12, 0, 0, 7));
        room.candle(336, 402, 0.62, time, 1, 1);
        room.candle(318, 396, 0.5, time, 5, ally ? 1 : 0);
      }

      /* ---------- what she hangs ---------- */

      /** Where the thing of this step is now: in her hand, flying home, or waiting. */
      function where(thing: Thing, view: EndView): { at: Point; done: number } {
        const i = things.indexOf(thing);
        const { wait, home } = places[thing];
        if (view.step > i) {
          if (view.step > i + 1 || view.since >= FLY) return { at: home, done: 1 };
          const u = ease(view.since / FLY);
          const from = view.from ?? wait;
          return { at: { x: mix(from.x, home.x, u), y: mix(from.y, home.y, u) - Math.sin(u * Math.PI) * (view.from ? 8 : 70) }, done: u };
        }
        return { at: view.step === i && view.holding && view.from ? view.from : wait, done: 0 };
      }

      function coat(time: number, view: EndView) {
        const { at, done } = where("coat", view);
        const held = view.step === 0 && view.holding;
        const fall = view.step === 0 ? (held ? 0.34 : 0.9) : mix(view.from ? 0.34 : 0.9, 0, spring(clamp(view.since / 1.4) + (view.step > 1 ? 1 : 0)));
        const size = view.step === 0 && !held ? HEAP : mix(view.from ? SIZE : HEAP, SIZE, done);
        // it swings a little after it is hung, then hangs still
        const swing = view.step === 1 ? Math.exp(-view.since * 1.3) * Math.sin(view.since * 5) * 3 : Math.sin(time * 0.8) * 0.35;
        // the point she holds is the collar; heaped, it lies on the floor
        const origin = view.step === 0 && !held ? { x: at.x, y: 466 } : { x: at.x, y: at.y + 262 * size * (1 - fall * 0.76) };
        if (view.step === 0 && !held) k.shape("rgba(0,0,0,.45)", () => c.ellipse(at.x, 464, 80, 11, 0, 0, 7));
        c.save();
        c.translate(at.x, at.y);
        c.rotate(((view.step >= 1 ? swing : 0) * Math.PI) / 180);
        c.translate(-at.x, -at.y);
        k.lit({ x: 180, y: 110, r: 620, dark: 0.55 + dim * 0.2, warm: 0.14, rim: [-1.2, -1.6], power: 0.55 }, () =>
          s.at(origin.x, origin.y, size, 0, () =>
            void boss.standing({ t: 0, fall, left: null, right: null, hat: null, boots: false, button: view.step >= 3 || (view.step === 2 && view.since < 0) }),
          ),
        );
        c.restore();
      }

      function hat(time: number, view: EndView) {
        const { at, done } = where("hat", view);
        const settle = view.step === 2 ? Math.exp(-view.since * 2) * Math.sin(view.since * 9) * 9 : 0;
        const turn = view.step < 2 ? (view.holding && view.step === 1 ? Math.sin(time * 5) * 5 : -9) : mix(-9, -4, done) + settle;
        if (view.step <= 1 && !(view.step === 1 && view.holding)) k.shape("rgba(0,0,0,.4)", () => c.ellipse(at.x, at.y + 30, 46, 7, 0, 0, 7));
        boss.hat(at.x, at.y + settle * 0.3, 0.86, turn, 5, Math.sin(time * 1.4) * 0.25);
      }

      /** Papa laid it on the table the night the riot began. */
      function button(time: number, view: EndView) {
        const { at, done } = where("button", view);
        const held = view.step === 2 && view.holding;
        if (view.step < 3) {
          const beat = view.step === 2 ? Math.max(0, Math.sin(time * 2.4)) : 0;
          if (view.step === 2) k.add(() => s.glow(at.x, at.y, 20 + beat * 8, "#ffe9ae", 0.35));
          k.button(at.x, at.y, held ? 9 : 6.5, time * 4);
          return;
        }
        // sewn on: two crossed stitches are drawn one after the other
        const sew = view.step === 3 ? part(view.since, FLY, FLY + 0.9) : 1;
        if (done < 1) k.button(at.x, at.y, mix(9, 4.6, done), done * 200);
        else {
          k.path("#efe4c4", 0.9, () => { c.moveTo(at.x - 1.6, at.y - 1.6); c.lineTo(at.x - 1.6 + 3.2 * part(sew, 0, 0.5), at.y - 1.6 + 3.2 * part(sew, 0, 0.5)); if (sew > 0.5) { c.moveTo(at.x + 1.6, at.y - 1.6); c.lineTo(at.x + 1.6 - 3.2 * part(sew, 0.5, 1), at.y - 1.6 + 3.2 * part(sew, 0.5, 1)); } });
          const flash = view.step === 3 ? Math.sin(part(view.since, FLY, FLY + 1) * Math.PI) : 0;
          if (flash > 0) k.add(() => s.glow(at.x, at.y, 26, "#ffe9ae", flash * 0.8));
        }
      }

      /* ---------- what he says ---------- */

      /** She takes it out again, from below: nothing falls out of the empty coat. */
      function envelope(time: number, out: number, age: number) {
        const x = mix(150, 96, out);
        const y = mix(720, 392, out) - Math.sin(out * Math.PI) * 46 + Math.sin(time * 1.2) * 1.5 * out;
        k.add(() => s.glow(x, y, 120 * out, "#ffc46a", 0.28));
        s.at(x, y, mix(0.3, 1.22, out), mix(30, -6, out), () => {
          k.shape("rgba(0,0,0,.5)", () => c.roundRect(-60, -34, 126, 80, 4));
          const paper = c.createLinearGradient(-64, -40, 64, 40);
          paper.addColorStop(0, "#f6e8c4"); paper.addColorStop(1, "#c3a571");
          k.shape(paper, () => c.roundRect(-64, -40, 128, 80, 4));
          k.path("rgba(90,60,20,.4)", 1, () => { c.moveTo(-64, -40); c.lineTo(0, -12); c.lineTo(64, -40); });
          c.fillStyle = "#3a1f10"; c.textAlign = "center"; c.font = "700 17px Caveat, 'Segoe Print', cursive";
          // the words appear as if someone were saying them
          const say = (line: string, row: number, from: number) => c.fillText(line.slice(0, Math.round(line.length * part(age, from, from + 0.9))), 0, row);
          say("Окно за часами.", 8, 1.2);
          say("Щеколда не держит.", 27, 2.1);
          k.shape("#9c141d", () => c.arc(46, -26, 9, 0, 7));
          k.shape("#c4303a", () => c.arc(46, -26, 6, 0, 7));
        });
      }

      /** A small photo pinned to the wall: a red scarf and a name. His own picture comes later. */
      function photo(shown: number) {
        if (shown <= 0) return;
        s.at(302, 214 - (1 - shown) * 24, 1, 7, () => k.faded(shown, () => {
          k.shape("rgba(0,0,0,.45)", () => c.rect(-27, -29, 60, 74));
          k.shape("#fbf5e6", () => c.rect(-31, -34, 62, 76));
          const night = c.createLinearGradient(0, -28, 0, 24);
          night.addColorStop(0, "#33457a"); night.addColorStop(1, "#8fb4e8");
          k.shape(night, () => c.rect(-26, -29, 52, 52));
          s.clipTo(() => c.rect(-26, -29, 52, 52), () => {
            k.shape("#1f2740", () => c.ellipse(0, 34, 27, 24, 0, 0, 7));
            k.shape("#2a1d18", () => c.ellipse(0, -10, 11, 13, 0, 0, 7));
            boss.roll([[-16, 7], [-5, 13], [6, 13], [16, 7]], 11);
            boss.tail([[5, 14], [9, 24], [8, 34]], 8);
          });
          c.fillStyle = "#3a2415"; c.textAlign = "center"; c.font = "700 17px Caveat, 'Segoe Print', cursive";
          c.fillText("Тим", 0, 37);
          k.shape("#dc2630", () => c.arc(0, -34, 4.4, 0, 7));
          k.shape("#ff8f95", () => c.arc(-1.4, -35.4, 1.5, 0, 7));
        }));
      }

      function thread(grown: number, time: number) {
        if (grown <= 0) return;
        const from = { x: 118, y: 352 }; const to = { x: 298, y: 180 };
        const points: [number, number][] = [];
        for (let i = 0; i <= 40; i += 1) {
          const u = (i / 40) * grown;
          points.push([mix(from.x, to.x, u), mix(from.y, to.y, u) + Math.sin(u * Math.PI) * (30 + Math.sin(time * 1.6) * 2)]);
        }
        k.path("rgba(0,0,0,.45)", 3, () => { for (const [x, y] of points) c.lineTo(x + 3, y + 5); });
        k.path("#c81e2a", 2.2, () => { for (const [x, y] of points) c.lineTo(x, y); });
        k.path("rgba(255,160,150,.6)", 0.7, () => { for (const [x, y] of points) c.lineTo(x, y - 0.6); });
        const [x, y] = points[points.length - 1];
        k.add(() => s.glow(x, y, 14, "#ff5a60", 0.5));
        k.shape("#dc2630", () => c.arc(from.x, from.y, 4.4, 0, 7));
      }
    });
  };
}
