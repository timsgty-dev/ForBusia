import { gnomeFriends } from "../../config/questGnomes";
import { readBureau } from "../../storage/questBureau";
import { raidGnomes } from "../bureauRaids";
import type { Dress } from "./kit";

const coats = ["#2f7f9c", "#c9405f", "#6a55b8", "#b5642c"];
/** Four who go with her: first those who have won districts, then any other she has found. In the colours of their chats. */
export function finalCrew(): Dress[] {
  const wins = readBureau().raids.filter(({ won }) => won).map(({ gnome }) => gnome);
  const best = [...new Set(wins)].sort((a, b) => wins.filter((id) => id === b).length - wins.filter((id) => id === a).length);
  const others = raidGnomes().filter(({ found }) => found).map(({ id }) => id);
  return [...new Set([...best, ...others])]
    .slice(0, 4)
    .map((id, i) => ({ hat: gnomeFriends.find((gnome) => gnome.id === id)?.color ?? "#e9524d", coat: coats[i] }));
}
