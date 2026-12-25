import { html, nothing, svg } from 'lit'
import { acidGate } from '../../../simulation/instruments/synth/acid-patterns'
import type { Sequence } from '../../../simulation/sound/sequencer'

/** Both lanes share the audio clock's 32 subdivisions. Separating the
 * pitch ranges prevents a high bass slide from hiding a quiet chord. */
export function phraseGraphic(phrase: Sequence, length: number, keys: number, triggered: boolean) {
  const { upper, bass, acid } = phrase
  const x = (step: number) => 20 * step
  const y = (pitch: number) => 99 - (pitch + 12) * 1.45
  const gate = (steps: number) => acid ? acidGate(steps, length) : steps * length
  const span = (at: number, steps: number) => Math.max(5, x(Math.min(32 - at, steps)) - 2)
  const label = [
    phrase.name, 'Two bars', `${bass.length} bass notes`,
    triggered ? 'Upper keys paused' : keys ? `${upper.length} key attacks` : 'Upper keys at zero',
    acid && !triggered ? `${acid.slides.size} slides` : '',
    acid ? `${bass.filter(hit => hit[3] === 1).length} accents` : '',
  ].filter(Boolean).join(' · ')

  return html`<svg class="roll" viewBox="0 0 640 118" preserveAspectRatio="none" role="img" aria-label=${label}>
    <defs>
      <pattern id="ticks" width="80" height="118" patternUnits="userSpaceOnUse">
        <path d="M0 0V118" stroke="#8aa5d059" stroke-width="2"></path>
        <path d="M20 0V104M40 0V104M60 0V104" stroke="#8aa5d022"></path>
        <path d="M0 14H80M0 34H80M0 74H80M0 94H80" stroke="#a4aacf1f"></path>
        <path d="M0 51H80" stroke="#8aa5d04a"></path>
      </pattern>
    </defs>
    <rect width="640" height="118" fill="url(#ticks)"></rect>
    <path d="M320 0V106" stroke="#dcf3ff73" stroke-width="2"></path>
    <g class="high" opacity=${triggered || !keys ? 0.18 : 0.45 + keys * 0.0055}>
      ${upper.map(([at, pitch, steps, accent, ...stack]) => [pitch, ...stack].map(key => svg`
        <rect x=${x(at) + 1} y=${43 - (key - 12) * 1.67} width=${span(at, steps * length)}
          height="6" rx="1" opacity=${0.52 + 0.48 * accent}></rect>`))}
    </g>
    <g class="low">
      ${bass.map(([at, pitch, steps, strength], i) => {
        const target = !triggered && acid?.slides.has(at) ? bass[i + 1] : undefined
        const width = span(at, target ? 1 : gate(steps))
        const start = x(at) + 1
        return svg`
          ${target ? svg`<path class="slide" d=${`M${start + 8} ${y(pitch)} L${start + 24} ${y(target[1])}`}></path>` : nothing}
          <rect x=${start} y=${y(pitch) - 4} width=${width} height="8" rx="1" opacity=${0.45 + 0.55 * strength}></rect>
          ${acid && strength === 1 ? svg`<path class="accent" d=${`M${start + 6} ${y(pitch) - 6} l-5 -6 h10 Z`}></path>` : nothing}
        `
      })}
    </g>
  </svg>`
}


// Passive lenses share the plot's two-bar timing. Only the cursor and its
// red indicator move as the sound clock advances.
export function stepLights(phrase: Sequence) {
  const notes = new Set(phrase.bass.map(([step]) => step))
  return html`<div class="lamps" aria-hidden="true">
    ${Array.from({ length: 32 }, (_, i) => html`<span ?data-note=${notes.has(i)}></span>`)}
  </div>`
}
