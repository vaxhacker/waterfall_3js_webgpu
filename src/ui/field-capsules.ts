import { svg } from 'lit'

// Fittings shared by both spools. Keep the light source fixed above the
// chassis. The revolving flanges reveal actual changes in the tape pack.
const thirds = [0, 120, 240]
function cut(angle: number) {
  const a = angle * Math.PI / 180
  const point = (x: number, y: number) =>
    `${(x*Math.cos(a)-y*Math.sin(a)).toFixed(2)} ${(x*Math.sin(a)+y*Math.cos(a)).toFixed(2)}`
  return `M${point(-58,-84)}Q${point(-68,-77)} ${point(-61,-68)}L${point(-35,-40)}
    Q${point(-28,-33)} ${point(-19,-37)}A42 42 0 0 1 ${point(19,-37)}
    Q${point(28,-33)} ${point(35,-40)}L${point(61,-68)}
    Q${point(68,-77)} ${point(58,-84)}A102 102 0 0 0 ${point(-58,-84)}Z`
}
const flange = `M0 -122A122 122 0 1 1 0 122A122 122 0 1 1 0 -122Z${thirds.map(cut).join('')}`
export const fittings = svg`<defs>
  <linearGradient id="nickel" x1="0" x2=".12" y2="1">
    <stop stop-color="#696765"/><stop offset=".05" stop-color="#f8f6e8"/><stop offset=".28" stop-color="#d4d4cb"/>
    <stop offset=".5" stop-color="#f8f9f3"/><stop offset=".81" stop-color="#b4b5ad"/><stop offset="1" stop-color="#666964"/>
  </linearGradient>
  <linearGradient id="alloy" x1=".2" x2=".75" y2="1">
    <stop stop-color="#737673"/><stop offset=".18" stop-color="#c5c7c2"/><stop offset=".35" stop-color="#efeee4"/>
    <stop offset=".59" stop-color="#c7c9c4"/><stop offset=".8" stop-color="#b0b3ac"/><stop offset="1" stop-color="#fbfbf2"/>
  </linearGradient>
  <linearGradient id="glint" x1=".25" y1=".1" x2=".8" y2="1">
    <stop stop-color="#fff" stop-opacity=".12"/><stop offset=".3" stop-color="#ffefd8" stop-opacity=".02"/>
    <stop offset=".32" stop-color="#fff" stop-opacity=".08"/><stop offset=".48" stop-color="#fff" stop-opacity="0"/>
    <stop offset=".93" stop-color="#100905" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity=".15"/>
  </linearGradient>
  <linearGradient id="head" x1="0" x2="0" y2="1">
    <stop stop-color="#111515"/><stop offset=".1" stop-color="#505455"/>
    <stop offset=".16" stop-color="#323333"/><stop offset=".76" stop-color="#1a1d1b"/><stop offset="1" stop-color="#0d0d0c"/>
  </linearGradient>
  <linearGradient id="drum" x1="0" x2="0" y2="1">
    <stop stop-color="#090a09"/><stop offset=".48" stop-color="#383733"/><stop offset=".53" stop-color="#181917"/>
    <stop offset=".9" stop-color="#272826"/><stop offset="1" stop-color="#0b0e0e"/>
  </linearGradient>
  <radialGradient id="steel" cx=".33" cy=".22" r=".81">
    <stop stop-color="#fffcf0"/><stop offset=".35" stop-color="#bcbebd"/><stop offset=".72" stop-color="#696b66"/>
    <stop offset=".84" stop-color="#2c3032"/><stop offset=".91" stop-color="#b2b5b5"/><stop offset="1" stop-color="#4b4d49"/>
  </radialGradient>
  <radialGradient id="well">
    <stop offset=".25" stop-color="#110f0b"/><stop offset=".67" stop-color="#302c27"/>
    <stop offset=".94" stop-color="#181817"/><stop offset=".985" stop-color="#040504"/>
    <stop offset="1" stop-color="#746e63"/>
  </radialGradient>
  <radialGradient id="oxide" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="2.4" spreadMethod="repeat">
    <stop stop-color="#522c1f"/><stop offset=".38" stop-color="#754532"/>
    <stop offset=".63" stop-color="#693a26"/><stop offset="1" stop-color="#482516"/>
  </radialGradient>
  <radialGradient id="sheen" cx=".26" cy=".06" r=".91">
    <stop stop-color="#fff5cc" stop-opacity=".44"/><stop offset=".52" stop-color="#ffe8bb" stop-opacity=".07"/>
    <stop offset="1" stop-color="#000" stop-opacity=".32"/>
  </radialGradient>
  <g id="screw">
    <circle cy=".8" r="5" fill="#fffc"/>
    <circle r="5" fill="url(#steel)" stroke="#22211f"/>
    <path d="M-3 1.5 3 -1.5" stroke="#131211" stroke-width="1.55"/>
  </g>
  <g id="wheel">
    <circle cy="3" r="19.5" fill="#070706" opacity=".54"/>
    <circle r="18" fill="url(#steel)" stroke="#181818"/>
    <circle r="13" fill="url(#head)" stroke="#fffbdf" stroke-width=".85"/>
    <circle r="8.8" fill="url(#nickel)" stroke="#141715"/>
    <use href="#screw" transform="rotate(57)"/>
  </g>
  <g id="plate">
    <path d=${flange} transform="translate(0 2)" fill-rule="evenodd" stroke="#1b1b19" stroke-width="2" opacity=".65"/>
    <path d=${flange} fill="url(#alloy)" fill-rule="evenodd" stroke="#82827a"/>
    <circle r="121" stroke="#fffde7" stroke-width="1.3" fill="none"/>
    <circle r="118" stroke="#444741" stroke-opacity=".55" fill="none"/>
    <circle r="107" stroke="#fffefa" stroke-width="1.1" fill="none"/>
    ${thirds.map(angle => svg`<g transform=${`rotate(${angle})`}>
      <path d="M-58 -84 A102 102 0 0 1 58 -84" fill="none" stroke="#62625a" stroke-width="1.2"/>
      <path d="M-61 -68 L-35 -40 Q-28 -33 -19 -37 A42 42 0 0 1 19 -37 Q28 -33 35 -40L61 -68" fill="none" stroke="#fffcf1" stroke-width="1.1"/>
    </g>`)}
    ${[109, 111, 113, 115].map(r => svg`<circle r=${r} stroke="#4b4743" opacity=".21" stroke-width=".64" fill="none"/>`)}
    <circle r="35" fill="url(#nickel)" stroke="#757570"/>
    <circle r="32" fill="none" stroke="#fffceb"/>
    <circle r="21" fill="#151617"/>
    ${thirds.map(angle => svg`<g transform=${`rotate(${angle})`}>
      <circle cy="-26" r="3.3" stroke="#efece5" fill="#282625"/>
      <circle cy="-26" r="2.3" fill="url(#steel)"/>
    </g>`)}
    <circle r="17" fill="url(#steel)"/>
    <path d="M-13 -9Q0 -18 13 -9V9Q0 18-13 9Z" fill="url(#head)" stroke="#000"/>
    <path d="M-8 -6V6 M-5 -7V7 M-2 -8V8 M1 -8V8 M4 -7V7 M7 -6V6" stroke="#aaa" opacity=".48"/>
    <rect x="-2" y="-120" width="4" height="16" rx=".8" fill="#cc4421"/>
  </g>
</defs>`

