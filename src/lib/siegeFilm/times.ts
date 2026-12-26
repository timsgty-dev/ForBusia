/*
 * The seconds of «Эндокарп», the film that starts the hack. They are the seconds of the author's song
 * (assets/quest/film/siege-theme.mp3, 106 beats a minute), measured by its hits: every cut stands on a beat.
 */
export const BEAT = 0.56605;
export const BAR = BEAT * 4;
/** The bars of the song; bar(0) is the first lonely hit after its first loud part. */
export const bar = (n: number, beats = 0) => 19.22 + n * BAR + beats * BEAT;

/** The first notes: each sends a light along the wires. */
export const NOTES = [0.23, 1.11, 2.54, 4.18, 5.02, 5.62, 6.78, 7.9, 8.76, 9.6] as const;

/* ---------- 1. the wires ---------- */
export const RUSH = bar(-4);
/** Four labels, two beats each. */
export const TAGS = [bar(-3), bar(-3, 2), bar(-2), bar(-2, 2)] as const;
export const ALONE = bar(-1);
/** Four lonely hits: four jumps along the red thread. */
export const THREAD = [bar(0), bar(1), bar(2), bar(3)] as const;

/* ---------- 2. the telephone ---------- */
export const PHONE = bar(4);
export const PHONE_OFF = 36.5;
export const LAST_WORD = 38.75;
export const PALM = 41.25;

/* ---------- 3. the capsules ---------- */
export const EMPTY = 42.95;
export const WAKE = bar(12);
export const HUSH = 54.75;
/** He goes to his chair: boots, shadow, back. */
export const BOOTS = bar(16, 2);
export const SHADOW = bar(17, 2);
export const SITS = bar(19);

/* ---------- 4. the chair ---------- */
export const SCREENS = bar(20);
export const LOOK = 72.5;
export const TYPING = bar(24);
export const FIELD = bar(25);
export const SPLIT = bar(26);
export const CHECK = bar(27);
export const GRANTED = bar(28);
/** The labels go out in the order they were shown. */
export const OUT = [bar(29), bar(29, 2), bar(30), bar(30, 2)] as const;
export const BURN = bar(31);
/** The song holds its breath. */
export const ENTER = 91.3;

/* ---------- 5. the laugh: the strongest hit of the song ---------- */
export const LAUNCH = bar(33);
export const SURGE = bar(33, 1);
export const LAUGH = bar(33, 2);
export const LOW = bar(34);
export const EARS = bar(35);
export const STORM = bar(36);
export const TURN = bar(37);
export const PULL = bar(38);
export const GLASS = [bar(39), bar(40)] as const;
export const DARK = bar(41);
export const EYES = 112.9;
export const FILM_END = 114.6;
