import { memo } from "react";

/** The map is drawn by hand: places are where they should be, distances are not. */
export const MAP = { width: 340, height: 392 };

export type Point = { x: number; y: number };

/** The middle of the web: the Market Square. */
export const HUB = 7;

/** Where the thread catches on every pin; 0–6 go around the hub clockwise. */
export const pins: (Point & { place: string })[] = [
  { x: 44, y: 124, place: "Стадион" },
  { x: 138, y: 66, place: "Надодже" },
  { x: 232, y: 112, place: "Остров Тумский" },
  { x: 300, y: 186, place: "Зал Столетия" },
  { x: 254, y: 276, place: "Грюнвальдский мост" },
  { x: 168, y: 322, place: "Вокзал" },
  { x: 62, y: 280, place: "Sky Tower" },
  { x: 152, y: 188, place: "Рынок" },
];

const ODRA =
  "M352 322C316 316 300 300 262 296C236 292 226 262 222 232C218 204 212 186 198 170C180 152 160 142 134 140C104 138 92 112 84 92C72 62 44 48 -12 42";
/** The second arm that makes the island. */
const ARM = "M221 222C244 204 262 180 258 150C254 122 226 108 196 122C178 130 166 138 150 141";
const OLD_ODRA = "M352 108C318 82 290 46 238 34C186 22 130 22 92 34C78 38 70 46 66 56";
const MOAT =
  "M116 140C100 152 96 172 98 196C100 222 116 238 138 244C162 250 186 246 202 232C212 224 218 222 222 222";

const streets = [
  "M152 188L138 66L120 -10", "M152 188L232 112L352 40", "M152 188L300 186L352 178",
  "M152 188L254 276L300 400", "M152 188L168 322L176 400", "M152 188L62 280L10 400",
  "M152 188L44 124L-10 96", "M-10 210C40 214 90 216 152 188", "M44 124C40 180 44 232 62 280",
  "M62 280C100 302 132 316 168 322S232 306 254 276S300 220 300 186",
  "M138 66C172 64 210 82 232 112S288 150 300 186",
  "M-10 330C60 344 120 350 168 350S290 350 352 366", "M44 124C64 92 96 70 138 66",
  "M210 400C214 360 220 330 254 276", "M98 400C96 350 110 300 118 240",
  "M300 186C318 230 326 260 352 276", "M20 -10C30 30 40 80 44 124",
  "M180 -10C186 20 178 44 138 66", "M270 -10C262 30 250 70 232 112",
];

/** Little houses between the streets: x, y, width, height. */
const blocks = [
  [100, 92, 14, 9], [112, 108, 9, 12], [164, 84, 12, 10], [182, 98, 10, 8], [62, 152, 13, 10],
  [70, 190, 10, 14], [30, 236, 12, 10], [84, 240, 10, 8], [96, 262, 14, 10], [128, 268, 10, 12],
  [200, 262, 12, 10], [206, 286, 10, 10], [124, 334, 14, 9], [88, 350, 12, 10], [216, 336, 12, 9],
  [284, 244, 11, 10], [300, 262, 13, 9], [282, 340, 14, 10], [24, 180, 10, 12], [20, 356, 12, 9],
  [250, 60, 12, 9], [276, 84, 10, 11], [306, 124, 12, 9], [60, 24, 12, 8], [18, 74, 10, 9],
  [264, 222, 9, 11], [126, 212, 9, 8], [176, 206, 10, 8], [166, 226, 12, 8], [304, 20, 11, 9],
];

