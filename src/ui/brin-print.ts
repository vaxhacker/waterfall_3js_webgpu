import { html, svg } from 'lit'
import { type BrinPart, brinParts } from '../sim/brin-design'
import { phrases } from '../sim/brin-score'
import { draw } from '../sim/note'

// Three cuts in the same sheet. Playheads use the very same curves as
// the printed ridge lines, even when the cover changes aspect ratio.
const width = 660
const height = 218
function ridge(part: BrinPart, x: number) {
  const t = x * Math.PI
  if (part === 'Glass') return 84 - 13 * Math.cos(2.3 * t) - 8 * Math.sin(5.4 * t)
  if (part === 'Felt') return 128 + 17 * Math.sin(2.1 * t) - 6 * Math.cos(4.8 * t)
  return 173 - 16 * Math.sin(1.6 * t + 1.9) + 8 * Math.cos(3.2 * t)
}

export function mark(part: BrinPart, x: number) {
  return { left: x * 100 + '%', top: ridge(part, x) * 100 / height + '%' }
}

function layer(part: BrinPart) {
  const path = Array.from({ length: 133 }, (_, i) =>
    (i ? 'L' : 'M') + i * 5 + ' ' + ridge(part, i / 132).toFixed(2)).join('')
  const fill = path + 'V218H0Z'
  return svg`<g class=${part}>
    <path d=${fill} fill=${'url(#' + part + ')'}/>
    <g fill="none" stroke="currentColor" stroke-width=".85" vector-effect="non-scaling-stroke">
      <path d=${path}/>
      ${[2, 5, 9, 14, 20, 27, 35].map((dy, i) => svg`<path d=${path}
        transform=${'translate(0 ' + dy + ')'} opacity=${0.38 - i * 0.05}/>`)}
    </g>
  </g>`
}

const stars = Array.from({ length: 50 }, (_, i) => svg`
  <circle cx=${draw(i, 2, 16) * width} cy=${draw(i, 7, 51) * 75}
    r=${draw(i, 5, 11) * 0.94 + 0.3} opacity=${0.33 + 0.57 * draw(i, 9, 71)}/>`)

// Static vector artwork. Updating the lights never regenerates the cover.
export const cover = html`<div class="print" aria-hidden="true">
  <div class="sun"></div>
  <svg viewBox="0 0 660 218" preserveAspectRatio="none">
    <defs>
      <linearGradient id="Glass" x2="0" y2="1">
        <stop stop-color="#8065a0"/><stop offset=".58" stop-color="#373d78"/>
      </linearGradient>
      <linearGradient id="Felt" x2="0" y2="1">
        <stop stop-color="#267889"/><stop offset=".9" stop-color="#103752"/>
      </linearGradient>
      <linearGradient id="Bows" x2="0" y2="1">
        <stop stop-color="#324054"/><stop offset="1" stop-color="#10162d"/>
      </linearGradient>
    </defs>
    <g fill="#fff9d7">${stars}
      <path d="M103 24l1.1 6L110 31l-5.9 1.2L103 38l-1.2-5.8L96 31l5.8-1Z"/>
      <path d="M503 11l1 5 5 1-5 1-1 5-1-5-5-1 5-1Z"/>
    </g>
    <path d="M0 83L84 53l32 13 84-29 39 23 55-11 68 29 74-22 63 12 80-34 81 33v85H0Z" fill="#e39599" opacity=".79"/>
    <path d="M0 54l79 17 105-8 33 12 107-10 81 26 101-21 96-15 58-27v138H0Z" fill="#b57491"/>
    <path d="M0 40l69 26 92 6 75 33 178-22 53-20 54 3 81-27 58 31v112H0Z" fill="#6c5582"/>
    ${layer('Glass')}${layer('Felt')}${layer('Bows')}
  </svg>
  ${brinParts.map(part => html`<div class=${part}>
    ${phrases[part].melody.map((_, i, steps) => {
      const { left, top } = mark(part, (i + 0.5) / steps.length)
      return html`<i class="beat" style=${'top:' + top + ';left:' + left}></i>`
    })}
    <i class="playhead" hidden></i>
  </div>`)}
</div>`
