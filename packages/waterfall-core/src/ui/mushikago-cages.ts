import { svg } from 'lit'

// Both cages are cut from this palette. The small scale of the brass
// fittings and split cane matters when the window is opened at full size.
const materials = svg`
  <linearGradient id="cane">
    <stop stop-color="#673217"/><stop offset=".22" stop-color="#daa158"/>
    <stop offset=".41" stop-color="#ffe4a0"/><stop offset=".6" stop-color="#d49344"/>
    <stop offset="1" stop-color="#592213"/>
  </linearGradient>
  <linearGradient id="brass" x2="0" y2="1">
    <stop stop-color="#ffe6a6"/><stop offset=".22" stop-color="#ffcc71"/>
    <stop offset=".46" stop-color="#aa6224"/><stop offset=".79" stop-color="#633014"/>
    <stop offset="1" stop-color="#e8a656"/>
  </linearGradient>
  <linearGradient id="rosewood" x2="0" y2="1">
    <stop stop-color="#be6541"/><stop offset=".18" stop-color="#853521"/>
    <stop offset=".7" stop-color="#35171b"/><stop offset="1" stop-color="#1d1220"/>
  </linearGradient>
  <radialGradient id="paper" cx=".54" cy=".57" r=".62">
    <stop stop-color="#fffedc"/><stop offset=".48" stop-color="#ffe391"/>
    <stop offset=".82" stop-color="#f29b46"/><stop offset="1" stop-color="#a44522"/>
  </radialGradient>
  <pattern id="weave" width="7" height="7" patternUnits="userSpaceOnUse">
    <path fill="none" stroke="#64351b" stroke-opacity=".24" stroke-width=".72" d="M0 0H7V7"/>
  </pattern>
  <pattern id="braid" width="12" height="6" patternUnits="userSpaceOnUse">
    <path d="M0 0L6 6L12 0M0 6L6 0L12 6" fill="none" stroke="#ffa752" stroke-width="1.25"/>
  </pattern>
  <g id="bail" stroke="#281423">
    <path stroke-width="5" stroke="#52221e" d="M0 -60V-31"/>
    <path stroke-dasharray="2 1" stroke-width="3" stroke="#d34929" d="M0 -60V-31"/>
    <circle cy="-18" r="14" fill="none" stroke-width="5"/>
    <circle cy="-18" r="14" fill="none" stroke-width="3" stroke="url(#cane)"/>
    <path fill="url(#cane)" d="M-3 -37H3L4 -29H-4ZM-8 0L-5 -9H5L8 0Z"/>
    <path fill="url(#brass)" d="M-12 0H12V5H-12Z"/>
  </g>
  <g id="cricket" fill="#201424" stroke="#201424" stroke-linejoin="round" stroke-linecap="round">
    <path fill="none" stroke-width="1.6" d="M22 0Q42 -30 72 -24M22 0Q35 -34 61 -43M-26 3L-46 5M-27 2L-47 -3"/>
    <path d="M-31 2Q-22 -5 -2 -4L12 3Q-3 17 -31 2M14 6Q11 18 0 20L-1 22L14 18L20 9M22 4L29 10L31 19L39 20L29 21L26 13L18 11"/>
    <path d="M9 5L-4 -14L-32 14L-41 14L-34 18L-22 11L-4 -7Z"/>
    <circle cx="19" cy="4" r="8.2"/>
    <circle cx="21.6" cy="1" r="1.9" stroke="none" fill="#ffdf87"/>
    <path fill="#472b24" stroke-width="2" d="M-32 3C-18 -12 1 -10 13 -4L12 7Q-4 5 -32 3Z"/>
    <path fill="none" stroke="#c08643" d="M-27 1Q-15 -4 8 1M-24 2L4 3"/>
    <path stroke="#181221" stroke-width="2" d="M9 7Q1 1 -14 -13L-38 24L-50 26L-36 26L-12 -7Q-5 10 9 7ZM5 8L3 20H-10L-3 18L0 11Z"/>
    <path d="M-15 -9L-24 5M-13 -10L0 3" stroke="#a66d35" fill="none"/>
  </g>
  <g id="sprig">
    <path d="M0 0Q7 -23 31 -51Q9 -20 3 0M3 -3Q26 -30 55 -28Q26 -24 6 0M-1 -1Q6 -36 -15 -55Q-4 -37 -1 -1" fill="#3d4728"/>
    <path d="M3 0Q-1 -48 13 -73Q7 -50 3 0M4 -5Q19 -52 51 -55Q23 -47 4 -5" fill="#637033"/>
  </g>
`