/** The city under the thread; a place lights up once the thread has caught on it. */
export const CityMap = memo(function CityMap({ lit }: { lit: string }) {
  const on = (pin: number) => (lit.includes(String(pin)) ? "ym-place is-lit" : "ym-place");
  return (
    <g>
      <rect width={MAP.width} height={MAP.height} fill="url(#ym-night)" />
      <path d="M262 140C286 124 324 130 336 156S326 214 300 210 246 160 262 140z" className="ym-park" />
      <path d="M96 366C112 352 142 360 146 376S112 400 98 392 86 376 96 366z" className="ym-park" />
      <path d="M-8 130C10 142 22 170 12 196S-10 214 -10 200z" className="ym-park" />

      {streets.map((d) => (
        <path key={d} d={d} className="ym-street" />
      ))}
      {blocks.map(([x, y, w, h]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="1.500" className="ym-block" />
      ))}

      <path d={OLD_ODRA} className="ym-bank" strokeWidth="13" />
      <path d={ODRA} className="ym-bank" strokeWidth="21" />
      <path d={ARM} className="ym-bank" strokeWidth="13" />
      <path d={MOAT} className="ym-water" strokeWidth="4" />
      <path d={OLD_ODRA} className="ym-water" strokeWidth="9" />
      <path d={ODRA} className="ym-water" strokeWidth="17" />
      <path d={ARM} className="ym-water" strokeWidth="9" />
      <path d={ODRA} className="ym-ripple" />

      <g className={on(0)} transform="translate(44 162)">
        <ellipse rx="25" ry="12" className="wall" />
        <ellipse cy="-4" rx="25" ry="11" className="roof" />
        <ellipse cy="-4" rx="15" ry="5.500" className="light" />
      </g>
      <g className={on(1)} transform="translate(138 104)">
        <path d="M-21 0V-18L-14 -26L-7 -18V0zM-7 0V-22L0 -31L7 -22V0zM7 0V-17L14 -25L21 -17V0z" className="wall" />
        <path d="M-23 -17L-14 -27L-5 -17M-9 -21L0 -32L9 -21M5 -16L14 -26L23 -16" className="edge" />
        <path d="M-16 -14h4v5h-4zM-2 -18h4v5h-4zM-2 -9h4v5h-4zM12 -13h4v5h-4z" className="light" />
      </g>
      <g className={on(2)} transform="translate(226 162)">
        <path d="M-11 0V-28L-6.500 -44L-2 -28V0zM2 0V-28L6.500 -44L11 -28V0zM-15 0V-12H15V0z" className="wall" />
        <path d="M-11 -28L-6.500 -44L-2 -28zM2 -28L6.500 -44L11 -28z" className="roof" />
        <circle cy="-6" r="3" className="light" />
        <path d="M-8 -22h3v6h-3zM5 -22h3v6h-3z" className="light" />
      </g>
      <g className={on(3)} transform="translate(300 226)">
        <path d="M-26 0V-8H26V0z" className="wall" />
        <path d="M-20 -8C-20 -30 20 -30 20 -8z" className="roof" />
        <path d="M-17 -15H17M-12 -21H12" className="edge" />
        <path d="M-22 -6h5v4h-5zM-12 -6h5v4h-5zM-2 -6h5v4h-5zM8 -6h5v4h-5zM18 -6h5v4h-5z" className="light" />
      </g>
      <g className={on(4)} transform="translate(256 312)">
        <path d="M-32 -8Q-24 -10 -17 -25Q0 4 17 -25Q24 -10 32 -8" className="edge" />
        <path d="M-21 2V-27H-13V2zM13 2V-27H21V2z" className="wall" />
        <path d="M-34 -7H34V-3H-34z" className="roof" />
        <path d="M-19 -22h4v7h-4zM15 -22h4v7h-4z" className="light" />
      </g>
      <g className={on(5)} transform="translate(168 360)">
        <path d="M-30 0V-14H30V0zM-13 0V-22H13V0zM-30 0V-21H-24V0zM24 0V-21H30V0z" className="wall" />
        <path d="M-14 -21L0 -27L14 -21zM-31 -20l4 -5 4 5zM23 -20l4 -5 4 5z" className="roof" />
        <circle cy="-17" r="2.800" className="light" />
        <path d="M-21 0V-8q3 -4 6 0V0zM-9 0V-8q3 -4 6 0V0zM3 0V-8q3 -4 6 0V0zM15 0V-8q3 -4 6 0V0z" className="light" />
      </g>
      <g className={on(6)} transform="translate(62 344)">
        <path d="M-17 0V-14H19V0zM4 0V-26H13V0z" className="wall" />
        <path d="M-8 0V-46Q-3 -54 5 -51V0z" className="roof" />
        <path d="M-5 -42h2v38h-2zM0 -46h2v42h-2zM7 -21h3v3h-3zM7 -14h3v3h-3z" className="light" />
      </g>
      <g className={on(HUB)} transform="translate(152 236)">
        <rect x="-27" y="-8" width="54" height="14" rx="2" className="square" />
        <path d="M-19 0V-14L-11 -25L-3 -14L3 -23L11 -14V0z" className="wall" />
        <path d="M10 0V-32H18V0z" className="wall" />
        <path d="M9 -31L14 -45L19 -31z" className="roof" />
        <circle cx="14" cy="-26" r="2.600" className="light" />
        <path d="M-14 -11h4v7h-4zM-6 -11h4v7h-4zM2 -11h4v7h-4z" className="light" />
      </g>

      <g className="ym-compass" transform="translate(308 356)">
        <circle r="17" />
        <path d="M0 -21L4.500 0H-4.500z" className="north" />
        <path d="M0 21L4.500 0H-4.500z" />
        <text y="-24">N</text>
      </g>
    </g>
  );
});
