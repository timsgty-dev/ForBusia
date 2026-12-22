/** The bought things, drawn where they stand in the room (viewBox of Room.tsx). */

type Has = (id: string) => boolean;

/** Behind the desks: what hangs on the wall or stands by it. */
export function WallDecor({ has }: { has: Has }) {
  const now = new Date();
  const minute = now.getMinutes() * 6;
  const hour = (now.getHours() % 12) * 30 + now.getMinutes() / 2;
  return (
    <g pointerEvents="none">
      {has("garland") ? (
        <g transform="translate(0 -12)">
          <path d="M28 40Q110 82 195 56Q282 82 362 40" fill="none" stroke="#1d2428" strokeWidth="1.5" />
          {[
            [52, 51], [78, 62], [106, 68], [136, 68], [166, 62],
            [224, 62], [254, 68], [284, 68], [312, 62], [338, 51],
          ].map(([x, y], i) => (
            <g key={x} className="hq-bulb" style={{ animationDelay: `${(i % 4) * 0.45}s` }}>
              <circle cx={x} cy={y + 5} r="7" fill={["#ff8a5c", "#ffd57a", "#8fd0a0", "#8ab4ff"][i % 4]} opacity="0.3" />
              <circle cx={x} cy={y + 5} r="3" fill={["#ff8a5c", "#ffd57a", "#8fd0a0", "#8ab4ff"][i % 4]} />
            </g>
          ))}
        </g>
      ) : null}
      {has("clock") ? (
        <g transform="translate(329 82)">
          <path d="M-7 18L-9 34M7 18L9 30" stroke="#b88a3a" strokeWidth="1.5" />
          <ellipse cx="-9" cy="36" rx="3" ry="5" fill="#b88a3a" />
          <circle r="20" fill="#6d4426" />
          <circle r="16" fill="#f6efdc" />
          <path d="M0-13v3M13 0h-3M0 13v-3M-13 0h3" stroke="#3a2a1d" strokeWidth="1.5" />
          <path d="M0 0V-8" stroke="#3a2a1d" strokeWidth="2.6" strokeLinecap="round" transform={`rotate(${hour})`} />
          <path d="M0 0V-13" stroke="#3a2a1d" strokeWidth="1.6" strokeLinecap="round" transform={`rotate(${minute})`} />
          <circle r="1.8" fill="#a4282f" />
        </g>
      ) : null}
      {has("fireplace") ? (
        <g transform="translate(195 298)">
          <ellipse cx="0" cy="4" rx="54" ry="7" fill="#000" opacity="0.35" />
          <rect x="-44" y="-62" width="88" height="64" fill="#8b5a47" />
          <path d="M-44-46H44M-44-30H44M-44-14H44M-22-62V-46M22-62V-46M0-46V-30M-30-30V-14M30-30V-14" stroke="#6b4033" />
          <rect x="-50" y="-70" width="100" height="10" rx="2" fill="#c9bda4" />
          <path d="M-26 2V-28Q0-48 26-28V2Z" fill="#1a1210" />
          <circle cy="-10" r="30" fill="url(#hq-light)" />
          <path className="hq-fire" d="M-14 0Q-18-14-8-24Q-7-14-2-18Q-4-30 6-36Q4-22 12-20Q14-28 16-24Q22-10 12 0Z" fill="#ff8a3c" />
          <path className="hq-fire is-inner" d="M-7 0Q-9-9 0-18Q1-9 6-12Q11-4 6 0Z" fill="#ffd57a" />
          <rect x="-20" y="-3" width="40" height="5" rx="2.5" fill="#4d2f1a" />
        </g>
      ) : null}
      {has("safe") ? (
        <g transform="translate(120 300)">
          <ellipse cx="0" cy="2" rx="22" ry="4" fill="#000" opacity="0.35" />
          <rect x="-19" y="-24" width="38" height="25" rx="2" fill="#7b4f2c" />
          <path d="M-19-14Q0-34 19-14Z" fill="#8f5e36" />
          <path d="M-19-14H19M-10-23V1M10-23V1" stroke="#d8b45a" strokeWidth="2" />
          <rect x="-4" y="-17" width="8" height="8" rx="1" fill="#d8b45a" />
        </g>
      ) : null}
    </g>
  );
}

