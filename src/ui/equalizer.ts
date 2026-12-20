import { html, nothing } from 'lit'
import { bands, eqCurve, eqKey, eqRecipes, type EQBus, type TonePoint } from '../sim/equalizer'
import type { SpectrumReader } from '../sim/mixer'
import { SettingsPanel } from './fields'
import { plotFrequencies, type PointEdit } from './eq-plot'
import eqStyle from './styles/equalizer.css'
import './recipes'

const recipes = { audio: eqRecipes('audio'), chain: eqRecipes('chain') }

export class Equalizer extends SettingsPanel {
  static override properties = {
    bus: {},
    selected: { state: true },
    floating: { type: Boolean, reflect: true },
    spectrum: { attribute: false },
    sampleRate: { type: Number },
  }
  declare bus: EQBus
  declare selected: number
  declare floating?: boolean
  declare spectrum?: SpectrumReader
  declare sampleRate?: number
  static override styles = [...super.styles, eqStyle]
  constructor() {
    super()
    this.bus = 'audio'
    this.selected = 0
  }
  private edit({ detail }: CustomEvent<PointEdit>) {
    const { hz, gain, index } = detail
    const { id } = bands[index]!
    this.tune({
      [eqKey(this.bus, `${id}Hz`)]: hz,
      [eqKey(this.bus, `${id}Gain`)]: gain,
    })
  }
  protected override render() {
    const s = this.settings
    const bus = this.bus
    const name = bus === 'chain' ? 'Input EQ' : 'Output EQ'
    const points: TonePoint[] = bands.map(({ type, name, id }) => ({
      label: name,
      type,
      hz: s[eqKey(bus, `${id}Hz`)],
      gain: s[eqKey(bus, `${id}Gain`)],
      q: type === 'peaking' ? s[eqKey(bus, `${id}Q`)] : 1,
    }))
    const bank = html`<recipe-buttons grid .recipes=${recipes[bus]} .settings=${s} subject=${name + ' presets'}></recipe-buttons>`
    return html`
      ${
        this.floating
          ? nothing
          : html`<strong>${name}</strong>
        <small>${bus === 'chain' ? 'Filter what drives the sliders. Input EQ leaves the sound you hear unchanged.' : 'Shape the mix before the final limiter and recording output.'}</small>
        ${bank}`
      }
      <section>
        <div class="plot">
          <eq-plot .points=${points} .curve=${eqCurve(bus, s, plotFrequencies, this.sampleRate)} .selected=${this.selected}
            .label=${name} .spectrum=${this.spectrum} bus="Master"
            @edit-point=${this.edit}
            @select-point=${(e: CustomEvent<number>) => {
              this.selected = e.detail
            }}></eq-plot>
          <div class="bands" role="group" aria-label=${name + ' bands'}>
            ${bands.map(
              (
                { name: label, id },
                i,
              ) => html`<button type="button" aria-label=${name + ' · ' + id + ' · ' + label}
              aria-description="Select this frequency band to edit its gain and frequency."
              aria-pressed=${this.selected === i}
              @click=${() => (this.selected = i)}>${id}</button>`,
            )}
          </div>
        </div>
        <div class="filters">
          ${bands.map(({ id, name: label, type }, i) => {
            if (this.floating && i !== this.selected) return nothing
            return html`<div class="controls" ?hidden=${this.selected !== i}>
              <strong>${id} · ${label} · ${type === 'peaking' ? 'Bell' : type === 'lowshelf' ? 'Low shelf' : 'High shelf'}</strong>
              ${this.slider(eqKey(bus, `${id}Hz`), label + ' frequency')}
              ${this.slider(eqKey(bus, `${id}Gain`), label + ' gain')}
              ${type === 'peaking' ? this.slider(eqKey(bus, `${id}Q`), label + ' Q') : nothing}
            </div>`
          })}
        </div>
        <div class="controls">
          ${this.slider(eqKey(bus, 'LowCut'), 'EQ low cut')}
          ${this.slider(eqKey(bus, 'HighCut'), 'EQ high cut')}
          ${this.slider(eqKey(bus, 'Trim'), 'EQ trim')}
          ${this.slider(eqKey(bus, 'Mix'), 'EQ mix')}
        </div>
      </section>
      ${
        this.floating
          ? html`<details><summary aria-description="Replace the six output EQ bands, filters, trim and mix. Keep channel EQ.">Output EQ presets</summary>${bank}</details>`
          : html`<small>Drag a point or choose a band and use its sliders. Set mix to zero to bypass.</small>`
      }
    `
  }
}
customElements.define('eq-studio', Equalizer)
