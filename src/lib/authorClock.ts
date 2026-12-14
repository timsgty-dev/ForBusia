/**
 * For the author only: the app on this computer can live on another day.
 * The whole app asks Date for the time, so it is enough to move Date itself.
 * On the site nothing here works: every call is behind import.meta.env.DEV.
 */
const KEY = "kotik.author.clock.v1";

const RealDate = Date;

/** How far the clock is moved, milliseconds. */
export function clockShift(): number {
  if (!import.meta.env.DEV) return 0;
  return Number(window.localStorage.getItem(KEY)) || 0;
}

/** On another day the app is as strict as on her phone: what is closed is closed. */
export const isClockMoved = () => clockShift() !== 0;

export const realNow = () => RealDate.now();

/** Works after the next reload; 0 is today. */
export function setClockShift(shift: number) {
  if (shift) window.localStorage.setItem(KEY, String(Math.round(shift)));
  else window.localStorage.removeItem(KEY);
}

const JUMP_KEY = "kotik.author.jump";

export const markAuthorJump = () => window.sessionStorage.setItem(JUMP_KEY, "1");

/** True once, right after the reload made by the author's menu. */
export function takeAuthorJump(): boolean {
  const jumped = window.sessionStorage.getItem(JUMP_KEY) !== null;
  window.sessionStorage.removeItem(JUMP_KEY);
  return jumped;
}

/** Call once, before the app starts. */
export function installAuthorClock() {
  const shift = clockShift();
  if (!shift) return;
  const now = () => RealDate.now() + shift;
  window.Date = new Proxy(RealDate, {
    construct: (target, args, newTarget) =>
      Reflect.construct(target, args.length ? args : [now()], newTarget),
    apply: () => new RealDate(now()).toString(),
    get: (target, key) => (key === "now" ? now : Reflect.get(target, key)),
  });
}
