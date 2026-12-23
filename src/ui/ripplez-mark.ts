import { svg } from 'lit'

const letters = [
  'M20 76 25 20Q60 8 59 32 57 48 27 49L62 79',
  'M81 44 77 77M83 23l1 0',
  'M101 88 107 20Q145 9 142 36 138 56 105 55',
  'M157 80 163 17Q201 8 198 34 194 54 161 52',
  'M220 13 213 75 247 72',
  'M291 15 262 19 257 75 290 72M260 47 283 44',
  'M304 21 349 14 302 76 364 70',
].join('')
const drips = 'M107 88v13M216 76v17M330 74v11'

/** The RiPPLEZ name, drawn as one spray-painted line with its overspray. */
export const ripplezMark = svg`<svg class="mark" viewBox="0 0 384 108" role="img" aria-label="RiPPLEZ" fill="none"
    stroke-linecap="round" stroke-linejoin="round">
  <defs>
    <linearGradient id="paint" x1="0" y1="10" x2="0" y2="84" gradientUnits="userSpaceOnUse">
      <stop stop-color="#e8fff9"/><stop offset=".34" stop-color="#35f0dd"/><stop offset=".62" stop-color="#5a7bff"/><stop offset="1" stop-color="#ff3c9d"/>
    </linearGradient>
    <filter id="mist" x="-15%" y="-40%" width="130%" height="180%">
      <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="soft"/>
      <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/>
      <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -9 0 0 0 5.2" result="specks"/>
      <feComposite in="soft" in2="specks" operator="in"/>
    </filter>
  </defs>
  <path d=${letters} stroke="#ff3c9d" stroke-width="26" opacity=".45" filter="url(#mist)"/>
  <path d=${letters} stroke="#08090b" stroke-width="22"/>
  <path d=${drips} stroke="#ff3c9d" stroke-width="3"/>
  <path d=${letters} stroke="url(#paint)" stroke-width="13"/>
  <path d=${letters} stroke="#fff" stroke-width="2" opacity=".8" transform="translate(-2.5 -3)"/>
</svg>`
