import { appConfig } from "../config/app";
import { questBureau } from "../config/questBureau";
import { gnomeFriends } from "../config/questGnomes";
import { gnomeTraits, raidDistricts, raidEvents, raidRules as r, raidTexts, tripPrompts, tripRules } from "../config/questRaids";
import { toyMap, toyPoint } from "../data/toyMap";
import { clearTrip, readTrip, writeTrip, type Trip } from "../storage/bureauTrip";
import { readQuestDone } from "../storage/quest";
import { readBureau, writeBureau, type BureauState, type Raid } from "../storage/questBureau";
import { readGnome } from "../storage/questGnomes";
import { readHQ } from "../storage/questHQ";
import { getZoneOffsetMs } from "../time/warsaw";
import { districtStatus } from "./questBureau";

/** The number of the day in Wrocław. */
export const dayNow = () => Math.floor((Date.now() + getZoneOffsetMs(Date.now(), appConfig.timeZone)) / 86_400_000);

const usedToday = ({ day }: BureauState) => (day.n === dayNow() ? day : { n: dayNow(), raids: 0, trips: 0 });

/* ---------- the gnomes ---------- */

export const raidsLeft = (state: BureauState) => Math.max(0, r.perDay - usedToday(state).raids);

/** On their way now. */
export const activeRaids = ({ raids }: BureauState) => raids.filter(({ won }) => won === undefined);

/** A problem has come and waits for her. */
export const hasProblem = (raid: Raid) => raid.won === undefined && Date.now() >= raid.nextAt;

/** The district where a gnome needs her answer. */
export const gnomeWaits = () => activeRaids(readBureau()).find(hasProblem)?.district;

/** The hour of that moment in Wrocław, as on her clock. */
export const clockOf = (ms: number) => new Date(ms + getZoneOffsetMs(ms, appConfig.timeZone)).toISOString().slice(11, 16);

/** Why he cannot go now; null when he can. */
export function cannotGo(id: string, state: BureauState): string | null {
  const t = raidTexts.hurt;
  if (activeRaids(state).some(({ gnome }) => gnome === id)) return t.away;
  if ((state.tired[id] ?? 0) > dayNow()) return t.rest;
  if (readGnome(id).hearts < 1) return t.offended;
  if (readHQ().staff.some((worker) => worker.id === id)) return t.job;
  return null;
}

/** All that can ever go: those she has found first, the best friends before the others. */
export function raidGnomes() {
  const done = readQuestDone();
  return gnomeFriends
    .filter(({ id }) => id in gnomeTraits)
    .map((gnome) => ({ ...gnome, found: done.includes(gnome.id), hearts: done.includes(gnome.id) ? readGnome(gnome.id).hearts : 0 }))
    .sort((a, b) => Number(b.found) - Number(a.found) || b.hearts - a.hearts);
}

export type Match = "fits" | "bad" | "plain";
export const matchOf = (district: string, gnome: string): Match =>
  raidDistricts[district].fits.includes(gnome) ? "fits" : raidDistricts[district].bad.includes(gnome) ? "bad" : "plain";

/** Where the scale stands when he leaves. */
export const startScore = (district: string, gnome: string) =>
  r.base + readGnome(gnome).hearts * r.heart + { fits: r.fits, bad: r.bad, plain: 0 }[matchOf(district, gnome)] + (district === gnome ? r.home : 0);

const pointsOf = (score: number): number => (score > 0 ? r.good : score < 0 ? r.wrong : 0);

export function raidScore({ start, events, picks }: Raid): number {
  const score = picks.reduce((sum, pick, i) => sum + pointsOf(raidEvents[events[i]].options[pick].score), start);
  return Math.min(100, Math.max(0, score));
}

/** Two problems she has not met yet, while there are such. */
function pickEvents({ seen, rig }: BureauState): number[] {
  const all = raidEvents.map((_, i) => i);
  const fresh = all.filter((i) => !seen.includes(i));
  const from = (fresh.length > 1 ? fresh : all).sort(() => Math.random() - 0.5);
  const first = rig?.event ?? from[0];
  return [first, from.find((i) => i !== first)!];
}

export function startRaid(district: string, gnome: string): boolean {
  const state = readBureau();
  if (!raidsLeft(state) || cannotGo(gnome, state) || !readQuestDone().includes(gnome) || districtStatus(district) !== "open") return false;
  const day = usedToday(state);
  const events = pickEvents(state);
  return writeBureau({
    raids: [...state.raids.filter((raid) => raid.district !== district), { district, gnome, start: startScore(district, gnome), events, picks: [], nextAt: Date.now() + r.hourMs, day: day.n }],
    seen: [...new Set([...state.seen, ...events])],
    day: { ...day, raids: day.raids + 1 },
  });
}

/** Her answer to the problem; the second one brings him back. */
export function choose(district: string, pick: number): boolean {
  const state = readBureau();
  const raid = state.raids.find((one) => one.district === district);
  if (!raid || !hasProblem(raid)) return false;
  const next: Raid = { ...raid, picks: [...raid.picks, pick], nextAt: Date.now() + r.hourMs };
  const over = next.picks.length === next.events.length;
  if (over) next.won = state.rig?.won ?? raidScore(next) >= r.enough;
  const raids = state.raids.map((one) => (one === raid ? next : one));
  if (!over) return writeBureau({ raids });
  const saved = writeBureau({
    raids,
    // counted from the day he left: a late answer costs nothing
    tired: { ...state.tired, [raid.gnome]: (raid.day ?? dayNow()) + 1 },
    won: next.won ? [...new Set([...state.won, district])] : state.won,
  });
  if (saved && next.won && readTrip()?.district === district) clearTrip();
  return saved;
}

