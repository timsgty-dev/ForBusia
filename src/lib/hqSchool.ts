import { hqLessons } from "../config/questHQSchool";
import { readHQ, writeHQ } from "../storage/questHQ";
import { author } from "./questHQ";
import { schoolProgress } from "./schoolProgress";

export const hqSchool = schoolProgress(
  hqLessons.map((l) => l.id),
  () => readHQ().school,
  (school) => writeHQ({ ...readHQ(), school }),
);

/** For the author's menu: the walk round the room and the lessons, from the beginning. */
export function resetHQSchool() {
  author.tour();
  hqSchool.reset();
}
