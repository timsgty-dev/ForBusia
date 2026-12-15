/*
 * The film «Одолжил» is cut to 32 seconds of the song (1:36–2:08): the bass
 * goes away, comes back carefully, and then the whole music comes in. The
 * music, the things and the picture all take their seconds from here.
 */

/** The song beats about once a second here. */
export const BEAT = 1;

/** The bass goes away: Yadviga puts the light out, only the moon is left. */
export const DARK = 4.45;
/** A huge shadow in a hat crawls over the wall. */
export const SHADOW = DARK + 0.5;
/** The shadow stops above the cookies… and goes past them. */
export const PLATE = 6.6;
export const PAST = 7.6;
/** Close up: the lid of the jar is unscrewed with a creak. */
export const LID = 8.9;

/** The bass comes back: the shadow bows to the cookies, a polite thief. */
export const NOTE = 11.45;
export const BOW = 12.6;
/** He reaches for the jar again. */
export const REACH = 14.4;
/** Close up: the glove holds the folded note above the open jar… */
export const HOLD = 16;
/** …and lets it fall in. */
export const DROP = 18.6;
/** The lid is screwed on again, carefully. */
export const SCREW = 19.4;

/** The whole music: the window flies open. */
export const BURST = 21.45;
/** Over the roofs, across the moon. */
export const ROOFS = 22.7;
/** The night in the kitchen turns into a pink morning. */
export const DAWN = 25.5;
/** Into the jar: the note unfolds. */
export const JAR = 28;

/** After this second nothing moves any more. */
export const FILM_END = 30.4;
/** The music fades out by itself after this. */
export const MUSIC_S = 32.28;
