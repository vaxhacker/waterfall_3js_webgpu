/** FUMAR0LE in the mixer: the mountain with its two vents, and below it what
 * shapes them and what moves them. */
import { html, nothing, svg } from 'lit'
import { fumarole, sweepLengths, sweepWaves, ventPresets, ventRoutes, type VentKey } from '../sim/fumarole-design'
import { deviceKeys, localPatch, type TrackId } from '../sim/insert-design'
import type { Settings } from '../sim/settings'
import type { StripReading } from '../sim/strip-worklet'
import { insertStatus } from './insert-status'
import './maker-mark'
import { OutputDevice } from './output-device'
import { PanelOutput } from './panel-output'
import './picture-choice'
import type { PictureOption } from './picture-choice'
import style from './styles/fumarole-device.css'
import './vent-lens'

const recipes = new Map<TrackId, Record<string, Partial<Settings>>>()
function programs(track: TrackId) {
  let bank = recipes.get(track)
  if (!bank) {
    bank = Object.fromEntries(Object.entries(ventPresets).map(([name, patch]) => [name, localPatch(track, patch)]))
    recipes.set(track, bank)
  }
  return bank
}

const drawing = (line: string, box = '0 0 34 18') => html`<svg viewBox=${box} aria-hidden="true" fill="none"
  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${svg`<path d=${line}/>`}</svg>`

/** The kinds of filter, each with its place in the list of shapes, soft and steep. */
const kinds = [
  { id: 'off', label: 'Off', codes: [0], picture: drawing('M2 9H32') },
  { id: 'low', label: 'Low', name: 'Low pass', codes: [1, 2], picture: drawing('M2 9H14C19 9 19 3 22 3S26 10 30 17') },
  { id: 'band', label: 'Band', name: 'Band pass', codes: [3, 4], picture: drawing('M3 17C12 14 13 3 17 3S22 14 31 17') },
  { id: 'high', label: 'High', name: 'High pass', codes: [5, 6], picture: drawing('M4 17C8 10 9 3 12 3S15 9 20 9H32') },
  { id: 'notch', label: 'Notch', codes: [7], picture: drawing('M2 6H10C15 6 15 16 17 16S19 6 24 6H32') },
  { id: 'bell', label: 'Bell', codes: [8], picture: drawing('M2 14H8C14 14 13 3 17 3S20 14 26 14H32') },
] as const satisfies readonly (PictureOption & { codes: readonly number[] })[]

const waves: readonly PictureOption[] = [
  'M2 16C10 16 11 2 17 2S24 16 32 16',
  'M2 16L30 3V16',
  'M4 16V3L32 16',
  'M2 15H8V9H14V12H20V3H26V7H32',
  'M2 10C6 1 9 5 12 10S17 17 21 9S27 4 32 12',
].map((line, i) => ({ id: String(i), label: sweepWaves[i]!, picture: drawing(line) }))

const orders: readonly PictureOption[] = [
  { id: '0', label: 'In a row', name: ventRoutes[0], picture: drawing('M2 9H9M25 9H32M17 9H17.1M9 5H14V13H9ZM20 5H25V13H20ZM14 9H20') },
  { id: '1', label: 'Side by side', name: ventRoutes[1], picture: drawing('M2 9H7V4H13M7 9V14H13M21 4H27V14H21M27 9H32M13 1H21V7H13ZM13 11H21V17H13Z') },
]

export class FumaroleDevice extends OutputDevice {
  static override styles = [...super.styles, style]
  static override properties = { ...super.properties, track: {}, state: { state: true } }
  declare track: TrackId
  private readonly outputs = new PanelOutput(this)
  /** What the running filter last said of itself. */
  declare private state: StripReading['state'] | undefined

  private get keys() { return deviceKeys(this.track) }
  private get unit() { return this.audio?.vent?.(this.track) }
  private get bypassed() { return this.settings[this.keys.audioVentBypass] >= .5 }
  private get active() {
    return !!this.running && !this.bypassed && !!this.settings[this.keys.audioVentMix] && !!this.outputs.destination
  }
  private readonly sample = () => {
    const reading = this.unit?.read()
    this.state = reading?.state
    return reading
  }
  private readonly hear = (bins: Float32Array) => !!this.unit?.spectrum(bins)

