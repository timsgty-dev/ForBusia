const KEY = "kotik.events.unwrapped.v1";

/** Whether the gift-wrapped «События» card has already been opened here. */
export function readEventsUnwrapped(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function writeEventsUnwrapped() {
  try {
    window.localStorage.setItem(KEY, "1");
  } catch {
    // storage may be unavailable (private mode) — the card gets wrapped again
  }
}

const YARN_KEY = "kotik.events.yarn.v1";

/** Whether she has already sent the ball of yarn over the map herself. */
export function readYarnPlayed(): boolean {
  try {
    return window.localStorage.getItem(YARN_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeYarnPlayed() {
  try {
    window.localStorage.setItem(YARN_KEY, "1");
  } catch {
    // storage may be unavailable (private mode) — it waits for her again
  }
}