export const chassis = svg`<g>
  ${[150,430].map(x => svg`<g transform=${`translate(${x} 132)`}>
    <circle cy="2" r="129" fill="#fffdec"/>
    <circle r="129" fill="#17191a" stroke="#85847b" stroke-width="2"/>
    <circle r="126" fill="url(#well)"/>
  </g>`)}
  ${[[13,15],[567,15],[13,304],[567,304]].map(([x,y]) => svg`<use href="#screw" x=${x} y=${y}/>`)}
  <path d="M278 33H302L290 51Z" fill="#262928"/>
  <path d="M282 34H298L290 45Z" fill="#e95623"/>
  <g fill="#101212" opacity=".85">
    ${[74,481].map(x => svg`<g transform=${`translate(${x} 300)`}>
      ${Array.from({length:6}, (_,i) => svg`<rect x=${i*5} width="2.6" height="11" rx="1.25"/>`)}
    </g>`)}
  </g>
</g>`

export const headBlock = svg`<g>
  <path d="M85 288Q98 299 126 299H451Q483 299 495 288L482 310H98Z" fill="#1b1d19" opacity=".26"/>
  <path d="M138 295H442" fill="none" stroke="#111" stroke-width="9" stroke-linecap="round"/>
  <path d="M138 293H442" fill="none" stroke="url(#alloy)" stroke-width="5" stroke-linecap="round"/>
  <use href="#wheel" x="46" y="266"/>
  <use href="#wheel" x="534" y="266"/>
  <use href="#wheel" transform="translate(120 257) scale(.92)"/>
  <use href="#wheel" transform="translate(460 257) scale(.92)"/>
  <use href="#wheel" transform="translate(120 294) scale(.76)"/>
  <use href="#wheel" transform="translate(460 294) scale(.76)"/>
  <g transform="translate(290 279)">
    <rect x="-125" y="-17" width="250" height="46" rx="6" fill="url(#head)" stroke="#161915"/>
    <rect x="-119" y="-13" width="238" height="35" rx="4" fill="url(#nickel)" stroke="#141313"/>
    <rect x="-93" y="-21" width="186" height="50" rx="5" fill="url(#head)" stroke="#0b0b09"/>
    <path d="M-86 -13H86" stroke="#a3a197"/>
    <path d="M-86 18H86" stroke="#090b09" stroke-width="1.5"/>
    <path d="M-81 -4H-60V10H-81Z M60 -4H81V10H60Z" fill="url(#steel)"/>
    <path d="M-76 -2H-65V8H-76Z M65 -2H76V8H65Z" fill="#191a18"/>
    <use href="#screw" x="-106" y="4"/>
    <use href="#screw" x="106" y="4"/>
  </g>
</g>`
