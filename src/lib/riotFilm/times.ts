/*
 * The seconds of «Бунт», the film that starts chapter 5. They are the seconds of its song as scripts/riot-film/place.mjs
 * leaves it (In the Hall of the Mountain King, Trailer 4): 120 beats a minute, a beat is half a second, a bar two.
 * The song is made of phrases of eight seconds with one tune; every shot begins on a blow or on a note of it.
 * Its shape: 2 a boom, then a soft pluck every second; 10 and 18 the tune alone; 26 the drums; 33, 33.5, 34 three blows;
 * 42, 50, 58, 66 each louder; 74 a stop; 76 steps in the quiet; 84 a drum; 92–124 all its force; 124 a stop; 126–130 bells;
 * 132–150 the top; 150 a stop; 155, 155.5, 156 three blows; 160 the last one.
 * The storyboard with the reasons is docs/quest/riot.md.
 */
export const BEAT = 0.5;

/** The tune of one phrase: 26 notes in eight seconds. */
export const TUNE = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.25, 2.5, 3, 3.25, 3.5, 4, 4.25, 4.5, 4.75, 5, 5.25, 5.5, 5.75, 6, 6.25, 6.5, 6.75, 7] as const;
/** The notes of a phrase that sound between two seconds of the film. */
export const notes = (phrase: number, from = phrase, to = phrase + 8) => TUNE.map((n) => phrase + n).filter((n) => n >= from && n < to);
/** Where the tune can be heard: fingers drum it. */
export const DRUMMED = [10, 18, 26, 34, 42, 50].flatMap((phrase) => notes(phrase));

/** The blows of the song and how strong they are: the picture and every candle jump with them. */
export const BLOWS: readonly (readonly [at: number, power: number])[] = [
  [2, 0.9], [3, 0.2], [4, 0.2], [5, 0.2], [6, 0.2], [7, 0.2], [8, 0.2], [9, 0.2],
  ...[10, 18].flatMap((phrase) => notes(phrase).map((at) => [at, 0.16] as const)),
  [26, 1], [27, 0.3], [27.5, 0.3], [28, 0.4], [28.5, 0.3], [29, 0.3], [29.5, 0.4], [30, 0.4], [30.5, 0.3], [31, 0.4], [31.5, 0.5], [32, 0.4], [32.5, 0.4], [33, 0.9], [33.5, 0.8], [34, 1],
  [35.5, 0.5], [36, 0.3], [36.5, 0.3], [37, 0.6], [37.5, 0.6], [38.25, 0.3], [38.5, 0.4], [39, 0.8], [39.5, 0.3], [40, 0.3], [40.5, 0.6],
  [42, 1], [44, 0.3], [46, 0.3], [48, 0.3], [49.5, 0.7], [50, 0.9], [51, 0.3], [52, 0.3], [53, 0.3], [54, 0.4], [56, 0.4], [57, 0.7], [57.5, 0.5], [58, 1],
  [60, 0.4], [62, 0.4], [64, 0.4], [65.5, 0.8], [66, 0.9], [68, 0.4], [70, 0.4], [72, 0.4], [73, 0.8], [73.5, 0.7], [73.75, 0.7], [74, 1],
  ...[76, 76.5, 77, 77.5, 78, 78.5, 79, 79.5, 80, 80.5, 81, 81.5, 82, 82.5, 83, 83.5].map((at) => [at, 0.16] as const),
  [84, 1], [86.5, 0.4], [87.5, 0.3], [88.75, 0.4], [89.5, 0.4], [90, 0.4], [91, 0.4], [91.75, 0.4],
  [92, 1], [94, 0.8], [95.5, 0.8], [96, 0.9], [96.75, 0.5], [98, 0.8], [99.75, 0.4], [100, 0.8], [102, 0.9], [104, 1], [105.25, 0.7], [105.5, 0.7], [105.75, 0.7], [106, 0.8], [107.5, 0.8],
  [108, 0.8], [108.75, 0.8], [110, 0.7], [110.5, 0.8], [112, 1], [113, 0.4], [114, 0.8], [115, 0.4], [115.75, 0.5], [116, 0.9], [118, 0.9], [120, 0.8], [121, 0.5], [122, 0.9], [123, 0.4], [124, 0.6],
  [126, 1], [127, 0.8], [128, 1], [129, 0.8], [130, 0.8], ...[131, 131.125, 131.25, 131.375, 131.5, 131.625, 131.75, 131.875].map((at) => [at, 0.3] as const),
  [132, 1], [132.625, 0.6], [133, 0.7], [134, 0.9], [136, 0.8], [137.5, 0.8], [138, 1], [140, 0.6], [142, 0.9], [142.5, 0.6], [144, 0.9], [145, 0.6], [146, 0.9], [146.75, 0.9], [147.5, 0.6], [148, 0.9], [148.5, 0.7], [149, 0.7], [149.5, 0.7],
  [150, 0.5], [152, 0.7], [155, 1], [155.5, 1], [156, 1], [157.5, 0.3], [158, 0.4], [158.25, 0.4], [158.5, 0.4], [159, 0.4], [160, 1],
];

