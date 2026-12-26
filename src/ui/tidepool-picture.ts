import { svg } from 'lit'
import type { Settings } from '../sim/settings'
import type { starter } from './tidepool-looks'

type Pool = typeof starter.patch & Pick<Settings, 'hardFloor' | 'clearWater'>

const row = (count: number, draw: (i: number) => unknown) => Array.from({ length: Math.round(count) }, (_, i) => draw(i))

// Screen-printed cutaway. Keep the scenery fixed as a slider moves.
const coast = svg`
  <defs>
    <linearGradient id="sea" x2="0" y2="1">
      <stop stop-color="#38ceb5"/><stop offset=".32" stop-color="#128f94"/>
      <stop offset=".8" stop-color="#0b495f"/><stop offset="1" stop-color="#082934"/>
    </linearGradient>
    <linearGradient id="beam" x2=".25" y2="1">
      <stop stop-color="#c7ffde" stop-opacity=".42"/><stop offset="1" stop-color="#a3fff5" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="mantle" x2="0" y2="1">
      <stop stop-color="#fffceb"/><stop offset="1" stop-color="currentColor" stop-opacity=".55"/>
    </linearGradient>
    <g id="grass">
      <path d="M0 0Q-12-24-8-74Q3-55 0 0M0 0C3-44 39-48 30-102Q51-60 15-27L0 0M0 0Q6-47-21-52Q-5-35 0 0M0 0Q-14-53 12-66Q3-46 0 0M0 0Q23-45 45-36Q23-25 0 0"/>
    </g>
    <g id="fish">
      <path d="M15 0L31-11Q27 0 31 10ZM-8-6L7-16L12-4M-8 5L5 14L10 5" fill="#ffae64"/>
      <path d="M-23 1Q-6-22 19 0Q-6 20-23 1" fill="currentColor"/>
      <path d="M-23 1Q-3 5 19 0Q-5 19-23 1" fill="#fff2c4" opacity=".74"/>
      <path d="M-7-9Q-12 0-6 9L-2 10Q-6 0-2-10M3-9Q0 1 5 8L9 6Q5 0 8-7" fill="#064559"/>
      <circle cx="-15" cy="-1" r="3.1" fill="#fffbd2"/><circle cx="-16" cy="-1" r="1.9" fill="#072f40"/>
    </g>
    <g id="ray">
      <path d="M9 0Q55 7 77-16" fill="none" stroke="#9af8e7" stroke-width="1.7"/>
      <path d="M-38-5Q-22-19-6-21Q15-25 30-45Q27-28 15-13L29 0L11 6Q-14 42-32 38Q-12 15-38 5L-44 8L-40 1L-45-6Z" fill="#092e50" stroke="currentColor" stroke-width="2"/>
      <path d="M-37 5Q-9 12-18 28L4 4L-12 10M-31-8Q-10-15 0-6L20-30Q9-22-31-8" fill="currentColor" opacity=".6"/>
      <path d="M-30-6Q-6 6 14 0M-20-9L2-12" fill="none" stroke="#d3ffec" stroke-linecap="round" stroke-width="2" stroke-dasharray=".5 5"/>
    </g>
    <g id="jelly">
      <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        ${row(6, i => svg`<path d="M${i*6-15} -2q-6 8 1 17t-1 ${12+i%3*7}t1 12" opacity=${.5+i*.09}/>`)}
      </g>
      <path d="M-21 1C-21-30 20-28 21 1Q16 7 10 2Q4 8 0 3Q-6 8-12 2Q-17 7-21 1" fill="url(#mantle)" stroke="#dbfff4"/>
      <path d="M-13-7Q-10-14-3-14" stroke="white" fill="none" stroke-linecap="round" stroke-width="2"/>
    </g>
  </defs>
  <rect width="820" height="94" fill="#ffe5ab"/>
  <circle cx="487" cy="57" r="46" fill="#fffbd7"/>
  <path fill="#ffbd88" d="M0 33L122 22L235 53L330 36L538 75L641 24L720 40L820 9V104H0Z"/>
  <path fill="#699f8e" d="M0 4L68 13L157 50L242 48L375 88L535 72L609 48L660 56L763 5L820 0V105H0Z"/>
  <path fill="#21696b" d="M0 8Q131 72 220 61L356 89H0M820 14Q740 58 675 60L573 90H820"/>
  <path fill="#ffefbd" d="M0 75H820V111H0Z"/>
  <path fill="url(#sea)" d="M0 85Q130 78 240 85T460 85T650 85T820 85V320H0Z"/>
  <path fill="url(#beam)" d="M120 84H201L93 256H-34ZM229 84H271L166 240H88ZM361 87H545L415 301H152ZM566 85H600L508 257H440ZM728 86H804L700 210H598Z"/>
  <path d="M0 86Q130 79 240 86T460 86T650 86T820 86M55 94h90m34-17h112m232 2h46m60 13h119M300 101h79" fill="none" stroke="#d8ffde" stroke-width="2.5"/>
  ${row(50, i => svg`<circle cx=${i*179%820} cy=${100+i*61%172} r=${i%5 ? 1.1 : 3.4} fill="none" stroke="#c4ffea" opacity=".49"/>`)}
  <path d="M0 160Q52 159 103 224T256 257T500 261T714 203L820 159V320H0" fill="#094256" opacity=".63"/>
  ${row(14, i => svg`<use href="#grass" fill="#0e6668" transform="translate(${i*173%820} ${275+i*37%48}) scale(${.38+i%4*.22})"/>`)}
`

