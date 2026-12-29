import { html, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { brin, type Brin, type BrinPart, brinParts } from '@waterfallsim/studio/scene/brin-design'
import { phrases } from '@waterfallsim/studio/scene/brin-score'
import { draw } from '@waterfallsim/studio/scene/note'

// Height follows the current mix. Longer phrases stretch the relief horizontally.
// Each voice stays in its own band, even at opposing extremes.
const width = 660
export const height = 218
const center = { Glass: 72, Felt: 124, Bows: 176 }
export function ridge(s: Brin, part: BrinPart, x: number) {
  const span = s[`audioBrin${part}Cycle`]
  const mix = s[`audioBrin${part}`] / 100
  const attack = s[`audioBrin${part}Attack`] / brin.controls[`audioBrin${part}Attack`][2]
  const t = (x - 0.5) * Math.PI * (1.46 - Math.sqrt(span / 180)) + 1.56
  const wave =
    part === 'Glass' ? -Math.cos(2.3 * t) : part === 'Felt' ? Math.sin(2.1 * t) : -Math.sin(1.6 * t + 1.9)
  const detail = Math.sin(5.4 * t + (part === 'Glass' ? 2.2 : 1)) * (1 - attack)
  return center[part] + 27 * (0.5 - mix) + 7.1 * wave + 3.6 * detail
}

export function mark(s: Brin, part: BrinPart, x: number) {
  return { left: x * 100 + '%', top: (ridge(s, part, x) * 100) / height + '%' }
}

export function nearest(s: Brin, x: number, y: number) {
  const distance = (part: BrinPart) => Math.abs(ridge(s, part, x) - y * height)
  return brinParts.reduce((best, part) => (distance(part) < distance(best) ? part : best))
}

function layer(s: Brin, part: BrinPart) {
  const path = Array.from(
    { length: 111 },
    (_, i) => (i ? 'L' : 'M') + i * 6 + ' ' + ridge(s, part, i / 110).toFixed(2),
  ).join('')
  const fill = path + 'V218H0Z'
  return svg`<g class=${'voice-' + part}>
    <path d=${fill} fill=${'url(#' + part + ')'}/>
    <path id=${'crest-' + part} d=${path} stroke="currentColor" stroke-width="1.25" fill="none" vector-effect="non-scaling-stroke"/>
    ${[3, 6, 10, 15, 21, 28, 36].map(
      (dy, i) => svg`<use href=${'#crest-' + part}
      y=${dy} opacity=${0.38 - i * 0.05}/>`,
    )}
  </g>`
}

function landscape(s: Brin, part: BrinPart) {
  return guard([s[`audioBrin${part}`], s[`audioBrin${part}Cycle`], s[`audioBrin${part}Attack`]], () =>
    layer(s, part),
  )
}
const stars = Array.from(
  { length: 50 },
  (_, i) => svg`
  <circle cx=${draw(i, 2, 16) * width} cy=${draw(i, 7, 51) * 75}
    r=${draw(i, 5, 11) * 0.94 + 0.3} opacity=${0.33 + 0.57 * draw(i, 9, 71)}/>`,
)

// The transport updates lights independently of the editable contour geometry.
export const cover = (s: Brin) => html`<div class="print" aria-hidden="true"
  style=${`--glow:${0.55 + s.audioBrinLight * 0.009};--spread:${0.75 + s.audioBrinWidth * 0.004};--halo:${s.audioBrinTail * 0.66}px;--disc:${0.7 + s.audioBrin * 0.004}`}>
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
    ${landscape(s, 'Glass')}${landscape(s, 'Felt')}${landscape(s, 'Bows')}
  </svg>
  ${brinParts.map(
    (part) => html`<div class=${'voice-' + part}>
    <span class="trace-name" style=${'top:' + 100 * center[part] / height + '%'}>${part}</span>
    ${phrases[part].melody.map((_, i, steps) => {
      const { left, top } = mark(s, part, (i + 0.5) / steps.length)
      return html`<i class="beat" style=${'top:' + top + ';left:' + left}></i>`
    })}
    <i class="playhead" hidden></i>
  </div>`,
  )}
</div>`
