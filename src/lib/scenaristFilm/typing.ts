import { scenaristFilm as t } from "../../config/questScenarist.ts";
import { BLANK, CHAPTER, CHAPTER_WORD, CROSS, DING, FAST, HALF, NAME, SCENES, SPEED, STACK, STOP, WORD } from "./times.ts";

/*
 * When every key of «Сценарист» is struck: the picture prints a letter, the sounds
 * (scripts/film-sounds/scenarist.mjs) knock. A space moves the carriage but strikes nothing.
 */

/** The seconds of the letters of `text`, one every `gap`, a space included. */
export const typed = (text: string, from: number, gap: number) => Array.from(text, (_, i) => from + i * gap);

export const WORD_GAP = 0.28;
export const NAME_GAP = 0.17;
export const CROSS_GAP = 0.13;
export const SCENE_GAP = 0.045;
export const CHAPTER_GAP = 0.08;

export const wordKeys = typed(t.word, WORD, WORD_GAP);
export const nameKeys = typed(t.name, NAME, NAME_GAP);
export const crossKeys = typed(t.cross, CROSS, CROSS_GAP);
export const sceneKeys = SCENES.map((at, i) => typed(t.scenes[i].heading, at + 0.12, SCENE_GAP));
export const chapterKeys = [...typed(t.chapter[0], CHAPTER + 0.05, CHAPTER_GAP), ...typed(t.chapter[1], CHAPTER_WORD, HALF)];

/** The run-up: the type bars faster and faster, up to the carriage thrown back before the bell. */
export const speedKeys = (() => {
  const keys: number[] = [];
  for (let at = SPEED, gap = 0.16; at < DING - 0.5; at += gap, gap = Math.max(0.04, gap * 0.88)) keys.push(at);
  return keys;
})();

/** The fast sheet: as many keys as fit before he stops, a little unevenly. */
export const fastKeys = (() => {
  const keys: number[] = [];
  let at = FAST + 0.3;
  let n = 0;
  while (at < STOP) {
    keys.push(at);
    n += 1;
    at += 0.085 + ((n * 37) % 11) * 0.006;
  }
  return keys;
})();

/** Calm typing after the basket, until the empty sheet. */
export const stackKeys = (() => {
  const keys: number[] = [];
  let n = 0;
  for (let at = STACK + 0.6; at < BLANK - 0.3; n += 1) {
    keys.push(at);
    at += 0.16 + ((n * 53) % 7) * 0.02;
  }
  return keys;
})();

/** Every struck key that is a letter (not a space), for the sounds. */
export const allKeys = [
  ...wordKeys,
  ...nameKeys,
  ...crossKeys,
  ...sceneKeys.flatMap((keys, i) => keys.filter((_, k) => t.scenes[i].heading[k] !== " ")),
  ...chapterKeys.filter((_, k) => (t.chapter[0] + t.chapter[1])[k] !== " "),
  ...speedKeys,
  ...fastKeys,
  ...stackKeys,
];
