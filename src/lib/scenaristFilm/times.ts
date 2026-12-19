/*
 * «Сценарист» is cut to the author's song from 1:05.0 to its end (scripts/scenarist-film/cut-theme.sh):
 * the second 0 of the film is 1:05.0 of the song. Measured on the song itself (17.12.2026):
 * the quiet fall lasts to 1:23.1, the music comes back at 1:25.0, the heavy bass comes in at
 * 1:35.0, then a beat is about 0.78 s (77 a minute; 32 beats from the bass to the main hit).
 * The breath of silence is 1:55.05–1:56.27, the main hit 1:59.93, the song stops at 2:27.3.
 * The storyboard is docs/quest/scenarist.md. node reads this file too (scripts/film-sounds/scenarist.mjs).
 */

/** Where the film begins in the song. */
export const SONG_FROM = 65;
/** One beat of the song once the bass is in. */
export const BEAT = 0.779;
/** The heavy bass comes in: the beats are counted from here. */
export const BASS = 30;
const beat = (n: number) => Math.round((BASS + n * BEAT) * 100) / 100;

/* ---------- part 1: the silence ---------- */

/** Black: single keys of a typewriter in the dark. */
export const KEYS = [0.5, 1.05, 1.4, 2.05, 2.45] as const;
/** A click: the desk lamp; the room at night, he at the machine, his back to us. */
export const LAMP = 3;
/** Very near: he threads a sheet and types «СЦЕНАРИЙ». */
export const SHEET = 6;
export const SHEET_IN = SHEET + 0.2;
export const WORD = SHEET + 1.3;
/** Below he types a name, goes back and strikes it out with x's. */
export const NAME = 10;
export const NAME_BACK = NAME + 1.9;
export const CROSS = NAME + 2.3;
/** His hands hang over the keys; the clock on the wall: twelve past three. */
export const HOVER = 14;
/** Very near: the second hand of the clock. */
export const CLOCK = 15.6;
/** Him at the machine, from the side: he does not move. */
export const SHADOW = 16.9;

/* ---------- part 2: the run-up ---------- */

/** The type bars go faster and faster, he throws the carriage back. */
export const SPEED = 18.1;
/** The music comes back: the bell of the carriage. */
export const DING = 20;
/** The carriage lever, very near, thrown across. */
export const LEVER = 19.4;
/** Scene after scene on the hits, 2.5 s each: what he types grows out of the dark round him (worlds.ts). */
export const SCENES = [20, 22.5, 25, 27.5] as const;

/* ---------- part 3: the spoiler ---------- */

/** The bass: a new sheet slammed in, «ГЛАВА 4.» at once, then a letter on every half beat. */
export const CHAPTER = BASS;
export const CHAPTER_WORD = beat(1);
export const HALF = BEAT / 2;
/** He raises his cup to it; the name stays in the frame. */
export const SIP = 35;
/** The cipher flies round him as a storm, faster and faster. */
export const FAST = 38;
/** The fast part is cut every two beats: from behind, his hands, his face in the dark, from below, the clock, from behind. */
export const FAST_CUTS = [FAST, beat(12), beat(14), beat(16), beat(18), beat(20)] as const;
/** The lamp blinks on the peaks of the bass. */
export const PEAKS = [36.5, 41.5, 45.5] as const;
/** He stops in the middle of a line: the storm hangs in the air. */
export const STOP = 46.3;
/** Almost silence; the lamp hums. */
export const BREATH = 50.05;
/** The first sound after it: he tears the sheet out, crumples it… */
export const TEAR = 51.27;
export const CRUMPLE = TEAR + 0.35;
/** …and throws it: the ball flies through the light of the lamp, slowly. */
export const THROW = 53.1;
/** The main hit of the song: into the basket. */
export const HIT = 54.93;

/* ---------- the end ---------- */

/** The camera rises out of the basket: he types again, calmly, the stack grows. */
export const STACK = 58;
/** Near: him at the machine from the side, calm. */
export const CALM = 60.4;
/** An empty sheet on the top; he gets up and puts on the coat and the hat. */
export const BLANK = 63;
export const STAND = BLANK + 1.6;
export const COAT = BLANK + 2.4;
export const HAT = BLANK + 4.1;
/** He switches the lamp off on a strong beat; the stack stays white in the dark. */
export const LAMP_OFF = beat(49);
/** In the dark a door opens: a slice of light from the stairs, his hat in it, and it shuts. */
export const DOOR = 69.6;
export const DOOR_SHUT = 70.9;
/** Morning, the hall where they saw his film: the script on her seat. */
export const MORNING = 72;
/** Near: the script on her seat. */
export const SCRIPT = 76;
/** The music fades out. */
export const FADE = 79.2;

/** After this second nothing moves any more: the song stops. */
export const FILM_END = 82.3;

/** Seconds into scene 2: the cameras in the market go off. */
export const FLASHES = [0.45, 0.78, 1.02, 1.32, 1.55, 1.78, 1.96, 2.12, 2.27] as const;
/** Seconds into scene 3: the red pencil goes across the frame. */
export const SLASHES = [0.62, 1.12, 1.62, 2.02] as const;
