// Four «1984»-style logo options of «Бюро Скуки», drawn into the page by build-boredom-logos.mjs
const T = Math.PI * 2
const f = (n) => n.toFixed(1)
const range = (n) => Array.from({ length: n }, (_, i) => i)
const [RED, INK, PAPER] = ['#c9281c', '#17120f', '#eadcbd']
const FONT = `font-family="Bahnschrift, Impact, 'Arial Narrow', Arial, sans-serif" font-weight="700" text-anchor="middle"`
const text = (x, y, size, width, fill, words) => `<text x="${x}" y="${y}" ${FONT} font-size="${size}" textLength="${width}" lengthAdjust="spacingAndGlyphs" fill="${fill}">${words}</text>`
const rays = (x, y, n, fill, turn = 0) => `<path fill="${fill}" d="${range(n).map((i) => { const a = i / n * T + turn, b = a + T / n / 2; return `M${x} ${y}L${f(x + 900 * Math.cos(a))} ${f(y + 900 * Math.sin(a))}L${f(x + 900 * Math.cos(b))} ${f(y + 900 * Math.sin(b))}Z` }).join('')}"/>`
const hat = (x, y, s, fill, band) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-46 0C-50-62-28-78 0-78S50-62 46 0Z" fill="${fill}"/><path d="M-47-17Q0-6 47-17L46 0H-46Z" fill="${band}"/><path d="M-82-10C-70 0-40-3 0-3S70 0 82-10C80 10 50 15 0 15S-80 10-82-10Z" fill="${fill}"/></g>`

function poster() {
  const face = 'M202 206H398V300Q396 356 356 392Q328 414 300 414T244 392Q204 356 202 300Z'
  const dots = range(24).flatMap((r) => range(9).map((c) => { const R = 5.4 - c * 0.62; return R > 0.6 ? `<circle cx="${f(300 - c * 10 - (r % 2) * 5)}" cy="${182 + r * 10}" r="${f(R)}"/>` : '' })).join('')
  const eye = (x, lid) => `<path d="M${x - 33} 274Q${x} 248 ${x + 33} 274Q${x} 300 ${x - 33} 274Z" fill="#fff6de" stroke="${INK}" stroke-width="4"/><circle cx="${x}" cy="276" r="14" fill="${INK}"/><path d="M${x} 267l6 14h-12z" fill="${RED}"/><path d="M${x - 40} 275Q${x} 262 ${x + 40} 275L${x + 38} 246H${x - 38}Z" fill="${lid}"/><path d="M${x - 40} 275Q${x} 262 ${x + 40} 275" fill="none" stroke="${lid === INK ? PAPER : INK}" stroke-width="6" stroke-linecap="round"/>`
  return `<defs><clipPath id="p-face"><path d="${face}"/></clipPath></defs><rect width="600" height="600" fill="${RED}"/>${rays(300, 250, 18, '#a81c14', 0.09)}
<path d="M56 470Q70 402 176 384L246 362H354L424 384Q530 402 544 470Z" fill="${INK}"/><path d="M240 372L300 470L360 372Z" fill="${PAPER}"/><path d="M284 412H316L311 430L324 470H276L289 430Z" fill="${RED}"/>
<path d="${face}" fill="${PAPER}"/><g clip-path="url(#p-face)" fill="${INK}"><path d="M300 160H420V420H300Q314 372 300 344L326 326Q306 290 300 250Z"/>${dots}</g>
${eye(251, PAPER)}${eye(349, INK)}
<path d="M300 338Q262 330 232 366Q268 368 300 354Z" fill="${INK}"/><path d="M300 338Q338 330 368 366Q332 368 300 354Z" fill="${PAPER}"/>
<path d="M264 380H300" stroke="${INK}" stroke-width="6"/><path d="M300 380H336" stroke="${PAPER}" stroke-width="6"/>
${hat(300, 212, 1.95, INK, RED)}<path d="M236 118Q252 80 296 74" fill="none" stroke="${PAPER}" stroke-width="6" stroke-linecap="round"/>
<rect y="466" width="600" height="134" fill="${PAPER}"/><rect y="466" width="600" height="7" fill="${INK}"/>${text(300, 541, 70, 500, INK, 'БЮРО СКУКИ')}${text(300, 577, 25, 500, RED, 'СЛЕДИТ, ЧТОБЫ ТЫ НЕ УЛЫБАЛСЯ')}`
}