function plants(s: Pool) {
  const site = (i: number) => 410 + s.pondX*17 + (((i*239+s.pondSeed)%551)-275)*Math.min(1.1,s.pondSpread)
  return svg`
    ${row(Math.ceil(s.pondScum/5), i => svg`<ellipse cx=${site(i)} cy=${85+i%5*2} rx="45" ry="4" fill="hsl(${s.algaeHue} 53% 35%)"/>`)}
    ${row(Math.ceil(s.duckweed*.75), i => svg`<ellipse cx=${site(i)} cy=${85+i%9*2} rx=${2+s.duckweedSize/5} ry="2" fill="hsl(${s.algaeHue} 75% 67%)"/>`)}
    ${row(s.lilyPads, i => svg`<g transform="translate(${site(i)} ${84+i%5*3}) scale(${s.lilyDiameter/54})">
      <path d="M0 0L32 6C-42 17-70-8-5-9Q51-9 41 2Z" fill="hsl(${s.lilyHue} 52% ${34+i%4*6}%)" stroke="#d3e88e"/>
      <circle cx="-15" cy="-2" r=${s.lilyDew*4} fill="#dffff2"/></g>`)}
    ${row(s.lilyBlooms, i => svg`<g transform="translate(${site(i+4)} 82) scale(${s.lilySize/26})">
      <path d="M0 0Q-7 47 6 87" stroke="#197576" fill="none" stroke-width="2"/>
      ${row(7, j => svg`<path d="M0 0Q-14-10 0-31Q14-10 0 0" transform="rotate(${(j-3)*27*s.lilyOpen})" fill="hsl(${s.lilyPetalHue} 96% ${98-50*s.lilyBlush}%)" stroke="#fff4cc"/>`)}
      <ellipse rx="10" ry="4" fill="#ffbf3b"/></g>`)}
    ${row(s.frogs, i => svg`<g transform="translate(${site(i)} ${(i<s.lilyPads?82:92)+i%5*3}) scale(${.44+s.frogLength/29})" fill="hsl(${s.frogHue} 66% 44%)" stroke="#184d3f" stroke-width="1.5">
      <path d="M-15 0Q-30-22-12-15Q-10-28 7-18Q33-23 16 0Z"/>
      <ellipse cy="-8" rx="15" ry="8" fill="#f8eb95"/>
      <ellipse cy="-14" rx="17" ry="8"/>
      ${[-10,10].map(x => svg`<circle cx=${x} cy="-20" r="6" fill="#ffdf72"/><circle cx=${x} cy="-20" r="3" fill="#082934"/>`)}
    </g>`)}`
}

/** An illustration of the mix, independent of the camera and the GPU. */
export function poolPicture(s: Pool) {
  const scale = Math.sqrt(s.animalSize), depth = 28*(s.swimDepth-.4)
  const x = (i: number) => 410 + (i*197%513-256)*Math.min(s.schoolSpread,1.36)
  const hue = (offset: number) => `hsl(${s.seaHue+offset} 95% ${58+s.seaGlow*10}%)`
  return svg`<svg viewBox="0 0 820 320" preserveAspectRatio="none" role="img" aria-label="Illustrated view above and below the waterline">
    ${coast}
    <g opacity=${.6+Math.min(.4,s.clearWater*.25)} style="--period:${s.swimSpeed ? 4/s.swimSpeed : 0}s">
      ${row(s.rays, i => svg`<use href="#ray" color=${hue(6)} transform="translate(${x(i+1)} ${202+depth+i*51%80-30}) scale(${scale*(i % 2 ? .9 : 1.32)})"/>`)}
      <g class="school">${row(s.fish, i => svg`<use href="#fish" color=${hue(i%3?0:202)} transform="translate(${x(i+6)} ${120+depth+i*57%126}) scale(${scale*(.43+i%5*.14)})"/>`)}</g>
      <g class="bell">${row(s.jellies, i => svg`<use href="#jelly" color=${hue(128+i%3*23)} transform="translate(${x(i+5)} ${151+depth+i*37%87}) scale(${scale*(1.05-i%4*.15)})"/>`)}</g>
    </g>
    ${s.hardFloor ? null : plants(s)}
    <path fill="#082934" d="M0 206Q30 170 82 233T269 277T452 288T692 248T820 190V320H0Z"/>
    ${[0,820].map(edge => svg`<g transform="translate(${edge} 254) scale(${edge?-1:1} 1)">
      <use href="#grass" x="40" y="-41" fill="#08454c"/><use href="#grass" x="68" fill="#1a947d"/>
      <use href="#grass" x="105" y="20" fill="#0c5659"/>
      <path d="M50 3Q43-36 30-63M43-20Q63-33 56-57M35-43Q9-46 13-76M55-42L70-51" fill="none" stroke="#ff956d" stroke-width="7" stroke-linecap="round"/>
    </g>`)}
  </svg>`
}
