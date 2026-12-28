// The things heard in «Бунт», the film that starts chapter 5:
// node scripts/film-sounds/riot.mjs src/assets/quest/film
// The seconds come from the film itself; the author's song (riot-theme.mp3) plays over it.
import * as T from "../../src/lib/riotFilm/times.ts";
import { noise, put, reseed, rise, save, shaped, swell, tone, track } from "./kit.mjs";

const { BEAT } = T;
let r = 41;
const chance = () => ((r = (r * 16807) % 2147483647) / 2147483647);
const between = (a, b) => a + chance() * (b - a);
reseed(5101);

const tr = track(T.FILM_END + 1);
const at = (second, sig, gain = 1, pan = 0) => put(tr, second, sig, gain, pan);
const thud = (k = 1) => tone([[50, 1], [76, 0.6], [104, 0.3]], 1.1, 0.002, 0.24 * k, 0.75);
const boom = (when, g = 1) => { at(when, thud(1.8), g); at(when, noise(0.9, 40, 380, 0.002, 0.28), 0.7 * g); at(when, noise(0.1, 900, 6000, 0.001, 0.03), 0.3 * g); };
/** Wood on wood, a boot, a mug, a chessman. */
const wood = (when, g = 1, pan = 0) => { at(when, tone([[190, 1], [410, 0.5], [730, 0.25]], 0.25, 0.001, 0.05, 0.85), 0.8 * g, pan); at(when, noise(0.08, 400, 3500, 0.001, 0.02), 0.6 * g, pan); };
const boot = (when, g = 1, pan = 0) => { at(when, thud(0.5), 0.7 * g, pan); at(when, noise(0.12, 300, 2600, 0.002, 0.035), 0.4 * g, pan); };
const mug = (when, g = 1, pan = 0) => { wood(when, g, pan); at(when, tone([[1480, 1], [2210, 0.5]], 0.4, 0.001, 0.09), 0.16 * g, pan); };
const bone = (when, g = 1, pan = 0) => { at(when, tone([[2300, 1], [3400, 0.6]], 0.09, 0.0005, 0.014), 0.5 * g, pan); at(when, noise(0.03, 1500, 7000, 0.001, 0.008), 0.6 * g, pan); };
const cloth = (when, long, g = 1, pan = 0) => at(when, swell(long, 350, 3200), 0.45 * g, pan);
const leather = (when, long, g = 1) => at(when, shaped(long, 220, 1300, [[0, 0], [long * 0.2, 1], [long * 0.5, 0.45], [long, 0]]), 0.4 * g);
const whip = (when, g = 1, pan = 0) => at(when - 0.1, swell(0.28, 500, 6000), 0.6 * g, pan);
/** A chessman put down on the board. */
const chessman = (when, g = 1, pan = 0) => { at(when, tone([[540, 1], [1180, 0.6], [1910, 0.25]], 0.16, 0.0007, 0.03, 0.9), 0.9 * g, pan); at(when, tone([[150, 1]], 0.14, 0.001, 0.035, 0.8), 0.6 * g, pan); at(when, noise(0.03, 900, 5200, 0.0005, 0.008), 0.5 * g, pan); };
/** Many voices behind a wall: soft bands that swell one after another, with no words. */
const crowd = (from, to, g) => { for (let t = from; t < to; t += 0.17) { const f = between(170, 420); at(t, swell(between(0.3, 0.7), f, f * 3.2), g * between(0.4, 1), between(-0.8, 0.8)); } };
const candle = (when) => { at(when, noise(0.45, 1800, 7000, 0.004, 0.12), 0.35); at(when - 0.05, swell(0.25, 300, 1800), 0.5); };
const heart = (when, g = 1) => { at(when, tone([[58, 1], [87, 0.4]], 0.5, 0.004, 0.12, 0.6), 1.1 * g); at(when + 0.26, tone([[52, 1]], 0.5, 0.004, 0.12, 0.6), 0.75 * g); };
const embers = (from, to, g = 0.2) => { for (let t = from; t < to; t += between(0.15, 0.7)) at(t, noise(0.03, 1200, 6500, 0.001, 0.008), g * between(0.3, 1), between(-0.4, 0.4)); };

