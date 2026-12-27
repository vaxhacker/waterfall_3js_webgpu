import { svg } from 'lit'

// The moulding stays still. All moving parts in gamepad-mirror share these
// paints and the same 900 × 480 coordinate system as their hit areas.
function paint(id: string, ...colors: string[]) {
  return svg`<linearGradient id=${id} x2="0" y2="1">
    ${colors.map((color, i) => svg`<stop offset=${i / (colors.length - 1)} stop-color=${color}/>`)}
  </linearGradient>`
}

const paints = svg`<defs>
  ${paint('case', '#fff3cd', '#e2d3af', '#cdc09f', '#ead9b5')}
  ${paint('wall', '#403935', '#978569', '#73614d', '#372f2b')}
  ${paint('bevel', '#ffecca', '#978667', '#594e3f', '#b09e7c')}
  ${paint('well', '#15161a', '#44413c', '#686354')}
  ${paint('rubber', '#22232a', '#101116', '#111219', '#37363a')}
  ${paint('slate', '#68686b', '#35363d', '#252831')}
  ${paint('blue', '#a2f8e6', '#55c0be', '#258e90')}
  ${paint('red', '#ffb38c', '#f95b42', '#cf3028')}
  ${paint('gold', '#fff3a3', '#ffc94f', '#dd8526')}
  ${paint('violet', '#edd6ff', '#bd9de1', '#9068b1')}
  ${paint('gum', '#ffc4d8', '#fa88b2', '#eb6291', '#bb3f71')}
  <pattern id="ridges" width="6" height="7" patternUnits="userSpaceOnUse">
    <path d="M0 1h6" stroke="#0c1116" stroke-width="2"/><path d="M0 3h6" stroke="#73706b"/>
  </pattern>
  <pattern id="knurl" width="9" height="9" patternUnits="userSpaceOnUse">
    <circle cx="3" cy="4" r="2" fill="#0c1013" opacity=".6"/><circle cx="3" cy="6" r="1.4" fill="#fff" opacity=".24"/>
  </pattern>
  <pattern id="pits" width="106" height="71" patternUnits="userSpaceOnUse">
    <path d="M21 36l3 -2m3 -2l2 -1M54 18l7 -5M93 63l4 -1M19 47l-1 -1M86 12l-1 1M48 52l2 -1" stroke="#553e26" stroke-width="2"/>
    <path d="M19 39l13 -8M48 54l4 -2M10 7l4 4M87 30l-2 5" stroke="#fff9dc" stroke-width="2"/>
  </pattern>
  <g id="bolt">
    <circle r="12" fill="#f4e7c7" cy="2"/><circle r="11" fill="url(#well)"/>
    <circle r="8" fill="url(#bevel)" stroke="#352f28"/>
    <path d="M-5 0H5M0 -5V5" stroke="#2e2624" stroke-width="3"/>
  </g>
</defs>`

const stickers = svg`
  <g transform="translate(130 359) rotate(-19)">
    <path d="M-45 -25L-12 -47 25 -41 46 -18 43 23 21 46 -19 43 -32 32 -43 29 -49 7Z" fill="#805f40" transform="translate(2 5)"/>
    <path d="M-45 -25L-12 -47 25 -41 46 -18 43 23 21 46 -19 43 -32 32 -43 29 -49 7Z" fill="#fff4ce"/>
    <circle r="39" fill="#ffd532" stroke="#302831" stroke-width="5"/>
    <path d="M-23 -19l13 14m0 -14l-13 14M10 -21l13 14m0 -14l-13 14M-23 7Q3 43 26 5m-52 5l7 -6m38 -1l9 5"
      fill="none" stroke="#302831" stroke-linecap="round" stroke-width="5"/>
    <path d="M-43 29l18 -10 6 24Z" fill="#b7a783"/><path d="M-43 29l17 -13 5 19Z" fill="#fffbdc"/>
    <path d="M-39 1l48 -13M1 37l19 -14M-28 17L-18 13" fill="none" stroke="#fff9db" stroke-width="3" opacity=".55"/>
  </g>
  <g transform="translate(449 363) rotate(9)">
    <path d="M-45 -22L-38 -35 -28 -28 17 -46 38 -32 26 -11 49 -9 36 10 -4 44 -19 41 -11 20 -45 22 -35 6Z" fill="#75604a" opacity=".75"/>
    <path d="M-49 -27L-40 -41 -28 -32 17 -50 38 -36 26 -15 49 -13 36 6 -4 40 -19 37 -11 16 -45 18 -35 2Z" fill="#fff7df"/>
    <path d="M-32 -24L15 -43 28 -34 10 -7 39 -8 -10 32 1 6 -34 9 -15 -16Z" fill="#ef6647" stroke="#272336" stroke-width="5"/>
    <path d="M-16 -24L14 -36 -9 -12 5 -15 -18 2 -9 -18Z" fill="#f8dd65"/>
    <path d="M-36 -12L32 -27M-32 10L-20 7M10 14L24 3" stroke="#ffebc9" stroke-width="3" opacity=".5"/>
  </g>
  <g transform="translate(242 124) rotate(-9)">
    <path d="M-52 -20L50 -18 45 -11 51 -4 47 5 50 21 -51 17 -48 9 -54 2 -48 -8Z" fill="#eee4c7" stroke="#bea884" opacity=".92"/>
    <text y="10" font-size="29" font-style="italic" font-weight="900" letter-spacing="-2" fill="#34568b">P1 !!</text>
    <path d="M-36 11L34 13M-41 15L17 15" stroke="#34568b" stroke-width="2"/>
  </g>
  <g transform="translate(622 131) rotate(19)">
    <path d="M-39 -12L-12 -18 0 -39 13 -16 39 -13 22 6 25 29 0 21 -24 29 -20 5Z" fill="#3e3026" opacity=".5" transform="translate(1 4)"/>
    <path d="M-39 -12L-12 -18 0 -39 13 -16 39 -13 22 6 25 29 0 21 -24 29 -20 5Z" fill="#42bcae" stroke="#fffbe2" stroke-linejoin="round" stroke-width="6"/>
    <path d="M-13 -4L-3 1 -12 5M11 -4L3 1 13 4" stroke="#222a3c" stroke-width="4" fill="none"/>
  </g>`

