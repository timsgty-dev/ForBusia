import { readState, writeJson } from "./json";

const KEY = "kotik.quest.luck.v1";

/** The one potion of luck: she has taken it, drunk it in his chat, and said the lucky words to him. */
export type LuckState = { taken: boolean; drunkWith: string; usedOn: string };

export const readLuck = (): LuckState => readState(KEY, { taken: false, drunkWith: "", usedOn: "" });
export const writeLuck = (change: Partial<LuckState>) => writeJson(KEY, { ...readLuck(), ...change });
