import { html, LitElement, nothing } from 'lit'
import '../../effects/echo/echo-map'
import { areaPresets, echoKeys, waterfallPresets } from '../../../simulation/modulation/sensors/environmental-design'
import { sensors } from '../../../simulation/modulation/sensors/environmental-water'
import type { TrackId } from '../../../simulation/sound/mixer/insert-design'
import type { ReverbSettings } from '../../../simulation/effects/reverb/reverb-design'
import type { Sidechain } from '../../../simulation/modulation/sidechain/sidechain'
import { emit } from '../../controls/events'
import { foundation } from '../../controls/foundation'
import { VisibleMeter } from '../../controls/visible-meter'
import type { ParameterBankSpec } from '../../settings/parameter-bank'
import styles from './environmental.css'

export const waterBank: ParameterBankSpec = {
  title: 'Waterfall pickup presets',
  help: 'Contact echoes uses the impact controls below. Pair it with Droplet taps to isolate drops. Reflections follow Mixer › Reverb › Area acoustics, even in silence.',
  recipes: waterfallPresets,
  fields: ['senseFalls', 'senseContacts', 'senseReflections'],
  groups: [{ title: 'Sources', fields: sensors }],
}
export const areaBank: ParameterBankSpec = {
  title: 'Area acoustics presets',
  help: 'Blend the selected impulse with echoes from the scene. Reverb mix below sets the wet level. Area presets also set that mix and the timing.',
  recipes: areaPresets,
  fields: ['audioArea', 'audioListen', 'audioImmersion', 'audioAbsorb', 'audioScatter'],
  groups: [
    { title: 'Place source', fields: ['audioSourceX', 'audioSourceY', 'audioSourceZ'] },
    { title: 'Reflection levels', fields: echoKeys },
  ],
}

const names = {
  senseRiver: 'River',
  senseLip: 'Lip',
  senseSheet: 'Sheet',
  sensePlunge: 'Plunge',
  sensePool: 'Pool',
  senseSubmerged: 'Depth',
}

// Keep the small live readout independent of slider and recipe updates.
class EnvironmentalMeter extends LitElement {
  static override properties = { room: { type: Boolean }, enabled: { type: Boolean }, track: {}, local: { attribute: false } }
  static override styles = [...foundation, styles]
  declare track?: TrackId
  declare local?: ReverbSettings & { audioTempo: number }
  declare room: boolean
  declare enabled: boolean
  private chain?: Sidechain
  constructor() {
    super()
    new VisibleMeter(this, 120, () => !!this.chain)
  }

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-chain', (chain: Sidechain) => {
      this.chain = chain
    })
  }

  private level(name: string, value: number) {
    const db = Math.max(-60, 20 * Math.log10(value))
    const reading = !value ? '−∞' : db === -60 ? '≤−60' : db.toFixed(1)
    return html`<span>${name}</span>
      <meter aria-label=${`${name} pickup`} min="-60" max="6" .value=${db}
        aria-valuetext=${`${reading} dB`}></meter>
      <span>${reading}</span>`
  }
  protected override render() {
    if (!this.chain) return nothing
    if (!this.room) {
      const p = this.chain.monitoredWater
      return html`<div role="group" aria-label="Waterfall levels before reflection blend and detector trim in dB">
        <b>Before reflection blend · dB</b>
        ${this.level('Contacts', p?.contacts ?? 0)}
        ${sensors.map((key) => this.level(names[key], p?.levels[key] ?? 0))}
        ${this.level('Return', p?.reflected ?? 0)}
      </div>`
    }
    const area = this.local ? this.chain.area?.forReverb(this.local) : this.chain.area
    if (!area) return nothing
    return html`<echo-map .track=${this.track} .area=${area} .enabled=${this.enabled}></echo-map>`
  }
}
customElements.define('environmental-meter', EnvironmentalMeter)
