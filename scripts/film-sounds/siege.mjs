// The things heard in «Эндокарп», the film that starts the hack:
// node scripts/film-sounds/siege.mjs src/assets/quest/film
// The seconds come from the film itself; the song (siege-theme.mp3) plays over it.
import * as T from "../../src/lib/siegeFilm/times.ts";
import { SR, blip, noise, put, reseed, rise, save, shaped, swell, tone, track } from "./kit.mjs";

const { BEAT, BAR, bar } = T;
let r = 77;
const chance = () => ((r = (r * 16807) % 2147483647) / 2147483647);
const between = (a, b) => a + chance() * (b - a);
reseed(2101);

const tr = track(T.FILM_END + 1);
const at = (second, sig, gain = 1, pan = 0) => put(tr, second, sig, gain, pan);
const thud = (k = 1) => tone([[48, 1], [72, 0.6], [97, 0.3]], 1.2, 0.002, 0.3 * k, 0.75);
const boom = (when, g = 1) => { at(when, thud(1.7), g); at(when, noise(0.9, 40, 380, 0.002, 0.28), 0.7 * g); at(when, noise(0.1, 900, 6000, 0.001, 0.03), 0.35 * g); };
const spark = () => noise(0.09, 2500, 11000, 0.001, 0.02);
const click = () => noise(0.035, 1500, 7000, 0.001, 0.009);
const glass = (when, g = 1) => { at(when, noise(0.35, 3000, 13000, 0.001, 0.09), 0.8 * g); for (let i = 0; i < 16; i += 1) at(when + chance() * 0.5, tone([[between(2200, 6200), 1]], 0.4, 0.001, 0.09), 0.13 * g, between(-0.8, 0.8)); };
const hum = (seconds, curve) => { const x = tone([[50, 1], [100, 0.7], [150, 0.35], [200, 0.2], [300, 0.1]], seconds, 0.02, 999); const k = shaped(seconds, 90, 800, curve); let i = 0; return x.map((v) => { const t = i / SR; let level = 0; for (let j = 0; j < curve.length - 1; j += 1) if (t >= curve[j][0] && t <= curve[j + 1][0]) level = curve[j][1] + ((curve[j + 1][1] - curve[j][1]) * (t - curve[j][0])) / (curve[j + 1][0] - curve[j][0]); return (v * 0.55 + k[i++] * 0.12) * level; }); };
const creak = (length, f) => { const n = Math.round(SR * length); const out = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i += 1) { const p = i / n; ph = (ph + (f * (1 + 0.5 * p + 0.2 * Math.sin(p * 21))) / SR) % 1; out[i] = (ph < 0.1 ? 1 : -0.1) * Math.sin(Math.PI * p); } return out; };
const growl = (length, f) => { const n = Math.round(SR * length); const b = shaped(length, 80, 900, [[0, 0], [0.12, 1], [length * 0.6, 0.8], [length, 0]]); return b.map((v, i) => { const t = i / SR; return v * (0.4 + 0.6 * Math.sign(Math.sin(2 * Math.PI * f * t + 3 * Math.sin(t * 17)))) + 0.25 * Math.sin(2 * Math.PI * f * 1.5 * t) * Math.min(1, i / 3000) * (1 - i / n); }); };
const hiss = (length) => shaped(length, 2600, 9500, [[0, 0], [0.05, 1], [length * 0.5, 0.6], [length, 0]]);