/* the cellar. The song has its own drums: the things only join in on the same moments, never between them */
for (const when of T.SPARKS) at(when - 0.05, noise(0.16, 1500, 8000, 0.01, 0.05), 0.35);
at(T.FLAME - 0.1, noise(0.6, 900, 7000, 0.06, 0.16), 0.55); embers(T.FLAME + 0.4, T.CAP);
boot(T.BOOTS, 1.2, -0.15); mug(T.BOOTS + 0.03, 0.35, -0.4); boot(T.BOOTS + 1, 0.4, 0.15);
leather(T.COAT, 0.9, 0.7); at(T.ELBOW, swell(0.4, 300, 2000), 0.2); cloth(T.SCARF, 0.8, 0.6); cloth(T.HAT, 0.7, 0.6);
/* the fingers, the boots, and the chessmen play the tune */
const finger = (when, g = 1) => { at(when, tone([[230, 1], [460, 0.4], [760, 0.2]], 0.1, 0.001, 0.02, 0.8), 1 * g, 0.2); at(when, noise(0.03, 700, 3500, 0.001, 0.008), 0.35 * g, 0.2); };
const tune = (from, to, play) => T.notes(from < 18 ? 10 : 18, from, to).forEach(play);
tune(T.GLOVES, T.TAPS, (when) => finger(when)); tune(T.TAPS, T.WHOLE, (when) => { boot(when, 0.55, -0.3); mug(when + 0.02, 0.2, -0.4); });
tune(T.WHOLE, T.ROCK, (when) => finger(when, 0.55)); tune(T.ROCK, T.CHESS, (when, i) => { wood(when, 0.35 + i * 0.08, 0.3); });
crowd(T.WHOLE, T.YAWN, 0.12);
tune(T.CHESS, T.GLARE, (when, i) => { if (T.KNOCKS.includes(when)) chessman(when, 1.3 + i * 0.04, -0.2 + (i % 3) * 0.2); else if (when < T.MATE) at(when, noise(0.05, 500, 2600, 0.004, 0.012), 0.3, 0.2); });
/* a flick, and the king lies */
finger(21.25, 0.8); chessman(T.KING_FALLS, 1.6, 0.1); chessman(T.KING_FALLS + 0.09, 0.5, 0.05);
at(T.GLARE, swell(2, 90, 700), 0.5); at(T.YAWN, shaped(1.7, 180, 900, [[0, 0], [1, 0.8], [1.7, 0]]), 0.3);

/* the explosion */
whip(T.CAP, 0.8); boom(T.CAP, 0.7); for (let k = 0; k < 9; k += 1) chessman(T.CAP + 0.02 + k * 0.05, 0.9, between(-0.7, 0.7)); crowd(T.CAP, T.STAFFS[0], 0.34);
[...T.SHOTS, ...T.SHOTS_2].forEach((t, n) => { whip(t, 0.7, n % 2 ? 0.6 : -0.6); (n % 2 ? mug : wood)(t, 0.8, n % 2 ? 0.4 : -0.4); });
T.STAFFS.forEach((when, n) => { wood(when, 1.5 + n * 0.25); at(when, thud(1), 0.8 + n * 0.15); for (let k = 0; k < 6; k += 1) chessman(when + 0.05 + k * 0.04, 0.35, between(-0.7, 0.7)); });
crowd(T.UNHEARD, T.ON_TABLE, 0.38); boom(T.SHOTS_2[3], 0.8); mug(T.SHOTS_2[3] + 0.04, 1, -0.5); mug(T.SHOTS_2[3] + 0.07, 0.9, 0.5);
at(T.ON_TABLE - 0.6, rise(0.55, 200, 5000), 0.5);
boom(T.ON_TABLE, 1.3); wood(T.ON_TABLE, 1.6); mug(T.ON_TABLE + 0.09, 0.9, -0.5); mug(T.ON_TABLE + 0.15, 0.8, 0.5); for (let k = 0; k < 9; k += 1) chessman(T.ON_TABLE + 0.06 + k * 0.045, 0.7, between(-0.8, 0.8));

/* the speech */
cloth(T.ON_TABLE + 0.8, 0.8); at(T.FROST, shaped(2.4, 500, 2600, [[0, 0], [0.4, 0.8], [2.4, 0]]), 0.28); cloth(49.45, 0.3, 0.9);
for (let t = T.STAMP; t < T.FINGER; t += BEAT) for (let k = 0; k < 5; k += 1) boot(t + chance() * 0.02, 0.75, between(-0.8, 0.8));
whip(T.FINGER, 1.1); for (const when of T.DRUMMED) if (when >= T.FINGER && when < T.BREATH) finger(when, 0.9);
at(T.BREATH, rise(T.DOWN - T.BREATH, 150, 6000), 0.8);
boom(T.DOWN, 1.5); crowd(T.DOWN, T.DOWN + 1.8, 0.95); for (let k = 0; k < 10; k += 1) cloth(T.DOWN + k * 0.09, 0.4, 0.6, between(-0.8, 0.8));