function ministry() {
  const steps = [[84, 150], [118, 200], [156, 254], [198, 312], [244, 374]]
  const windows = steps.flatMap(([half, y], r) => range(Math.floor(half / 11)).map((i) => {
    const n = Math.floor(half / 11), lit = r === 3 && i === 12
    return r ? `<rect x="${f(300 - half + 14 + i * (2 * half - 28) / (n - 1) - 3)}" y="${y + 15}" width="6" height="26" fill="${lit ? '#ffb02e' : '#5d5140'}"/>` : ''
  })).join('')
  const men = range(11).map((i) => {
    const x = 50 + i * 50, gnome = i === 7
    return `<g transform="translate(${x} 0)">${gnome ? `<path d="M0 392L17 440H-17Z" fill="${RED}"/><circle cy="447" r="10" fill="#f0bd92"/><path d="M-10 448Q0 454 10 448Q9 466 0 472Q-9 466-10 448Z" fill="#fff6de"/>` : `<circle cy="436" r="12" fill="#8d8371"/><g stroke="${PAPER}" stroke-width="9" paint-order="stroke">${hat(0, 430, 0.27, INK, INK)}</g>`}<path d="M-20 484V466Q-18 452 0 452T20 466V484Z" fill="${gnome ? '#3d3529' : INK}" stroke="${PAPER}" stroke-width="2.500"/>${gnome ? `<path d="M-9 452Q0 480 9 452Z" fill="#fff6de"/>` : ''}</g>`
  }).join('')
  return `<defs><clipPath id="m-eye"><path d="M242 104Q300 60 358 104Q300 148 242 104Z"/></clipPath></defs><rect width="600" height="600" fill="${PAPER}"/>
<circle cx="300" cy="230" r="212" fill="${RED}"/><g class="beam" fill="#fff6de" opacity=".72"><path d="M300 104L-40-60V110Z"/><path d="M300 104L640-60V110Z"/></g>
<path d="M300 24L402 174H198Z" fill="${INK}"/>${steps.map(([h, y]) => `<rect x="${300 - h}" y="${y}" width="${2 * h}" height="${y === 374 ? 90 : 64}" fill="${INK}"/><rect x="${300 - h}" y="${y}" width="${2 * h}" height="5" fill="#6b5e4a"/>`).join('')}${windows}
<path d="M242 104Q300 60 358 104Q300 148 242 104Z" fill="#fff6de"/><g clip-path="url(#m-eye)"><circle cx="300" cy="106" r="22" fill="${RED}"/><circle cx="300" cy="106" r="10" fill="${INK}"/><path class="lid84" d="M236 60H364V101Q300 88 236 101Z" fill="#8d8371"/></g>
<rect y="462" width="600" height="138" fill="${PAPER}"/>${men}<rect y="484" width="600" height="116" fill="${INK}"/>
${text(300, 545, 58, 500, PAPER, 'БЮРО СКУКИ')}${text(300, 580, 22, 500, '#e8483a', 'СКУКА — ЭТО ПОРЯДОК')}`
}

function screen() {
  const [cx, cy] = [300, 236]
  // the eye is made only of lines: the brighter the spot, the thicker the line
  const light = (x, y) => {
    const u = (x - cx) / 196
    const top = cy - 92 * (1 - u * u), low = cy + 84 * (1 - u * u), d = Math.hypot(x - cx, y - cy - 2)
    if (Math.abs(u) > 1 || y < top || y > low) { const o = Math.abs(u) < 1.06 ? Math.min(Math.abs(y - top), Math.abs(y - low)) : 99; return o < 13 ? 0.02 : 0.17 + 0.06 * Math.sin(x / 40) }
    if (y < cy - 34 + 10 * u * u) return 0.42
    if (y < cy - 24 + 10 * u * u) return 0.02
    if (d < 27) return Math.hypot(x - cx - 10, y - cy + 8) < 8 ? 1 : 0.02
    if (d < 74) return d > 66 ? 0.05 : 0.62 + 0.2 * Math.sin(Math.atan2(y - cy, x - cx) * 22)
    return 1
  }
  const lines = range(43).map((i) => {
    const y = 66 + i * 8, xs = range(119).map((k) => 64 + k * 4)
    const h = xs.map((x) => Math.max(0.35, light(x, y) * 3.5))
    return `M${xs.map((x, k) => `${x} ${f(y - h[k])}`).join('L')}L${xs.map((x, k) => `${x} ${f(y + h[k])}`).reverse().join('L')}Z`
  }).join('')
  return `<defs><radialGradient id="t-glow" gradientUnits="userSpaceOnUse" cx="300" cy="236" r="280"><stop stop-color="#ff5a3c"/><stop offset=".6" stop-color="#e02c1c"/><stop offset="1" stop-color="#7c130c"/></radialGradient>
<linearGradient id="t-frame" x2="0" y2="1"><stop stop-color="#5a554d"/><stop offset="1" stop-color="#26221e"/></linearGradient><clipPath id="t-screen"><rect x="62" y="58" width="476" height="354" rx="34"/></clipPath></defs>
<rect width="600" height="600" fill="#120e0c"/><rect x="34" y="30" width="532" height="410" rx="50" fill="url(#t-frame)"/><rect x="54" y="50" width="492" height="370" rx="40" fill="#080505"/>
<g clip-path="url(#t-screen)"><path d="${lines}" fill="url(#t-glow)"/><rect class="scan" x="62" y="58" width="476" height="34" fill="#ffd0b8" opacity=".14"/>
<rect x="78" y="76" width="112" height="42" rx="5" fill="#080505"/><rect x="368" y="358" width="154" height="38" rx="5" fill="#080505"/></g>
<text x="134" y="109" ${FONT} font-size="37" fill="#ff5a3c">13:00</text><circle class="rec" cx="386" cy="377" r="7" fill="#ff5a3c"/><text x="457" y="385" ${FONT} font-size="21" fill="#ff5a3c">НЕ ЗЕВАЙ</text>
${text(300, 520, 74, 516, PAPER, 'БЮРО СКУКИ')}${text(300, 562, 24, 516, '#ff5a3c', 'МЫ ВИДИМ, ЧТО ТЕБЕ ВЕСЕЛО')}`
}

