import { html, LitElement, nothing } from 'lit'
import type { RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { spaceLabels } from '@waterfallsim/studio/scene/space-design'
import { colorLabels } from '@waterfallsim/studio/scene/color-design'
import type { AppPreviewRenderer } from '@waterfallsim/studio/ui/app-preview'
import { emit } from '@waterfallsim/studio/ui/events'
import type {FaceChoice} from '@waterfallsim/studio/ui/face-picker'
import '@waterfallsim/studio/ui/face-picker'
import { optionDiagram } from '@waterfallsim/studio/ui/option-diagram'
import styles from './styles/rack-add.css'

export const effectNames: Record<RackEffect, string> = {
  EQ: 'Equalizer',
  'EQ+': 'EQ+',
  Glue: 'Glue compressor',
  Tape: 'TAPELORD',
  Reverb: 'Reverb',
  BLKH0LE: 'BLKH0LE',
  ...spaceLabels,
  FUMAR0LE: 'FUMAR0LE',
  AUDIOWARMER: 'AUDIOWARMER',
  Gate: 'Gate',
  RIPTIDE: 'RIPTIDE',
  MISTBANK: 'MISTBANK',
  UNDERTOW: 'UNDERTOW',
  ...colorLabels,
  Converter: 'Bitcrusher',
}

const aliases: Partial<Record<RackEffect, string>> = {
  Tape: 'Tape, cassette, reel and DAT',
  Reverb: 'Impulse response',
  BLKH0LE: 'Blackhole',
  MISTBANK: 'Diffusion reverb',
  UNDERTOW: 'Ohmicide-style four-band distortion',
  RIPTIDE: 'Multiband distortion',
  ROT0R: 'Rotary speaker',
  Comb: 'Metallic',
  SPACEDUB: 'Space Echo',
  Converter: 'Converter',
  Glue: 'Compressor',
  Peak: 'Limiter',
}

class RackAdd extends LitElement {
  static override properties = { caption: {}, choices:{attribute:false}, effects: { attribute: false }, channel: {}, preview: { attribute: false } }
  static override styles = [styles]
  declare caption?: string
  declare choices?:readonly FaceChoice[]
  declare effects: readonly RackEffect[]
  declare channel: string
  declare preview: AppPreviewRenderer<RackEffect>

  private choose(event: CustomEvent<RackEffect>) {
    event.stopPropagation()
    if (this.choices ? this.choices.some(row=>row.id===event.detail) : this.effects.includes(event.detail)) emit(this, 'add-effect', event.detail)
  }

  protected override render() {
    if (!(this.choices??this.effects)?.length) return nothing
    const options = this.choices??this.effects.map(id => ({
      id, label: effectNames[id], diagram: optionDiagram(id),
      alias: aliases[id],
    }))
    const caption = this.caption ?? 'effect'
    return html`<face-picker .label=${`Add ${caption} to ${this.channel}`} .placeholder=${'＋ ' + (this.caption ?? 'Add effect')}
      .options=${options} .preview=${this.preview} @choose=${this.choose}></face-picker>`
  }
}
customElements.define('rack-add', RackAdd)
