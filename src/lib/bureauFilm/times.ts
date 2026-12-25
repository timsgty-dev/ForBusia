/*
 * The seconds of the film «Лифт». The song (assets/quest/film/bureau-theme.mp3) has 164 beats a
 * minute and its first strong beat at 0.88; every cut stands on a bar.
 */
export const BEAT = 60 / 164;
export const BAR = BEAT * 4;
export const bar = (n: number) => 0.88 + n * BAR;

export const DANCE = bar(6);
export const PAPERS = bar(12);
export const DRAIN = bar(22);
/** The drums stop for two bars. */
export const HUSH = bar(30);
/** The five floors, four bars each. */
export const FLOORS = [32, 36, 40, 44, 48].map(bar);
export const HOUSE = bar(52);
/** Twice as fast: four hits in two bars. */
export const STAMPS = [54, 54.5, 55, 55.5].map(bar);
export const UP = bar(56);
export const TITLE = bar(60);
export const SECOND = bar(61);
export const WORK = 90.84;
export const LAMP = bar(62);
export const PIN = LAMP + 0.75;
export const FILM_END = 94.4;

/** The men with umbrellas come down on the Market; the first four land. */
export const LANDINGS = [15, 15.25, 15.5, 15.75].map(bar);
/** Four visits: the laugh, the snowman, the firework, the garland. The ban sticks half a bar later. */
export const VISITS = [16, 17.5, 19, 20.5].map(bar);
export const BANS = VISITS.map((at) => at + BAR / 2);
/** The jar is opened, the colours rise from the ground, the jar is seen near, the cork goes in. */
export const UNCORK = bar(22.5);
export const LIFTING = bar(23);
export const JAR = bar(28);
export const CORK = bar(29.5);
/** The stones of the Market part, the lift comes up. */
export const GROUND = HUSH + 0.5;
export const LIFT_STOPS = HUSH + 2.25;
/** The lift goes through the roof. */
export const BREAK = bar(58);
/** On the third floor: the snow stops, then the viewer blinks. */
export const FREEZE = FLOORS[2] + 3;
export const BLINK = FLOORS[2] + 4.3;
/** The lids jump off the bowls. */
export const LIDS = [1, 1.5, 2, 2.5, 3].map((n) => FLOORS[3] + n * BAR);
