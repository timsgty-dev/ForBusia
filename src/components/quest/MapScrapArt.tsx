import { projectLatLon, wroclawMap } from "../../data/wroclawMap";

const { x, y } = projectLatLon(51.1145, 17.0425);

/** A scrap of the city map with a place marked in red. */
export function MapScrapArt() {
  return (
    <svg viewBox={`${x - 36} ${y - 32} 72 72`} aria-hidden="true">
      <rect x={x - 60} y={y - 60} width="120" height="120" fill="#efe0b9" />
      <path d={wroclawMap.water} fill="#a9c6c4" />
      <path d={wroclawMap.rivers} fill="none" stroke="#a9c6c4" strokeWidth="2.5" />
      <path
        d={wroclawMap.roads.tertiary + wroclawMap.roads.secondary + wroclawMap.roads.primary}
        fill="none"
        stroke="#b79a68"
        strokeWidth=".9"
      />
      <g fill="none" stroke="#c8242b" strokeLinecap="round">
        <ellipse cx={x} cy={y} rx="17" ry="13" strokeWidth="1.3" />
        <path d={`M${x - 4} ${y - 4}l8 8M${x + 4} ${y - 4}l-8 8`} strokeWidth="2.4" />
      </g>
    </svg>
  );
}
