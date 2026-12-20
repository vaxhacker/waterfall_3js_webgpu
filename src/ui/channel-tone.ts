import { html } from 'lit'
import { channelBands, channelPoints, mixKey, resetTone, type SpectrumReader, type Strip } from '../sim/mixer'
import { SettingsPanel } from './fields'
import type { PointEdit } from './eq-plot'
import toneStyle from './styles/channel-tone.css'
import './eq-plot'

class ChannelTone extends SettingsPanel {
  static override properties = {
    strip: { attribute: false },
    spectrum: { attribute: false },
    sampleRate: { type: Number },
    selected: { state: true },
  }
  static override styles = [...super.styles, toneStyle]
  declare strip: Strip
  declare spectrum?: SpectrumReader
  declare sampleRate?: number
  declare private selected: number
  constructor() {
    super()
    this.selected = 1
  }
  private edit({ detail }: CustomEvent<PointEdit>) {
    const { hz, gain, index } = detail
    const band = channelBands[index]!.name
    const { id } = this.strip
    this.tune({ [mixKey(id, band)]: gain, [mixKey(id, `${band}Hz`)]: hz })
  }
  protected override render() {
    const { id, name } = this.strip
    const bypass = mixKey(id, 'Bypass')
    const off = this.settings[bypass] >= 0.5
    return html`<div class="tools">
      <strong>${name} EQ</strong>
      <button type="button" aria-label=${'Bypass ' + name + ' EQ'} aria-pressed=${off}
        @click=${() => this.tune({ [bypass]: off ? 0 : 1 })}>Bypass</button>
      <button type="button" aria-label=${'Reset ' + name + ' EQ'} @click=${() => this.tune(resetTone(id))}>Flat</button>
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
                @click=${() => {
                  this.selected = i
                }}>${name}</button>
            ${this.slider(mixKey(id, `${name}Hz`), name + ' frequency')}
            ${this.slider(mixKey(id, name), name + ' gain')}
          </div>`,
          )}
          <div>
            ${this.slider(mixKey(id, 'MidQ'), 'Mid Q')}
            ${this.slider(bypass, 'EQ bypass')}
          </div>
        </div>
      </div>`
  }
}
customElements.define('channel-tone', ChannelTone)