  private pick(key: VentKey, value: number) {
    this.tune({ [this.keys[key]]: value })
  }
  private pictures(key: VentKey, options: readonly PictureOption[]) {
    const field = this.keys[key], [name] = fumarole.controls[key]
    return html`<div class="pictures">
      <picture-choice .options=${options} .value=${String(Math.round(this.settings[field]))} .label=${name}
        .hint=${fumarole.advice[key]} .setting=${field}
        @choose=${({ detail }: CustomEvent<string>) => this.pick(key, Number(detail))}></picture-choice>
      ${this.routing(field, name)}
    </div>`
  }
  private vent(letter: 'A' | 'B') {
    const number = letter === 'A' ? 1 : 2
    const shape = `audioVentShape${letter}` as const, hz = `audioVentHz${letter}` as const, peak = `audioVentPeak${letter}` as const
    const field = this.keys[shape], code = Math.round(this.settings[field])
    const kind = kinds.find(({ codes }) => (codes as readonly number[]).includes(code)) ?? kinds[0]
    const slopes = kind.codes.length > 1, steep = slopes && code === kind.codes[1]
    const choose = (id: string) => {
      const { codes } = kinds.find(one => one.id === id) ?? kinds[0]
      // A new kind keeps the slope that was chosen.
      this.pick(shape, codes[steep || !slopes ? 1 : 0] ?? codes[0])
    }
    return html`<section class=${'vent v' + number} aria-label=${'Vent ' + number}>
      <h3><i>${number}</i> Vent</h3>
      <button type="button" class="steep" aria-pressed=${steep} ?disabled=${!slopes} aria-label=${`Vent ${number} steep`}
        data-tip="Fall by 24 dB per octave in place of 12."
        aria-description="Fall by 24 dB per octave in place of 12."
        @click=${() => this.pick(shape, kind.codes[steep ? 0 : 1] ?? code)}>Steep</button>
      <div class="pictures">
        <picture-choice .options=${kinds} .value=${kind.id} .label=${fumarole.controls[shape][0]} .hint=${fumarole.advice[shape]}
          .setting=${field} @choose=${({ detail }: CustomEvent<string>) => choose(detail)}></picture-choice>
        ${this.routing(field, fumarole.controls[shape][0])}
      </div>
      ${this.dial(this.keys[hz], 'Frequency')}
      ${this.dial(this.keys[peak], 'Peak')}
    </section>`
  }
  private knob(key: VentKey, label = fumarole.controls[key][0]) {
    return this.dial(this.keys[key], label)
  }
  protected override render() {
    const s = this.settings, k = this.keys
    const status = insertStatus(s, this.track, this.outputs, {
      bypassed: this.bypassed, mix: s[k.audioVentMix], running: !!this.running,
      state: this.active ? this.state : undefined,
    })
    return html`<section class="chassis" aria-label="FUMAR0LE moving filter">
      <device-strip label="FUMAR0LE" .field=${k.audioVentBypass} .enabled=${!this.bypassed}
        .hint=${fumarole.advice.audioVentBypass} .settings=${this.base ?? s} .recipes=${programs(this.track)}
        @power-change=${(e: CustomEvent<boolean>) => this.pick('audioVentBypass', +!e.detail)}>
        <div slot="modulation">${this.routing(k.audioVentBypass, 'FUMAR0LE bypass')}</div>
      </device-strip>
      <div class="night">
        <vent-lens .track=${this.track} .settings=${this.base ?? s} .live=${s} .rate=${this.audio?.sampleRate ?? 48000}
          .sample=${this.sample} .hear=${this.hear} .active=${this.active}></vent-lens>
        <strong>FUMAR<b>0</b>LE</strong>
        ${status ? html`<em role="status">${status}</em>` : nothing}
      </div>
      <div class="vents">${this.vent('A')}${this.vent('B')}</div>
      <section class="motion" aria-label="Movement">
        <h3>Movement</h3>
        <div class="group big">${this.knob('audioVentSweep')}</div>
        <div class="sweep">
          ${this.pictures('audioVentWave', waves)}
          ${this.indexed(k.audioVentLength, 'One turn', sweepLengths.map(([name]) => name))}
        </div>
        <div class="group big">${this.knob('audioVentFollow')}</div>
        <div class="group">${this.knob('audioVentFall')}${this.knob('audioVentSecond')}</div>
      </section>
      <section class="out" aria-label="Way through">
        ${this.pictures('audioVentRoute', orders)}
        ${this.knob('audioVentDrive')}
        ${this.knob('audioVentSpread')}
        ${this.knob('audioVentMix')}
        <maker-mark></maker-mark>
      </section>
    </section>`
  }
}
customElements.define('fumarole-device', FumaroleDevice)
