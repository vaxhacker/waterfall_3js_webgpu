import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, svg } from 'lit'
import type { ResortPlan } from '@waterfallsim/studio/scene/resort'
import type { Settings } from '@waterfallsim/studio/scene/settings'

// A brush signature drawn as paths, with the same silhouette for the two
// slightly offset layers of ink. Does not depend on the system's script fonts.
const signature = svg`<svg class="signature" aria-hidden="true" viewBox="0 0 309 100">
  <defs>
    <g id="ink" fill-rule="evenodd">
      <path d="M12 50C-4 34 37 12 82 10C133 8 119 46 59 58
        C83 85 134 83 176 81C220 79 250 77 281 82Q303 85 298 96
        C254 82 192 93 142 94C78 95 59 78 47 62Q37 74 31 86
        Q23 93 13 85Q29 58 58 31Q66 25 72 29Q75 32 54 51
        C91 43 114 17 87 18C54 18 12 39 26 45Q27 51 21 53Z"/>
      <path id="brush-i" d="M100 41Q105 35 114 40Q116 42 99 61
        C93 68 101 67 119 52L120 56C104 76 77 81 83 65Q86 57 100 41Z
        M116 24C124 18 132 24 124 31C113 39 106 32 116 24Z"/>
      <path d="M110 58Q117 47 123 40Q131 34 137 40Q112 75 128 63
        Q137 57 143 48C142 39 159 31 157 40Q153 52 168 46L167 51
        Q155 57 148 52C131 74 95 86 110 58Z"/>
      <path d="M156 53C179 26 203 38 179 54Q171 60 163 61
        C161 72 180 65 195 47L199 51C181 77 130 87 156 53Z
        M165 56Q175 53 180 45Q181 41 174 46Q169 49 165 56Z"/>
      <path d="M187 54C194 46 197 41 196 38Q213 29 208 44
        Q221 33 225 41Q226 43 218 53Q216 60 232 47L231 54
        C219 68 197 62 211 48Q201 53 192 70Q186 75 175 69Z"/>
      <use href="#brush-i" x="132"/>
      <path d="M283 41C279 32 259 39 247 51C226 73 242 82 262 67
        Q262 76 274 72Q289 69 304 51L302 48Q266 78 282 57
        L294 42Q291 37 283 41Z
        M278 45C275 50 261 65 254 65C248 64 272 42 278 45Z"/>
    </g>
  </defs>
  <use href="#ink" fill="#d54745" stroke="#c54040" stroke-width="2" transform="translate(2 4)"/>
  <use href="#ink" fill="#004f59" stroke="#fff9e2" stroke-width="5.4" stroke-linejoin="round"/>
  <use href="#ink" fill="#004f59"/>
</svg>`

