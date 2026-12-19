import type { ReactNode } from "react";
import type { PhotoId } from "../../config/questPupils";

/**
 * The photos on the invented pages of Кароль's lesson, drawn by hand, 400 × 400.
 * The clues must be readable when the photo is open, not in the small tile.
 */

const INK = "#2a211c";

function CatPhoto() {
  return (
    <>
      <defs>
        <linearGradient id="ph-cat-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b4a63" />
          <stop offset="1" stopColor="#59617a" />
        </linearGradient>
        <radialGradient id="ph-cat-glow" cx="0.5" cy="0.1" r="0.8">
          <stop offset="0" stopColor="#bfe3ff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#bfe3ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ph-cat-fur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3a455" />
          <stop offset="1" stopColor="#cf7330" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#ph-cat-wall)" />
      {/* the monitor */}
      <rect x="70" y="-30" width="260" height="150" rx="10" fill="#1b202b" />
      <rect x="80" y="-30" width="240" height="138" rx="4" fill="#cfe6f7" />
      <rect x="98" y="14" width="120" height="8" rx="4" fill="#8fb6d2" />
      <rect x="98" y="32" width="190" height="6" rx="3" fill="#aecbdf" />
      <rect x="98" y="46" width="170" height="6" rx="3" fill="#aecbdf" />
      <text x="98" y="80" fontFamily="Courier New, monospace" fontSize="17" fontWeight="700" fill="#3d5a73">
        jjjjjjjjjjjkkkkkk;;;;
      </text>
      <rect x="180" y="120" width="40" height="30" fill="#141820" />
      <rect x="140" y="146" width="120" height="9" rx="4" fill="#1b202b" />
      {/* the desk */}
      <path d="M0 152H400V400H0Z" fill="#8a5c3a" />
      <path d="M0 152H400V160H0Z" fill="#a87548" />
      <path d="M0 226q120 -8 210 2t190 -4M0 320q90 10 190 0t210 6M0 372q150 -10 400 2" stroke="#764c2e" strokeWidth="3" fill="none" opacity="0.6" />
      <rect width="400" height="400" fill="url(#ph-cat-glow)" />
      {/* the keyboard */}
      <path d="M44 232H300L322 340H22Z" fill="#20242e" />
      <path d="M44 232H300L302 240H42Z" fill="#39404f" />
      {[0, 1, 2, 3].map((row) =>
        Array.from({ length: 11 }, (_, i) => {
          const y = 246 + row * 22;
          const spread = 250 + row * 11;
          const x = 47 - row * 5.5 + (i * spread) / 11;
          return <rect key={`${row}-${i}`} x={x} y={y} width={spread / 11 - 4} height="17" rx="3" fill="#e4e7ec" />;
        }),
      )}
      {/* his shadow and his tail */}
      <ellipse cx="172" cy="312" rx="136" ry="22" fill="#0d0f14" opacity="0.45" />
      <path d="M284 268c44 2 46 52 4 56c-40 4 -86 4 -118 -4" stroke="#cf7330" strokeWidth="25" strokeLinecap="round" fill="none" />
      <path d="M296 270l12 -9M305 292l17 2M284 310l6 14M252 312l0 15" stroke="#a9521c" strokeWidth="6" strokeLinecap="round" />
      {/* the body */}
      <path d="M70 296C62 214 130 168 206 180C276 190 306 240 292 290C284 318 92 324 70 296Z" fill="url(#ph-cat-fur)" />
      <path d="M176 182q8 24 0 42M206 182q11 24 3 46M236 190q10 22 2 42M262 206q8 18 0 34" stroke="#a9521c" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path d="M150 300q56 14 122 -4" stroke="#b7622a" strokeWidth="3" fill="none" opacity="0.7" />
      {/* the head, asleep on his paws */}
      <path d="M62 232L56 182L96 206ZM146 202L170 172L174 226Z" fill="#d9803a" />
      <path d="M68 222L65 196L88 210ZM152 204L164 187L167 216Z" fill="#f4b8a4" />
      <ellipse cx="116" cy="248" rx="64" ry="50" fill="url(#ph-cat-fur)" />
      <path d="M102 201v20M116 198v24M130 201v20" stroke="#a9521c" strokeWidth="7" strokeLinecap="round" />
      <path d="M54 244l18 4M54 260l18 -2M178 244l-18 4M178 260l-18 -2" stroke="#a9521c" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="116" cy="270" rx="27" ry="18" fill="#fbe6cf" />
      <path d="M76 248q12 11 25 0M131 248q12 11 25 0" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M109 260h14l-7 8Z" fill="#d9707a" />
      <path d="M116 268v6m0 0q-8 8 -15 2m15 -2q8 8 15 2" stroke={INK} strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <path d="M84 268l-40 -5M84 275l-38 5M148 268l40 -5M148 275l38 5" stroke="#fff5e6" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="84" cy="302" rx="27" ry="14" fill="#fbe6cf" />
      <ellipse cx="146" cy="304" rx="27" ry="14" fill="#fbe6cf" />
      <path d="M76 302v7M87 303v7M138 304v7M149 305v7" stroke="#cf9f78" strokeWidth="2.5" strokeLinecap="round" />
      <g fill="#eef6ff" fontFamily="Nunito, sans-serif" fontWeight="900" opacity="0.9">
        <text x="182" y="166" fontSize="20">z</text>
        <text x="202" y="148" fontSize="26">z</text>
        <text x="226" y="126" fontSize="34">Z</text>
      </g>
      {/* the bowl with his name */}
      <ellipse cx="338" cy="378" rx="58" ry="10" fill="#2a180c" opacity="0.4" />
      <path d="M286 338H390L380 376Q338 386 296 376Z" fill="#3f86b5" />
      <ellipse cx="338" cy="338" rx="52" ry="12" fill="#2c6690" />
      <ellipse cx="338" cy="339" rx="43" ry="8" fill="#7a4a26" />
      <path d="M312 338h6M326 336h6M340 340h6M354 337h6M333 342h5" stroke="#a66d3c" strokeWidth="5" strokeLinecap="round" />
      <text x="338" y="370" textAnchor="middle" fontFamily="Nunito, sans-serif" fontSize="21" fontWeight="900" letterSpacing="2" fill="#fff">
        FELEK
      </text>
    </>
  );
}

