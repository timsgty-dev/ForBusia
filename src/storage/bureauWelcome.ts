import { readState, writeJson } from "./json";
import type { SchoolProgress } from "./questDialog";

const KEY = "kotik.quest.bureau-welcome.v1";

/** Meeting the Bureau: the film and the lessons after it. The progress of the Bureau itself is in questBureau.ts. */
export type WelcomeState = {
  /** The film is over and the lessons have begun: «Карта» leads to the map again. */
  shown: boolean;
  school?: SchoolProgress;
};

const fresh: WelcomeState = { shown: false };

export const readWelcome = (): WelcomeState => readState(KEY, fresh);

/** False when the phone has no room left. */
export const writeWelcome = (change: Partial<WelcomeState>) => writeJson(KEY, { ...readWelcome(), ...change });