// Palm fans share one serrated frond. A few different lean angles and
// overlapping layers give the skyline depth without an extra canvas.
const panorama = svg`<svg class="panorama" aria-hidden="true" viewBox="0 0 900 128" preserveAspectRatio="none">
  <defs>
    <linearGradient id="air" x2="0" y2="1">
      <stop stop-color="#40c8d4"/><stop offset=".41" stop-color="#a8ebe1"/>
      <stop offset=".71" stop-color="#ffe3b4"/><stop offset="1" stop-color="#ffaf85"/>
    </linearGradient>
    <linearGradient id="sun" x2="0" y2="1">
      <stop stop-color="#fff7ca"/><stop offset=".43" stop-color="#ffcc65"/>
      <stop offset=".74" stop-color="#ff795c"/><stop offset="1" stop-color="#e25164"/>
    </linearGradient>
    <linearGradient id="lagoon" x2=".13" y2="1">
      <stop stop-color="#a1f2db"/><stop offset=".25" stop-color="#23bac1"/>
      <stop offset="1" stop-color="#007e9b"/>
    </linearGradient>
    <pattern id="glass" width="18" height="21" patternUnits="userSpaceOnUse">
      <rect width="16" height="21" fill="#133f52"/>
      <path d="M1 0H8L2 19H0ZM10 0H12L5 19H3" fill="#237780"/>
    </pattern>
    <path id="frond" d="M0 0Q30-17 50 12L46 9L47 12L41 6L44 11L37 6L39 10
      L33 3L34 8L30 2L29 7L25 1L24 7L21 0L20 6L18 1L16 5L14 1L12 5L11 1L8 4L7 1L4 3Z"/>
    <g id="palm">
      <path d="M-17 108Q1 60-2-2H2Q7 57-9 108Z"/>
      <use href="#frond" transform="scale(1 -.84) rotate(18)"/>
      <use href="#frond" transform="rotate(-54) scale(.88)"/>
      <use href="#frond" transform="rotate(-6) scale(1.1)"/>
      <use href="#frond" transform="rotate(28) scale(.84)"/>
      <use href="#frond" transform="rotate(55) scale(.76)"/>
      <use href="#frond" transform="scale(-1 1) rotate(-43) scale(.85)"/>
      <use href="#frond" transform="scale(-1 1) rotate(-8)"/>
      <use href="#frond" transform="scale(-1 1) rotate(18) scale(.9)"/>
      <use href="#frond" transform="scale(-1 1) rotate(46) scale(.65)"/>
      <use href="#frond" transform="scale(-1 1) rotate(68) scale(.58)"/>
    </g>
    <g id="shade">
      <path d="M-1 1V26H1V1" fill="#973345"/>
      <path d="M-32 8L0 0L32 8V11H-32Z" fill="#fff3c5"/>
      <path d="M-32 8L0 0L-20 8V11H-32ZM-7 8L0 0L7 8V11H-7ZM20 8L0 0L32 8V11H20Z"
        fill="var(--stripe)"/>
      <path d="M-32 8H32V11H-32Z" fill="#8b203f" opacity=".2"/>
      <path d="M-25 17l4 6h13v-2h-12l-4-6M6 23h12l6-7-2-1-5 6H6" fill="#fff1cc"/>
    </g>
    <path id="gleam" d="M0-9Q.7-.7 8 0Q.7.7 0 9Q-.7.7-8 0Q-.7-.7 0-9" fill="#fffdeb"/>
  </defs>
  <rect width="900" height="128" fill="url(#air)"/>
  <path d="M40 20h127l-62 3M295 12h231l-123 3M354 44h183l-152 4M649 22h189l-148 3M332 31h55l-30 2"
    fill="#ffffec" opacity=".54"/>
  <circle cx="560" cy="59" r="53" fill="url(#sun)"/>
  <path d="M481 40h156l-84 2M449 52h177l-71 2M474 60h165l-126 3M485 69h145l-60 3"
    fill="#ffeac4" opacity=".74"/>
  <path d="M0 25l55 28 35-6 70 18 67-14 46 4 38-13 37 13 56-26 32 14 18 1
    25 21 21-2 45 14 16-7 18-2 24-18 18 2 33-29 22 8 14 13 42 11 46-21 35 6
    24-17 37-4 31-17 43 27V105H0Z" fill="#ec8580"/>
  <path d="M0 60l74 6 37-6 29 13 94 1 55-13 36 4 79-36-16 17 34-6 15 9-16-2
    29 20 13-4 22 8 31 4 20 10 32-5 43-24 23-3 20-30-1 16 18 10 37 12 18-8
    33 6 40-9 20-23 25-8 35-17 42 35V109H0Z" fill="#c85f73"/>
  <path d="M0 34l78 29 47-2 38 14 98 3 61-12 13 8 27-7 44-13 18 8 20 2 36 19
    28-6 31 10 83-7 53-14 109-4 116-46V116H0Z" fill="#784969"/>
  <path fill="#563e64" d="M337 82L378 58L390 56L403 43H435L449 61H466L505 92H337Z"/>
  <path fill="#41c4c8" d="M401 44H432Q427 61 441 64L443 73L452 85H390L401 67L407 62Z"/>
  <path fill="#fff2cd" d="M398 44H424L423 57L428 63H406L414 60L412 46H407L410 60ZM403 65H435L429 67L438 80H396Z"/>
  <path fill="#2a96ad" d="M415 45H419V58ZM436 68L441 81H436ZM408 67H414L404 79Z"/>
  <path fill="#ffe7b4" d="M383 84Q392 73 400 80Q414 72 430 79Q438 71 457 83Z"/>
  <g fill="#196673">
    <use href="#palm" transform="translate(375 61) scale(.32)"/>
    <use href="#palm" transform="translate(391 68) scale(.28)"/>
    <use href="#palm" transform="translate(477 61) scale(-.3 .33)"/>
    <use href="#palm" transform="translate(589 55) scale(-.45 .45)"/>
    <use href="#palm" transform="translate(564 68) scale(.31)"/>
    <use href="#palm" transform="translate(803 51) scale(.4)"/>
    <path d="M0 76Q70 71 130 83T250 88Q310 71 395 82T590 84L900 46V105H0Z"/>
  </g>
  <g>
    <path d="M589 66L720 44L868 59V94H589Z" fill="#ffeabd"/>
    <path d="M718 44L853 54V93H718Z" fill="#f58c69"/>
    <path d="M588 67H731V91H588ZM737 69H837V91H737Z" fill="url(#glass)"/>
    <path d="M566 63L723 40L864 54V59L723 49L566 68Z" fill="#fef8d8"/>
    <path d="M566 68L723 49L864 59L723 54Z" fill="#bf4859"/>
    <path d="M635 38L662 34V91H635Z" fill="#fff2d3"/>
    <path d="M662 34L678 39V92H662Z" fill="#f29570"/>
    <path d="M642 48L655 46V83H642Z" fill="#844359"/>
    <path d="M585 78H856M608 77V90M698 78V90M792 78V90" fill="none" stroke="#ffd398" stroke-width="1.5"/>
  </g>
  <g fill="#064b55">
    <use href="#palm" transform="translate(443 39) scale(.59)"/>
    <use href="#palm" transform="translate(417 59) scale(-.35 .35)"/>
    <use href="#palm" transform="translate(712 33) scale(.64)"/>
    <use href="#palm" transform="translate(858 4) scale(-.92 .92)"/>
  </g>
  <use href="#shade" x="520" y="68"/>
  <use href="#shade" x="776" y="67"/>
  <use href="#shade" x="611" y="75" transform="translate(123 15) scale(.8)"/>
  <path fill="#ffeac0" d="M0 91H900V103H0Z"/>
  <path fill="#f48664" d="M0 94H900V97H0Z"/>
  <path fill="url(#lagoon)" d="M0 97H900V128H0Z"/>
  <path fill="var(--water)" opacity="var(--tint-strength)" d="M0 97H900V128H0Z"/>
  <path fill="#146474" opacity=".7" d="M0 98H345L240 103H154L77 122H0ZM420 97H447L430 101L448 102L432 106L454 109L424 112L441 106L423 103L436 102ZM605 97H874L878 110L758 106L668 113L682 107L742 102L664 105L582 102L617 101Z"/>
  <path fill="#ffdf94" d="M499 98H579L551 100L586 102L511 103L535 105L488 108L548 108L561 111H514L539 112H582L545 106L626 105L553 101L607 99Z"/>
  <path fill="#ccfff3" d="M44 104H423L307 106H99ZM177 112H461L358 115ZM321 123H482L376 125ZM425 103H500L448 105ZM475 116H614L517 119ZM576 112H715L625 114ZM631 102H865L760 105ZM655 122H814L800 125ZM766 115H887L870 117Z"/>
  <path d="M833 93L900 89V128H781Z" fill="#ffce96"/>
  <path d="M844 92L900 90V112L784 128ZM811 115L890 98L814 108" fill="#fa8965"/>
  <g fill="#073c4c">
    <use href="#palm" transform="translate(808 18) scale(-1 1) rotate(-8)"/>
    <use href="#palm" transform="translate(18 15) scale(1.24)"/>
    <use href="#palm" transform="translate(55 40) scale(-.72 .72)"/>
    <path d="M0 80Q18 81 35 106Q26 81 20 73Q43 88 45 106L64 89L54 108Q70 94 99 99L64 115Q106 110 176 128H0ZM782 128Q823 118 839 120L823 106L847 116Q833 102 831 87Q851 99 862 109Q856 93 866 73L871 103Q881 74 900 71V128Z"/>
  </g>
  <use href="#gleam" x="470" y="112"/>
  <use href="#gleam" x="684" y="109"/>
  <use href="#gleam" x="392" y="19"/>
  <use href="#gleam" x="683" y="36"/>
</svg>`