function MugPhoto() {
  return (
    <>
      <defs>
        <linearGradient id="ph-mug-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9fc3dd" />
          <stop offset="1" stopColor="#f3dcc0" />
        </linearGradient>
        <linearGradient id="ph-mug-cup" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.65" stopColor="#f2e8d8" />
          <stop offset="1" stopColor="#cdbda6" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="#efe1c9" />
      {/* the window on the square */}
      <rect x="34" y="-10" width="332" height="216" fill="url(#ph-mug-sky)" />
      <g>
        <path d="M40 206V112l26 -26l26 26V206Z" fill="#d98f5a" />
        <path d="M92 206V98h12v-12h12v-12h14v12h12v12h12V206Z" fill="#e8bf66" />
        <path d="M154 206V118l30 -34l30 34V206Z" fill="#b9695a" />
        <path d="M214 206V92h14l6 -20h16l6 20h14V206Z" fill="#7fa08a" />
        <path d="M270 206V116l27 -28l27 28V206Z" fill="#d7a08c" />
        <path d="M324 206V104h42V206Z" fill="#c9b17a" />
        {[54, 108, 128, 172, 192, 230, 250, 286, 304, 340].map((x) =>
          [130, 160, 188].map((y) => <rect key={`${x}-${y}`} x={x - 4} y={y - 6} width="9" height="13" rx="1.5" fill="#fff3d2" opacity="0.85" />),
        )}
      </g>
      <path d="M34 206H366M200 -10V206" stroke="#fffdf7" strokeWidth="11" />
      <path d="M34 -10V206M366 -10V206" stroke="#fffdf7" strokeWidth="14" />
      <rect x="18" y="202" width="364" height="17" rx="3" fill="#fffdf7" />
      <path d="M0 -10H52Q60 110 22 216H0ZM400 -10H348Q340 110 378 216H400Z" fill="#c9594c" opacity="0.92" />
      <path d="M22 -10Q30 110 10 212M378 -10Q370 110 390 212" stroke="#a5443a" strokeWidth="4" fill="none" />
      {/* the table and its cloth */}
      <rect y="258" width="400" height="142" fill="#a9744a" />
      <path d="M0 258H400V268H0Z" fill="#c08c5c" />
      <path d="M0 306q130 -8 400 4M0 352q200 12 400 -4" stroke="#8f5f3a" strokeWidth="3" fill="none" opacity="0.7" />
      {/* the crossword and the glasses */}
      <g transform="rotate(-9 78 330)">
        <rect x="4" y="296" width="132" height="86" fill="#f7f2e4" />
        {Array.from({ length: 28 }, (_, i) => (
          <rect key={i} x={14 + (i % 7) * 16} y={306 + Math.floor(i / 7) * 16} width="15" height="15" fill={[2, 8, 12, 17, 20, 25].includes(i) ? "#2f2a26" : "#fff"} stroke="#8b8172" strokeWidth="1" />
        ))}
      </g>
      <g fill="none" stroke="#33302c" strokeWidth="4">
        <circle cx="52" cy="342" r="19" fill="#dceaf2" fillOpacity="0.5" />
        <circle cx="100" cy="336" r="19" fill="#dceaf2" fillOpacity="0.5" />
        <path d="M71 339q5 -5 10 -1M34 336l-22 -14" />
      </g>
      {/* the bun */}
      <ellipse cx="338" cy="362" rx="56" ry="15" fill="#f4efe4" />
      <ellipse cx="338" cy="358" rx="44" ry="10" fill="#ddd4c4" />
      <path d="M302 346q2 -30 36 -30t37 30q-2 16 -37 16t-36 -16Z" fill="#b8692c" />
      <path d="M306 338q6 -22 32 -22t33 22q-8 8 -16 2t-17 4t-16 -4t-16 -2Z" fill="#fff6ea" />
      <circle cx="326" cy="327" r="3" fill="#e08a3a" />
      <circle cx="344" cy="325" r="3" fill="#e08a3a" />
      <circle cx="354" cy="333" r="2.5" fill="#e08a3a" />
      {/* the mug */}
      <ellipse cx="206" cy="368" rx="92" ry="15" fill="#3d2413" opacity="0.35" />
      <path d="M272 222q58 -6 56 46t-64 54" stroke="#d8cab4" strokeWidth="20" fill="none" strokeLinecap="round" />
      <path d="M274 222q50 -4 48 44t-58 50" stroke="#fbf4e7" strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M124 190H282V336Q282 368 250 368H156Q124 368 124 336Z" fill="url(#ph-mug-cup)" />
      <path d="M124 206H282V217H124ZM124 343H282V351H124Z" fill="#2f6ea3" />
      <ellipse cx="203" cy="190" rx="79" ry="16" fill="#fffaf0" />
      <ellipse cx="203" cy="191" rx="69" ry="11" fill="#6b3d1e" />
      <ellipse cx="190" cy="189" rx="30" ry="4" fill="#8f5a32" />
      <text x="203" y="253" textAnchor="middle" fontFamily="Georgia, serif" fontSize="25" fontWeight="700" letterSpacing="3" fill="#2f6ea3">
        ROCZNIK
      </text>
      <text x="203" y="311" textAnchor="middle" fontFamily="Georgia, serif" fontSize="56" fontWeight="700" fill="#b5352d">
        1987
      </text>
      <path d="M160 327h86" stroke="#2f6ea3" strokeWidth="2.5" />
      <path d="M203 322l6 5l-6 5l-6 -5Z" fill="#2f6ea3" />
      <path d="M176 170q-14 -20 0 -38t0 -38M206 168q-14 -22 2 -42t0 -40M236 170q-12 -18 0 -36t0 -32" stroke="#fff" strokeWidth="8" strokeLinecap="round" fill="none" opacity="0.5" />
    </>
  );
}

function JumpPhoto() {
  const coat = "#7a4426";
  const dark = "#5a2f18";
  return (
    <>
      <defs>
        <linearGradient id="ph-jump-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7db8e0" />
          <stop offset="1" stopColor="#dcedf3" />
        </linearGradient>
        <linearGradient id="ph-jump-coat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9a5a33" />
          <stop offset="1" stopColor="#6a381d" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#ph-jump-sky)" />
      <path d="M40 60q10 -22 34 -14q12 -20 34 -6q22 -4 24 20ZM270 40q8 -16 26 -10q10 -14 28 -4q18 -2 20 14Z" fill="#fff" opacity="0.85" />
      {/* the trees and the stands */}
      <path d="M0 250V190q24 -34 50 -10q26 -40 62 -8q30 -32 60 0q30 -28 56 4q30 -38 64 0q24 -30 52 -2q30 -26 56 4V250Z" fill="#4f8259" />
      <path d="M0 250V216q30 -20 62 0t70 0t74 0t70 0t70 0t54 -4V250Z" fill="#3d6b49" />
      {[16, 48, 86, 120, 300, 334, 366, 392].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy={238} r="8" fill={["#f2c9a4", "#d9a27a"][i % 2]} />
          <path d={`M${x - 12} 264q0 -18 12 -18t12 18Z`} fill={["#c9463d", "#3c6ea5", "#e0b23c", "#6a5197"][i % 4]} />
        </g>
      ))}
      <path d="M0 256H400V266H0Z" fill="#fff" />
      <path d="M0 266H400V276H0Z" fill="#dfe5e8" />
      <path d="M0 276H400V400H0Z" fill="#dcbf8c" />
      <path d="M0 330q120 -10 220 2t180 -6M0 372q160 12 400 -2" stroke="#c4a56f" strokeWidth="4" fill="none" />
      {/* the fence */}
      <ellipse cx="206" cy="384" rx="130" ry="9" fill="#a5854f" opacity="0.6" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="104" y={302 + i * 26} width="196" height="13" rx="6" fill="#fff" />
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} x={118 + k * 48} y={302 + i * 26} width="24" height="13" fill="#d23c35" />
          ))}
        </g>
      ))}
      <path d="M92 286h16v98h-16ZM296 286h16v98h-16Z" fill="#fdfdfd" />
      <path d="M92 286h16v12h-16ZM296 286h16v12h-16Z" fill="#d23c35" />
      {/* the far legs */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" stroke={dark}>
        <path d="M264 208L306 222L292 250" strokeWidth="14" />
        <path d="M118 232L84 262L58 296" strokeWidth="15" />
      </g>
      {/* the tail */}
      <path d="M102 196C70 178 40 196 22 236C44 222 58 226 62 238C76 222 90 216 108 218Z" fill="#2c1a12" />
      {/* the body, the neck, the head */}
      <path d="M96 214C92 184 126 172 160 176C196 180 226 172 250 146C268 126 284 108 298 98L330 126C316 144 306 168 296 192C286 222 254 232 220 232C182 234 160 252 132 250C108 248 98 234 96 214Z" fill="url(#ph-jump-coat)" />
      <path d="M294 100C302 84 322 82 336 92L372 126C380 134 376 146 364 148L350 148C340 148 330 140 320 134Z" fill="url(#ph-jump-coat)" />
      <path d="M304 92L302 68L318 84Z" fill={coat} />
      <path d="M372 128q6 10 -4 18l-14 0q4 -10 18 -18Z" fill="#4a2513" />
      <circle cx="330" cy="104" r="4.2" fill="#120a06" />
      <path d="M338 94l24 22l-10 6l-20 -20Z" fill="#fdf3e4" opacity="0.9" />
      <path d="M302 78C284 92 262 120 246 150C256 148 262 140 268 142C270 130 278 126 284 126C286 114 294 112 298 110Z" fill="#2c1a12" />
      <path d="M312 92L334 142M334 142L352 124M334 142Q300 168 262 160" stroke="#2b2b33" strokeWidth="4" fill="none" strokeLinecap="round" />
      {/* the near legs */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" stroke={coat}>
        <path d="M276 206L322 204L320 238" strokeWidth="17" />
        <path d="M130 234L104 274L74 306" strokeWidth="18" />
      </g>
      <path d="M320 222L320 240M88 290L73 307" stroke="#fdf3e4" strokeWidth="15" strokeLinecap="round" />
      <path d="M311 244h20l3 10h-22ZM58 306l14 14l-8 8l-14 -12Z" fill="#241611" />
      {/* the saddle and the rider, leaning forward with her back to us */}
      <path d="M158 178Q190 168 224 166L230 198Q196 210 164 204Z" fill="#f7f7f7" />
      <path d="M170 176Q194 164 218 166L220 182Q196 190 174 188Z" fill="#33261f" />
      <path d="M186 160Q226 166 222 188L206 222" stroke="#f3f1ea" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M213 206L203 232L222 236" stroke="#1d1d22" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M166 160C160 128 174 98 206 84C224 78 238 88 236 102C232 128 218 154 204 170C190 176 170 174 166 160Z" fill="#27395f" />
      <path d="M222 104Q240 130 264 146" stroke="#27395f" strokeWidth="15" strokeLinecap="round" fill="none" />
      <circle cx="266" cy="148" r="7.5" fill="#f2c9a4" />
      <circle cx="234" cy="72" r="18" fill="#f2c9a4" />
      <path d="M212 74C208 50 230 38 246 48C256 54 258 64 256 70Z" fill="#17171c" />
      <path d="M250 66l16 5l-12 4Z" fill="#17171c" />
      <path d="M216 78Q196 84 190 104Q204 102 220 90Z" fill="#b8642f" />
      {/* her number */}
      <g transform="rotate(24 194 128)">
        <rect x="174" y="102" width="40" height="50" rx="4" fill="#fff" stroke="#d4d8de" strokeWidth="1.5" />
        <text x="194" y="143" textAnchor="middle" fontFamily="Nunito, Arial, sans-serif" fontSize="42" fontWeight="900" fill="#c22e28">
          7
        </text>
      </g>
    </>
  );
}

