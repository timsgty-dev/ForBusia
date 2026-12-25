import { bureauFinal as words } from "../../config/questBureauFinal";
import { finalCrew } from "./crew";
import { makeGear } from "./gear";
import { makeHall } from "./hall";
import { makeKit } from "./kit";
import { clamp, ease, mix, part } from "./stage";
import { grey } from "./tower";

/*
 * The room of the fifth chief between the two parts of the film: she goes over it with a sparkler.
 * The light is off, so only what is near the sparkler is seen; the cat sits by the next strange thing.
 * Nobody stands by the wall here, and nothing may hint at him (the author's rule): he is only in the film.
 */

export type Thing = "tea" | "jar" | "plaque";
/** Where each one is, and where the cat waits by it. The room is wider than the screen. */
const THINGS: Record<Thing, { x: number; y: number; cat: number }> = {
  tea: { x: 304, y: 498, cat: 226 },
  jar: { x: -67, y: 300, cat: 8 },
  plaque: { x: 427, y: 290, cat: 398 },
};
export const things = Object.keys(THINGS) as Thing[];
const TABLE = 492;
const REACH = 86;
/** So long the light has to stay on a thing, seconds. */
const DWELL = 0.4;

export type Room = ReturnType<typeof makeRoom>;

export function makeRoom() {
  const k = makeKit([...finalCrew(), { hat: "#e9524d", coat: "#2f7f9c" }]);
  const { put, at, fill, glow, poly, stroke, shadow, print, vignette, camera, clipTo } = k;
  const hall = makeHall(k);
  const { spark } = makeGear(k);
  const night = document.createElement("canvas");
  const n = night.getContext("2d");

  const found = new Set<Thing>();
  const shine: Record<Thing, number> = { tea: 0, jar: 0, plaque: 0 };
  /** The sparkler and where she leads it, on the screen in units of the film. */
  const light = { x: 180, y: 330 };
  const goal = { x: 180, y: 330 };
  let cat = 150;
  let face = 1;
  let day = 0;
  let isDay = false;
  let dayAt = 0;
  let over: Thing | null = null;
  let since = 0;
  let before = -1;

  const next = () => things.find((thing) => !found.has(thing));
  const pan = () => (light.x - 180) * 1.1;
  /** Where the camera looks: with the light on it comes back to the middle. */
  const aside = () => pan() * (1 - ease(day));

  /** Glass, and all the colours of the town turning round in it. */
  const jar = (t: number) => {
    const { x, y } = THINGS.jar;
    poly([[x - 84, y + 46], [x + 84, y + 46], [x + 84, y + 58], [x - 84, y + 58]], grey(0.62));
    poly([[x - 84, y + 58], [x + 84, y + 58], [x + 78, y + 64], [x - 78, y + 64]], grey(0.2));
    for (const side of [-1, 1]) poly([[x + side * 62 - 5, y + 62], [x + side * 62 + 5, y + 62], [x + side * 62, y + 92]], grey(0.3));
    const c = k.stage.c;
    const glass = () => c.roundRect(x - 34, y - 34, 68, 80, 14);
    glow(x, y + 6, 120, "#ff9a5c", 0.4 + 0.08 * Math.sin(t * 2));
    clipTo(glass, () => {
      poly([[x - 40, y - 40], [x + 40, y - 40], [x + 40, y + 50], [x - 40, y + 50]], "#3a2a52");
      ["#ff4f4a", "#ff962a", "#ffd23c", "#3fbf7f", "#35b5dc", "#6675ff", "#cc5fe6"].forEach((color, i) => {
        stroke(Array.from({ length: 22 }, (_, j) => { const q = j / 21; return [x - 38 + q * 76, y - 16 + i * 9 + Math.sin(q * 6 + t * 1.3 + i * 1.7) * 8]; }), color, 10, 0.95);
      });
      poly([[x - 26, y - 34], [x - 17, y - 34], [x - 17, y + 46], [x - 26, y + 46]], "#ffffff", 0.35);
    });
    c.strokeStyle = "#e8eef5"; c.lineWidth = 2.4; c.beginPath(); glass(); c.stroke();
    poly([[x - 19, y - 52], [x + 19, y - 52], [x + 16, y - 32], [x - 16, y - 32]], "#b98a55");
    poly([[x - 28, y + 6], [x + 28, y + 6], [x + 28, y + 32], [x - 28, y + 32]], "#f6f4ec");
    print(words.jar[0], x, y + 18, "700 12px Oswald, sans-serif", "#1b1e24", 0.6);
    print(words.jar[1], x, y + 28, "400 8px Oswald, sans-serif", "#5a5f69");
  };

  const table = () => {
    const c = k.stage.c;
    const top = c.createLinearGradient(0, TABLE, 0, TABLE + 220);
    top.addColorStop(0, "#8b929d"); top.addColorStop(1, "#3b414c");
    poly([[-240, TABLE], [600, TABLE], [600, 1000], [-240, 1000]], top);
    poly([[-240, TABLE - 5], [600, TABLE - 5], [600, TABLE + 3], [-240, TABLE + 3]], "#d6dade");
    for (let i = 0; i < 6; i += 1) stroke([[-240, TABLE + 24 + i * i * 9], [600, TABLE + 20 + i * i * 9]], "#2c313a", 1.4, 0.3);
    at(180, TABLE + 82, 1.1, -4, () => {
      shadow(4, 42, 82, 0.35);
      poly([[-70, -42], [70, -42], [84, 44], [-84, 44]], "#fbf9f1");
      print(words.act[0], 0, -22, "700 15px Oswald, sans-serif", "#2c3040", 3);
      for (let i = 0; i < 4; i += 1) stroke([[-58 - i * 2, -8 + i * 13], [i % 2 ? 20 : 56 + i * 2, -8 + i * 13]], "#a5abb4", 3);
    });
    put("stamper", 62, TABLE + 62, { s: 0.7 });
  };

  /** What does not move. */
  const still = () => {
    fill(grey(0.3));
    at(180, 548, 1.3, 0, () => hall.wall(90, 0, true));
    glow(180, 280, 330, "#f3f7ff", 0.25);
    const { x, y } = THINGS.plaque;
    at(x - 60, y - 24, 0.82, 4, () => put("plaque", 74, 26));
    hall.chair(180, TABLE + 46, 0.86, 0.35, undefined, 0.95);
    table();
    shadow(THINGS.tea.x, TABLE + 40, 34, 0.35);
    put("tea", THINGS.tea.x, TABLE + 40, { s: 2.3 });
  };
  const live = (t: number) => {
    jar(t);
    for (let j = 0; j < 3; j += 1) stroke(Array.from({ length: 12 }, (_, i) => [THINGS.tea.x - 16 + j * 13 + Math.sin(i * 0.6 - t * 3 + j * 2) * (2 + i * 0.6), TABLE - 34 - i * 6]), "#ffffff", 4, 0.3);
  };

  /** The still part is painted once, in two halves side by side: the hall is too much work for every frame. */
  let tiles: HTMLCanvasElement[] = [];
  const paintTiles = (width: number, height: number) => {
    const scale = Math.min(width / 360, height / 640);
    const w = Math.round(360 * scale);
    if (tiles[0]?.width === w && tiles[0].height === height) return;
    tiles = [0, 360].map((x) => {
      const tile = document.createElement("canvas");
      tile.width = w; tile.height = height;
      const c = tile.getContext("2d", { alpha: false });
      if (c) k.stage.frame(c, w, height, () => camera(x, 320, 1, 0, still));
      return tile;
    });
  };

  /** One step of time; says what she has just found. */
  const step = (t: number): Thing | null => {
    const dt = before < 0 ? 0 : clamp(t - before, 0, 0.1);
    before = t;
    const soft = 1 - Math.exp(-dt * 11);
    light.x = mix(light.x, goal.x, soft);
    light.y = mix(light.y, goal.y, soft);
    for (const thing of things) shine[thing] = clamp(shine[thing] + (found.has(thing) ? dt * 1.6 : 0));
    if (isDay) { dayAt += dt; day = clamp(day + dt * 1.8); }
    const to = THINGS[next() ?? "tea"].cat;
    if (Math.abs(to - cat) > 2) { face = to > cat ? 1 : -1; cat += face * Math.min(Math.abs(to - cat), dt * 120); }
    if (isDay) return null;
    const x = light.x + pan();
    const near = things.find((thing) => !found.has(thing) && Math.hypot(THINGS[thing].x - x, THINGS[thing].y - light.y) < REACH) ?? null;
    if (near !== over) { over = near; since = t; }
    if (!near || t - since < DWELL) return null;
    found.add(near);
    over = null;
    return near;
  };

  const drawNight = (t: number) => {
    const { view, c } = k.stage;
    if (!n || day >= 1) return;
    const high = view.bottom - view.top;
    // half as sharp: there are only soft edges in it
    const w = 180, h = Math.ceil(high / 2);
    if (night.width !== w || night.height !== h) { night.width = w; night.height = h; }
    n.globalCompositeOperation = "source-over";
    n.clearRect(0, 0, w, h);
    n.fillStyle = "rgba(4,5,9,.955)";
    n.fillRect(0, 0, w, h);
    n.globalCompositeOperation = "destination-out";
    const hole = (x: number, y: number, r: number, power: number) => {
      const [px, py, pr] = [x / 2, (y - view.top) / 2, r / 2];
      const soft = n.createRadialGradient(px, py, 0, px, py, pr);
      soft.addColorStop(0, `rgba(0,0,0,${power})`); soft.addColorStop(0.45, `rgba(0,0,0,${power * 0.8})`); soft.addColorStop(1, "rgba(0,0,0,0)");
      n.fillStyle = soft;
      n.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    };
    hole(light.x, light.y, 185 + 7 * Math.sin(t * 31) + 4 * Math.sin(t * 47), 1);
    for (const thing of things) if (shine[thing]) hole(THINGS[thing].x - aside(), THINGS[thing].y, 84, 0.62 * shine[thing]);
    c.save();
    c.globalAlpha *= 1 - ease(day);
    c.drawImage(night, 0, view.top, 360, high);
    c.restore();
  };

  /** Two lights in the dark: this way. */
  const eyes = (t: number, walks: boolean) => {
    if (t % 3.1 < 0.14) return;
    const x = cat - aside(), y = walks ? TABLE + 24 - 52 * 0.95 : TABLE + 24 - 106 * 0.8;
    const c = k.stage.c;
    for (const dx of walks ? [face * 34, face * 48] : [-11, 11]) {
      glow(x + dx, y, 15, "#ffb03a", 0.55 * (1 - day));
      c.save();
      c.globalAlpha *= 1 - day;
      c.fillStyle = "#ffc44d"; c.beginPath(); c.ellipse(x + dx, y, 6, 6, 0, 0, 7); c.fill();
      c.fillStyle = "#15181d"; c.beginPath(); c.ellipse(x + dx, y, 2, 5, 0, 0, 7); c.fill();
      c.restore();
    }
  };

  /** Her red sleeve and a mitten: the sparkler is in it. */
  const hand = (t: number) => {
    const { x, y } = light;
    const low = k.stage.view.bottom + 60;
    const down = 260 * ease(day);
    at(0, down, 1, 0, () => {
      stroke([[x + 88, low], [x + 34, y + 176]], "#7d2532", 58);
      stroke([[x + 81, low], [x + 28, y + 178]], "#a83342", 40);
      stroke([[x + 34, y + 168], [x + 29, y + 156]], "#f3ead8", 50);
      stroke([[x, y], [x + 17, y + 134]], "#c9ced6", 2.6);
      stroke([[x + 23, y + 138], [x + 20, y + 126]], "#fffaf0", 32);
      stroke([[x + 6, y + 136], [x + 13, y + 123]], "#fffaf0", 13);
      if (day < 1) spark(x, y, 1, t);
    });
  };

  return {
    /** Where the finger is, in units of the film. */
    lead(x: number, y: number) {
      goal.x = clamp(x, 14, 346);
      goal.y = clamp(y, k.stage.view.top + 60, 560);
    },
    /** For those who have no pointer. */
    leadTo(thing: Thing) {
      goal.x = clamp(180 + (THINGS[thing].x - 180) / 2.1, 14, 346);
      goal.y = THINGS[thing].y;
    },
    lightUp() { isDay = true; },
    /** The fonts have come: the still part has words on it. */
    repaint() { tiles = []; },
    step,
    /** 0…1: how near the light is to what is still hidden. */
    warmth() {
      const thing = next();
      return thing && !isDay ? clamp(1 - Math.hypot(THINGS[thing].x - light.x - pan(), THINGS[thing].y - light.y) / 330) : 0;
    },
    draw(c: CanvasRenderingContext2D, t: number, width: number, height: number) {
      paintTiles(width, height);
      k.stage.frame(c, width, height, () => {
        const walks = Math.abs(THINGS[next() ?? "tea"].cat - cat) > 2;
        // with the light on the desk goes up: their words and the paper lie below it
        camera(180 + aside(), 320 + 190 * ease(day), 1, 0, () => {
          const { top, bottom } = k.stage.view;
          tiles.forEach((tile, i) => c.drawImage(tile, -180 + i * 360 - i * 0.5, top, 360.5, bottom - top));
          poly([[-240, bottom - 1], [600, bottom - 1], [600, bottom + 220], [-240, bottom + 220]], "#3b414c");
          live(t);
          if (walks) k.catWalk(cat, TABLE + 24, 0.95, t, "grey", { face });
          else k.cat(cat, TABLE + 24, 0.8, t, "grey");
          // the clerk comes running over the desk, after what has been done to his counter
          if (day > 0) k.paragraf(mix(470, 262, ease(part(dayAt, 0.3, 1.4))), TABLE + 30, 1.15, t, 1 - part(dayAt, 1.25, 1.45), -1, part(dayAt, 1.4, 1.8));
        });
        drawNight(t);
        eyes(t, walks);
        hand(t);
        vignette(0.4);
      });
    },
    /** The same room on the page of the department when all is over. */
    drawAfter(c: CanvasRenderingContext2D, width: number, height: number) {
      k.stage.frame(c, width, height, () => { still(); vignette(0.3); });
    },
  };
}