export const resortMasthead = html`<div class="masthead">
  ${panorama}
  <div class="brand">
    <h2 aria-label=${appTitles.resort}>${signature}</h2>
    <strong>Swimming pools</strong>
  </div>
</div>`

const badges = [
  'M3 12V5H21V12M1 16q3-3 6 0t6 0t6 0t6 0M1 20q3-3 6 0t6 0t6 0t6 0M7 12V6m10 6V6',
  'M2 11Q11-2 22 11ZM8 11Q12 0 16 11M12 11V21M12 3V5M6 21H18',
  'M12 1 23 12 12 23 1 12ZM12 6L18 12L12 18L6 12ZM12 10V14M10 12H14',
  'M9 17H15M10 20H14M6 10A6 6 0 1 1 18 10Q18 12 15 14H9Q6 12 6 10ZM3 8H1M23 8H21M6 4L4 2M18 4L20 2',
  'M6 12Q6 8 12 1Q18 8 18 12M1 16q3-3 6 0t6 0t6 0t6 0M1 20q3-3 6 0t6 0t6 0t6 0',
]

export function poolBadge(index: number) {
  return svg`<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"
    stroke-linejoin="round" stroke-linecap="round" fill="none"><path d=${badges[index]}/></svg>`
}

// Section through the pool, with the actual rise, light spacing and stair
// run. Keep the labels in HTML so precise values remain readable at 245 px.
export function floorProfile(s: Settings, p: ResortPlan) {
  const scale = Math.min(24 / s.depth, 31 / (s.depth + p.edge))
  const water = 34 - s.depth * scale
  const floor = 34 - p.rise * scale
  const stations = Math.round(s.resortLamps)
  const room = 1 - 2 * p.radius / p.length
  const stairs = Math.round(s.resortSteps)
  const tread = p.stepRun * 152 / p.length / Math.max(1, stairs)
  const rise = Math.min(0.235, (p.edge + s.depth - p.rise) / (stairs + 1)) * scale
  const edge = water - p.edge * scale
  return svg`<svg aria-hidden="true" class="profile" viewBox="0 0 168 39" fill="none">
    <path fill="var(--profile)" d=${`M8 ${water}H160V${floor}L8 34Z`}/>
    <path d=${`M12 ${water + 1.9}H39m8 0H65m7 0H76`} stroke="#fffefa" stroke-width="1.5"/>
    <path d=${`M8 ${water}H160`} stroke="#0d797f" stroke-width="1.25"/>
    ${Array.from({ length: stations }, (_, i) => {
      const at = p.radius / p.length + (i + 0.5) * room / stations
      return svg`<circle cx=${8 + at * 152} cy=${water + scale * Math.min(0.42, 0.51 * (s.depth - p.rise * at))}
        r="1.6" stroke="#235960" stroke-width=".7" fill="var(--lamp)" fill-opacity="var(--lit)"/>`
    })}
    ${stairs ? svg`<path d=${`M160 ${edge}${`v${rise}h${-tread}`.repeat(stairs)}V${floor + (34 - floor) * p.stepRun / p.length}L160 ${floor}Z`}
      fill="#fff6dc" stroke="#205355" stroke-width="1.15"/>` : ''}
    <path d=${`M1 ${edge}H8V34L160 ${floor}V${edge}H167`} stroke="#084b51" stroke-width="2.5"/>
    <path d=${`M1 ${edge - 1.5}H10M158 ${edge - 1.5}H167`} stroke="var(--stripe)" stroke-width="2.5"/>
  </svg>`
}
