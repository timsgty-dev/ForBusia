import { readHQ } from "../storage/questHQ";
import { hqNews } from "./questHQ";
import { lanternsCalling, readLanterns } from "./questLanterns";
import { townWaits } from "./questTown";

/** The dot on the headquarters tab: a clue, a town folder or dark lanterns in the evening. */
export function hqCalls(): boolean {
  const clue = hqNews();
  const hq = readHQ();
  if (!hq.toured) return clue;
  return clue || hq.bills.length > 0 || townWaits(hq) || lanternsCalling(readLanterns());
}
