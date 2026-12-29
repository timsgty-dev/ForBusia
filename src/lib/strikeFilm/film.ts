import { strikeFilm as words } from "../../config/questStrikeFilm";
import { part } from "../bureauFinal/stage";
import { drawWords } from "../riotFilm/words";
import { cinematic } from "../siege/fx";
import { LOYAL, type Loyal } from "./cast";
import { makeStrikeSet } from "./city";
import { makeChase } from "./chase";
import { makeEyes } from "./eyes";
import { makeLantern } from "./lantern";
import { makeLaundry } from "./laundry";
import { makePart1, type Scene } from "./part1";
import { makePart2 } from "./part2";
import { makePart3 } from "./part3";
import { makeProps } from "./props";
import { makeStrips } from "./strips";
import * as T from "./times";

/*
 * The film after «Сейчас!», the end of chapter 5: every frame depends only on the second.
 * part1: a snowflake, the lantern, five strips, the ring through his eyes; part2: the friends of the revolt;
 * chase: through her eyes; part3: the dead end, the coat, the towel and the way home. The seconds are in times, the words in config.
 */
const { lines } = words;
/** Cuts inside of the scenes: there too everybody begins at rest. */
const CUTS = [T.NEARER, T.SPLIT, T.STRAIN, T.HAT_LANDS - 0.5, T.BAND_HEAP];

/** stand: the five of hers who are in the ring; the fifth waits behind the clock. */
export function makeStrikeFilm(stand: readonly Loyal[] = LOYAL.slice(0, 5)) {
  const set = makeStrikeSet();
  const { s } = set;
  // a short list is filled up from the rest, so there are always five
  const five = [...new Set([...stand.filter((id) => LOYAL.includes(id)), ...LOYAL])].slice(0, 5);
  const eyes = makeEyes(set); const lantern = makeLantern(set); const strips = makeStrips(set);
  const scenes: Scene[] = [...makePart1(set, five, words.names, eyes, strips, lantern), ...makePart2(set, five, words.coach), ...makeChase(set, eyes, makeProps(set, lantern.big), five), ...makePart3(set, five, makeLaundry(set, words.banner), strips)].sort(([a], [b]) => a - b);
  const quiet: [from: number, to: number][] = [[0, T.STRIPS[0]], [T.TOWER, T.CITY], [T.HUNT, T.CHASE], [T.WALL, T.RIP], [T.STILL, T.FILM_END + 9]];
  const bars = (t: number) => Math.max(0, ...quiet.map(([from, to]) => (t >= from && t < to + 0.3 ? part(t, from, from + 0.6) * (1 - part(t, to, to + 0.3)) : 0)));
  const blow = (t: number) => T.BLOWS.reduce((sum, [at, power]) => (t >= at && t < at + 1 ? Math.max(sum, power * Math.exp(-(t - at) * 7)) : sum), 0);

  return {
    draw(c: CanvasRenderingContext2D, t: number, width: number, height: number) {
      s.frame(c, width, height, () => {
        c.save();
        const jolt = blow(t);
        c.translate(180, 320); c.scale(1.012 + jolt * 0.02, 1.012 + jolt * 0.02); c.rotate((Math.sin(t * 0.61) + Math.sin(t * 1.07 + 2)) * 0.0022);
        c.translate(-180 + Math.sin(t * 0.83) * 1.5 + Math.sin(t * 1.9) * 0.5, -320 + jolt * 2.5 + Math.sin(t * 1.13 + 1) * 1.4);
        const shot = Math.max(0, scenes.filter(([from]) => from <= t).length - 1);
        set.cast.life.begin(shot * 100 + CUTS.filter((at) => at <= t).length);
        scenes[shot][1](t);
        c.restore();
        s.bars(bars(t), 40);
      });
      const k = Math.min(width / 360, height / 640);
      c.save();
      c.setTransform(k, 0, 0, k, 0, 0);
      cinematic(c, width / k, height / k, t);
      c.restore();
      c.setTransform(k, 0, 0, k, (width - 360 * k) / 2, height / 2 - 320 * k);
      drawWords(s, lines, t, "");
    },
  };
}
