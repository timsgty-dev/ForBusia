/*
 * «Гномы гадают» is cut to the author's song, put together anew (scripts/gnomes-film/
 * cut-theme.sh): its quiet part and long climb come first, its own beginning, the two
 * hardest hits of the song, is kept for «с ней». The song has no steady beat, so every
 * second here is a hit that was measured in it. node reads this file too
 * (scripts/film-sounds/gnomes.mjs). The storyboard: docs/quest/gnomes-guess.md.
 */

/* ---------- 1. the chair ---------- */

/** Her photo of the third chair. */
export const PHOTO = 1.4;
/** The light in the photo goes out, only the chair stays. */
export const PHOTO_DIES = 5;
/** The high voices of the song come in: the chair grows into a throne. */
export const GROW = 8.2;
export const THRONE = 11.4;

/* ---------- 2. the wall ---------- */

/** Three hits: the candles catch fire and the shadows get up. */
export const CANDLES = [13.4, 14.2, 14.8] as const;
/** The camera turns away to the wall. */
export const WALL = 15.8;
/** It comes to: the photo, the prizes, the pigeon, the map, the hooks. */
export const STATIONS = [16.2, 18.7, 21.4, 24.5, 27.9] as const;
export const FLAME = 30.3;

/* ---------- 3. silence ---------- */

/** He shouts, and the music itself stops. */
export const SHOUT = 31.2;
export const COIN_FALLS = 32.5;
/** The bass comes back: from the middle of the table along his shadow to him. */
export const SLIDE = 33;
export const PAPA = 35.9;
/** He nods at the empty throne. */
export const PAPA_NODS = 38.9;

/* ---------- 4. the grounds ---------- */

export const CUP = 39.75;
/** The book of fortunes comes up behind the table; its cover is thrown open. */
export const BOOK = 40.75;
export const BOOK_OPENS = 41.95;
/** Three rounds with the cup, then «and one, and two» and it flies. */
export const SWIRL = 42.75;
export const HEAVE = 46.35;
/** It comes down on its saucer, bottom up. */
export const TIP = 48.1;
export const KNOCK = [49.05, 49.3] as const;
export const LIFT = 49.75;
/** The cup shows its inside, and the camera goes into it. */
export const DIVE = 51.4;
export const BOOT = 52.5;
export const CAKE = 54.9;
export const HUSH = 57.2;
export const CITY = 59.4;
export const DOORS = 63;
export const LAST_DOOR = 68.4;
/** The peak of the long climb: the door fills the frame. */
export const DOOR_UP = 72.95;
export const INSIDE = 76.5;

/* ---------- 5. the reporter ---------- */

/** The song breaks off. */
export const BREAK = 78.85;
export const VOICE = 81;
export const TURN = 82.8;
/** One lonely low hit: he takes a step. */
export const STEP = 84.6;
export const NEAR = 86;
/** The first hit of the song: light in his face, «…с ней». */
export const HER = 88.55;
/** The second and harder one: his newspaper, his title. */
export const STAMP = 90;
export const STAMP_BURNS = 92.8;
export const PAIR = 93.3;
export const FEAR = 96;
export const ANSWER = 97.7;
/** The last hit: the smile from chapter 3. */
export const SMILE = 100.05;
export const BOTH = 101;
export const EMPTY = 104.5;

/** After this second nothing moves any more. */
export const FILM_END = 107.5;
