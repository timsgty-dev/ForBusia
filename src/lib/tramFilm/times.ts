/*
 * The film «Последний рейс» is cut to its song (0:55.4–1:25.4, then the last hit
 * of the drop at 2:02.7 and the quiet end after it). The song has no even grid of
 * beats that the eye could follow, so the moments are taken from its hits as they
 * are. The music, the things and the picture all take their seconds from here.
 */

/** Where every shot begins. */
export const INSIDE = 4.01;
export const MIRROR = 7.1;
/** The quick cuts: the glove, the machine, the sign, the hat. */
export const CUTS = [12.2, 13.07, 13.64, 14.27] as const;
/** The music breaks off: all the lights of the car go out. */
export const DARK = 15.4;
/** The music starts to climb back. */
export const RISE = 16.9;
/** The drop: the tram rushes past him at the stop. */
export const HIT = 18.52;
/** The hits of the drop: a window of the tram flashes on each. */
export const PASS_HITS = [18.52, 19.15, 19.63, 20.02, 20.61, 21.34, 21.76, 22.32, 23.08, 23.52] as const;
export const WALK = 24.3;
export const SEAT = 27.51;
/** The last hit of the drop; after it the music is quiet. */
export const LAST = 29.98;
export const QUIET = 30.48;
/** The stamp comes down on the ticket. */
export const STAMP = 31.3;

/** After this second nothing moves any more. */
export const FILM_END = 36.2;