function StablePhoto() {
  return (
    <>
      <defs>
        <linearGradient id="ph-stable-in" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d1410" />
          <stop offset="1" stopColor="#3b281c" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="#9a6339" />
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i}>
          <rect x={i * 46} width="44" height="400" fill={i % 2 ? "#a56c40" : "#935c34"} />
          <path d={`M${i * 46 + 14} 0v400M${i * 46 + 30} 0v400`} stroke="#7f4d2a" strokeWidth="1.5" opacity="0.5" />
        </g>
      ))}
      {/* the sign */}
      <path d="M96 -10V28M304 -10V28" stroke="#3a3a3a" strokeWidth="5" />
      <rect x="58" y="24" width="284" height="72" rx="10" fill="#234a36" />
      <rect x="65" y="31" width="270" height="58" rx="6" fill="none" stroke="#e8c874" strokeWidth="2.5" />
      <text x="200" y="74" textAnchor="middle" fontFamily="Georgia, serif" fontSize="39" fontWeight="700" letterSpacing="3" fill="#f4dc9a">
        PODKOWA
      </text>
      {/* the stall */}
      <rect x="112" y="120" width="192" height="292" fill="#5d3a20" />
      <rect x="124" y="132" width="168" height="124" fill="url(#ph-stable-in)" />
      <rect x="124" y="256" width="168" height="150" fill="#7d4e2b" />
      <path d="M124 256L292 400M292 256L124 400" stroke="#5d3a20" strokeWidth="15" />
      <rect x="118" y="250" width="180" height="14" fill="#8f5c34" />
      {/* a grey neighbour, curious */}
      <path d="M176 264C164 226 170 186 190 170L198 148L208 166C222 162 234 166 240 170L252 150L256 176C268 204 262 240 250 262C246 286 234 294 216 294C196 294 182 284 176 264Z" fill="#b9bcc4" />
      <path d="M204 150C196 170 200 196 212 212C222 196 226 174 218 158Z" fill="#5b5e68" />
      <path d="M188 258C188 238 240 238 244 258C246 284 236 294 216 294C196 294 186 282 188 258Z" fill="#8d8f99" />
      <circle cx="188" cy="214" r="6" fill="#15110f" />
      <circle cx="248" cy="212" r="6" fill="#15110f" />
      <circle cx="186" cy="212" r="1.8" fill="#fff" />
      <circle cx="246" cy="210" r="1.8" fill="#fff" />
      <ellipse cx="204" cy="268" rx="5" ry="7" fill="#3f4048" />
      <ellipse cx="230" cy="267" rx="5" ry="7" fill="#3f4048" />
      <path d="M204 284q14 6 26 -1" stroke="#3f4048" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* the number of the box: a decoy */}
      <rect x="318" y="182" width="58" height="48" rx="5" fill="#f2ead8" />
      <text x="347" y="218" textAnchor="middle" fontFamily="Georgia, serif" fontSize="34" fontWeight="700" fill="#3a2a1e">
        12
      </text>
      <circle cx="324" cy="188" r="2" fill="#7a6a55" />
      <circle cx="370" cy="188" r="2" fill="#7a6a55" />
      {/* the horseshoe */}
      <path d="M36 190C22 130 92 130 78 190" stroke="#7d828c" strokeWidth="15" fill="none" strokeLinecap="round" />
      <path d="M36 186C26 140 88 140 78 186" stroke="#b6bcc6" strokeWidth="4" fill="none" strokeLinecap="round" />
      {/* the bridle, the bucket, the hay */}
      <path d="M346 262V250M346 262q-22 30 -8 62q16 18 24 -8q10 -34 -16 -54M336 290h24" stroke="#3b2214" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M22 318H92L84 384H30Z" fill="#4d8fb8" />
      <ellipse cx="57" cy="318" rx="35" ry="8" fill="#2f6488" />
      <path d="M24 318Q57 268 90 318" stroke="#c8ced6" strokeWidth="4" fill="none" />
      <rect y="384" width="400" height="16" fill="#cbb07c" />
      <path d="M310 394l14 -24l8 20l14 -28l8 28l16 -22l6 20l20 -20v32H300ZM100 396l18 -14l6 12l20 -16l8 16l22 -10v16H96Z" fill="#e2bf5e" />
    </>
  );
}

