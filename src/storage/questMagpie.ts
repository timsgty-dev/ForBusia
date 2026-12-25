import { readState, writeJson } from "./json";

const KEY = "kotik.quest.magpie.v1";

export type MagpieState = {
  /** The last day she was in the chat; whether she tried then, and whether anything came of it. */
  day: string;
  tried: boolean;
  moved: boolean;
  /** Days in the chat without a success since the last one. */
  stuck: number;
  /** What she had achieved when the bird last looked. */
  score: Record<string, number>;
  /** What the note is about: it stays the same from scrap to scrap. */
  about: string;
  /** The day a success came after the bird's help. */
  thanks: string;
};

const fresh: MagpieState = { day: "", tried: false, moved: false, stuck: 0, score: {}, about: "", thanks: "" };

export const readMagpie = (): MagpieState => readState(KEY, fresh);
export const writeMagpie = (state: MagpieState) => writeJson(KEY, state);