/** On the floor among the desks: the rug under them, the rest at the sides. */
export function FloorDecor({ has }: { has: Has }) {
  return (
    <g pointerEvents="none">
      {has("rug") ? (
        <g transform="translate(195 492) scale(0.66 1)">
          <ellipse rx="120" ry="44" fill="#8c2f36" />
          <ellipse rx="104" ry="36" fill="none" stroke="#e2c88a" strokeWidth="3" strokeDasharray="7 5" />
          <ellipse rx="66" ry="22" fill="#a4473f" />
          <path d="M-36 0L0-14L36 0L0 14Z" fill="#e2c88a" opacity="0.8" />
        </g>
      ) : null}
    </g>
  );
}

/** The front of the floor and the corners, clear of the desks. */
export function FrontDecor({ has }: { has: Has }) {
  return (
    <g pointerEvents="none">
      {has("plant") ? (
        <g transform="translate(30 648)">
          <ellipse cy="2" rx="24" ry="5" fill="#000" opacity="0.35" />
          <path d="M-15-26H15L11 2H-11Z" fill="#a85b3b" />
          <rect x="-17" y="-30" width="34" height="6" rx="2" fill="#c06c48" />
          {[-52, -26, 0, 28, 54].map((a, i) => (
            <ellipse key={a} cx="0" cy={-52 - (i % 2) * 8} rx="7" ry="22" fill={i % 2 ? "#3f7a4f" : "#56966a"} transform={`rotate(${a} 0 -28)`} />
          ))}
        </g>
      ) : null}
      {has("teapot") ? (
        <g transform="translate(272 308) scale(0.85)">
          <ellipse cy="2" rx="26" ry="5" fill="#000" opacity="0.35" />
          <rect x="-22" y="-26" width="44" height="5" rx="2" fill="#a8713f" />
          <path d="M-18-21V2M18-21V2" stroke="#6d4426" strokeWidth="4" />
          <path d="M-13-28Q-15-48 0-48Q15-48 13-28Z" fill="#e9e4d4" />
          <path d="M13-42Q24-44 24-52M-13-44Q-24-40-13-32" fill="none" stroke="#e9e4d4" strokeWidth="4" strokeLinecap="round" />
          <circle cy="-50" r="3" fill="#a4282f" />
          <circle cx="-4" cy="-37" r="3" fill="#3f7ac9" />
          <circle cx="5" cy="-40" r="2" fill="#3f7ac9" />
          {[0, 1, 2].map((i) => (
            <path key={i} className="hq-steam" d={`M${20 + i * 3}-56q-5-7 0-13t0-12`} fill="none" stroke="#fff" strokeWidth="1.5" style={{ animationDelay: `${i * 0.7}s` }} />
          ))}
        </g>
      ) : null}
      {has("cat") ? (
        <g transform="translate(103 652)">
          <ellipse cy="3" rx="30" ry="6" fill="#000" opacity="0.35" />
          <g className="hq-cat">
            <ellipse cy="-10" rx="25" ry="14" fill="#d9822b" />
            <path d="M-6-23q4 6 0 12M5-23q4 6 0 12" fill="none" stroke="#a85c14" strokeWidth="3" />
            <circle cx="-19" cy="-13" r="11" fill="#e2903a" />
            <path d="M-29-18L-28-30L-21-23ZM-17-24L-10-30L-9-18Z" fill="#e2903a" />
            <path d="M-25-14q3 2 6 0M-16-14q3 2 6 0" fill="none" stroke="#3a2a1d" strokeWidth="1.2" />
            <path d="M-19-9l-2 2M-19-9l2 2" stroke="#3a2a1d" />
          </g>
          <path className="hq-tail" d="M22-8Q38-8 32 2Q22 10 4 3" fill="none" stroke="#d9822b" strokeWidth="6" strokeLinecap="round" />
          <text className="hq-zzz" x="-34" y="-34" fontSize="11" fill="#f1e7c9">
            z
          </text>
        </g>
      ) : null}
    </g>
  );
}
