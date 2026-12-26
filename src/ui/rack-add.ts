import { html, LitElement, nothing } from 'lit'
import type { RackEffect } from '../sim/effect-chains'
import type { AppPreviewRenderer } from './app-preview'
import { emit } from './events'
import './face-picker'
import { optionDiagram } from './option-diagram'
import styles from './styles/rack-add.css'

export const effectNames: Record<RackEffect, string> = {
  EQ: 'Equalizer',
  Glue: 'Glue compressor',
  Tape: 'Tape',
  Reverb: 'Reverb',
  BLKH0LE: 'BLKH0LE',
  FUMAR0LE: 'FUMAR0LE',
  AUDIOWARMER: 'AUDIOWARMER',
  Gate: 'Gate',
  TURBULENCE: 'TURBULENCE',
  Spectrum: 'Spectral delay',
  Trails: 'Stereo trails',
  Peak: 'Peak limiter',
  Dotted: 'Dotted echo',
  Drive: 'Overdrive',
  Converter: 'Bitcrusher',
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
    const options = this.effects.map(id => ({
      id, label: effectNames[id], diagram: optionDiagram(id),
      alias: id === 'Converter' ? 'Converter' : id === 'Glue' ? 'Compressor' : id === 'Peak' ? 'Limiter' : undefined,
    }))
    return html`<face-picker .label=${`Add effect to ${this.channel}`} placeholder="＋ Add effect"
      .options=${options} .preview=${this.preview} @choose=${this.choose}></face-picker>`
  }
}
customElements.define('rack-add', RackAdd)
