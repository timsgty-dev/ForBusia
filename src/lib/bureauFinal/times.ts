/*
 * The seconds of the last film of the Bureau, «Последний этаж». They are the seconds of the song
 * itself (assets/quest/film/bureau-final-theme.mp3, 80 beats a minute), measured by its hits.
 * Part 1 is 0…PART1_END, then she looks round the room and signs; part 2 is PART2…FILM_END.
 */
export const BEAT = 0.75;
/** Half beats from the first sound: every cut stands on one of them. */
export const half = (n: number) => 0.698 + n * (BEAT / 2);

/* ---------- part 1 ---------- */
/** Four strips with four faces, one on every half beat. */
export const SQUAD = half(4);
export const HOUSE = half(8);
export const HALLWAY = half(16);
/** The secretary jumps up from under his counter, then they go through it. */
export const GUARD = half(21);
export const GUARD_END = half(24);
export const CRASH = half(27);
/** The song holds its breath: they stand before the doors. */
export const STOP = 11.2;
export const BURST = 12.55;
export const INSIDE = half(40);
export const CLUES = [half(48), half(51), half(54)];
export const RAISE = half(56);
export const SLAM = 23.1;
/** The chair begins to turn. */
export const TURN = 23.55;
export const CAT = 24.6;
export const RUB = half(70);
export const PART1_END = 29.4;

/* ---------- part 2 ---------- */
export const PART2 = 29.95;
/** The four strokes of her signature, one for every phrase of the song. */
export const STROKES = [PART2, half(95), half(111), half(127)];
/** The pen leaves the paper and the line flies to the house. */
export const FLIGHTS = [31.6, half(99), half(115), half(131)];
export const LOCKS = [half(87), half(102), half(118), half(134)];
/** Four quick hits: four houses. */
export const PANELS = [53.2, 53.5, 53.77, 53.98];
export const BLANK = 55.28;
export const SEARCH = [half(152), half(160), half(168)];
export const CUTS = [66.72, 67.27, 67.84, 68.4, 69.73, 70.28, 70.83, 71.38];
/** Almost silence: the stamp is over the paper, the film waits for her. */
export const RAISED = 71.76;
export const HOLD = 72.9;
export const RESUME = 73.3;
export const STAMP = 73.47;
export const JAR = 74.22;
/** The strings over the cork snap, then it flies out. */
export const STRINGS = [half(198), half(199)];
export const POP = half(200);
/** The colours leave the house and come down upon the town. */
export const OUT = half(203);
export const BRIDGE = half(212);
export const TRAM = half(218);
export const TOWERS = half(226);
export const MARKET = half(234);
export const FORM = half(242);
export const FACES = [half(250), half(252), half(254), half(256)];
export const AWAY = half(258);
/** The doors have shut, the song falls. */
export const SHUT = 105.69;
export const STEP = 107.1;
export const CAGE = half(289);
export const BUTTONS = half(294);
export const SIXTH = half(296);
/**
 * From here the song is put together again (scripts/film-sounds/bureau-final-song.mjs): under the floor
 * it is only a pulse, with the fall its strongest part comes back, below the lift its quiet one.
 */
export const PRESS = half(300);
/** The rope gives way strand by strand, on the beats. */
export const SNAPS = [half(302), half(304), half(306)];
export const LET_GO = half(308);
/** Inside the falling lift; then the bowler finds the head. */
export const WEIGHTLESS = half(312);
export const HAT_ON = half(318);
/** We look down after it. */
export const SHAFT = half(320);
export const DING = half(324);
export const FILM_END = 126.7;
