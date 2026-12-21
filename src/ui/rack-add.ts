import { optionDiagram } from './option-diagram'
import diagramStyles from './styles/option-diagram.css'
import { html, LitElement, nothing } from 'lit'
import type { RackEffect } from '../sim/effect-chains'
import { emit } from './events'
import { foundation } from './foundation'
import styles from './styles/rack-add.css'

export const effectNames: Record<RackEffect, string> = {
  EQ: 'Equalizer',
  Glue: 'Glue compressor',
  Tape: 'Tape',
  Converter: 'Converter',
}

class RackAdd extends LitElement {
  static override properties = { effects: { attribute: false }, channel: {} }
  static override styles = [...foundation, diagramStyles, styles]
  declare effects: readonly RackEffect[]
  declare channel: string
  private choose(event: Event) {
    const select = event.currentTarget as HTMLSelectElement
    const effect = this.effects.find((key) => key === select.value)
    select.value = ''
    if (effect) emit(this, 'add-effect', effect)
  }
  protected override render() {
    if (!this.effects.length) return nothing
    return html`<select class="illustrated" aria-label=${'Add effect to ' + this.channel} @change=${this.choose}>
      <option value="" disabled selected>＋ Add effect</option>
      ${this.effects.map((key) => html`<option value=${key}>${optionDiagram(key,true)}${effectNames[key]}</option>`)}
    </select>`
  }
}
customElements.define('rack-add', RackAdd)