function snail() {
  const [sx, sy] = [246, 306]
  const spiral = range(150).map((i) => { const a = i / 150 * T * 3.4, r = 8 + a * 3.9; return `${i ? 'L' : 'M'}${f(sx + r * Math.cos(a + 0.7))} ${f(sy + r * Math.sin(a + 0.7))}` }).join('')
  const eye = (x, y) => `<circle cx="${x}" cy="${y}" r="20" fill="#fff6de" stroke="${INK}" stroke-width="5"/><circle cx="${x + 2}" cy="${y + 6}" r="8" fill="${RED}"/><path d="M${x - 20} ${y}A20 20 0 0 1 ${x + 20} ${y}Z" fill="${INK}"/>`
  return `<defs><path id="n-top" d="M84 300a216 216 0 0 1 432 0" fill="none"/><path id="n-low" d="M56 300a244 244 0 0 0 488 0" fill="none"/><clipPath id="n-in"><circle cx="300" cy="300" r="190"/></clipPath></defs>
<rect width="600" height="600" fill="${PAPER}"/><circle cx="300" cy="300" r="282" fill="${INK}"/><circle cx="300" cy="300" r="271" fill="none" stroke="${PAPER}" stroke-width="4"/>
<g clip-path="url(#n-in)"><rect width="600" height="600" fill="${RED}"/>${rays(300, 330, 20, '#a81c14')}<path d="M90 410H510V520H90Z" fill="${INK}"/><path d="M90 422H510" stroke="${PAPER}" stroke-width="3"/>
<g transform="translate(-22 8) translate(280 412) scale(.93) translate(-280 -412)"><path d="M116 412Q180 384 240 392Q344 398 366 350Q380 316 380 280Q382 238 418 238Q454 240 454 280Q452 314 438 346Q420 412 350 412Z" fill="${INK}" stroke="${PAPER}" stroke-width="5"/>
<path d="M434 262L452 222M440 280L472 264" stroke="${INK}" stroke-width="11"/><circle cx="${sx}" cy="${sy}" r="98" fill="${INK}" stroke="${PAPER}" stroke-width="6"/><path d="${spiral}" fill="none" stroke="${PAPER}" stroke-width="8" stroke-linecap="round"/>
<g class="glow"><path d="M231 402V373a15 15 0 0 1 30 0V402Z" fill="#ffb02e" stroke="${INK}" stroke-width="5"/><path d="M246 360V400M233 382H259" stroke="${INK}" stroke-width="3"/></g>
<g transform="rotate(-9 410 238)">${hat(404, 236, 0.68, INK, PAPER)}</g>${eye(452, 214)}${eye(470, 262)}<path d="M418 318q12 1 20-6" fill="none" stroke="${PAPER}" stroke-width="5" stroke-linecap="round"/></g></g>
<circle cx="300" cy="300" r="192" fill="none" stroke="${PAPER}" stroke-width="6"/>
<g ${FONT} fill="${PAPER}"><text font-size="54" letter-spacing="8"><textPath href="#n-top" startOffset="50%">БЮРО СКУКИ</textPath></text><text font-size="25" letter-spacing="2" fill="#ff6a55"><textPath href="#n-low" startOffset="50%">СТАРШАЯ УЛИТКА СЛЕДИТ ЗА ТОБОЙ</textPath></text></g>`
}

export const style1984 = `.beam{transform-origin:300px 104px;animation:beam 7s ease-in-out infinite}.lid84{animation:lid84 6s infinite}.scan{animation:scan 5s linear infinite}.rec{animation:rec 1.6s steps(2,jump-none) infinite}@keyframes beam{50%{transform:rotate(5deg)}}@keyframes lid84{0%,90%,100%{transform:none}95%{transform:translateY(46px)}}@keyframes scan{from{transform:translateY(-40px)}to{transform:translateY(370px)}}@keyframes rec{to{opacity:.15}}`
export const logos1984 = [
  ['1984-poster', 'Плакат', 'Суровый начальник, а в зрачках красный колпак.', poster()],
  ['1984-ministry', 'Министерство', 'Все в котелках. Кроме одного.', ministry()],
  ['1984-screen', 'Телеэкран', 'Глаз из одних линий. На часах 13:00.', screen()],
  ['1984-snail', 'Старшая Улитка', 'Та самая печать, но уже с культом личности.', snail()],
]
