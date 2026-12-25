import { bureauFinal as words } from "../../config/questBureauFinal";
import { makeKit, type Dress } from "./kit";
import { drawWords } from "./letters";
import { makeStorm } from "./part1";
import { makeFreedom } from "./part2";

/** If the film is opened without a team (the author's menu). */
const NOBODY: Dress[] = [
  { hat: "#e9524d", coat: "#2f7f9c" }, { hat: "#43b883", coat: "#c9405f" }, { hat: "#ffb52e", coat: "#6a55b8" }, { hat: "#5a8fe0", coat: "#d0702e" },
];

/** Part 1 — «Штурм», part 2 — «Освобождение» with her own signature. t — seconds of the song. */
export function makeFinal(which: 1 | 2, crew: Dress[], sign?: string) {
  const kit = makeKit([...crew, ...NOBODY.slice(crew.length)]);
  const scenes = which === 1 ? makeStorm(kit) : makeFreedom(kit, sign);
  const lines = which === 1 ? words.lines : words.lines2;
  return {
    /** held — how long the film has been waiting for her at this second. */
    draw(c: CanvasRenderingContext2D, t: number, width: number, height: number, held = 0) {
      kit.stage.frame(c, width, height, () => {
        const scene = scenes.filter(([from]) => from <= t).pop() ?? scenes[0];
        c.save();
        scene[1](t, held);
        c.restore();
        drawWords(kit, lines, t);
      });
    },
  };
}