// Rectangular case with a curved roof. The front slides and its circular
// grille are in a common plane. The second face recedes to the left.
const gable = () => svg`<g transform="translate(92 3)" stroke="#301820" stroke-linejoin="round" stroke-width="1.4">
  <use href="#bail" x="135" y="41"/>
  <path fill="#824728" d="M19 77L65 91V220L19 198Z"/>
  <g transform="matrix(1 .43 0 1 19 87)">
    <rect width="46" height="110" fill="#c27735"/>
    ${Array.from({length: 7}, (_, i) => svg`<rect x=${2 + i * 6.7} y="0" width="3.7" height="110" fill="url(#cane)"/>`)}
    <path d="M0 18H46V23H0ZM0 86H46V90H0Z" fill="url(#brass)"/>
  </g>
  <g transform="matrix(1 -.09 0 1 63 101)">
    <rect width="184" height="115" fill="url(#paper)"/>
    <rect width="184" height="115" fill="url(#weave)"/>
    <path d="M1 94Q120 108 183 74V110H0Z" stroke="none" fill="#a95121" opacity=".65"/>
    <g stroke="none">
      <use href="#sprig" transform="translate(12 104) scale(.9 .72)"/>
      <use href="#sprig" transform="translate(171 102) scale(-.95 1)"/>
      <path d="M5 101Q73 77 171 83Q81 80 5 104" fill="#472517"/>
    </g>
    <use href="#cricket" transform="translate(95 67) scale(.95)"/>
    <clipPath id="open">
      <path clip-rule="evenodd" d="M0 0H184V105H0Z M92 10a44 44 0 1 0 .01 0"/>
    </clipPath>
    <g clip-path="url(#open)">
      ${Array.from({length: 21}, (_, i) => svg`<rect x=${7 + i * 8.3} y="0" width="3.1" height="108" stroke-width=".85" fill="url(#cane)"/>`)}
      <path fill="url(#brass)" d="M0 18H184V22H0ZM0 86H184V90H0Z"/>
    </g>
    <circle cx="92" cy="54" r="44" stroke-width="8" fill="none"/>
    <circle cx="92" cy="54" r="44" stroke-width="4.6" stroke="url(#brass)" fill="none"/>
    <circle cx="92" cy="54" r="40.5" stroke-width="1" stroke="#ffdc87" fill="none"/>
    ${[0, 40, 143, 184].map((x) => svg`<g transform=${`translate(${x} 0)`}>
      <rect x="-3.8" width="8" height="112" fill="url(#cane)"/>
      <path fill="url(#brass)" d="M-5 5H5V15H-5ZM-5 94H5V104H-5Z"/>
    </g>`)}
    <path fill="url(#rosewood)" d="M-4 0H188V9H-4ZM-7 102H192V122H-7Z"/>
    <path fill="url(#braid)" d="M-4 107H189V114H-4Z"/>
    <path stroke="#ffb853" stroke-width="1.3" d="M-4 105H190M-6 118H191"/>
    <path fill="url(#brass)" d="M-9 101H194V105H-9ZM-9 119H194V124H-9Z"/>
    ${[2,163].map(x => svg`<path transform=${`translate(${x} 124)`} d="M0 0H19L14 8H2Z" fill="url(#rosewood)"/>`)}
  </g>
  <path fill="url(#rosewood)" d="M12 180L56 204V225L12 202Z"/>
  <path fill="url(#brass)" d="M11 179L56 204V208L11 183ZM11 198L56 221V226L11 203Z"/>
  <path fill="url(#rosewood)" d="M13 203L26 210V216L15 211Z"/>
  <path fill="url(#rosewood)" d="M1 89Q29 76 40 47Q46 90 53 101L263 83L257 97L55 114L9 94Z"/>
  <path fill="#5f301e" d="M39 45L225 31Q231 70 264 85L54 104Q44 91 39 45Z"/>
  ${Array.from({length: 32}, (_, i) => {
    const t = i / 31
    return svg`<path d=${`M${39 + t * 186} ${45 - t * 14}q${4 + t * 3} 41 ${15 + t * 24} ${59 - t * 5}`}
      fill="none" stroke="url(#brass)" stroke-width="4.6" stroke-linecap="round"/>`
  })}
  <path d="M1 87Q28 77 37 44L46 43Q46 88 58 102L51 107Q42 96 39 60Q28 85 3 93Z" fill="url(#cane)"/>
  <path d="M15 85Q36 76 39 58L44 96Z" fill="url(#braid)"/>
  <path d="M51 100L266 81L264 89L52 108Z" fill="url(#brass)"/>
  <path d="M56 102L264 84M8 92L51 108" stroke="#ffda85"/>
  <path d="M31 43L232 28L232 37L31 52Z" fill="url(#rosewood)"/>
  <path d="M33 45L232 30" stroke="#ffcb76"/>
  ${[[33,47],[232,33],[54,104],[262,85],[59,211],[251,194]].map(([x,y]) => svg`
    <circle cx=${x} cy=${y} r="4.8" fill="url(#brass)"/><circle cx=${x} cy=${y} r="1.3"/>`)}
</g>`

