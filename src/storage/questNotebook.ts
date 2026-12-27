import { readState, writeJson } from "./json";

const KEY = "kotik.quest.notebook.v1";

/** What the notebook on the tasks tab remembers: her plan for the day and her pencil marks. */
export type NotebookState = {
  /** Open tasks she has already seen here: the rest are news. */
  known: string[];
  /** Done tasks she has crossed out. */
  crossed: string[];
  /** The day of the plan: yesterday's plan is wiped. */
  day: string;
  plan: string[];
  /** Daily things she has taken the coins for today. */
  paid: string[];
  /** False until the first visit: what was done before the notebook is crossed out already. */
  begun: boolean;
  /** Seen in «Фракции»: facts, people, stamps. */
  met: string[];
};

const fresh: NotebookState = { known: [], crossed: [], day: "", plan: [], paid: [], begun: false, met: [] };

export function readNotebook(): NotebookState {
  const state = readState(KEY, fresh);
  return state.day === new Date().toDateString() ? state : { ...state, plan: [], paid: [] };
}

export function writeNotebook(change: Partial<NotebookState>) {
  writeJson(KEY, { ...readNotebook(), day: new Date().toDateString(), ...change });
}
