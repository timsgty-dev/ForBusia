import type { ShotId } from "../config/questCase";
import { readObject, writeJson } from "./json";

const KEY = "kotik.quest.case.v1";

/** Where she is in Орешек's tutorial on the board. */
export type CaseStep = "board" | "hello" | "envelope" | "useful" | "filed" | "chat" | "done";

export type CaseState = {
  /** The prologue was watched to its last button: now «Начать» leads to the board. */
  opened: boolean;
  step: CaseStep;
  photos: Partial<Record<ShotId, string>>;
};

const fresh: CaseState = { opened: false, step: "board", photos: {} };

export function readCase(): CaseState {
  const state: CaseState = { ...fresh, ...readObject(KEY) };
  // an older draft also asked for a photo of the seal
  return (state.step as string) === "wax" ? { ...state, step: "useful" } : state;
}

/** False when the phone has no room left for the photo. */
export function writeCase(state: CaseState): boolean {
  return writeJson(KEY, state);
}
