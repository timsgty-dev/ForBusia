import { questBureau, type Department } from "../../config/questBureau";
import { toyMap } from "../../data/toyMap";
import { navigate } from "../../hooks/useRoute";
import { roadsTo } from "../../lib/questBureau";
import type { BureauState } from "../../storage/questBureau";
import { districtLine, districtName } from "./BureauRaid";

const t = questBureau.ui;

/** Small districts stand close: their names step aside. */
const aside: Record<string, [number, number]> = { zerniki: [-4, -10], "nowy-dwor": [6, 10], gadow: [6, 6], jerzmanowo: [0, 8], "friend-szczepin": [4, 6], "friend-popowice": [2, -4] };

const shapeOf = (id: string) => toyMap.districts.find((district) => district.id === id)!;

/** The frame around the districts, with a little air. */
function frameOf(ids: string[]) {
  const numbers = ids.flatMap((id) => shapeOf(id).d.match(/-?[\d.]+ -?[\d.]+/g)!.map((pair) => pair.split(" ").map(Number)));
  const xs = numbers.map(([x]) => x);
  const ys = numbers.map(([, y]) => y);
  const [left, top, right, bottom] = [Math.min(...xs) - 8, Math.min(...ys) - 8, Math.max(...xs) + 8, Math.max(...ys) + 8];
  return `${left} ${top} ${right - left} ${bottom - top}`;
}

/** The department's districts as they lie on the map: who borders on whom is seen at once. */
export function BureauMap({ department, state }: { department: Department; state: BureauState }) {
  const { office, districts = [] } = department;
  const lines = districts.map((id) => ({ id, ...districtLine(id, state) }));
  // where the gnomes come from: the free districts next door
  const own = [office, ...districts];
  const roads = [...new Set(districts.flatMap((id) => roadsTo(id)))].filter((id) => !own.includes(id));
  const all = [...roads.map((id) => ({ id, status: "free" })), { id: office, status: state.signed.includes(department.id) ? "free" : "office" }, ...lines];
  return (
    <DistrictsMap
      frame={frameOf(all.map(({ id }) => id))}
      areas={all.map(({ id, status }) => ({ ...shapeOf(id), id, status, name: districtName(id), aside: aside[id] }))}
      office={office}
      onPick={(id) => (roads.includes(id) || id === office ? undefined : navigate({ name: "questBureau", id }))}
    />
  );
}

export type Area = { id: string; status: string; name: string; d: string; x: number; y: number; /** Its name steps aside. */ aside?: [number, number] };
const kindOf = (status: string) => (status === "problem" ? "raid" : status === "lost" ? "open" : status);

/** The map as it looks; act — what a district carries when the lessons listen to it themselves. */
export function DistrictsMap({ frame, areas, office, act, onPick }: { frame: string; areas: Area[]; office: string; act?: (id: string) => object; onPick?: (id: string) => void }) {
  return (
    <figure className="bu-map">
      {/* the same districts stand below as a list of links */}
      <svg viewBox={frame} role="img" aria-label={t.mapLabel}>
        {areas.map(({ id, status, d }) => (
          <path key={id} className={`is-${kindOf(status)}`} d={d} onClick={() => onPick?.(id)} {...act?.(id)} />
        ))}
        {areas.map(({ id, status, name, x, y, aside: [ax, ay] = [0, 0] }) => {
          return (
            <g key={id} className={`is-${kindOf(status)}`} transform={`translate(${x} ${y})`}>
              {id === office ? <path className="bu-map-house" d="M-11 2V-12h22V2zM-14-12L0-22 14-12zM-7-9v8M-2-9v8M3-9v8M8-9v8" /> : null}
              {id === office ? null : (
                <text x={ax} y={5 + ay}>
                  {name}
                </text>
              )}
              {status === "problem" ? <circle className="bu-map-call" cy="-18" r="9" /> : null}
              {status === "problem" ? <text className="bu-map-mark" y="-13">!</text> : null}
            </g>
          );
        })}
      </svg>
      <figcaption>
        {(["free", "open", "raid", "far", "office"] as const).map((kind) => (
          <span key={kind} className={`is-${kind}`}>
            {t.mapLegend[kind]}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
