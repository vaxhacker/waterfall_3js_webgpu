import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { html, LitElement, nothing } from 'lit'
import '@waterfallsim/studio/ui/echo-map'
import { areaPresets, echoKeys, waterfallPresets } from '@waterfallsim/studio/scene/environmental-design'
import { sensors } from '@waterfallsim/studio/scene/environmental-water'
import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import type { ReverbSettings } from '@waterfallsim/studio/scene/reverb-design'
import type { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'
import styles from './styles/environmental.css'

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
  static override properties = {
    readArea: { attribute: false }, visit: { attribute: false },
    enabled: { type: Boolean }, track: {}, local: { attribute: false },
  }
  static override styles = [...foundation, styles]
  // Refresh before the next meter tick even when both banks use identical controls.
  declare visit?: object
  declare track?: TrackId
  declare local?: ReverbSettings & { audioTempo: number }
  declare readArea?: (local?: ReverbSettings & { audioTempo: number }) => AreaResponse | undefined
  declare enabled: boolean
  private chain?: Sidechain
  constructor() {
    super()
    new VisibleMeter(this, 120, () => !!this.chain || !!this.readArea)
  }

  override connectedCallback() {
    super.connectedCallback()
    if (this.readArea) return
    emit(this, 'get-chain', (chain: Sidechain) => {
      this.chain = chain
    })
  }

  private level(name: string, value: number) {
    const db = Math.max(-60, amplitudeDb(value))
    const reading = !value ? '−∞' : db === -60 ? '≤−60' : db.toFixed(1)
    return html`<span>${name}</span>
      <meter aria-label=${`${name} pickup`} min="-60" max="6" .value=${db}
        aria-valuetext=${`${reading} dB`}></meter>
      <span>${reading}</span>`
  }
  protected override render() {
    if (!this.readArea) {
      if (!this.chain) return nothing
      const p = this.chain.monitoredWater
      return html`<div role="group" aria-label="Waterfall levels before reflection blend and detector trim in dB">
        <b>Before reflection blend · dB</b>
        ${this.level('Contacts', p?.contacts ?? 0)}
        ${sensors.map((key) => this.level(names[key], p?.levels[key] ?? 0))}
        ${this.level('Return', p?.reflected ?? 0)}
      </div>`
    }
    const area = this.readArea(this.local)
    if (!area) return nothing
    return html`<echo-map .track=${this.track} .area=${area} .enabled=${this.enabled}></echo-map>`
  }
}
customElements.define('environmental-meter', EnvironmentalMeter)