/* ---------- 1. the scolding: a boom, a pluck every second, then the tune ---------- */
export const FLAME = 2;
/** Matches that do not catch. */
export const SPARKS = [0.6, 1.2] as const;
export const BOOTS = 3;
export const COAT = 5;
export const ELBOW = 6;
export const SCARF = 7;
export const HAT = 8;
/** His fingers drum the tune while he is told off, then his boots do. */
export const GLOVES = 10;
export const TAPS = 12;
/** Eight notes up: with each of them the camera is a step farther. */
export const WHOLE = 14;
export const ROCK = 16;
/** Bored, he plays chess against himself: a piece is lifted or put down on every note. */
export const CHESS = 18;
/** The queen takes, and the king in the hat goes over. */
export const MATE = 21;
/** The seconds when a chessman knocks on the board. */
export const KNOCKS = [18, 18.5, 19, 19.5, 20, 20.5, MATE] as const;
export const KING_FALLS = 21.5;
export const GLARE = 22;
export const YAWN = 24;

/* ---------- 2. the explosion ---------- */
export const CAP = 26;
export const QUARREL = 27;
export const SHOTS = [27, 28, 29.5, 31] as const;
/** The staff goes up, and three blows of the song are its blows. */
export const RAISE = 32.4;
export const STAFFS = [33, 33.5, 34] as const;
export const UNHEARD = 35.5;
export const SHOTS_2 = [37, 37.5, 38.25, 39, 39.5, 40.5] as const;
export const ON_TABLE = 42;

/* ---------- 3. the speech ---------- */
export const SPEECH = 44;
export const FROST = 45.5;
export const SHE = 48;
export const STAMP = 50;
export const FINGER = 54;
/** His fingers stop. */
export const BREATH = 57;
export const DOWN = 58;

/* ---------- 4. the exile ---------- */
export const RISES = 60;
export const SHADOW = 62;
export const DARE = 63.5;
export const FIRST_HAND = 65;
export const GRAB = 65.5;
export const HANDS = 66;
/** Shots grow shorter and shorter till the button goes. */
export const CUTS = [66, 67.5, 69, 70, 71, 71.5, 72, 72.5, 72.75] as const;
export const BUTTON = 73;
/** The coat is torn off and the song stops: there is nobody. */
export const TORN = 74;
export const HEAP = 76;
export const MARCH = 78;
/** A step of the exiles on the beats of the quiet drum. */
export const STEPS = [78, 78.5, 79, 79.5, 80, 81, 81.5, 82] as const;
export const PICKS = 79.5;
export const STAY = 82.25;
export const DOOR = 84;

/* ---------- 5. the crown ---------- */
export const CARRY = 85;
export const HAT_GOES = 86.5;
export const WEARS = 87.5;
export const GIGGLES = 88.75;
export const UNDER = 89.75;
export const STRETCH = 90.5;
/** The hand is out of the sleeve. */
export const SLEEVE = 91;
export const KING = 92;
export const HEM_FALLS = 94;
export const HATTED = 95.5;
export const FACE_GONE = 97.3;

/* ---------- 6. the armbands ---------- */
export const TALES = 98;
export const RIP = 100;
export const PAINT = 101;
export const SLAM = 102;
export const SIGN = 104;
/** The first knot is pulled three times. */
export const TUGS = [105.25, 105.5, 105.75] as const;
export const TIES = [106, 107.5, 108.75, 110.5] as const;
export const CANDLES = 112;
/** With every word a candle less. */
export const OUTS = [112.03, 113, 114, 115, 115.75] as const;
export const ALL = 116;
export const HERE = 118;
export const ALWAYS = 120;
export const ONE_LEFT = 124;
export const TREMBLE = 126;
export const FACES = 127;
export const LEANS = 128;
export const NEAR = 129;
export const REACH = 130;
export const OPENS = 131;
export const WAVES = [132, 133, 134] as const;
export const SHOUT = 136;
export const VOID = 137.5;
export const FOREST = 138;
export const ABOVE = 142;
/** The march: a cut on every bar, then on every beat. */
export const RAGE = [144, 145, 146, 146.75, 147.5, 148, 148.5, 149, 149.5] as const;
/** Everything stops, and only the shadow goes on. */
export const TWO_HEADS = 150;
export const SECOND_HEAD = 152;
export const STOMPS = [155, 155.5, 156] as const;
export const SNUFF = 157;
/** The fingers come nearer with every tick. */
export const TICKS = [157.5, 158, 158.25, 158.5, 159] as const;
export const OUT = 160;
export const TITLE = 160.02;
/** A button that still rolls, and lies down. */
export const ROLL = 160.9;
export const LIE = 162.5;
export const FILM_END = 163.2;
