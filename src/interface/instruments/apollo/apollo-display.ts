import { html, svg } from 'lit'
import envelopes from '../../../simulation/instruments/apollo/apollo-envelopes.json'
import { apolloTapes } from '../../../simulation/instruments/apollo/apollo-design'

export const two = (n: number) => String(n).padStart(2, '0')
export const clock = (seconds: number) => two(Math.floor(seconds / 60)) + ':' + two(Math.floor(seconds % 60))

// The overview comes from the level measurements of each delivered file.
// Keep it visible before the first download and through a signal loss.
export const traces = apolloTapes.map(reel => {
  const data = envelopes[reel.file as keyof typeof envelopes]
  return [...data].map((sample,i) => {
    const level = 1 + Math.round(35 * (Math.max(0, parseInt(sample, 36) - 6) / 29) ** 1.35)
    return 'M' + (i * 2 + 1) + ' ' + (38 - level) + 'v' + (level * 2)
  }).join('')
})

const segments = [
  'M2 1h13l-2 2H4Z', 'M16 2v12l-2-1V4Z', 'M16 16v12l-2-2V17Z',
  'M2 29h13l-2-2H4Z', 'M1 16v12l2-2V17Z', 'M1 2v12l2-1V4Z', 'M2 15l2-1h9l2 1-2 1H4Z',
]
const digits = [63,6,91,79,102,109,125,7,127,111]
export const readout = html`<svg class="digits" viewBox="0 0 90 30" aria-hidden="true">
  ${[0,21,51,72].map(x => svg`<g transform=${'translate(' + x + ' 0)'}>
    ${segments.map(path => svg`<path d=${path}/>`)}
  </g>`)}
  <path d="M43 8h3v3h-3zM43 19h3v3h-3z" fill="currentColor"/>
</svg>`
export function setClock(groups: SVGGElement[], seconds: number) {
  const text = clock(seconds).replace(':', '')
  groups.forEach((group,i) => {
    if (group.dataset.digit === text[i]) return
    group.dataset.digit = text[i]!
    const mask = digits[Number(text[i])]!
    for (let j = 0; j < 7; ++j) group.children[j]!.classList.toggle('lit', !!(mask & (1 << j)))
  })
}
