import { appConfig } from "../config/app";
import { questCinema, withMovies } from "../config/questCinema";
import { lastScene, predictions, questFilm, script, scriptEvidence } from "../config/questFilm";
import type { Evidence } from "../config/questIdeas";
import { readCinema } from "../storage/questCinema";
import { readFilm, type FilmState } from "../storage/questFilm";
import { readPupil } from "../storage/questPupils";
import { readTram } from "../storage/questTram";
import { readYadviga } from "../storage/questYadviga";
import { isCinemaOpen } from "./questCinema";
import { swapOf } from "./questYadviga";

/** The task comes with the napkin: his favourite film is written on it. */
export const isFilmOpen = () => isCinemaOpen() && readCinema().pinned;

export type FilmStage = "invite" | "rules" | "sealed" | "show" | "open" | "photo" | "after" | "script";

export function filmStage(film: FilmState): FilmStage {
  if (!film.invited) return "invite";
  if (!film.ready) return "rules";
  if (!film.startedAt) return "sealed";
  if (!film.endedAt) return "show";
  if (!film.judged) return "open";
  if (!film.photo) return "photo";
  return film.sceneSeen ? "script" : "after";
}

/** Gosha has taught her his cipher: the digits on the empty page can be read. */
export const knowsCipher = () => readPupil("pupil-gosha").played;

/** The digits wait for her, and she can read them now. */
export const canReadDigits = (film: FilmState) => film.rubbed && !film.read && knowsCipher();

/** What Орешек reminds of; loud when it is news. Null when there is nothing to do. */
export function filmCall(): { text: string; answer: string; quiet: boolean } | null {
  if (!isFilmOpen()) return null;
  const film = readFilm();
  const n = questFilm.nut;
  const stage = filmStage(film);
  if (film.pinned) {
    return canReadDigits(film) ? { text: n.cipher, answer: n.cipherAnswer, quiet: false } : null;
  }
  if (stage === "invite") return { text: n.lead, answer: n.leadAnswer, quiet: false };
  if (stage === "open") return { text: n.open, answer: n.openAnswer, quiet: true };
  if (stage === "script") return { text: n.pin, answer: n.pinAnswer, quiet: false };
  return { text: n.waiting, answer: n.waitingAnswer, quiet: true };
}

/** Her seat of chapter 3: the script was lying there. */
export function seatText(): string {
  const { seats } = readCinema();
  return seats ? `Ряд ${seats.row}, место\u00a0${seats.a}` : "Рядом с ним";
}

export const filmClues = (): Evidence[] =>
  readFilm().pinned
    ? [
        {
          ...scriptEvidence,
          facts: scriptEvidence.facts.map(([label, value]) => [label, value.replace("{seat}", seatText().toLowerCase())]),
          id: "script",
          look: "script",
          side: true,
        },
      ]
    : [];

/** The scenes of the script, filled with what has really happened to them. */
export function scriptScenes() {
  const cinema = readCinema();
  const tram = readTram();
  const kitchen = readYadviga();
  const done = { tram: Boolean(tram.endedAt), yadviga: Boolean(kitchen.bakedAt) };
  const values: Record<string, string> = {
    line: String(tram.line ?? ""),
    swap: swapOf(kitchen).title.toLowerCase(),
    row: String(cinema.seats?.row ?? ""),
    a: String(cinema.seats?.a ?? ""),
    b: String(cinema.seats?.b ?? ""),
    snack: questCinema.snack.options.find(({ id }) => id === cinema.snack)?.credit ?? "",
  };
  const fill = (text: string) => text.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
  return script
    .filter(({ need }) => !need || done[need])
    .map((scene) => ({ ...scene, heading: fill(scene.heading), text: scene.text.map(fill) }));
}

const inZone = (at: number, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("ru-RU", { timeZone: appConfig.timeZone, ...options }).format(at);

/** The evening that has just ended, as he typed it. */
export function eveningText(film: FilmState): string {
  const at = film.startedAt ?? Date.now();
  return withMovies(lastScene.text)
    .replace("{date}", inZone(at, { day: "numeric", month: "long" }))
    .replace("{time}", inZone(at, { hour: "2-digit", minute: "2-digit" }));
}

/** His line at the end of the film was really said. */
export const wasSaid = (film: FilmState) => predictions.some(({ id, said }) => said && film.marks[id]);

export const hits = (film: FilmState) => predictions.filter(({ id }) => film.marks[id]).length;

/** «1 час 5 минут» */
export function howLong(ms: number): string {
  const all = Math.max(0, Math.floor(ms / 60_000));
  const form = (n: number, [one, few, many]: [string, string, string]) => {
    const tens = n % 100;
    const last = n % 10;
    if (tens > 10 && tens < 15) return `${n} ${many}`;
    return `${n} ${last === 1 ? one : last > 1 && last < 5 ? few : many}`;
  };
  const hours = Math.floor(all / 60);
  const minutes = form(all % 60, ["минута", "минуты", "минут"]);
  return hours ? `${form(hours, ["час", "часа", "часов"])} ${minutes}` : minutes;
}
