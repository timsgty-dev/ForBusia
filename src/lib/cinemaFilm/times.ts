/** The hits of his theme, as in lib/strangerTheme.ts (themeHits): node reads this file too. */
const themeHits = { lamp: 7.73, full: 13.34, midnight: 29.34 } as const;

/*
 * «После титров» is cut to his theme, like the film of the editor: the café
 * lights up on its first hit, he is seen in full on the second, and the cup is
 * lifted off the napkin on the last one. The picture and the things take their
 * seconds from here.
 */

/** The film leader counts down: 3, 2, 1. */
export const LEADER = 5.3;
export const COUNT = [5.45, 6.2, 6.95] as const;
/** The café in the snow, from the street. */
export const CAFE = themeHits.lamp;
/** At his table. */
export const TABLE = themeHits.full;
/** He breaks into squares for a blink. */
export const GLITCHES = [17.25, 25.9] as const;
/** The napkin from above: the pen writes. */
export const NAPKIN = 21.4;
export const WRITE = 22.2;
/** The pen is put away, the hand goes. */
export const DONE = 27.4;
/** The cup is lifted: the ring of coffee is left. */
export const LIFT = themeHits.midnight;

/** After this second nothing moves any more. */
export const FILM_END = 34.5;
