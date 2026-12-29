/*
 * The Rynek of the war council, seen from above: the tenements around, the town hall with its clock and
 * the window behind it, four streets out, the press. The same map for the pieces and for the strike.
 * As in the board game the clock is on the east wall: who stands under it is behind the impostor's back.
 */

export type Piece = { id: string; title: string; emoji: string; color: string };

type Props = {
  /** Who stands at each post: four gates and the one behind the back. */
  pieces: (Piece | undefined)[];
  posts: string[];
  /** evening: the pieces are being placed; night: the ring is closed; now: they close in. */
  look: "evening" | "night" | "now";
  /** The post that waits for a gnome. */
  next?: number;
  onPost?: (post: number) => void;
};

/** Gates north, west, east, south, and the post under the clock. */
const AT = [[180, 52], [40, 206], [322, 206], [180, 356], [220, 206]] as const;
const COAT = [262, 206] as const;
const CLOSE = [[250, 156], [174, 206], [314, 206], [250, 264], [218, 206]] as const;
const WALLS = ["#a8564a", "#c99a4e", "#6f8a6a", "#8a6a8e", "#b0704a", "#5f7f92"];

/** A tenement from above: the roof with its ridge and lit attic windows. */
function House({ x, y, w, h, n }: { x: number; y: number; w: number; h: number; n: number }) {
  const wide = w > h;
  return (
    <g>
      <rect x={x + 3} y={y + 4} width={w} height={h} fill="#0007" />
      <rect x={x} y={y} width={w} height={h} fill={WALLS[n % WALLS.length]} stroke="#2a1a10" />
      {wide ? <rect x={x} y={y + h / 2} width={w} height={h / 2} fill="#0004" /> : <rect x={x + w / 2} y={y} width={w / 2} height={h} fill="#0004" />}
      <rect className="rm-lamp" x={x + w / 2 - 3} y={y + h / 2 - 3} width="6" height="6" fill="#ffd27a" opacity={n % 3 ? 0.9 : 0.25} />
      <rect x={x + (wide ? 5 : w - 9)} y={y + (wide ? h - 9 : 5)} width="4" height="4" fill="#2a1a10" />
    </g>
  );
}

/** A gnome from the front, 40 high, the feet at 0,18. */
function Gnome({ color, emoji }: { color: string; emoji: string }) {
  return (
    <>
      <ellipse cy="18" rx="15" ry="4" fill="#0008" />
      <path d="M-12 18Q-13 0 0-2Q13 0 12 18Z" fill={color} stroke="#1a0e08" />
      <circle cy="-4" r="7.5" fill="#f4c7a0" />
      <path d="M-8-4Q-7 11 0 13Q7 11 8-4Q0 2-8-4Z" fill="#f4eee0" />
      <circle cx="-3" cy="-6" r="1.2" fill="#222" />
      <circle cx="3" cy="-6" r="1.2" fill="#222" />
      <path d="M-11-8L2-31L11-8Q0-13-11-8Z" fill={color} stroke="#fff4" strokeWidth="1.5" />
      <text x="15" y="8" fontSize="13" textAnchor="middle">{emoji}</text>
    </>
  );
}

function Hat() {
  return (
    <>
      <ellipse cy="3" rx="17" ry="5" fill="#2e2016" stroke="#000" />
      <path d="M-10 3Q-12-13-4-13Q0-9 4-13Q12-13 10 3Z" fill="#3b2a1c" stroke="#000" />
      <path d="M-10-2Q0 2 10-2V2Q0 6-10 2Z" fill="#a3161f" />
      {/* the impostor's hat: a loose thread, no sprout */}
      <path d="M6-11q7 3 3 9" fill="none" stroke="#f4eee0" strokeWidth="1" />
    </>
  );
}

