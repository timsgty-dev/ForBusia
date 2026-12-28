import { riotFilm as words } from "../../config/questRiotFilm";
import { part } from "../bureauFinal/stage";
import { cinematic } from "../siege/fx";
import { blow } from "./beat";
import { makePart1 } from "./part1";
import { makePart2 } from "./part2";
import { makePart3 } from "./part3";
import { makeSet } from "./set";
import * as T from "./times";
import { drawWords } from "./words";

/*
 * «Бунт», drawn on a canvas: every frame depends only on the second of the author's song.
 * The first half is in part1 (the scolding, the quarrel, the speech), the exile in part2,
 * the coronation and the armbands in part3; the seconds are in times, the words in config.
 */
export function makeRiotFilm() {
  const set = makeSet();
  const { s } = set;
  const scenes = [...makePart1(set), ...makePart2(set), ...makePart3(set, words.title)].sort(([a], [b]) => a - b);
  /** The black bars of the cinema: in for the quiet, gone for the storm. */
  const quiet: [from: number, to: number][] = [[-1, T.CAP], [T.RISES, T.GRAB], [T.HEAP, T.DOOR], [T.ONE_LEFT, T.WAVES[0]], [T.TWO_HEADS + 0.3, T.STOMPS[0]], [T.SNUFF, T.OUT]];
  const bars = (t: number) => Math.max(0, ...quiet.map(([from, to]) => (t >= from && t < to + 0.3 ? part(t, from, from + 0.6) * (1 - part(t, to, to + 0.3)) : 0)));

  return {
    draw(c: CanvasRenderingContext2D, t: number, width: number, height: number) {
      s.frame(c, width, height, () => {
        c.save();
        // the whole picture jumps a little with every blow of the song
        const jolt = blow(t);
        c.translate(180, 320); c.scale(1 + jolt * 0.018, 1 + jolt * 0.018); c.rotate((Math.sin(t * 0.61) + Math.sin(t * 1.07 + 2)) * 0.0022);
        // and it breathes like a camera on a shoulder
        c.scale(1.012, 1.012); c.translate(-180 + Math.sin(t * 0.83) * 1.5 + Math.sin(t * 1.9) * 0.5, -320 + jolt * 2.5 + Math.sin(t * 1.13 + 1) * 1.4);
        (scenes.filter(([from]) => from <= t).pop() ?? scenes[0])[1](t);
        c.restore();
        s.bars(bars(t), 40);
      });
      const k = Math.min(width / 360, height / 640);
      c.save();
      c.setTransform(k, 0, 0, k, 0, 0);
      cinematic(c, width / k, height / k, t);
      c.restore();
      c.setTransform(k, 0, 0, k, (width - 360 * k) / 2, height / 2 - 320 * k);
      drawWords(s, words.lines, t, words.papa);
    },
  };
}
