import { memo } from "react";
import { marketPlaces, questMarket, type MarketPlaceId } from "../../config/questMarket";
import { marketHouses, marketMap } from "../../data/marketMap";
import type { MarketState } from "../../storage/questMarket";
import { QuestPin } from "./QuestPin";

const TOWN_HALL = 6;
const walls = ["#f3cf8e", "#e9a98c", "#a9cbb4", "#f0dcae", "#a8c0d8", "#e5b5a5", "#d9b98a"];
const roofs = ["#c8694a", "#b95b43", "#d07a52", "#bf6448", "#c57250", "#ad543f", "#a8483a"];

const streets: [name: string, x: number, y: number, turn: number][] = [
  ["Odrzańska", 122, 44, -74],
  ["Kuźnicza", 311, 88, -72],
  ["Świdnicka", 240, 384, -70],
  ["Oławska", 305, 357, 24],
  ["Plac Solny", 30, 316, -68],
  ["św. Mikołaja", 48, 106, 17],
];

/** A footprint raised into a little house: front walls, then the roof. */
function raise(outline: string, height: number) {
  const points = outline.split(" ").map((pair) => pair.split(",").map(Number));
  const front = points
    .slice(1)
    .map((to, i) => {
      // all sides go left to right, or overlapping ones would cut holes
      const [a, b] = points[i][0] < to[0] ? [points[i], to] : [to, points[i]];
      return `M${a[0]} ${a[1]}L${b[0]} ${b[1]}V${b[1] - height}L${a[0]} ${a[1] - height}Z`;
    })
    .join("");
  const roof = points.map(([x, y]) => `${x},${y - height}`).join(" ");
  return { front, roof };
}

const Houses = memo(function Houses() {
  return (
    <g>
      {marketHouses.map(([paint, outline], i) => {
        const { front, roof } = raise(outline, paint === TOWN_HALL ? 12 : 8);
        return (
          <g key={i}>
            <path d={front} fill={walls[paint]} />
            <polygon points={roof} fill={roofs[paint]} className="mm-roof" />
          </g>
        );
      })}
    </g>
  );
});

type Props = { photos: MarketState["photos"]; onOpen: (id: MarketPlaceId) => void };

/** Mini-map of the market square with four places to visit. */
export function MarketMap({ photos, onOpen }: Props) {
  const gnome = marketPlaces[0];
  return (
    <svg
      className="market-map"
      viewBox={`0 0 ${marketMap.width} ${marketMap.height}`}
      preserveAspectRatio="xMidYMid meet"
      role="group"
      aria-label="Карта Рынка"
    >
      <rect x="-600" y="-600" width="1600" height="1700" fill="#eadcc0" />
      <Houses />
      <g className="mm-streets">
        {streets.map(([name, x, y, turn]) => (
          <text key={name} transform={`translate(${x} ${y}) rotate(${turn})`}>
            {name}
          </text>
        ))}
      </g>

      {photos.gnome ? null : (
        <g className="mm-zone">
          <circle cx={gnome.x} cy={gnome.y} r="42" />
          <text x={gnome.x} y={gnome.y + 34}>
            {questMarket.searchZone}
          </text>
        </g>
      )}

      {marketPlaces.map((place, i) => {
        const done = Boolean(photos[place.id]);
        return (
          <g
            key={place.id}
            transform={`translate(${place.x} ${place.y})`}
            className="qm-pin"
            role="button"
            tabIndex={0}
            aria-label={`${place.title}${done ? ", снято" : ""}`}
            onClick={() => onOpen(place.id)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              onOpen(place.id);
            }}
          >
            <QuestPin
              kind={done ? "archive" : place.id === "gnome" ? "character" : "main"}
              emoji={place.emoji}
              delay={i * 0.3}
            />
            <text className="qm-pin-label" y="13">
              {place.title}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