/* the wires hum, more and more */
at(0, hum(T.PHONE, [[0, 0], [0.4, 0.35], [T.RUSH, 0.6], [T.RUSH + 0.5, 1], [T.ALONE, 0.8], [T.ALONE + 1, 0.35], [T.PHONE - 0.2, 0.4], [T.PHONE, 0]]), 0.4);
T.NOTES.forEach((when, i) => { for (let k = 0; k < 4; k += 1) at(when + k * 0.035, spark(), 0.5, between(-0.5, 0.5)); at(when, swell(0.9, 500, 4500), 0.35, i % 2 ? 0.6 : -0.6); });
at(T.RUSH - 1.4, rise(1.4, 200, 5000), 0.55); boom(T.RUSH, 1.1); at(T.RUSH, swell(2.2, 150, 2600), 0.9);
T.TAGS.forEach((when, i) => { at(when - 0.12, swell(0.32, 500, 6500), 0.8, i % 2 ? 0.5 : -0.5); at(when, thud(0.7), 0.6); at(when + 0.05, noise(0.18, 1300, 7000, 0.001, 0.05), 0.35); });
at(T.TAGS[0] + 0.15, noise(0.4, 1800, 8000, 0.02, 0.15), 0.3); for (let k = 0; k < 12; k += 1) at(T.TAGS[1] + 0.1 + k * 0.08, click(), 0.35); at(T.TAGS[2] + 0.2, tone([[1318, 1], [2637, 0.4]], 0.9, 0.002, 0.25), 0.22); at(T.TAGS[3] + 0.25, tone([[2900, 1], [4350, 0.5]], 0.5, 0.001, 0.12), 0.2);
at(T.ALONE, tone([[220, 1], [330, 0.4]], 1.9, 0.01, 0.9, 0.25), 0.35);
T.THREAD.forEach((when, i) => { boom(when, 0.75); at(when, swell(1.1, 700, 5000), 0.4, i % 2 ? 0.7 : -0.7); for (let k = 0; k < 5; k += 1) at(when + k * 0.05, spark(), 0.35); });
at(T.THREAD[2] + 0.4, creak(1.1, 62), 0.3);

/* the telephone against the wood */
const buzz = (length) => { const n = Math.round(SR * length); const b = shaped(length, 200, 2400, [[0, 1], [length * 0.8, 0.9], [length, 0]]); return Float32Array.from({ length: n }, (_, i) => { const t = i / SR; const m = Math.sin(2 * Math.PI * 158 * t); return (Math.sign(m) * 0.3 + b[i] * Math.max(0, m) * 0.7) * Math.min(1, i / 300) * Math.min(1, (n - i) / 900); }); };
for (let k = 0; k < 2; k += 1) at(T.THREAD[3] + k * BEAT * 2, buzz(0.62), 0.3 + k * 0.12);
for (let n = 0; n < 14; n += 1) {
  const when = T.PHONE + n * BEAT;
  at(when, buzz(0.36), 1.15, n % 2 ? 0.15 : -0.15);
  at(when, thud(0.4), 0.45);
  if (n < 2 || n === 8 || n === 9) for (let k = 0; k < 4; k += 1) at(when + k * 0.12, tone([[n < 2 ? 660 : 520, 1], [n < 2 ? 880 : 780, 0.8]], 0.12, 0.004, 0.08), 0.24);
  else { at(when, tone([[1180, 1], [1770, 0.5]], 0.3, 0.002, 0.08), 0.28); at(when + 0.07, tone([[1570, 1]], 0.3, 0.002, 0.08), 0.22); }
}
at(T.PHONE_OFF, tone([[900, 1]], 0.4, 0.001, 0.15, 0.06), 0.5); at(T.PHONE_OFF, thud(0.6), 0.5);
at(T.PHONE_OFF + 0.6, shaped(1.5, 200, 1100, [[0, 0], [0.7, 0.5], [1.5, 0]]), 0.22);
at(T.LAST_WORD, tone([[988, 1], [1482, 0.4]], 1.4, 0.002, 0.45), 0.4); at(T.LAST_WORD, buzz(0.3), 0.35);
at(T.PALM - 0.3, creak(0.4, 95), 0.3); at(T.PALM + 0.08, thud(0.5), 0.75); at(T.PALM + 0.08, noise(0.1, 300, 2500, 0.001, 0.03), 0.5);

