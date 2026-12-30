import { html, LitElement, nothing } from 'lit'
import { guitarRig } from '@waterfallsim/studio/scene/guitar-design'
import type { RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { spaceLabels } from '@waterfallsim/studio/scene/space-design'
import { colorLabels } from '@waterfallsim/studio/scene/color-design'
import type { AppPreviewRenderer } from '@waterfallsim/studio/ui/app-preview'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/face-picker'
import { optionDiagram } from '@waterfallsim/studio/ui/option-diagram'
import styles from './styles/rack-add.css'

export const effectNames: Record<RackEffect, string> = {
  EQ: 'Equalizer',
  'EQ+': 'EQ+',
  Glue: 'Glue compressor',
  Tape: 'Tape',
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

type Choice = RackEffect | 'GuitarRig'

class RackAdd extends LitElement {
  static override properties = { effects: { attribute: false }, channel: {}, preview: { attribute: false } }
  static override styles = [styles]
  declare effects: readonly RackEffect[]
  declare channel: string
  declare preview: AppPreviewRenderer<RackEffect>

  private choose(event: CustomEvent<Choice>) {
    event.stopPropagation()
    if (event.detail === 'GuitarRig') return emit(this, 'add-guitar-rig', this.channel)
    if (this.effects.includes(event.detail)) emit(this, 'add-effect', event.detail)
  }

  protected override render() {
    if (!this.effects.length) return nothing
    const choices: Choice[] = [...this.effects]
    if (guitarRig.every(id => this.effects.includes(id))) choices.splice(choices.indexOf('Pedal'), 0, 'GuitarRig')
    const preview = (id: Choice) => id === 'GuitarRig' ? html`${guitarRig.map(effect => this.preview(effect))}` : this.preview(id)
    const options = choices.map(id => id === 'GuitarRig'
      ? { id, label: 'Guitar rig', alias: 'Pedal → Amp → Cabinet', diagram: optionDiagram(id) }
      : {
          id, label: effectNames[id], diagram: optionDiagram(id),
          alias: id === 'UNDERTOW' ? 'Ohmicide-style four-band distortion' : id === 'RIPTIDE' ? 'Multiband distortion' : id === 'MISTBANK' ? 'Diffusion reverb'
            : id === 'ROT0R' ? 'Rotary speaker' : id === 'Comb' ? 'Metallic' : id === 'SPACEDUB' ? 'Space Echo' : id === 'Converter' ? 'Converter' : id === 'Glue' ? 'Compressor' : id === 'Peak' ? 'Limiter' : undefined,
        })
    return html`<face-picker .label=${`Add effect to ${this.channel}`} placeholder="＋ Add effect"
      .options=${options} .preview=${preview} @choose=${this.choose}></face-picker>`
  }
}
customElements.define('rack-add', RackAdd)