// Curved bentwood ribs rise from a turned base. Each rib follows
// the same section of the ellipse through the two brass hoops.
const dome = () => svg`<g class="dome" transform="translate(681 0)" stroke="#311920" stroke-width="1.4" stroke-linejoin="round">
  <use href="#bail" y="52"/>
  <defs><path id="bell" d="M-99 191V128Q-99 63 0 57Q99 63 99 128V191Q0 220 -99 191Z"/></defs>
  <use href="#bell" fill="url(#paper)"/>
  <use href="#bell" fill="url(#weave)" stroke="none"/>
  <path d="M-98 186Q0 158 98 186V192Q0 209 -98 192Z" fill="#bc6125" stroke="none" opacity=".6"/>
  <g stroke="none">
    <use href="#sprig" transform="translate(-82 190) scale(1.1 1.12)"/>
    <use href="#sprig" transform="translate(77 187) scale(-1 .9)"/>
    <path fill="#56341d" d="M96 192Q3 172 -92 164Q21 163 96 188"/>
  </g>
  <use href="#cricket" transform="translate(5 150) scale(-1.14 1.14)"/>
  ${Array.from({length: 25}, (_, i) => {
    const a = (i / 24 - .5) * Math.PI
    const x = Math.round(98 * Math.sin(a))
    const t = Math.cos(a)
    const d = `M${x * .12} 57Q${x} ${74 + 15 * t} ${x} ${126 + 13 * t}V${188 + 13 * t}`
    return svg`<path d=${d} stroke-width="4" fill="none" opacity=${.5 + .5 * Math.abs(x) / 98}/>
      <path d=${d} stroke="#e8ac53" stroke-width="1.8" fill="none"/>`
  })}
  <path d="M-98 106Q0 130 98 106L99 115Q0 142 -99 115ZM-101 119Q0 144 101 119V123Q0 149 -101 123ZM-101 183Q0 207 101 183V188Q0 215 -101 188Z" fill="url(#brass)"/>
  <path d="M-101 188Q0 215 101 188L98 211Q0 241 -98 211Z" fill="url(#rosewood)"/>
  <path d="M-99 197Q0 222 99 197V205Q0 231 -99 205Z" fill="url(#braid)"/>
  <path d="M-100 210Q0 238 100 210L98 215Q0 242 -98 215Z" fill="url(#brass)"/>
  <path d="M-89 217L-72 220L-74 227L-85 225ZM89 217L72 220L74 227L85 225Z" fill="url(#rosewood)"/>
  ${[-82,0,82].map(x => svg`<g transform=${`translate(${x} ${x === 0 ? 214 : 205})`}>
    <circle r="6" fill="url(#brass)"/><circle r="2" fill="#7c3929"/>
  </g>`)}
  <path fill="url(#rosewood)" d="M-31 63Q-25 57 -17 55L-13 48H13L17 55Q25 57 31 63Q0 71 -31 63Z"/>
  <path d="M-31 64Q0 70 31 64M-18 55Q0 57 18 55" stroke="#ffbf60" stroke-width="3" fill="none"/>
</g>`

export const listeningCages = () => [svg`<defs>${materials}</defs>`, gable(), dome()]
