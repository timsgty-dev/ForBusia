import { hqLessons, hqPortions } from "../config/questHQSchool";
import { money } from "../config/questHQ";
import { readMarket } from "../storage/questMarket";
import { readHQ, writeHQ } from "../storage/questHQ";
import { author, candidates, wageDue } from "./questHQ";
import { schoolProgress } from "./schoolProgress";

export const hqSchool = schoolProgress(
  hqLessons.map((l) => l.id),
  () => readHQ().school,
  (school) => writeHQ({ ...readHQ(), school }),
  {
    portions: hqPortions,
    // first the Market; the headquarters teach after it
    open: () => Boolean(readHQ().toured) || readMarket().told,
    ready: (i, passed) => {
      const hq = readHQ();
      const hired = hq.staff.length > 0;
      // the lanterns; a friend to hire; the first money of a worker; the first report; what the money is for
      if (i === 0) return true;
      if (i === 1) return hired || candidates(hq).some(({ hearts }) => hearts >= money.hireHearts);
      if (i === 2) return hired && (hq.tray > 0 || hq.bills.length > 0 || wageDue(hq) > 0 || Boolean(hq.settled));
      if (i === 3) return Object.keys(hq.reports).length > 0;
      return passed(2);
    },
  },
);

/** For the author's menu: the walk round the room and the lessons, from the beginning. */
export function resetHQSchool() {
  author.tour();
  hqSchool.reset();
}
