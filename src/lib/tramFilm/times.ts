/*
 * The film «Последний рейс» is cut to 28 seconds of its song at 91 beats a
 * minute: the ride, a sudden silence, a build without bass and the drop at
 * HIT. The music, the things and the picture all take their seconds from here.
 */

export const BEAT = 60 / 91;
/** The drop after the silence: the machine punches the ticket. */
export const HIT = 16 * BEAT;

/** Where every shot begins. */
export const INSIDE = 4 * BEAT;
export const BRAKE = 8 * BEAT;
/** The music breaks off: all the lights go out. */
export const DARK = 5.86;
/** Six beats of the build: a street lamp passes the mirror on each of them. */
export const MIRROR = HIT - 6 * BEAT;
export const FLIGHT = HIT + 2 * BEAT;
export const CAB = HIT + 8 * BEAT;
export const STOP = HIT + 16 * BEAT;
/** The last strong hit of the cut: the ticket lands in front of her. */
export const LAST = 26.69;

/** After this second nothing moves any more. */
export const FILM_END = LAST + 2;
