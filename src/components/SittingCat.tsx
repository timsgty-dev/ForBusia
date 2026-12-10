/**
 * The ginger cat seen from behind. Sits on y = 237, centred on x = 98,
 * about 50×86 units; the tail hangs below the seat.
 */
export function SittingCat() {
  return (
    <>
      <path className="cat-tail" d="M112 232c17 1 18 14 14 26s0 19 8 18" fill="none" stroke="#ef8d3a" strokeWidth="9" strokeLinecap="round" />
      <path d="M75 237c-7-27 4-48 23-48s30 21 23 48Z" fill="#f59b45" />
      <path d="M84 213q14 6 28 0M81 223q17 7 34 0" fill="none" stroke="#d8702a" strokeWidth="3.4" strokeLinecap="round" />
      <g transform="rotate(7 98 190)">
        <path d="M80 173l-1-18q0-3 3-1l12 10ZM116 173l1-18q0-3-3-1l-12 10Z" fill="#f59b45" strokeLinejoin="round" />
        <ellipse cx="98" cy="175" rx="20" ry="16.5" fill="#f59b45" />
        <path d="M98 160v9M91 161l1 7M105 161l-1 7" stroke="#d8702a" strokeWidth="3" strokeLinecap="round" />
        <path d="M79 179l-11-2M79 183l-10 3M117 179l11-2M117 183l10 3" stroke="#fff3e0" strokeWidth="1.1" strokeLinecap="round" />
      </g>
      <path d="M82 192q16 9 33 1" fill="none" stroke="#2b7a5c" strokeWidth="7" strokeLinecap="round" />
      <path d="M108 196l5 15" stroke="#2b7a5c" strokeWidth="6.5" strokeLinecap="round" />
    </>
  );
}