/* he stands up. The seat only sighs: a creak here once sounded rude */
leather(T.RISES + 0.1, 1.5, 1.1); boot(T.RISES + 1.5, 0.8); at(T.SHADOW, swell(1.6, 60, 420), 0.9);
for (let k = 0; k < 3; k += 1) boot(T.SHADOW + k * BEAT, 0.28, -0.4);
cloth(T.GRAB, 0.5, 1.4); at(T.GRAB, thud(0.7), 0.9);
for (let t = T.HANDS, k = 0; t < T.BUTTON; t += BEAT, k += 1) { cloth(t, 0.42, 0.9 + k * 0.03, k % 2 ? 0.5 : -0.5); at(t, thud(0.4), 0.45); }
crowd(T.HANDS + 2, T.BUTTON, 0.36); at(T.CUTS[3], shaped(0.95, 700, 3600, [[0, 0.4], [0.5, 1], [0.95, 0]]), 0.4);
at(T.BUTTON, tone([[1900, 1], [2900, 0.6]], 0.5, 0.0005, 0.06, 1.3), 0.9); at(T.BUTTON, noise(0.06, 1500, 9000, 0.001, 0.015), 1); at(T.BUTTON + 0.45, rise(T.TORN - T.BUTTON - 0.46, 200, 6000), 0.8);
boom(T.TORN, 1.5); at(T.TORN, noise(0.6, 600, 7500, 0.004, 0.16), 1.1); cloth(T.TORN + 0.05, 1.4, 1.5);
/* the shadow of a man on the wall, and his steps when he goes away: as soft as breath */
at(T.TORN + 0.4, swell(1.5, 55, 380), 0.8, 0.3); [77, 77.5].forEach((when, i) => boot(when, 0.26 - i * 0.08, 0.5 + i * 0.3));
/* it lies down empty: only the cloth and the hat, nothing falls out of it */
cloth(T.HEAP + 0.1, 0.8, 1); at(T.HEAP + 0.5, thud(0.8), 0.7); at(T.HEAP + 1, noise(0.12, 200, 1500, 0.002, 0.04), 0.5);

/* the door */
at(T.MARCH, shaped(T.DOOR - T.MARCH, 250, 1500, [[0, 0], [0.5, 0.5], [3, 0.35], [5, 0.6], [T.DOOR - T.MARCH - 0.05, 0.7], [T.DOOR - T.MARCH, 0]]), 0.32);
T.STEPS.forEach((when) => { for (let k = 0; k < 3; k += 1) boot(when + chance() * 0.02, 0.7, between(-0.4, 0.5)); }); bone(T.PICKS + 0.3, 0.5);
at(T.STAY + 0.5, thud(0.4), 0.8); cloth(T.STAY + 0.2, 0.3, 0.8);
at(T.DOOR - 0.3, swell(0.35, 200, 2200), 0.9); boom(T.DOOR, 1.5); wood(T.DOOR, 1.5); at(T.DOOR + 0.5, tone([[620, 1], [1130, 0.7], [1870, 0.4]], 0.5, 0.001, 0.09), 0.5); wood(T.DOOR + 0.5, 1.1);

/* the crown */
for (let t = T.CARRY; t < T.WEARS; t += BEAT) { boot(t, 0.45, between(-0.3, 0.3)); cloth(t, 0.4, 0.45); }
for (let t = T.WEARS; t < T.UNDER; t += BEAT) cloth(t, 0.4, 0.5, between(-0.4, 0.4));
/* «пф-ф» and small breaths of a laugh held back */
at(T.GIGGLES, shaped(0.5, 900, 4800, [[0, 0], [0.04, 1], [0.5, 0]]), 0.5, 0.3); for (let k = 0; k < 6; k += 1) at(T.GIGGLES + 0.375 + k * 0.125, noise(0.09, 450 + (k % 3) * 160, 2100, 0.012, 0.03), 0.42, k % 2 ? 0.4 : -0.4);
at(T.UNDER, shaped(0.75, 60, 420, [[0, 0], [0.3, 1], [0.7, 0.9], [0.75, 0]]), 0.9);
at(T.STRETCH, rise(T.KING - T.STRETCH - 0.02, 90, 7000), 1); for (let k = 0; k < 6; k += 1) cloth(T.STRETCH + k * 0.25, 0.35, 0.6 + k * 0.08, k % 2 ? 0.4 : -0.4); at(T.SLEEVE + 0.1, noise(0.14, 300, 2600, 0.002, 0.04), 0.9);
boom(T.KING, 1.6); cloth(T.KING, 1.1, 1.6); for (let k = 0; k < 4; k += 1) boot(T.KING + 0.01 + k * 0.03, 1, k % 2 ? 0.3 : -0.3); crowd(T.KING + 0.1, T.HATTED, 0.3);
cloth(T.HEM_FALLS - 0.1, 0.5, 1.4); at(T.HATTED - 0.7, swell(0.75, 400, 3500), 0.6); at(T.HATTED, thud(0.7), 1); at(T.FACE_GONE - 0.1, swell(0.8, 50, 350), 0.9);