// A wad caught over the seam, with a thread stretching off the bottom.
const gum = svg`<g transform="translate(776 387)">
  <path d="M-61 7Q-66 -15 -48 -19Q-49 -41 -23 -35C-10 -65 17 -28 33 -33Q59 -36 58 -10C82 11 61 26 43 30Q29 60 -3 37Q-20 58 -39 34Q-63 43 -61 7" opacity=".48" fill="#4d2b2d"/>
  <path d="M-60 7Q-67 -20 -47 -23Q-45 -44 -23 -38C-7 -66 13 -32 30 -39Q56 -42 55 -14C77 7 58 23 41 27Q29 54 7 32C-5 32 4 66 -6 73Q-16 77 -11 62L-10 39Q-29 53 -38 27Q-63 35 -60 7Z" fill="url(#gum)" stroke="#9e3b60" stroke-width="3"/>
  <g fill="none" stroke-linecap="round">
    <path d="M-56 4Q-59 -12 -38 -18Q-42 -33 -24 -32M-17 -39Q-5 -53 10 -34M24 -31Q45 -37 48 -21M-39 3Q-27 -16 -9 -7M13 6Q28 -7 41 5" stroke="#ffcee0" stroke-width="6"/>
    <path d="M-34 6Q-25 -3 -13 4M17 -14Q24 -23 36 -16M6 14Q18 26 31 15M-26 14Q-17 29 -8 17M47 -5L48 6" stroke="#be457d" stroke-width="5"/>
    <path d="M-52 5L-50 0M-15 -34L-9 -35M31 -29L38 -28M22 2L29 1M-5 44L-7 62" stroke="#fff2f0" stroke-width="3"/>
  </g>
</g>`

export const shell = svg`${paints}
  <path d="M450 -370C314 -190 457 -66 450 92" fill="none" stroke="#070d14" stroke-width="31"/>
  <path d="M447 -370C311 -190 454 -66 447 92" fill="none" stroke="#454148" stroke-width="18"/>
  <rect x="422" y="35" width="56" height="80" rx="15" fill="url(#rubber)"/>
  <rect x="425" y="41" width="50" height="53" rx="7" fill="url(#ridges)"/>
  <rect x="28" y="103" width="844" height="351" rx="68" fill="#080e12"/>
  <rect x="28" y="91" width="844" height="354" rx="68" fill="url(#wall)" stroke="#191919" stroke-width="5"/>
  <rect x="27" y="85" width="846" height="345" rx="67" fill="url(#bevel)" stroke="#453c33" stroke-width="4"/>
  <rect x="32" y="84" width="836" height="331" rx="63" fill="url(#case)" stroke="#fff1ce" stroke-width="4"/>
  <rect x="43" y="95" width="814" height="311" rx="57" fill="url(#pits)" opacity=".4"/>
  <path d="M46 149Q47 100 105 99H796Q847 101 853 149" fill="none" stroke="#b8aa8e" stroke-width="3"/>
  <path d="M39 330V178M861 330V178" stroke="#fffce3" stroke-width="4"/>
  <path d="M57 293v78m786 -78v78" stroke="url(#ridges)" stroke-width="23"/>
  <rect x="310" y="106" width="280" height="59" rx="12" fill="#fff3cc"/>
  <rect x="310" y="103" width="280" height="59" rx="12" fill="url(#rubber)"/>
  ${['#66c2b9','#f5d26a','#f2854a','#e64d46'].map((color,i) => svg`<path d="M326 150L347 115h13l-21 35Z" transform=${`translate(${16*i} 0)`} fill=${color}/>`)}
  <text x="494" y="148" font-size="43" letter-spacing="-2" font-weight="950" font-style="italic" fill="#ffebbe">WF-88</text>
  <rect x="310" y="103" width="280" height="59" rx="12" fill="url(#pits)" opacity=".5"/>
  <g fill="none" stroke="#715b46" stroke-linecap="round" stroke-width="3" opacity=".7">
    <path d="M94 90l-24 12m28 -5l-41 13M195 387l-24 28m24 -16l-11 12M706 400l-19 7M704 391l-26 16M338 410l12 -4M50 271l-15 13M854 158l12 -9M290 167l-24 20m17 -10l-14 15M766 98l17 -4"/>
    <path d="M322 107l15 -5M250 409l-19 6M37 300l6 -13M596 411l49 -2M860 279l4 -36" stroke-width="7"/>
  </g>
  ${[[80,121,17],[820,121,55],[80,381,71],[820,381,33]].map(([x,y,turn]) =>
    svg`<use href="#bolt" transform=${`translate(${x} ${y}) rotate(${turn})`}/>`)}
  ${stickers}
  ${gum}`