function BandPhoto() {
  return (
    <>
      <defs>
        <linearGradient id="ph-band-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a1030" />
          <stop offset="1" stopColor="#3d1c46" />
        </linearGradient>
        <linearGradient id="ph-band-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff7ac2" stopOpacity="0.65" />
          <stop offset="1" stopColor="#ff7ac2" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ph-band-beam2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#62c7ff" stopOpacity="0.6" />
          <stop offset="1" stopColor="#62c7ff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#ph-band-bg)" />
      {Array.from({ length: 6 }, (_, y) =>
        Array.from({ length: 9 }, (_, x) => (
          <rect key={`${x}-${y}`} x={x * 48 - (y % 2) * 24} y={y * 50} width="45" height="47" fill="#fff" opacity="0.025" />
        )),
      )}
      <path d="M78 0L-20 330H190Z" fill="url(#ph-band-beam)" />
      <path d="M322 0L420 330H204Z" fill="url(#ph-band-beam2)" />
      <path d="M0 10H400" stroke="#0c0716" strokeWidth="14" />
      <path d="M62 12h32l6 24h-44ZM306 12h32l6 24h-44Z" fill="#0c0716" />
      <path d="M0 322H400V400H0Z" fill="#241029" />
      <path d="M0 322H400V328H0Z" fill="#5c2f63" />
      {/* the amp */}
      <rect x="8" y="216" width="88" height="112" rx="6" fill="#15121c" stroke="#4a4357" strokeWidth="3" />
      <rect x="16" y="242" width="72" height="78" rx="4" fill="#2b2636" />
      <circle cx="52" cy="281" r="28" fill="#1b1724" stroke="#4a4357" strokeWidth="3" />
      <circle cx="52" cy="281" r="9" fill="#4a4357" />
      {[24, 36, 48, 60].map((x) => (
        <circle key={x} cx={x} cy="230" r="4" fill="#d8c48a" />
      ))}
      <circle cx="80" cy="230" r="3.5" fill="#ff4d4d" />
      {/* the drums */}
      <path d="M152 170l-26 158M318 160l24 168" stroke="#9aa0ad" strokeWidth="4" />
      <ellipse cx="152" cy="168" rx="46" ry="8" fill="#e6c15a" transform="rotate(-10 152 168)" />
      <ellipse cx="318" cy="158" rx="48" ry="8" fill="#e6c15a" transform="rotate(9 318 158)" />
      {/* the drummer */}
      <circle cx="236" cy="138" r="24" fill="#e8b48e" />
      <path d="M210 142C204 104 268 100 262 142C256 124 222 122 210 142Z" fill="#3a2418" />
      <path d="M196 222C194 180 212 164 236 164S278 180 276 222Z" fill="#20202a" />
      <path d="M200 190L166 206L184 172M272 190L306 200L294 160" stroke="#e8b48e" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M184 174L158 146M294 162L314 132" stroke="#e9d2a2" strokeWidth="5" strokeLinecap="round" />
      <rect x="166" y="194" width="62" height="40" rx="6" fill="#b3263a" />
      <ellipse cx="197" cy="195" rx="31" ry="8" fill="#f2ece0" />
      <rect x="246" y="194" width="62" height="40" rx="6" fill="#b3263a" />
      <ellipse cx="277" cy="195" rx="31" ry="8" fill="#f2ece0" />
      <circle cx="237" cy="286" r="66" fill="#8d1c2d" />
      <circle cx="237" cy="286" r="57" fill="#f5efe2" />
      <text x="237" y="299" textAnchor="middle" fontFamily="Impact, Haettenschweiler, Arial Black, sans-serif" fontSize="36" letterSpacing="1.5" fill="#1a1030" transform="rotate(-7 237 290)">
        HAŁAS
      </text>
      <path d="M196 316q42 16 82 -4" stroke="#b3263a" strokeWidth="5" strokeLinecap="round" fill="none" />
      {/* Marek and his guitar */}
      <path d="M102 398L112 300H152L170 398H146L132 336L124 398Z" fill="#23293c" />
      <path d="M96 310C92 246 106 222 132 222S172 246 166 310Z" fill="#dfe3ea" />
      <circle cx="132" cy="194" r="25" fill="#f0c29c" />
      <path d="M106 198C98 152 166 150 158 200C154 182 142 178 126 180C114 182 108 188 106 198Z" fill="#5d3a22" />
      <path d="M116 206C118 226 146 226 150 206C144 214 124 214 116 206Z" fill="#5d3a22" />
      <path d="M124 198h3M140 198h3" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M150 286L222 236" stroke="#6e4526" strokeWidth="10" strokeLinecap="round" />
      <path d="M216 232l14 -12l10 12l-16 12Z" fill="#2b1a10" />
      <path d="M152 270C164 282 160 306 140 320C122 334 96 332 90 314C86 302 98 298 102 288C108 274 138 256 152 270Z" fill="#e2703a" />
      <circle cx="129" cy="299" r="9" fill="#2b1a10" />
      <path d="M110 314L226 236" stroke="#f7ecd6" strokeWidth="1.6" />
      <path d="M102 246L88 286L126 300M162 246L188 266L192 258" stroke="#dfe3ea" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="128" cy="300" r="8" fill="#f0c29c" />
      <circle cx="194" cy="256" r="8" fill="#f0c29c" />
      {/* the poster */}
      <g transform="rotate(4 352 92)">
        <rect x="318" y="50" width="68" height="84" fill="#f1d35c" />
        <text x="352" y="84" textAnchor="middle" fontFamily="Impact, Arial Black, sans-serif" fontSize="21" fill="#2a1420">HAŁAS</text>
        <text x="352" y="106" textAnchor="middle" fontFamily="Nunito, sans-serif" fontSize="12" fontWeight="800" fill="#2a1420">od 2015</text>
        <path d="M328 118h48" stroke="#b3263a" strokeWidth="5" />
      </g>
      <path d="M0 372q60 -24 120 -4t120 4t160 -10" stroke="#0c0716" strokeWidth="5" fill="none" />
    </>
  );
}

