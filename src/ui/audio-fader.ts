import { LitElement, html } from 'lit'
import { emit } from './fields'
import { mixKey, mixerControls, type Strip } from '../sim/mixer'
import { foundation } from './foundation'
import style from './styles/audio-fader.css'

export const faderModes = { Dry: 'Levels', Pan: 'Pan', Room: 'Reverb sends' } as const
export type FaderMode = keyof typeof faderModes
function format(value: number, mode: FaderMode) {
  if (mode === 'Pan') {
    const distance = Math.round(Math.abs(value))
    return distance ? (value < 0 ? 'L ' : 'R ') + distance : 'C'
  }
  return value <= -60 ? '−∞' : (value > 0 ? '+' : '') + value.toFixed(1)
}

/** Compact view of an existing strip parameter. All changes take the same
 * input path as inspector sliders, including handover to modulation. */
export class AudioFader extends LitElement {
  static override styles = [...foundation, style]
  static override properties = { strip: { attribute: false }, mode: {}, value: { type: Number } }
  declare strip: Strip
  declare mode: FaderMode
  declare value: number

  protected override render() {
    const mode = this.mode
    const key = mixKey(this.strip.id, mode)
    const [label, min, max, step, unit] = mixerControls[key]
    const text = format(this.value, mode)
    const tip =
      mode === 'Pan'
        ? 'Pan this channel. Double-click to center.'
        : 'Drag for gain. Double-click for unity. Home turns this path off.'
    const tune = (value: number) => emit(this, 'tune', { [key]: value })
    return html`
      <div class="track" style=${'--zero:' + (100 * max) / (max - min) + '%'}>
        <input
          type="range"
          min=${min} max=${max} step=${step}
          .value=${String(this.value)}
          aria-label=${label} aria-orientation="vertical"
          aria-valuetext=${mode === 'Pan' ? (this.value === 0 ? 'Center' : Math.round(Math.abs(this.value)) + '% ' + (this.value < 0 ? 'left' : 'right')) : this.value <= -60 ? 'Off' : text + ' ' + unit}
          title=${tip}
          @input=${(e: Event) => tune((e.currentTarget as HTMLInputElement).valueAsNumber)}
          @dblclick=${() => tune(0)}
        />
      </div>
      <span aria-hidden="true">${text}</span>`
  }
}
customElements.define('audio-fader', AudioFader)
