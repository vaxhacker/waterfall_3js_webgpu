import { html } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { maxTrail } from '@waterfallsim/studio/scene/meter-tap'
import { maxHistory, seconds, silence } from '@waterfallsim/studio/scene/spectra'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import type { SpectraView } from '@waterfallsim/studio/ui/spectra-plot'

// These belong to the glass, independent of scene settings and mixer gain.
const dials = {
  range: ['Range', ' dB', 36, 120, 6, -silence, 'Widen the scale to reveal quieter sounds.'],
  history: ['History', ' s', 1, maxHistory, 1, seconds, 'Show more or less of the recent sound.'],
  sweep: ['Sweep', ' ms', 4, 120, 4, 40, 'Set how much time each wave covers.'],
  zoom: ['Zoom', '×', .5, 4, .1, 1, 'Magnify the trace around its centre.'],
  trail: ['Trail', ' s', 0, maxTrail, .05, .35, 'Leave a fading trace of the stereo image.'],
  levels: ['Range', ' dB', 24, 96, 6, 60, 'Widen the scale to reveal quieter sounds.'],
  peaks: ['Peak hold', ' s', 0, 5, .1, 1.5, 'Set how long the live marks remember a peak.'],
  duration: ['History', ' s', 2, 120, 1, 12, 'Set how many seconds of loudness to show.'],
  light: ['Light', '%', 65, 150, 1, 100, 'Adjust screen brightness.'],
} as const
type Dial = keyof typeof dials
export type Display = Record<Dial, number>
function controls(view: SpectraView): Dial[] {
  switch (view) {
    case 'Waveform':
    case 'Mid / Side': return ['zoom', 'sweep', 'light']
    case 'Stereo field': return ['zoom', 'trail', 'light']
    case 'Levels': return ['levels', 'peaks', 'light']
    case 'Loudness': return ['levels', 'duration', 'light']
    case 'Sunburst':
    case 'Spectrum':
    case 'Stereo bands': return ['range', 'light']
    default: return ['range', 'history', 'light']
  }
}

export class SpectraDisplay {
  readonly values = Object.fromEntries(Object.entries(dials).map(([id, spec]) => [id, spec[5]])) as Display
  private readonly drag = new RotaryDrag()

  end() { this.drag.end() }

  /** Values from elsewhere land on the nearest step of each dial. */
  recall(display: Partial<Display>) {
    for (const [id, value] of Object.entries(display) as [Dial, number][]) {
      const [, , min, max, step] = dials[id]
      const snapped = min + Math.round((Math.min(max, Math.max(min, value)) - min) / step) * step
      this.values[id] = Number(Math.min(max, snapped).toFixed(3))
    }
  }

  render(view: SpectraView, repaint: () => void) {
    return html`<div class="dials" role="group" aria-label="Display">
      ${repeat(controls(view), id => id, id => {
        const [name, unit, min, max, step, initial, help] = dials[id]
        const value = this.values[id]
        const tip = help + ' Drag or use arrow keys. Double-click to reset.'
        const set = (next: number) => {
          this.values[id] = next
          repaint()
        }
        return html`<div class="dial" data-tip=${tip}>
          <div class="rotor" style=${'--turn:' + (value - min) / (max - min) * 270 + 'deg'}>
            <i class="wheel"></i>
            <input type="range" aria-label=${name} aria-description=${tip} aria-valuetext=${value + unit}
              min=${min} max=${max} step=${step} .value=${String(value)}
              @pointerdown=${(e: PointerEvent) => this.drag.start(e, value)}
              @pointermove=${(e: PointerEvent) => this.drag.move(e)}
              @lostpointercapture=${(e: PointerEvent) => this.drag.end(e)}
              @wheel=${(e: WheelEvent) => this.drag.wheel(e)}
              @dblclick=${() => set(initial)}
              @keydown=${inputDispatcher.focused((e: KeyboardEvent) => e.stopPropagation())}
              @input=${(e: Event) => set((e.currentTarget as HTMLInputElement).valueAsNumber)}>
          </div>
          <span>${name}</span><b class="dial-value">${value}${unit}</b>
        </div>`
      })}
    </div>`
  }
}
