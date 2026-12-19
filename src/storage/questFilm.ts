import { readObject, writeJson } from "./json";

const KEY = "kotik.quest.film.v1";

/** The side task after chapter 3: his favourite film, watched at home. Photo: see lib/paperPhotos. */
export type FilmState = {
  invited: boolean;
  /** His three conditions are accepted: the sealed predictions are on the table. */
  ready: boolean;
  /** The cord was pulled: the film is on. */
  startedAt?: number;
  endedAt?: number;
  /** The opened predictions, by id: did it come true. */
  marks: Record<string, boolean>;
  /** The score was seen. */
  judged: boolean;
  photo?: string;
  /** The scene after the credits was watched to its last button. */
  sceneSeen: boolean;
  /** The empty page is shaded, the digits show. */
  rubbed: boolean;
  /** She has read the digits. */
  read: boolean;
  pinned: boolean;
};

export const freshFilm: FilmState = {
  invited: false,
  ready: false,
  marks: {},
  judged: false,
  sceneSeen: false,
  rubbed: false,
  read: false,
  pinned: false,
};

export function readFilm(): FilmState {
  return { ...freshFilm, ...readObject(KEY) };
}

/** False when the phone has no room left. */
export function writeFilm(change: Partial<FilmState>): boolean {
  return writeJson(KEY, { ...readFilm(), ...change });
}

/** For the author's menu: starts again from this. */
export function resetFilm(state: Partial<FilmState>) {
  window.localStorage.setItem(KEY, JSON.stringify({ ...freshFilm, ...state }));
}
