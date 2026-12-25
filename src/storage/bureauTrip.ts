import { readObject, writeJson } from "./json";

/**
 * Her walk through a grey district. The key does not begin with «kotik.» on purpose: everything
 * that does is copied to the cloud (lib/questPass.ts), and where she has been must stay in the phone.
 */
const KEY = "bureau.trip.v1";

export type Trip = {
  district: string;
  /** Indexes in tripPrompts. */
  prompts: number[];
  /** Where the photos were taken. */
  spots: { lat: number; lon: number }[];
};

export const readTrip = () => readObject(KEY) as Trip | null;
export const writeTrip = (trip: Trip) => writeJson(KEY, trip);
export const clearTrip = () => window.localStorage.removeItem(KEY);
