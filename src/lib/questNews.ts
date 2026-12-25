import { readHQ } from "../storage/questHQ";
import { money } from "../config/questHQ";
import { candidates, hqNews } from "./questHQ";
import { lanternsCalling, readLanterns } from "./questLanterns";
import { townWaits } from "./questTown";

/** The dot on the headquarters tab: a clue, a town folder or dark lanterns in the evening. */
export function hqCalls(): boolean {
  const hq = readHQ();
  // a clue calls only when there is somebody to give it to
  const clue = hqNews() && (hq.staff.length > 0 || candidates(hq).some(({ hearts }) => hearts >= money.hireHearts));
  if (!hq.toured) return clue;
  return clue || hq.bills.length > 0 || townWaits(hq) || lanternsCalling(readLanterns());
}
