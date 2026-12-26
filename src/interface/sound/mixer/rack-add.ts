import { html, LitElement, nothing } from 'lit'
import type { RackEffect } from '../../../simulation/sound/mixer/effect-chains'
import type { AppPreviewRenderer } from '../../apps/app-preview'
import { emit } from '../../controls/events'
import '../../controls/face-picker'
import { optionDiagram } from '../../controls/option-diagram'
import styles from './rack-add.css'

export const effectNames: Record<RackEffect, string> = {
  EQ: 'Equalizer',
  Glue: 'Glue compressor',
  Tape: 'Tape',
  Reverb: 'Reverb',
  BLKH0LE: 'BLKH0LE',
  Converter: 'Converter',
}

class RackAdd extends LitElement {
  static override properties = { effects: { attribute: false }, channel: {}, preview: { attribute: false } }
  static override styles = [styles]
  declare effects: readonly RackEffect[]
  declare channel: string
  declare preview: AppPreviewRenderer<RackEffect>

  private choose(event: CustomEvent<RackEffect>) {
    event.stopPropagation()
    if (this.effects.includes(event.detail)) emit(this, 'add-effect', event.detail)
  }

  protected override render() {
    if (!this.effects.length) return nothing
    const options = this.effects.map(id => ({ id, label: effectNames[id], diagram: optionDiagram(id) }))
    return html`<face-picker .label=${`Add effect to ${this.channel}`} placeholder="＋ Add effect"
      .options=${options} .preview=${this.preview} @choose=${this.choose}></face-picker>`
  }
}
customElements.define('rack-add', RackAdd)
