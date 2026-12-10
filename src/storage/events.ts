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
