import { money } from "../config/questHQ";
import { perkOf, perkSize, perkText, type PerkKind } from "../config/questPerks";
import { readGnome } from "../storage/questGnomes";

/** 0 — no bonus yet, 1 — four hearts, 2 — his keepsake is hers. */
export function perkLevel(id: string): number {
  if (!perkOf[id]) return 0;
  const p = readGnome(id);
  return p.gift || p.friend ? 2 : p.hearts >= 4 ? 1 : 0;
}

/** His bonus of this kind, in coins; 0 when he has another kind or none yet. */
export const perkFrom = (id: string, kind: PerkKind) =>
  perkOf[id] === kind ? perkLevel(id) * perkSize[kind] : 0;

export const perkSum = (kind: PerkKind) =>
  Object.keys(perkOf).reduce((sum, id) => sum + perkFrom(id, kind), 0);

/** What the heart with this number brings, as she reads it. */
export function rewardOf(id: string, heart: number): string {
  const kind = perkOf[id];
  if (!kind) return "";
  if (heart === 2) return "личная история";
  if (heart === money.hireHearts) return "можно нанять в штаб";
  if (heart === 4) return perkText[kind](perkSize[kind]);
  if (heart === 5) return `вещь на память, и бонус вдвое: ${perkText[kind](perkSize[kind] * 2)}`;
  return "";
}
