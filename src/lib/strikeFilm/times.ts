/*
 * The seconds of the film after «Сейчас!», the end of chapter 5. It goes to the whole of «Pursuit» by Scott Buckley,
 * from its first sound to its last (scripts/strike-film/place.mjs), so a second of the film is a second of the song.
 * Its shape: 0 out of silence it swells; 8.48 a blow, then it waits; 21.4 it holds its breath; 21.96 the drums, 1.5 s to a bar;
 * 40 only strings, with a deep drum at 42.94, 46 and 48.94; 51.94 the drums again; 58.1 a low quiet pulse that grows;
 * 79–80.4 not a sound; 80.44 the drums, louder; 94.3 a chord; 95.5 quiet, with a pulse; 110 almost nothing; 113 it rises;
 * 118.72 the whole orchestra, 3 s to a wave; 139.6 it breaks off; 146.78 a chord; 152.4 the last one; from 154 it dies away.
 */

/* ---------- 1. the quiet before the fight ---------- */
/** A snowflake falls through the whole city and lands on the brim of his hat. */
export const FLAKE = 0.6;
export const LANDS = 8.48;
/** Eyes open in the dark of the arcades, a pair for each of the five. */
export const EYES = [13.32, 14.02, 14.82, 15.38, 15.92];
/** She strikes a match; the wick takes it; she lifts the lantern: the sign. */
export const MATCH = 16.34;
export const WICK = 17.82;
export const LIFT = 19.34;
export const HOLD = 21.4;

/* ---------- 2. «Сейчас!» ---------- */
/** One strip of the screen for each of the five; all stay on the screen. */
export const STRIPS = [21.96, 23.82, 25.32, 26.82, 28.32];
export const DIVE = 29.82;
/** Through his eyes: a gnome, half a turn, a quarter, half a turn, and up. */
export const LOOKS = [31.32, 32.82, 34.32, 35.82];
export const DARTS = [37.32, 37.7, 38.08, 38.44];
export const LOOK_UP = 38.82;
export const TOWER = 40;
export const SPEECH = 42.94;
export const CITY = 46;
export const WINDOWS = [46, 46.5, 46.96, 47.42, 47.8];
export const DOOM = 48.94;

/* ---------- 3. the friends of the revolt ---------- */
export const RADIO = 51.94;
export const COACH = 53.82;
export const WHISTLE = 54.38;
export const PAINT = 55.32;
export const PAPERS = 56.82;
/** The loophole. The storm settles and he still stands there; she touches him, and he is only a heap of envelopes. */
export const SETTLE = 58.1;
export const TOUCH = 58.9;
/** Under them there was an open hatch: a glove pulls the cover shut; and behind their backs another one opens. */
export const HATCH = 59.5;
export const SHUT = 60.1;
export const BEHIND = 60.36;

/* ---------- 4. the chase, through her eyes ---------- */
/** Quiet at first: they talk on the run. */
export const HUNT = 61.42;
/** He looks back at the ones who «went after him»; the song is silent, and there is nobody. */
export const LOOKS_BACK = 77.6;
export const HUSH = 79;
export const CHASE = 80.44;
/** The bars of the loud part. */
export const BARS = [82.32, 83.82, 85.32, 86.82, 88.32, 89.82, 91.32, 92.82];
export const JUMP = 94.32;

/* ---------- 5. the dead end ---------- */
export const WALL = 96.3;
export const NEARER = 98.14;
export const STEPS = [98.14, 98.92, 99.64, 100.42];
export const VOICE = 101.14;
export const BREAKS = 102.94;
export const SECOND = 105.3;
export const GNOMES = 107.9;
export const QUARREL = 109.9;
export const QUARREL_2 = 111.7;
export const SWELL = 113.4;
export const SPLIT = 115;
export const STRAIN = 116.6;

/* ---------- 6. the coat ---------- */
export const RIP = 118.72;
export const HAT = 121.7;
/** Every button rings on its own note. */
export const BUTTONS = [122.08, 122.64, 123.2, 123.76, 124.32];
/** The hat goes up over the city, and the whole city sees. */
export const FLY = 124.9;
export const FALL = 127.7;
export const REVEAL = 129.3;
/** The same five strips, now with other faces. */
export const FACES = [132.2, 132.76, 133.32, 133.88, 134.44];
/** The four of the revolt take off their bands. */
export const BANDS = 135.2;
export const BAND_FALLS = [135.9, 136.3, 136.7, 137.1];
/** The first band is torn off close to us, the rest fly on one heap. */
export const BAND_HEAP = 136.12;
/** Everybody closes round the two. */
export const CLOSE = 137.5;

/* ---------- 7. the towel ---------- */
export const STILL = 139.7;
export const HELLO = 141.6;
/** A lump of snow falls from the rope, a peg creaks… */
export const PEG = 144.6;
/** …and the towel unrolls all by itself. */
export const TOWEL = 146.78;
export const STAMP = 153;

/* ---------- 8. home ---------- */
export const LEAVE = 154.7;
export const HAT_COMES = 158.9;
export const HAT_LANDS = 161.2;
export const BELL = 162;
export const BLACK = 162.6;
export const CUT = 164.9;
export const FILM_END = 165.6;

/** How many steps have been made: one on every beat, 0.375 s. */
export const strides = (t: number) => (t < CHASE - 0.9 ? (t - 62.5) / 0.375 : (t - 82.32) / 0.375);

/** The blows of the song and how strong they are. */
const bars = (from: number, to: number, power: number) => Array.from({ length: Math.round((to - from) / 1.5) + 1 }, (_, i): [number, number][] => [[from + i * 1.5, power], [from + i * 1.5 + 0.56, power * 0.55], [from + i * 1.5 + 1.12, power * 0.4]]).flat();
export const BLOWS: readonly (readonly [at: number, power: number])[] = [
  [8.48, 0.4], [16.34, 0.25], [21.96, 1.1], ...bars(22.32, 38.82, 0.5), [42.94, 0.7], [46, 0.8], [48.94, 0.8], [51.94, 1.1], ...bars(52.32, 56.82, 0.5),
  [80.44, 1.2], ...bars(80.82, 92.82, 0.55), [94.32, 1.1], [118.72, 1.2], [120.2, 0.5], [120.8, 0.5], [121.7, 0.8], [123.2, 0.4], [124.7, 0.7], [126.2, 0.4], [126.8, 0.5], [127.7, 0.8], [129.3, 1], [130.5, 0.5],
  [132.2, 0.8], [133.7, 0.4], [135.2, 0.5], [136.1, 0.4], [138.3, 0.5], [146.78, 1.1], [148.2, 0.4], [153, 1],
];
