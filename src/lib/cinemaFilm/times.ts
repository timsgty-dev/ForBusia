/*
 * «После титров» is cut to its own music, the author's song from its start to 1:41
 * (scripts/cinema-film/cut-theme.sh), which comes in 3 s after the film begins. The
 * hall and the leader play over its quiet start; the «1» of the leader runs into its
 * first drop (0:16); the talk at the table falls into its quiet middle (0:48–1:02);
 * after a breath of silence the second drop (1:02.6) slams the name of the project.
 * A bar is 2 s. node reads this file too (scripts/film-sounds/cinema.mjs).
 */

/** The song comes in this many seconds after the film begins. */
export const SONG_LEAD = 3;
const song = (second: number) => Math.round((second + SONG_LEAD) * 100) / 100;

/* ---------- act 1: the hall ---------- */

/** From behind the two of them: the credits roll on the big screen. */
export const BACKS = 0;
/** From the screen: the two snowmen in its light. */
export const FACES = song(3.98);
/** The lamps of the hall come up: the session is over. */
export const LIGHTS_UP = song(6.98);
/** They hop off their seats and to the aisle. */
export const RISE = song(7.98);
export const UP = song(9.98);
/** Every light goes out at once. */
export const BLACKOUT = song(11.48);
/** The projector starts again by itself: its beam finds them. */
export const BEAM = song(12.48);
/** The first drop of the song. */
export const DROP = song(15.98);
/** The old leader counts down: 3, 2, 1, and the «1» runs into the drop. */
export const COUNT = [DROP - 3, DROP - 2, DROP - 1] as const;
export const LEADER = COUNT[0] - 0.25;
/** The film burns through just before the drop. */
export const BURN = DROP - 0.4;

/* ---------- act 2: the café ---------- */

/** A cup steams in the dark, a lamp lights up over it: the title. */
export const TITLE = DROP;
/** The café in the snow, from the street; a tram crosses the frame. */
export const STREET = song(17.98);
export const TRAM = STREET + 2.4;
/** His table: he is not alone, a little one sits across from him. */
export const TABLE = song(21.98);
/** His profile against the window: he drinks. */
export const SIP = song(25.98);
/** The napkin from above: the red pen writes. */
export const NAPKIN = song(29.98);
export const WRITE = NAPKIN + 0.4;
export const CLOSER = song(33.98);
export const DONE = song(37.3);
/** Over the little one's shoulder: him across the table. */
export const OVER = song(37.98);
/** The two of them through the frosted window. */
export const WINDOW = song(41.98);

/* ---------- the talk, in the quiet middle of the song ---------- */

/** The little one, dark against the window: his worry. */
export const WORRY = song(47.98);
/** Only the brim of the hat, and the lamp swinging. */
export const BRIM = song(51.98);
/** The little one again: there is no way out. */
export const NO_WAY = song(55.98);
/** The dark under the brim, and a grin in it. */
/** Cut on his first breath of a laugh, half a second before the hit that opens the smile. */
export const GRIN = song(59.48);
export const GRIN_SHOWS = song(60.34);
/** A breath of silence in the song. */
export const HUSH = song(62.4);
/** The second drop: the name of the project. */
export const PROJECT = song(62.62);
/** The camera flies up over the city. */
export const CITY = song(68.62);

/* ---------- the napkin and the end ---------- */

/** From the side, very near: the cup is lifted, a drop gathers on its bottom. */
export const LIFT = song(74.62);
/** The napkin from above again: the drops fall, the biggest on a bar of the song. */
export const DRIPS_SHOT = song(78.62);
export const DRIPS = [song(79.2), song(79.9), song(80.62)] as const;
/** He gets up and goes out into the snow; the little one stays. */
export const LEAVE = song(82.62);
/** Outside the café: the tram comes in, stops at the door, he gets in, it goes. */
export const TRAM_COMES = LEAVE + 2.3;
export const TRAM_STOPS = LEAVE + 4.1;
export const BOARD = LEAVE + 4.5;
export const TRAM_GOES = LEAVE + 6.2;
/** He breaks into squares for a blink. */
export const GLITCHES = [song(28.0), song(35.2), song(88.2)] as const;
/** The last look: the napkin under the lamp, what is left on it. */
export const LAST = song(90.62);
/** The song turns quiet. */
export const QUIET = song(96);

/** After this second nothing moves any more. */
export const FILM_END = song(101);