export function RynekMap({ pieces, posts, look, next, onPost }: Props) {
  const night = look !== "evening";
  const rush = look === "now";
  return (
    <svg className={`rm-map is-${look}`} viewBox="0 0 360 400" role="group" aria-label="Карта Рынка">
      <defs>
        <pattern id="rm-stone" width="12" height="10" patternUnits="userSpaceOnUse">
          <rect width="12" height="10" fill="#6d5a45" />
          <rect x="1" y="1" width="5" height="3.5" rx="1.5" fill="#86715a" />
          <rect x="7" y="1.5" width="4" height="3" rx="1.5" fill="#7b6751" />
          <rect x="3" y="6" width="5" height="3" rx="1.5" fill="#8d7860" />
        </pattern>
        <radialGradient id="rm-light">
          <stop offset="0" stopColor="#ffb347" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="360" height="400" fill="url(#rm-stone)" />
      {/* the four streets */}
      <g fill="#b39a74" opacity="0.55">
        <path d="M158 0h44l-6 130h-32z" />
        <path d="M158 400h44l-6-130h-32z" />
        <path d="M0 184v44l100-7v-30z" />
        <path d="M360 184v44l-60-7v-30z" />
      </g>
      {/* the tenements around the square */}
      {[[4, 4, 46, 40], [52, 4, 52, 34], [106, 4, 48, 40], [206, 4, 50, 36], [258, 4, 44, 42], [304, 4, 52, 36]].map(([x, y, w, h], i) => <House key={`n${i}`} x={x} y={y} w={w} h={h} n={i} />)}
      {[[4, 356, 52, 40], [58, 362, 46, 34], [106, 358, 48, 38], [206, 360, 44, 36], [252, 354, 54, 42], [308, 362, 48, 34]].map(([x, y, w, h], i) => <House key={`s${i}`} x={x} y={y} w={w} h={h} n={i + 2} />)}
      {[[4, 48, 34, 48], [4, 98, 40, 56], [4, 250, 36, 50], [4, 302, 42, 52], [322, 48, 34, 54], [316, 104, 40, 50], [320, 250, 36, 56], [314, 308, 42, 50]].map(([x, y, w, h], i) => <House key={`e${i}`} x={x} y={y} w={w} h={h} n={i + 4} />)}

      {/* the town hall: roofs, the tower, the clock on the east wall and the window behind it */}
      <rect x="106" y="162" width="100" height="100" fill="#0008" />
      <path d="M100 152h100v100h-100z" fill="#93402f" stroke="#2a100a" strokeWidth="2" />
      <path d="M100 152l50 50-50 50zM200 152l-50 50 50 50z" fill="#0003" />
      <path d="M100 202h100M100 152l100 100M200 152l-100 100" stroke="#d9a06a" strokeWidth="1" opacity="0.5" />
      <rect x="128" y="130" width="42" height="42" fill="#b9a07c" stroke="#3a2a18" strokeWidth="2" />
      <path d="M128 130l21 21 21-21M128 172l21-21 21 21" fill="none" stroke="#3a2a18" />
      <circle cx="149" cy="151" r="5" fill="#d9b35a" />
      <circle cx="200" cy="190" r="11" fill="#f4ecd4" stroke="#3a2a18" strokeWidth="2.5" />
      <path d="M200 183v7l5 3" fill="none" stroke="#1a1008" strokeWidth="1.8" />
      <g className="rm-window">
        <rect x="192" y="208" width="10" height="20" fill={night ? "#ffd27a" : "#2a1a10"} stroke="#3a2a18" strokeWidth="1.5" />
        {night ? <path d="M202 208l9 5v12l-9 3z" fill="#7a5a32" stroke="#3a2a18" /> : null}
      </g>
      <text x="142" y="228" fontSize="11" fontWeight="700" textAnchor="middle" fill="#ffe7b0" letterSpacing="1.5">РАТУША</text>

      {/* the press with the fake newspaper */}
      <g transform="translate(296 206)">
        <rect x="-13" y="-17" width="30" height="38" fill="#0007" />
        <rect x="-16" y="-20" width="30" height="38" rx="3" fill="#2b262a" stroke="#000" />
        <rect x="-11" y="-13" width="20" height="24" fill="#e9dfc2" />
        <path d="M-7-8h12M-7-3h12M-7 2h8" stroke="#3a2a18" />
        <circle cx="-1" cy="-20" r="4" fill="#b08d52" />
      </g>

      {/* the fountain and the lamps */}
      <g transform="translate(84 306)">
        <circle r="19" fill="#4a4038" />
        <circle r="14" fill="#5f8aa0" />
        <circle r="5" fill="#cfe4ee" />
      </g>
      {[[96, 104], [262, 108], [270, 308], [96, 206]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          {night ? <circle className="rm-lamp" cx={x} cy={y} r="34" fill="url(#rm-light)" /> : null}
          <circle cx={x} cy={y} r="3.5" fill="#ffe9b0" stroke="#2a1a10" />
        </g>
      ))}

      {night ? <rect width="360" height="400" fill="#0a1030" opacity="0.38" pointerEvents="none" /> : null}

      {/* the ring: a red thread from gate to gate */}
      {pieces.slice(0, 4).every(Boolean) ? <path className="rm-ring" d="M180 52Q62 74 40 206Q62 336 180 356Q300 336 322 206Q300 74 180 52Z" /> : null}

      {/* the impostor at the press, his back to the clock */}
      <g transform={`translate(${COAT[0]} ${COAT[1]})`} role="img" aria-label="Самозванец в пальто">
        <g className="rm-coat">
          <circle r="30" fill="url(#rm-light)" />
          <ellipse cy="20" rx="17" ry="5" fill="#0008" />
          <path d="M-15 20Q-13-12 0-12Q13-12 15 20Q0 15-15 20Z" fill="#4a3020" stroke="#160c06" strokeWidth="1.5" />
          <path d="M0-8v26" stroke="#160c06" />
          <path d="M-8-9q8 6 16 0l-3 8-3-4q-2 2-4 0z" fill="#a3161f" />
        </g>
        <g className="rm-hat" transform="translate(0 -15)"><Hat /></g>
      </g>

      {posts.map((post, i) => {
        const piece = pieces[i];
        const [x, y] = AT[i];
        // at «Сейчас!» everybody closes in around the coat without covering it
        const move = rush ? [CLOSE[i][0] - x, CLOSE[i][1] - y] : [0, 0];
        return (
          <g key={post} style={{ transform: `translate(${x + move[0]}px, ${y + move[1]}px)` }} className={`rm-post${i === next ? " is-next" : ""}`}>
            <g
              role={onPost && piece ? "button" : undefined}
              tabIndex={onPost && piece ? 0 : undefined}
              aria-label={onPost && piece ? `${post}: убрать ${piece.title}` : post}
              onClick={() => piece && onPost?.(i)}
              onKeyDown={(event) => event.key === "Enter" && piece && onPost?.(i)}
              className={onPost && piece ? "rm-tap" : undefined}
            >
              <circle r="25" className="rm-spot" />
              {piece ? <Gnome color={piece.color} emoji={piece.emoji} /> : <text y="7" fontSize="20" textAnchor="middle" fill="#ffe7b0">{i === 4 ? "★" : "?"}</text>}
            </g>
            {rush ? null : (
              <text className="rm-name" y={i === 4 ? 40 : 38} textAnchor="middle">
                {piece ? piece.title : i === 4 ? "За спиной" : post.split(",")[0]}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