/* the capsules */
at(T.EMPTY - 0.2, swell(0.45, 400, 5000), 0.7);
at(T.EMPTY, hiss(1.4), 0.2); for (let k = 0; k < 7; k += 1) at(T.EMPTY + 0.4 + k * 0.42, tone([[between(1100, 1700), 1]], 0.22, 0.001, 0.05, 1.5), 0.5, between(-0.5, 0.5));
at(T.EMPTY + 1.2, creak(1.1, 48), 0.28);
at(T.WAKE - 0.9, rise(0.88, 300, 7000), 0.6); boom(T.WAKE, 1.1); at(T.WAKE, growl(1.8, 43), 0.8);
for (const n of [13, 14, 15]) { boom(bar(n), 0.9); glass(bar(n), 0.55); at(bar(n) + 0.1, growl(1.2, 40 + n), 0.6); }
for (const when of [bar(13, 2), bar(14, 2), bar(14, 3), bar(15, 1), bar(15, 2)]) { at(when, thud(0.7), 0.8); glass(when, 0.35); }
at(bar(15), hiss(1.5), 0.55);
at(T.HUSH + 0.35, thud(0.4), 0.4); at(T.HUSH + 0.35, creak(0.35, 120), 0.2); at(T.HUSH + 0.5, shaped(1.2, 60, 260, [[0, 1], [1.2, 0]]), 0.35);
for (let k = 0; k < 5; k += 1) { at(T.BOOTS + k * BEAT, thud(0.6), 0.8, k % 2 ? 0.3 : -0.3); at(T.BOOTS + k * BEAT, noise(0.14, 500, 3500, 0.002, 0.04), 0.4, k % 2 ? 0.3 : -0.3); }
at(T.SHADOW, swell(3, 120, 900), 0.6);
// he sinks into the leather: a dull weight and a long soft breath of the seat (a creak here sounded rude)
at(T.SITS + 0.15, thud(0.7), 0.6); at(T.SITS + 0.15, shaped(1.1, 250, 1500, [[0, 0], [0.12, 1], [0.45, 0.4], [1.1, 0]]), 0.4);

/* the screens */
at(T.SCREENS - 1, rise(1, 200, 8000), 0.55); boom(T.SCREENS, 1);
at(T.SCREENS, hum(T.LOOK - T.SCREENS, [[0, 0.3], [2, 1], [T.LOOK - T.SCREENS - 0.1, 1], [T.LOOK - T.SCREENS, 0]]), 0.22);
for (let i = 1; i <= 16; i += 1) { at(T.SCREENS + (i * BEAT) / 2, click(), 0.7, between(-0.8, 0.8)); at(T.SCREENS + (i * BEAT) / 2, tone([[5200, 1]], 0.16, 0.002, 0.05, 1.6), 0.1, between(-0.8, 0.8)); }
boom(bar(21), 0.5); at(bar(22, 1), tone([[700, 1]], 0.7, 0.005, 0.3, 0.2), 0.3);
at(T.LOOK, tone([[600, 1], [1200, 0.4]], 0.7, 0.001, 0.25, 0.08), 0.5);
const key = (when, g = 1) => { at(when, click(), 2.6 * g, between(-0.4, 0.4)); at(when, tone([[210, 1], [460, 0.4]], 0.1, 0.001, 0.025, 0.7), 1.3 * g); };
for (let t = T.TYPING; t < T.SPLIT; t += BEAT / 2) key(t, 0.9);
for (let t = T.SPLIT; t < T.CHECK; t += BEAT / 4) key(t, 0.65);
for (let k = 0; k < 3; k += 1) at(T.SPLIT + k * BEAT - 0.06, swell(0.26, 500, 6000), 0.6, k % 2 ? 0.6 : -0.6);
at(T.SPLIT + BEAT * 2, growl(1, 44), 0.4);
for (let k = 0, t = T.CHECK; t < T.GRANTED - 0.05; k += 1) { at(t, tone([[600 + k * 45, 1]], 0.06, 0.001, 0.03), 0.8); t += Math.max(0.05, 0.2 - k * 0.008); }
at(T.CHECK, rise(BAR - 0.02, 250, 9000), 0.7);
boom(T.GRANTED, 1.2); for (const [f, d] of [[392, 0], [523, 0.09], [784, 0.18]]) at(T.GRANTED + d, tone([[f, 1], [f * 2, 0.3]], 0.6, 0.002, 0.2), 0.3);
at(bar(28, 2) - 0.1, swell(0.35, 400, 5000), 0.6);
T.OUT.forEach((when, i) => { at(when, thud(0.9), 0.9); at(when, blip(0.12), 0.35); at(when + 0.3, tone([[420 - i * 50, 1], [630 - i * 70, 0.5]], 0.8, 0.005, 0.3, 0.12), 0.45); at(when + 0.3, shaped(0.8, 150, 1300, [[0, 0], [0.3, 1], [0.8, 0]]), 0.5); });
at(T.BURN, shaped(T.ENTER - T.BURN, 1200, 9000, [[0, 0.3], [1.5, 1], [T.ENTER - T.BURN, 0]]), 0.5); for (let k = 0; k < 26; k += 1) at(T.BURN + k * 0.07, spark(), 0.4 * chance(), between(-0.6, 0.6));

