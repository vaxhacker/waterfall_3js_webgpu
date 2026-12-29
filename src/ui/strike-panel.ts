import { html, nothing } from 'lit'
import { strikeHigh, strikes } from '@waterfallsim/studio/scene/strike-design'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import styles from './styles/strike-panel.css'

type Gate = 'audioDidgeridooStrike' | 'audioSankyokuStrike' | 'audioSteelStrike' | 'audioPanFordStrike'
type Pitch = 'audioSteelNote' | 'audioSankyokuString'

export abstract class StrikePanel extends InstrumentPanel {
  static override styles = [...super.styles, styles]

  protected strike(key: Gate, pitch?: [Pitch, string]) {
    // Only a deliberate bias from a favorite or macro needs an editor.
    // Moving signals light the socket rail without moving the controls.
    const bias = this.own[key]
    return html`<div class="strikes">
      ${this.inputRow(key, 'Strike', bias ? `${+bias.toFixed(1)}%` : '', this.settings[key] >= strikeHigh)}
      ${pitch ? this.inputRow(pitch[0], pitch[0] === 'audioSteelNote' ? 'Note' : 'String', pitch[1]) : nothing}
    </div>`
  }

  private inputRow(key: Gate | Pitch, title: string, text: string, high = false) {
    const label = strikes.controls[key][0]
    const hint = strikes.advice[key]
    return html`<div class="strike" role="group" data-setting=${key} aria-label=${label} aria-description=${hint}
      ?data-mapped=${!!this.settings.routes[key]} ?data-high=${high}>
      <span data-tip=${hint}>${title}</span>
      ${text ? html`<precise-value .scene=${this.scene} .param=${key} .label=${label} .value=${this.own[key]} .text=${text}></precise-value>` : nothing}
      ${this.routing(key)}
    </div>`
  }
}
