import { readObject, writeJson } from "./json";

/** Districts without a gnome: id of config/questCity cityLands → her photo from there. */
const KEY = "kotik.quest.lands.v1";

export const readLands = (): Record<string, string> =>
  Object.fromEntries(Object.entries(readObject(KEY) ?? {}).filter(([, photo]) => typeof photo === "string"));

/** False when there is no room for the photo. */
export const writeLand = (id: string, photo: string) => writeJson(KEY, { ...readLands(), [id]: photo });