/* the song holds its breath: a heart, a hum, and the key */
for (let t = T.ENTER; t < T.LAUNCH - 0.3; t += 0.86) { at(t, tone([[58, 1], [87, 0.4]], 0.5, 0.004, 0.12, 0.6), 1.25); at(t + 0.26, tone([[52, 1]], 0.5, 0.004, 0.12, 0.6), 0.9); }
at(T.ENTER, hum(T.LAUNCH - T.ENTER, [[0, 0.3], [2.5, 1], [T.LAUNCH - T.ENTER, 1]]), 0.45);
at(T.LAUNCH - 1.5, rise(1.48, 150, 9000), 0.9);
at(T.LAUNCH - 0.03, click(), 1.4); boom(T.LAUNCH, 1.6); glass(T.LAUNCH, 1.2); at(T.LAUNCH, growl(1.6, 38), 0.9);
at(T.SURGE, swell(1.2, 120, 2500), 1.1);
boom(T.LAUGH, 1);
for (let n = 0; n < 14; n += 1) at(T.LAUGH + n * BEAT, thud(0.8), 0.6);
for (const when of [T.LOW, T.EARS]) { boom(when, 1.1); at(when, shaped(1.8, 40, 700, [[0, 1], [0.3, 0.5], [1.8, 0]]), 0.8); }
for (let t = T.STORM; t < T.TURN - 0.02; t += BEAT / 2) { at(t, blip(0.07), 0.6, between(-0.7, 0.7)); at(t - 0.03, swell(0.18, 700, 8000), 0.55, between(-0.7, 0.7)); }
at(T.TURN + 0.1, shaped(2, 90, 700, [[0, 0], [0.7, 1], [1.5, 0.6], [2, 0]]), 0.7); at(T.TURN, rise(BAR, 120, 9000), 0.9);
boom(T.PULL, 1.5); glass(T.PULL, 1);
at(T.PULL, shaped(T.DARK - T.PULL, 180, 3800, [[0, 0.6], [2, 0.7], [5.5, 1], [T.DARK - T.PULL, 0]]), 0.55);
T.GLASS.forEach((when) => { boom(when, 1.2); glass(when, 1.1); });
for (let k = 0; k < 24; k += 1) at(T.PULL + 0.3 + k * 0.26, swell(0.3, 600, 7000), 0.3, k % 2 ? 0.8 : -0.8);
at(T.DARK, tone([[70, 1], [35, 0.8]], 1.4, 0.002, 0.5, 0.5), 1.2);
at(T.EYES, tone([[58, 1], [87, 0.4]], 0.5, 0.004, 0.12, 0.6), 1); at(T.EYES + 0.26, tone([[52, 1]], 0.5, 0.004, 0.12, 0.6), 0.7);
at(T.EYES + 0.55, growl(1, 36), 0.55);

const out = process.argv[2] ?? "src/assets/quest/film";
save(tr, `${out}/siege-things.aac`);
