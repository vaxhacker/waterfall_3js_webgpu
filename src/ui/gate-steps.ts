import { html, LitElement } from 'lit'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { keyStyles } from '@waterfallsim/studio/ui/control-styles'
import styles from './styles/gate-steps.css'

/** Each button changes one bit of the saved pattern, even during playback. */
export class GateSteps extends LitElement {
  static override properties = { field: {}, label: {}, value: { type: Number } }
  static override styles = [...keyStyles, styles]
  declare field: Parameter
  declare label: string
  declare value: number

  protected override render() {
    const mask = Math.round(this.value)
    return html`<div role="group" aria-label=${this.label} data-setting=${this.field}>
      ${Array.from({ length: 16 }, (_, i) => html`<button type="button" ?data-entry=${i === 0}
        aria-label=${'Gate step ' + (i + 1)} aria-pressed=${!!(mask & (1 << i))}
        @click=${() => emit(this, 'tune', { [this.field]: mask ^ (1 << i) })}>${i + 1}</button>`)}
    </div>`
  }
}
customElements.define('gate-steps', GateSteps)
