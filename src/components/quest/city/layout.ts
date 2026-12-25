import type { QuestPoint } from "../../../config/quest";
import { hasBalloons, landmarks } from "../../../config/questCity";
import { toyPoint } from "../../../data/toyMap";
import { GNOME_TOP, looks } from "./art";

/** Drawings are 50 units tall, the city is smaller: this is their size on it. */
export const ART = 0.6;
/** What balloons and the ribbon add to a floating house, in units of the drawing. */
const LIFT = 14;
const BALLOONS = 36;
/** The question mark over the hat of a hidden gnome. */
export const ASK = 18;

export type Spot = {
  id: string;
  name: string;
  x: number;
  y: number;
  look?: string;
  /** Absent for a landmark: nothing to do there. */
  point?: QuestPoint;
  /** Seen only up close. */
  minor?: boolean;
  /** Top of the drawing over (x, y), where its pin stands. */
  top: number;
};

type Box = { spot: Spot; w: number; h: number };

const boxOf = (spot: Spot): Box => {
  // a gnome needs room for the name of his district too
  const w = spot.look ? looks[spot.look].w * ART : 34;
  return { spot, w, h: (spot.top + (isGnome(spot) ? ASK : 0)) * ART + 14 };
};

/** What has to be found on the spot keeps its place, the rest makes room. */
const firm = ({ point }: Spot) => Boolean(point && !point.float);

/** Neighbours in the centre stand on the same few metres: they are moved apart a little. */
function spread(spots: Spot[]) {
  const boxes = spots.map(boxOf);
  for (let round = 0; round < 200; round++) {
    let moved = false;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        const dx = b.spot.x - a.spot.x;
        const dy = b.spot.y - a.spot.y;
        const overX = (a.w + b.w) / 2 - Math.abs(dx);
        // both stand on y and grow upwards: the lower one needs its own height
        const overY = (dy > 0 ? b.h : a.h) - Math.abs(dy);
        if (overX <= 0 || overY <= 0) continue;
        moved = true;
        // the share of the way that a goes, the rest is for b
        const share = firm(a.spot) === firm(b.spot) ? 0.5 : firm(a.spot) ? 0.1 : 0.9;
        if (overX < overY) {
          const push = (overX + 0.4) * (dx < 0 ? -1 : 1);
          a.spot.x -= push * share;
          b.spot.x += push * (1 - share);
        } else {
          const push = (overY + 0.4) * (dy < 0 ? -1 : 1);
          a.spot.y -= push * share;
          b.spot.y += push * (1 - share);
        }
      }
    }
    if (!moved) break;
  }
  return spots;
}

/** Drawn over the houses: nothing hides a gnome. */
export const isGnome = ({ look, point }: Spot) => !look && Boolean(point?.color);

export function citySpots(points: QuestPoint[]): Spot[] {
  const places = points.map((point): Spot => ({
    id: point.id,
    name: point.name ?? point.title,
    ...(point.at ?? toyPoint(point.lat, point.lon)),
    look: point.look,
    point,
    top: (point.look ? looks[point.look].top : GNOME_TOP) + (hasBalloons(point.float) ? LIFT + BALLOONS : 0),
  }));
  const views = landmarks.map(({ name, look, lat, lon, main }): Spot => ({ id: look, name, look, minor: !main, ...toyPoint(lat, lon), top: looks[look].top }));
  return spread([...places, ...views]).sort((a, b) => Number(isGnome(a)) - Number(isGnome(b)) || a.y - b.y);
}
