import { html } from 'lit'
import {
  channelBands,
  channelPoints,
  toneKey,
  resetTone,
  type SpectrumReader,
  type EqualizedStrip,
} from '@waterfallsim/studio/scene/mixer'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import type { PointEdit } from '@waterfallsim/studio/ui/eq-plot'
import toneStyle from './styles/channel-tone.css'
import '@waterfallsim/studio/ui/eq-plot'

export class ChannelTone extends SettingsPanel {
  static override properties = {
    strip: { attribute: false },
    spectrum: { attribute: false },
    sampleRate: { type: Number },
    selected: { state: true },
  }
  static override styles = [...super.styles, toneStyle]
  declare strip: { id: EqualizedStrip; name: string }
  declare spectrum?: SpectrumReader
  declare sampleRate?: number
  declare private selected: number
  constructor() {
    super()
    this.selected = 1
  }
  selectBand(field: string) {
    const index = channelBands.findIndex(({ name }) => field.startsWith(toneKey(this.strip.id, name)))
    if (index >= 0) this.selected = index
  }
  private edit({ detail }: CustomEvent<PointEdit>) {
    const { hz, gain, index, q } = detail
    const band = channelBands[index]!.name
    const { id } = this.strip
    this.tune({
      [toneKey(id, band)]: gain,
      [toneKey(id, `${band}Hz`)]: hz,
      ...(band === 'Mid' && q !== undefined ? { [toneKey(id, 'MidQ')]: q } : {}),
    })
  }
  protected override render() {
    const { id, name } = this.strip
    const bypass = toneKey(id, 'Bypass')
    const off = this.settings[bypass] >= 0.5
    return html`<div class="tools">
      <strong>${name} EQ</strong>
      <button type="button" aria-label=${'Bypass ' + name + ' EQ'} aria-pressed=${off}
        aria-description="Compare the unfiltered channel with the EQ settings. Your adjustments are kept."
        @click=${() => this.tune({ [bypass]: off ? 0 : 1 })}>Bypass</button>
      <button type="button" aria-label=${'Reset ' + name + ' EQ'}
        aria-description="Restore the channel’s three EQ bands and turn off bypass. Keep levels and pan."
        @click=${() => this.tune(resetTone(id))}>Flat</button>
      </div>
      <div class="field">
        <eq-plot .points=${channelPoints(this.settings, id)} .sampleRate=${this.sampleRate}
          .selected=${this.selected} .bypass=${off} .bus=${id} .label=${name + ' EQ'}
          .spectrum=${this.spectrum} @edit-point=${this.edit}
          @select-point=${(e: CustomEvent<number>) => {
            this.selected = e.detail
          }}></eq-plot>
        <div class="bands">
          ${channelBands.map(
            ({ name }, i) => html`<div>
            <button type="button" class="band" aria-pressed=${this.selected === i}
                aria-label=${'Select ' + this.strip.name + ' ' + name + ' band'}
                aria-description="Highlight this band on the curve. Drag the point to adjust its frequency and gain."
                @click=${() => {
                  this.selected = i
                }}>${name}</button>
            ${this.slider(toneKey(id, `${name}Hz`), name + ' frequency')}
            ${this.slider(toneKey(id, name), name + ' gain')}
          </div>`,
          )}
          <div>
            ${this.slider(toneKey(id, 'MidQ'), 'Mid Q')}
            ${this.slider(bypass, 'EQ bypass')}
          </div>
        </div>
      </div>`
  }
}
customElements.define('channel-tone', ChannelTone)
