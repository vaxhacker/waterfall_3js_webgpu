import { LitElement, html, nothing } from 'lit'
import { maxAccentWindow } from '@waterfallsim/studio/scene/tours'
import type { SlideOptions } from '@waterfallsim/studio/scene/slides'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { emit } from '@waterfallsim/studio/ui/events'
import { rangeField } from '@waterfallsim/sdk/controls'
import styles from './styles/cue-rhythm.css'

/** Each cue uses the same bounded listening window. */
export class CueRhythm extends LitElement {
  static override properties = { options: { attribute: false } }
  static override styles = [foundation, styles]
  declare options: SlideOptions
  private setWindow = (value: number) => emit(this, 'edit-window', value)
  protected override render() {
    const { hold, accentWindow = 0 } = this.options
    const enabled = accentWindow > 0
    const tip = hold
      ? 'Start the transition on a new sidechain attack near the end of the scene. With no attack it starts on time.'
      : 'Set a hold above zero to listen for a sidechain attack.'
    return html`<label class="arm" data-tip=${tip}>
      <input type="checkbox" aria-description=${tip} .checked=${enabled}
        ?disabled=${!hold && !enabled} @change=${() => this.setWindow(enabled ? 0 : 0.7)} />
      Hold the drop
    </label>
    ${
      enabled
        ? html`
      ${rangeField({ label: 'Listen', name: 'Attack window', value: accentWindow, min: 0.05, max: maxAccentWindow, step: 0.05, unit: 's', tip: 'Use the first attack in the last part of the hold. The window never starts before the scene does.', change: this.setWindow })}
      <p>${hold ? `On the first new beat in the last ${Number(Math.min(hold, accentWindow).toFixed(2))} s. Without a beat, leave on time.` : 'Continuous transitions skip the beat check.'}</p>
    `
        : nothing
    }`
  }
}
customElements.define('cue-rhythm', CueRhythm)