/** She has read that he did not make it: the district can be tried again. */
export const forgetRaid = (district: string) =>
  writeBureau({ raids: readBureau().raids.map((raid) => (raid.district === district && raid.won === false ? { ...raid, told: true } : raid)) });

/** What the number on the scale is made of. */
export function scoreParts({ district, gnome, start, events, picks }: Raid): { base: number; match: number; home: number; hearts: number; picks: number[] } {
  const match = { fits: r.fits, bad: r.bad, plain: 0 }[matchOf(district, gnome)];
  const home = district === gnome ? r.home : 0;
  return { base: r.base, match, home, hearts: start - r.base - match - home, picks: picks.map((pick, i) => pointsOf(raidEvents[events[i]].options[pick].score)) };
}

/* ---------- her own trips ---------- */

type Place = { lat: number; lon: number };

export const tripsLeft = (state: BureauState) => Math.max(0, tripRules.perDay - usedToday(state).trips);

const metres = (a: Place, b: Place) =>
  Math.hypot((a.lat - b.lat) * 111_320, (a.lon - b.lon) * 111_320 * Math.cos((a.lat * Math.PI) / 180));

/** The border of a district in the units of the toy city: its lines are straight. */
const borderOf = (id: string) =>
  toyMap.districts.find((district) => district.id === id)!.d.split("M").filter(Boolean).map((ring) => ring.replace("Z", "").split("L").map((point) => point.split(" ").map(Number)));

/** Inside the district, or no farther from it than a phone may be mistaken. */
export function isInside(id: string, place: Place): boolean {
  const { x, y } = toyPoint(place.lat, place.lon);
  // the toy city is drawn unevenly: how long the slack is right here
  const aside = toyPoint(place.lat + tripRules.slack / 111_320, place.lon);
  const slack = Math.hypot(aside.x - x, aside.y - y);
  let inside = false;
  let near = Infinity;
  for (const ring of borderOf(id))
    ring.forEach(([ax, ay], i) => {
      const [bx, by] = ring[(i + 1) % ring.length];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      const long = (bx - ax) ** 2 + (by - ay) ** 2;
      const t = long ? Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long)) : 0;
      near = Math.min(near, Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y));
    });
  return inside || near <= slack;
}

/** Where she is; the answer stays in the phone. */
const findPlace = () =>
  new Promise<Place & { accuracy: number }>((resolve, reject) => {
    if (!navigator.geolocation) reject(new Error("no geolocation"));
    else navigator.geolocation.getCurrentPosition(({ coords }) => resolve({ lat: coords.latitude, lon: coords.longitude, accuracy: coords.accuracy }), reject, { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 });
  });

const canTrip = (district: string) => tripsLeft(readBureau()) > 0 && ["open", "far"].includes(districtStatus(district));

/** Null when the place is right, otherwise what to tell her. */
async function checkPlace(district: string, spots: Place[]): Promise<{ place: Place } | { error: string }> {
  const t = raidTexts.trip;
  if (readBureau().rig?.here) return { place: { lat: 0, lon: 0 } };
  let place: Place & { accuracy: number };
  try {
    place = await findPlace();
  } catch (error) {
    return { error: (error as GeolocationPositionError).code === 1 ? t.denied : t.vague };
  }
  if (place.accuracy > 300) return { error: t.vague };
  if (!isInside(district, place)) return { error: t.outside };
  const left = tripRules.apart - Math.min(...spots.map((spot) => metres(spot, place)), Infinity);
  if (left > 0) return { error: t.near.replace("{n}", String(Math.ceil(left / 10) * 10)) };
  return { place: { lat: place.lat, lon: place.lon } };
}

/** Null when it has begun, otherwise why not. */
export async function startTrip(district: string): Promise<string | null> {
  if (!canTrip(district)) return raidTexts.trip.used;
  const result = await checkPlace(district, []);
  if ("error" in result) return result.error;
  // she may have sent a gnome while the phone was looking for the place
  if (!canTrip(district)) return raidTexts.trip.used;
  const prompts = tripPrompts.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, tripRules.photos);
  return writeTrip({ district, prompts, spots: [] }) ? null : questBureau.storageError;
}

/** One more photo: checks the place again. `won` — it was the last one. */
export async function addPhoto(district: string): Promise<{ error: string } | { won: boolean }> {
  const trip = readTrip();
  if (!trip || trip.district !== district || !canTrip(district)) return { error: raidTexts.trip.used };
  const result = await checkPlace(district, trip.spots);
  if ("error" in result) return result;
  if (!canTrip(district)) return { error: raidTexts.trip.used };
  const next: Trip = { ...trip, spots: [...trip.spots, result.place] };
  if (next.spots.length < next.prompts.length) {
    return writeTrip(next) ? { won: false } : { error: questBureau.storageError };
  }
  const state = readBureau();
  const day = usedToday(state);
  if (!writeBureau({ won: [...new Set([...state.won, district])], day: { ...day, trips: day.trips + 1 } })) return { error: questBureau.storageError };
  clearTrip();
  return { won: true };
}

/* ---------- for the author's menu ---------- */

/** A new day: everybody has rested, and nothing is used. */
export const newRaidDay = () => writeBureau({ tired: {}, day: { n: 0, raids: 0, trips: 0 } });

/** The hour is over: every gnome on his way has a problem. */
export const skipHour = () => writeBureau({ raids: readBureau().raids.map((raid) => (raid.won === undefined ? { ...raid, nextAt: 0 } : raid)) });
