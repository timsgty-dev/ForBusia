import { Gnome } from "./Gnome";

export type Post = { color: string; emoji: string; lit: boolean; hidden?: boolean };

const X = [46, 120, 195, 270, 344];

/** The night embankment: five lanterns with their gnomes; the town wakes with every light. */
export function Embankment({ posts, full }: { posts: Post[]; full: boolean }) {
  const lit = posts.filter((p) => p.lit).length;
  return (
    <svg className={`ln-view${full ? " is-full" : ""}`} viewBox="0 0 390 270" role="img" aria-label={`Горят ${lit} фонарей из ${posts.length}`}>
      <defs>
        <linearGradient id="ln-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1030" />
          <stop offset="1" stopColor="#2b2f5c" />
        </linearGradient>
        <radialGradient id="ln-glow">
          <stop offset="0" stopColor="#ffd57a" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffd57a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="390" height="270" fill="url(#ln-sky)" />
      <rect className="ln-dawn" width="390" height="150" fill="#e08a4a" />
      {[[24, 22], [70, 48], [118, 18], [170, 38], [238, 16], [292, 50], [366, 30], [336, 74], [40, 80]].map(([x, y], i) => (
        <circle key={i} className="ln-star" cx={x} cy={y} r="1.4" fill="#fff" style={{ animationDelay: `${i * 0.4}s` }} />
      ))}
      <circle cx="326" cy="34" r="17" fill="#f4ecd0" />
      <circle cx="319" cy="29" r="15" fill="#12183c" />

      {/* the town: the cathedral's two spires, the town hall, roofs */}
      <path d="M0 150V112L20 96L40 112V104H56L62 62L66 34L70 62L76 104H84L90 62L94 34L98 62L104 112L130 92L156 112V100H176V76L190 56L204 76V100H214L236 84L258 108V96H286L292 66L298 96H308L330 88L352 108L372 94L390 104V150Z" fill="#1b2250" stroke="#4a539a" strokeWidth="1" />
      <circle cx="190" cy="84" r="6" fill={lit ? "#ffe2a0" : "#2a3060"} />
      {[[14, 122], [66, 92], [94, 92], [128, 112], [184, 112], [232, 104], [292, 108], [336, 108], [374, 116], [44, 126], [160, 122], [266, 116], [206, 128], [108, 130], [316, 128]].map(([x, y], i) => (
        <rect key={i} className={`ln-window${i < lit * 3 ? " is-on" : ""}`} x={x} y={y} width="5" height="7" rx="1" style={{ transitionDelay: `${(i % 3) * 0.25}s` }} />
      ))}

      {/* the Odra and the stone bank */}
      <rect y="150" width="390" height="46" fill="#10163a" />
      {posts.map((p, i) =>
        p.lit ? (
          <g key={i} className="ln-ripple">
            {[158, 168, 178, 188].map((y, k) => (
              <path key={y} d={`M${X[i] - 14 + (k % 2) * 6} ${y}q${5 + k} -3 ${10 + k * 2} 0t${10 - k * 3} 0`} fill="none" stroke="#ffd57a" strokeWidth="1.3" opacity={0.45 - k * 0.1} />
            ))}
          </g>
        ) : null,
      )}
      <rect y="196" width="390" height="74" fill="#3b3550" />
      <path d="M0 196H390" stroke="#6d6488" strokeWidth="4" />
      <path d="M0 220H390M0 246H390M40 196V220M130 220V246M220 196V220M310 220V246M80 246V270M265 246V270" stroke="#2c2740" strokeWidth="2" />

      {posts.map((p, i) => {
        const x = X[i];
        return (
          <g key={i} className={p.lit ? "ln-post is-lit" : "ln-post"}>
            <circle className="ln-halo" cx={x} cy="118" r="42" fill="url(#ln-glow)" />
            <ellipse className="ln-pool" cx={x} cy="232" rx="36" ry="9" fill="#ffd57a" />
            <ellipse cx={x} cy="232" rx="14" ry="4" fill="#000" opacity="0.4" />
            <path d={`M${x - 8} 232h16l-3-8h-10z`} fill="#14121c" />
            <rect x={x - 2.5} y="130" width="5" height="96" fill="#1c1928" />
            <path d={`M${x - 12} 108h24l-4 22h-16z`} className="ln-glass" />
            <path d={`M${x - 15} 108h30l-15-13z`} fill="#1c1928" />
            <path d={`M${x - 12} 108l4 22h16l4-22M${x} 108v22`} fill="none" stroke="#1c1928" strokeWidth="2" />
            <path className="ln-flame" d={`M${x} 110q7 9 0 15q-7-6 0-15z`} fill="#fff3c4" />
            <g transform={`translate(${x + (i % 2 ? -18 : 18)} 264) scale(.85)`}>
              <g className={p.hidden ? "ln-gnome is-hidden" : "ln-gnome"}>
                <Gnome color={p.color} emoji={p.emoji} mood={p.lit ? "talk" : undefined} />
              </g>
            </g>
          </g>
        );
      })}

      {full
        ? Array.from({ length: 22 }, (_, i) => (
            <circle
              key={i}
              className="ln-spark"
              cx={(i * 71) % 390}
              cy={200}
              r={1.5 + (i % 3)}
              fill={i % 2 ? "#ffd57a" : "#ff9d5c"}
              style={{ animationDelay: `${(i % 7) * 0.45}s` }}
            />
          ))
        : null}
    </svg>
  );
}
