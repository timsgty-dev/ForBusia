/*
 * The film «Одолжил» is cut to 32 seconds of the song (1:36–2:08): the bass
 * goes away, comes back carefully, and then the whole music comes in. The
 * music, the things and the picture all take their seconds from here.
 */

/** The song beats about once a second here. */
export const BEAT = 1;

/** The bass goes away: Yadviga's lamp goes out, only the moon is left. */
export const DARK = 4.45;
/** A huge shadow in a hat crawls over the wall. */
export const SHADOW = DARK + 0.5;
/** The shadow stops above the cookies… and goes past them. */
export const PLATE = 6.6;
export const PAST = 7.6;
/** Close up: the lid of the jar is unscrewed with a creak; gold light comes out. */
export const LID = 8.9;

/** The bass comes back: the shadow bows to the cookies, a polite thief. Yadviga snores. */
export const NOTE = 11.45;
export const BOW = 12.6;
/** He reaches into the jar: the gold light goes into his pocket. */
export const REACH = 14.4;
/** Close up: the glove holds the folded note above the empty jar… */
export const HOLD = 16;
/** …and lets it fall in. */
export const DROP = 18.6;
/** The lid is screwed on again, carefully. */
export const SCREW = 19.4;

/** The whole music: the window flies open, Yadviga opens her eyes and sees only the hat. */
export const BURST = 21.45;
/** Over the roofs, across the moon, a gold trail behind his pocket. */
export const ROOFS = 22.7;
/** The kitchen again, still night: the small steps on the sill fill with snow. */
export const STILL = 25.5;
/** Into the jar: the note unfolds. */
export const JAR = 27;
/** The red words from the newspaper come next to it, and the letters are the same. */
export const COMPARE = 28.6;

/** After this second nothing moves any more. */
export const FILM_END = 31.6;
/** The music fades out by itself after this. */
export const MUSIC_S = 32.28;
