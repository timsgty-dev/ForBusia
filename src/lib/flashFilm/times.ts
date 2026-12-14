/*
 * The film «Вспышка» is cut to one minute of the song at 127 beats a minute: a
 * run up to the break, the break itself, the drop, and then the quiet end of the
 * song with its last lonely hit. The music, the things and the picture all take
 * their seconds from here.
 */

export const BEAT = 60 / 127;
/** The drop after the silence: all the cameras go off at once. */
export const HIT = 32 * BEAT;

/** Where every shot begins. */
export const DARKROOM = 8 * BEAT;
export const CHASE = 16 * BEAT;
export const SQUARE = 24 * BEAT;
export const VOLLEY = HIT + 4 * BEAT;
export const STILL = HIT + 12 * BEAT;
export const PULL = HIT + 20 * BEAT;
export const SERIES = HIT + 28 * BEAT;
export const PICTURE = HIT + 32 * BEAT;

/** The two hits before the silence put out the two last lights. */
export const OUT_1 = HIT - 2.81;
export const OUT_2 = HIT - 2.35;
/** One click in the dark, then the red lights of the cameras. */
export const CLICK = HIT - 1.55;
export const EYES = HIT - 1.24;
/** The last hit of the song: the thread closes into a heart. */
export const HEART = PICTURE + 12 * BEAT;

/** After this second nothing moves any more. */
export const FILM_END = HEART + 1.7;
