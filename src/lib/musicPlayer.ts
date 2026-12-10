import { hrefFor } from "../hooks/useRoute";
import { playMusicBox } from "./musicBox";

/**
 * The one music box of the app. It starts on the home screen, while the
 * snowmen run, and keeps playing on the events screen; it falls silent when
 * the events are left or the app goes to the background.
 */

const OFF_KEY = "kotik.music.off.v1";

let stopSound: (() => void) | null = null;
const listeners = new Set<() => void>();

export function subscribeMusic(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const isMusicPlaying = () => stopSound !== null;

const onRoute = () => {
  if (window.location.hash !== hrefFor({ name: "events" })) stop();
};
const onVisibility = () => {
  if (document.visibilityState === "hidden") stop();
};

function start() {
  if (stopSound) return;
  stopSound = playMusicBox();
  window.addEventListener("hashchange", onRoute);
  window.addEventListener("pagehide", stop);
  document.addEventListener("visibilitychange", onVisibility);
  listeners.forEach((listener) => listener());
}

function stop() {
  if (!stopSound) return;
  stopSound();
  stopSound = null;
  window.removeEventListener("hashchange", onRoute);
  window.removeEventListener("pagehide", stop);
  document.removeEventListener("visibilitychange", onVisibility);
  listeners.forEach((listener) => listener());
}

/** Starts the music unless it was switched off on the gramophone. Needs a tap. */
export function startMusicIfWanted() {
  try {
    if (window.localStorage.getItem(OFF_KEY) === "1") return;
  } catch {
    // storage may be unavailable (private mode)
  }
  start();
}

/** The gramophone: the choice is remembered for the next visits. */
export function toggleMusic() {
  const turnOff = isMusicPlaying();
  if (turnOff) stop();
  else start();
  try {
    if (turnOff) window.localStorage.setItem(OFF_KEY, "1");
    else window.localStorage.removeItem(OFF_KEY);
  } catch {
    // the choice just won't be remembered
  }
}