function CakePhoto() {
  return (
    <>
      <defs>
        <radialGradient id="ph-cake-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ph-cake-side" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff3f5" />
          <stop offset="1" stopColor="#f3cfd8" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="#a9c6c0" />
      {Array.from({ length: 11 }, (_, i) => (
        <rect key={i} x={i * 40} width="20" height="260" fill="#b4cfc9" />
      ))}
      {/* a garland */}
      <path d="M-10 18Q110 66 220 24T410 14" stroke="#fff" strokeWidth="3" fill="none" />
      {[
        [22, 31, "#e25d5d"],
        [68, 43, "#f2b63c"],
        [116, 45, "#5aa0d8"],
        [164, 38, "#8f6cc4"],
        [212, 26, "#e25d5d"],
      ].map(([x, y, color]) => (
        <path key={x} d={`M${x} ${y}h30l-15 30Z`} fill={String(color)} />
      ))}
      {/* the calendar: what got into the picture by chance */}
      <g transform="rotate(-2 316 112)">
        <rect x="252" y="46" width="130" height="138" rx="3" fill="#5c5147" opacity="0.28" transform="translate(5 6)" />
        <rect x="252" y="46" width="130" height="138" rx="3" fill="#fffdf8" />
        <rect x="252" y="46" width="130" height="30" fill="#bf3f36" />
        <path d="M278 40v12M317 40v12M356 40v12" stroke="#6f6a64" strokeWidth="4" strokeLinecap="round" />
        <text x="317" y="69" textAnchor="middle" fontFamily="Nunito, sans-serif" fontSize="18" fontWeight="900" letterSpacing="2" fill="#fff">
          MARZEC
        </text>
        {Array.from({ length: 31 }, (_, i) => (
          <text
            key={i}
            x={264 + (i % 7) * 17.6}
            y={97 + Math.floor(i / 7) * 19}
            textAnchor="middle"
            fontFamily="Nunito, sans-serif"
            fontSize="12"
            fontWeight="800"
            fill={i % 7 === 6 ? "#bf3f36" : "#3c3a38"}
          >
            {i + 1}
          </text>
        ))}
        <path d="M290 93c0 -11 19 -13 20 -1c1 12 -19 14 -21 3c0 -5 4 -9 12 -11" stroke="#d81f2a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      </g>
      {/* the balloons */}
      <path d="M52 168q-8 50 6 100M98 148q10 60 -14 120" stroke="#fff" strokeWidth="2" fill="none" />
      <ellipse cx="50" cy="132" rx="31" ry="38" fill="#e8718d" />
      <ellipse cx="100" cy="112" rx="31" ry="38" fill="#f2b63c" />
      <path d="M46 170h8l-4 -7ZM96 150h8l-4 -7Z" fill="#c9556f" />
      <path d="M36 116q4 -12 14 -14M86 96q4 -12 14 -14" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.7" />
      {/* the table */}
      <path d="M0 262H400V400H0Z" fill="#f3ead9" />
      <path d="M0 262H400V270H0Z" fill="#fffaf0" />
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={`M${i * 44 - 4} 270L${i * 62 - 86} 400`} stroke="#e6b9b0" strokeWidth="7" opacity="0.5" />
      ))}
      <circle cx="200" cy="182" r="130" fill="url(#ph-cake-glow)" />
      {/* the cake */}
      <ellipse cx="200" cy="374" rx="146" ry="19" fill="#8d7b69" opacity="0.35" />
      <ellipse cx="200" cy="364" rx="142" ry="19" fill="#fff" />
      <ellipse cx="200" cy="360" rx="126" ry="14" fill="#dfe4e6" />
      <path d="M88 254V346Q88 366 200 366T312 346V254Z" fill="url(#ph-cake-side)" />
      <path d="M88 254H312V280q-8 18 -20 2q-8 22 -24 0q-8 14 -20 0q-8 26 -26 2q-10 16 -22 0q-10 22 -24 -2q-10 16 -22 2q-8 20 -24 0q-12 16 -18 -2q-8 14 -20 -4Z" fill="#e8718d" />
      <ellipse cx="200" cy="254" rx="112" ry="24" fill="#ee86a0" />
      {Array.from({ length: 9 }, (_, i) => (
        <circle key={i} cx={100 + i * 25} cy={350 + (i === 0 || i === 8 ? -3 : i === 4 ? 6 : 3)} r="9" fill="#fff" stroke="#f0c5cf" strokeWidth="1.5" />
      ))}
      <text x="200" y="330" textAnchor="middle" fontFamily="Caveat, Segoe Print, cursive" fontSize="52" fontWeight="700" fill="#a3294a">
        Zosia
      </text>
      {/* the candles */}
      <g fontFamily="Nunito, sans-serif" fontSize="62" fontWeight="900" textAnchor="middle" stroke="#fff" strokeWidth="3">
        <text x="180" y="250" fill="#5aa0d8">1</text>
        <text x="220" y="250" fill="#f2b63c">0</text>
      </g>
      {[182, 220].map((x) => (
        <g key={x}>
          <path d={`M${x} 205v-9`} stroke={INK} strokeWidth="2.5" />
          <path d={`M${x} 198q-10 -12 0 -27q10 15 0 27Z`} fill="#ffb02e" />
          <path d={`M${x} 197q-5 -7 0 -15q5 8 0 15Z`} fill="#fff6cf" />
        </g>
      ))}
      <path d="M338 346h44l-6 46h-32Z" fill="#5aa0d8" />
      <path d="M338 346h44l-1 9h-42Z" fill="#fff" opacity="0.6" />
      <path d="M366 346l10 -34" stroke="#e25d5d" strokeWidth="5" strokeLinecap="round" />
      {[
        [30, 320], [62, 372], [22, 378], [326, 300], [352, 284], [52, 296],
      ].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="9" height="5" rx="1" fill={["#e25d5d", "#5aa0d8", "#f2b63c"][i % 3]} transform={`rotate(${i * 37} ${x} ${y})`} />
      ))}
    </>
  );
}

const art: Record<PhotoId, { draw: () => ReactNode; alt: string }> = {
  cat: { draw: CatPhoto, alt: "Рыжий кот спит на клавиатуре, рядом миска с надписью" },
  mug: { draw: MugPhoto, alt: "Белая кружка с надписью на столе у окна" },
  jump: { draw: JumpPhoto, alt: "Всадница на лошади перелетает через барьер, на спине номер" },
  stable: { draw: StablePhoto, alt: "Конюшня: вывеска клуба, лошадь выглядывает из денника, рядом табличка" },
  band: { draw: BandPhoto, alt: "Группа репетирует: гитарист и барабанщик, надпись на барабане" },
  cake: { draw: CakePhoto, alt: "Торт с именем и свечами, за ним на стене календарь" },
};

export function PupilPhoto({ id }: { id: PhotoId }) {
  const { draw: Draw, alt } = art[id];
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label={alt} className="pl-photo">
      <defs>
        <radialGradient id="ph-vignette" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#1a0f08" stopOpacity="0.38" />
        </radialGradient>
      </defs>
      <Draw />
      <rect width="400" height="400" fill="url(#ph-vignette)" />
    </svg>
  );
}
