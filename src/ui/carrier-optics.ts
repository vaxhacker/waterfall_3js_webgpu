import { html, svg } from 'lit'

// A sevenfold repeat keeps a full turn of the beat seamless. The leaves
// are drawn once. Each tone moves one group of references to those leaves.
export const sector = 360 / 7
const repeat = (id: string, n: number) => Array.from({ length: n }, (_, i) =>
  svg`<use href=${`#${id}`} transform=${`rotate(${i * 360 / n})`}/>`)

const contours = Array.from({ length: 8 }, (_, i) => {
  const r = 96 - i * 4
  const w = 36 - i * 3
  return `M0 -10C-${w} -34 -${w + 4} -${r - 19} 0 -${r}C-${12 - i} -${r - 28} ${w} -44 0 -10Z`
}).join('')

const lace = Array.from({ length: 7 }, (_, i) => {
  const w = 5 + i * 2.7
  return `M0 -15Q${w} -37 0 -${92 - i * 5}Q-${w} -37 0 -15Z`
}).join('')

const crown = Array.from({ length: 6 }, (_, i) =>
  `M0 -${103 - i * 2}Q${12 + i} -92 0 -${63 - i * 4}Q-${12 + i} -92 0 -${103 - i * 2}Z`).join('')

const petal = (id: string, colors: string[]) => svg`
  <linearGradient id=${id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-96" y2="-12">
    ${colors.map((color, i) => svg`<stop offset=${i / (colors.length - 1)} stop-color=${color}/>`)}
  </linearGradient>`

export const optics = svg`
  <defs>
    ${petal('prism', ['#e3fff2','#4effd7','#3599fc','#8d62ff','#ff8aef','#b3f8ff'])}
    ${petal('flame', ['#fff6ae','#ff995b','#ff357e','#e96bff','#ff9850','#fffad4'])}
    <radialGradient id="aperture">
      <stop stop-color="#220842"/>
      <stop offset=".38" stop-color="#442776"/>
      <stop offset=".61" stop-color="#251148"/>
      <stop offset=".84" stop-color="#152045"/>
      <stop offset=".96" stop-color="#110c24"/>
      <stop offset="1" stop-color="#060812"/>
    </radialGradient>
    <radialGradient id="rim" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="103">
      <stop offset=".55" stop-color="#5810bb"/>
      <stop offset=".79" stop-color="#db6bfc"/>
      <stop offset=".92" stop-color="#608dff"/>
      <stop offset="1" stop-color="#ffe0bc"/>
    </radialGradient>
    <radialGradient id="heart">
      <stop stop-color="#fffbe6"/>
      <stop offset=".13" stop-color="#ffd7aa"/>
      <stop offset=".37" stop-color="#ff8469" stop-opacity=".76"/>
      <stop offset=".68" stop-color="#ff33bb" stop-opacity=".28"/>
      <stop offset="1" stop-color="#df36ff" stop-opacity="0"/>
    </radialGradient>
    <g id="leaf">
      <path d="M0-10C-36-34-40-77 0-96C-12-68 36-44 0-10Z"
        fill="currentColor" fill-opacity=".11" stroke-width="1.2"/>
      <path d=${contours} stroke-width=".72"/>
      <path d="M-9 -69C-19 -67 -20 -49 -10 -46C-2 -44 1 -57 -5 -59C-12 -62 -16 -50 -9 -51" stroke-width="1"/>
      <path d="M-9-86Q-28-69-24-48M-14-77Q-24-68-24-54" stroke-dasharray="1.2 2.8"/>
      <path d="M0-95L2-92 0-89 -2-92Z" fill="currentColor"/>
    </g>
    <path id="lace" d=${lace} stroke-width=".95"/>
    <g id="flower">${repeat('leaf', 7)}</g>
    <g id="overtone">${repeat('lace', 7)}</g>
    <g id="plume">
      <path d=${crown} stroke-width=".55"/>
      <path d="M0 -100L3 -94 0 -86 -3 -94ZM-4 -91Q-8 -80 0 -73Q8 -80 4 -91"/>
      <circle cy="-93" r="1" fill="#f1eccf"/>
    </g>
    <g id="crown">${repeat('plume', 28)}</g>
    <g id="filament">
      <path d="M0 -2Q-14 -13 0 -23Q14 -13 0 -2ZM0 -5Q-8 -15 0 -19Q6 -13 0 -5Z"/>
      <circle cy="-16" r="1" fill="#fff8ba"/>
    </g>
    <g id="corona" stroke="#ffdd96" stroke-width=".78">${repeat('filament', 7)}</g>
    <path id="rays" d="M0 -104v3M-5.3 -101l.4 2M5.3-101l-.4 2"/>
  </defs>
  <circle r="105" fill="url(#aperture)" stroke="#936de4" stroke-width=".6"/>
  <use href="#crown" stroke="url(#rim)" opacity=".75"/>
  <g stroke="#fad4ac" stroke-width=".65" opacity=".8">
    <circle r="101" stroke-dasharray="1 4"/>
    <circle r="86" stroke-width=".35"/>
    ${repeat('rays', 56)}
    <path d="M0 -114l3 5-3 4-3-4ZM0 114l3-5-3-4-3 4Z" fill="#ffe0bf"/>
  </g>`

// A stationary inlay on the side plates, below the controls.
const strands = Array.from({ length: 19 }, (_, i) =>
  `M0 ${72 + i * 4}C52 ${78 - i * 4} 127 ${164 + i * 2} 203 ${153 - i}S274 ${77 - i * 4} 340 ${60 + i * 6}`).join('')

export const inlay = html`<svg class="inlay" viewBox="0 0 340 320" preserveAspectRatio="none" aria-hidden="true">
  <path d=${strands}/>
  <path d=${strands} transform="translate(0 320) scale(1 -1)"/>
</svg>`

export const emblem = html`<svg viewBox="-26 -26 52 52" aria-hidden="true">
  <defs>
    <linearGradient id="opal" x2="1" y2="1">
      <stop stop-color="var(--ice)"/><stop offset=".5" stop-color="#f8adff"/>
      <stop offset="1" stop-color="var(--gold)"/>
    </linearGradient>
    <path id="bud" d="M0-2Q-9-13 0-23Q9-13 0-2ZM0-3Q-4-12 0-18Q4-12 0-3Z"/>
  </defs>
  <g stroke="url(#opal)">
    <circle r="24" stroke-dasharray="1 3"/>
    ${repeat('bud', 7)}
    <g transform="scale(.75) rotate(25.714)">${repeat('bud', 7)}</g>
    <circle r="5" fill="#33194e"/>
    <circle r="2" fill="currentColor"/>
  </g>
</svg>`