/* the armbands */
at(T.RIP, noise(0.5, 1200, 9000, 0.002, 0.2), 1.1); for (let k = 0; k < 14; k += 1) at(T.RIP + k * 0.032, noise(0.03, 1500, 8000, 0.001, 0.009), 0.9);
at(T.PAINT + 0.4, shaped(0.35, 150, 1100, [[0, 1], [0.1, 0.5], [0.35, 0]]), 0.8); wood(T.SLAM, 1.6); boom(T.SLAM, 0.8); at(T.SLAM, shaped(0.3, 200, 1800, [[0, 1], [0.3, 0]]), 0.6); at(T.SLAM + 0.5, shaped(1.1, 700, 3200, [[0, 0.3], [0.5, 1], [1.1, 0]]), 0.32);
boom(T.SIGN, 1.4); for (const when of T.TUGS) { cloth(when, 0.16, 1.4); at(when, thud(0.5), 0.6); }
T.TIES.forEach((when, i) => { for (let k = 0; k < 2; k += 1) cloth(when + k * BEAT, 0.22, 1.1, i % 2 ? 0.4 : -0.4); at(when, thud(0.6), 0.8); });
T.OUTS.forEach(candle);
at(T.HERE, swell(1.2, 80, 900), 0.6); cloth(T.HERE, 0.7, 1.1); at(T.ONE_LEFT, tone([[120, 1], [60, 0.8]], 1.2, 0.002, 0.4, 0.5), 0.7); embers(T.ONE_LEFT, T.REACH, 0.3);
at(T.TREMBLE, swell(0.7, 200, 1500), 0.7); for (const when of [T.ONE_LEFT + 0.75, T.FACES + 0.25, T.LEANS + 0.25, T.NEAR + 0.25]) heart(when, 0.7);
leather(T.REACH, 0.9); cloth(T.OPENS, 0.8);
for (const when of T.WAVES) { for (let k = 0; k < 6; k += 1) cloth(when + k * 0.03, 0.35, 0.8, -0.8 + k * 0.32); boom(when, 0.8); }
crowd(T.SHOUT, T.VOID, 0.6); at(T.VOID, rise(0.48, 200, 7000), 0.8); boom(T.FOREST, 1.6); crowd(T.FOREST, T.ABOVE, 0.7);
at(T.ABOVE - 0.05, swell(1.6, 120, 2600), 1); crowd(T.ABOVE, T.TWO_HEADS, 0.4);
for (const [n, t] of T.RAGE.entries()) whip(t, 0.6, n % 2 ? 0.5 : -0.5);
for (let t = T.RAGE[0]; t < T.TWO_HEADS; t += BEAT) for (let k = 0; k < 6; k += 1) boot(t + chance() * 0.02, 0.9, between(-0.9, 0.9));
/* everybody stands still; something moves in the shadow; then three blows */
at(T.SECOND_HEAD - 0.1, swell(1.6, 45, 300), 1.1); cloth(T.SECOND_HEAD, 0.4, 0.6);
for (const when of T.STOMPS) { boom(when, 1.1); for (let k = 0; k < 8; k += 1) boot(when + chance() * 0.015, 1.1, between(-0.9, 0.9)); }
for (const when of T.TICKS) leather(when, 0.16, 0.45); candle(T.OUT); boom(T.OUT, 1.5);
/* a button that still rolls */
for (let k = 0; k < 26; k += 1) at(T.ROLL + (k / 26) ** 1.5 * 1.6, tone([[between(1500, 1700), 1], [2900, 0.4]], 0.07, 0.001, 0.014), 0.28, -0.7 + k * 0.03);
for (let k = 0; k < 6; k += 1) at(T.LIE + (1 - (1 - k / 6) ** 1.8) * 0.5, tone([[1750 + k * 40, 1], [2700, 0.5]], 0.1, 0.001, 0.02), 0.5 - k * 0.05, 0.1);

save(tr, `${process.argv[2] ?? "src/assets/quest/film"}/riot-things.aac`);
