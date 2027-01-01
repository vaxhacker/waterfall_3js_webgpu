import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { css, html, LitElement, nothing } from 'lit'
import { live } from 'lit/directives/live.js'
import { bassEdge, trebleEdge } from '@waterfallsim/studio/scene/music-bands'
import { firstSceneLane, isTrigger, isPictureLane, pictureSensors, sceneSensors, sensorIndex, sensorLabel } from '@waterfallsim/studio/scene/scene-signals'
import type { ChainLane, Parameter } from '@waterfallsim/studio/scene/settings'
import type { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { signalPercent } from '@waterfallsim/studio/ui/signal-meter'
import pickers from './styles/route-picker.css'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { signalName, simulationSources } from '@waterfallsim/studio/ui/input-routing'

const physicalSensors = sceneSensors.filter(row => !isPictureLane(row.level))
const music = [
  ['Bass', `Below ${bassEdge} Hz. Follow kick drums and low notes.`],
  ['Midrange', `${bassEdge}–${trebleEdge} Hz. Follow voices, chords and snares.`],
  ['Treble', `Above ${trebleEdge} Hz. Catch cymbals, clicks and bright attacks.`],
] as const
const water = [
  ['Crest', 'Discharge crossing the waterfall lip. Adjust At the lip.'],
  ['Impact', 'Plunge pressure and individual contacts. Water impacts uses contacts alone.'],
  ['Spray', 'Airborne strands and returning drops. Adjust Falling sheet and Plunge line.'],
] as const

export interface StripKeys {
  choices: readonly { id: string; label: string; device?: boolean }[]
  selected: string | undefined
  choose: (source: string | number) => void
}

/** Mixer Glue listens to a detector directly, outside parameter mapping. */
class LaneSelector extends LitElement {
  private readonly simulation = simulationSources(this)
  static override properties = {
    field: {}, lane: { type: Number }, stripKeys: { attribute: false },
  }
  declare field?: Parameter
  declare stripKeys?: StripKeys
  declare lane?: ChainLane | -1
  private chain?: Sidechain
  private refresh = () => this.requestUpdate()

  override connectedCallback() {
    super.connectedCallback()
    this.dispatchEvent(new CustomEvent('get-chain', {
      detail: (c: Sidechain) => { this.chain = c }, bubbles: true, composed: true,
    }))
    this.chain?.addEventListener('status', this.refresh)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.chain?.removeEventListener('status', this.refresh)
    delete this.chain
    super.disconnectedCallback()
  }

  static override styles = [
    ...foundation,
    css`
      /* Grid stretches the picker next to a wrapped route label. A percentage
         height here can resolve against the entire fader in a studio grid. */
      :host { display: grid; min-width: 0; }
      label { display: flex; align-items: center; gap: 7px; min-width: 0; }
      select {
        appearance: auto;
        min-width: 0;
        width: 100%;
        flex: 1;
        align-self: stretch;
        min-height: 28px;
        text-overflow: ellipsis;
        font-size: var(--ui-detail);
        padding: 3px;
        border: var(--ui-stroke);
      }
      select.split { color: var(--aqua); }
      @container device-column (width >= 0px) {
        :host([detector]) label { display: grid; gap: 4px; text-align: center; font: 600 12px/1.3 system-ui; }
        :host([detector]) select { min-height: max(32px, var(--face-key, 24px)); }
      }
    `,
    pickers,
  ]

  protected override render() {
    const mode = !this.simulation() && this.chain?.mode === 'Water' ? undefined : this.chain?.mode
    const combined = [signalName(0, mode), mode === 'Water' ? 'Use the whole water pickup.' : 'Follow the full input across all frequencies.'] as const
    const choices = [combined, ...(mode === 'Water' ? water : music)]
    const lane = this.lane ?? 0
    const [title, help] = choices[lane] ?? combined
    const paired = this.simulation() && !mode && water[lane - 1]
    const strip = this.stripKeys?.selected
    const devices = this.stripKeys?.choices.filter(row => row.device)
    const tracks = this.stripKeys?.choices.filter(row => !row.device)
    const selected = this.stripKeys?.choices.find(row => row.id === strip)
    const hint = selected ? selected.label + (selected.device
      ? ' · Only this instrument drives the detector, even on a shared strip.'
      : ' · Direct instruments before strip effects, mute and fader. Groups and returns are excluded.')
      : lane === -1 ? 'Self · Listen to the stereo mix before gain reduction.'
      : !this.simulation() && lane >= firstSceneLane ? 'Saved scene source unavailable. Choose Self or an input band.'
      : lane >= firstSceneLane ? sensorLabel(lane) + ' · ' + sceneSensors[sensorIndex(lane)]!.tip +
        (isTrigger(lane) ? ' Trigger a fresh pulse with retrigger delay.' : ' Follow the continuous level.')
      : paired ? `${title} / ${paired[0]} · ${help} ${paired[1]}` : `${title} · ${help}`
    const option = (id: number | string, name: string) => html`<option value=${id}
      .selected=${live((strip ?? lane) === id)}>${name}</option>`
    return html`<label>${this.stripKeys ? 'Sidechain' : 'Key'}
      <select data-setting=${this.field??nothing} class=${strip || this.lane ? 'split' : ''}
        aria-label=${this.stripKeys ? 'Glue sidechain' : 'Bus glue key'}
        aria-description=${hint} data-tip=${hint}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => { if (e.key !== 'Escape') e.stopPropagation() })}
        @change=${(e: Event) => {
          const value = (e.currentTarget as HTMLSelectElement).value
          if (this.stripKeys) {
            const row = this.stripKeys.choices.find(item => item.id === value)
            this.stripKeys.choose(row?.id ?? Number(value))
          } else this.dispatchEvent(new CustomEvent('lane-change', { detail: Number(value) }))
        }}
      >
        ${option(-1, 'Self')}
        ${devices?.length ? html`<optgroup label="Devices">
          ${devices.map(row => option(row.id, row.label))}
        </optgroup>` : nothing}
        ${tracks ? html`<optgroup label="Audio tracks · direct input">
          ${tracks.map(row => option(row.id, row.label))}
          ${tracks.length ? nothing : html`<option disabled>No other audio tracks</option>`}
        </optgroup>` : nothing}
        <optgroup label=${mode ? mode + ' input' : 'Selected input'}>
          ${choices.map(([name], i) => option(i, i && !mode && this.simulation() ? name + ' / ' + water[i - 1]![0] : name))}
        </optgroup>
        ${this.simulation() ? html`
        <optgroup label="Scene · follow">
          ${physicalSensors.map(({ level }) => option(level, sensorLabel(level)))}
        </optgroup>
        <optgroup label="Scene · trigger">
          ${physicalSensors.map(({ trigger }) => option(trigger, sensorLabel(trigger)))}
        </optgroup>
        <optgroup label="Synesthesia · follow">
          ${pictureSensors.map(({ level }) => option(level, sensorLabel(level)))}
        </optgroup>
        <optgroup label="Synesthesia · trigger">
          ${pictureSensors.map(({ trigger }) => option(trigger, sensorLabel(trigger)))}
        </optgroup>
        ` : lane >= firstSceneLane ? html`<option disabled .selected=${live(!strip)} value=${lane}>Saved source unavailable</option>` : nothing}
      </select>
    </label>`
  }
}
customElements.define('chain-lane', LaneSelector)

function db(value: number) {
  return value > 1e-6 ? Math.round(amplitudeDb(value)) + ' dB' : '−∞ dB'
}

export class LaneMeters extends LitElement {
  static override properties = {
    chain: { attribute: false },
    adsr: { type: Boolean },
  }
  declare chain: Sidechain
  declare adsr: boolean

  static override styles = [
    ...foundation,
    css`
      :host {
        display: grid;
        min-width: 0;
        font-size: var(--ui-detail);
        font-variant-numeric: tabular-nums;
        gap: 3px;
      }
      .lane {
        display: grid;
        grid-template-columns: 5.5em minmax(0, 1fr) 3.1em;
        align-items: center;
        gap: 5px;
      }
      meter { width: 100%; height: 13px; }
      meter::-webkit-meter-bar { background: #ffffff20; border: 0; }
      meter::-webkit-meter-optimum-value { background: var(--lane); }
      meter::-moz-meter-bar { background: var(--lane); }
      .lane:nth-child(1) { --lane: #fa91bc; }
      .lane:nth-child(2) { --lane: var(--aqua); }
      .lane:nth-child(3) { --lane: #ffcd74; }
      span { text-align: right; color: var(--ui-muted); }
    `,
  ]

  protected override render() {
    const c = this.chain
    return (c.mode === 'Water' ? water : music).map(([name, help], i) => {
      const source = c.lanes?.[i]
      const value = source?.level ?? 0
      const percent = signalPercent(value)
      const phase = this.adsr ? source?.envelope.stage ?? 'Idle' : 'Follow'
      const room = c.pickup?.lanes?.[i]
      const reading = room
        ? `Direct ${db(room.direct)} · return ${db(room.reflected)}`
        : `${phase} · ${db(source?.input ?? 0)}`
      const tip = help + ' ' + reading
      return html`<div class="lane" data-tip=${tip}>
        <label for=${name}>${name}</label>
        <meter id=${name} min="0" max="1" .value=${value}
          aria-description=${tip} aria-valuetext="${percent} · ${reading}"></meter>
        <span>${percent}</span>
      </div>`
    })
  }
}
customElements.define('chain-meters', LaneMeters)

// Only a visible Water connection needs the split shared input meters.
// Scene level and trigger channels are independent of these filters.
class PickupMeter extends LaneMeters {
  static override properties = {
    ...LaneMeters.properties, paused: {type: Boolean},
  }
  declare paused: boolean
  private release?: (() => void)
  constructor() {
    super()
    new VisibleMeter(this, 100, () => !this.paused && this.chain?.mode === 'Water',
      () => { this.release ??= this.chain.watchLanes(); this.requestUpdate() },
      () => { this.release?.(); delete this.release })
  }
  protected override render() {
    return [html`<b style="grid-column:1/-1">Water input</b>`, ...super.render()]
  }
}
customElements.define('pickup-meter', PickupMeter)

class SceneMeters extends LitElement {
  static override properties = {
    chain: { attribute: false },
    mask: { type: Number },
  }
  declare chain: Sidechain
  declare mask: number
  static override styles = [
    ...foundation,
    css`
      :host {
        display: grid;
        min-width: 0;
        font-size: var(--ui-detail);
        font-variant-numeric: tabular-nums;
        grid-template-columns: 5.5em minmax(0, 1fr) minmax(0, 1fr) 2.6em;
        gap: 4px;
        align-items: center;
      }
      meter { min-width: 0; width: 100%; height: 14px; }
      meter::-webkit-meter-bar { background: #ffffff20; border: 0; }
      meter::-webkit-meter-optimum-value { background: var(--aqua); }
      .trigger::-webkit-meter-optimum-value { background: #fa91bc; }
      b { color: var(--ui-muted); font-weight: 400; }
      output { text-align: right; }
    `,
  ]
  constructor() {
    super()
    new VisibleMeter(this, 65, () => !!this.chain && !!this.mask)
  }
  protected override render() {
    return html`<b>Scene</b><b>Level</b><b>Trigger</b><b>dB</b>
      ${sceneSensors.map(({ name, tip }, i) => {
        if (!(this.mask & (1 << i))) return nothing
        const s = this.chain?.scene?.channels[i]
        const level = s?.level ?? 0
        const pulse = s?.trigger ?? 0
        const info = tip + ' Input ' + db(s?.input ?? 0) + ' · ' + (s?.count ?? 0) + ' hits.'
        return html`<span data-tip=${info}>${name}</span>
          <meter aria-label=${name + ' level'} .value=${level} data-tip=${info}
            aria-valuetext=${signalPercent(level)}></meter>
          <meter aria-label=${name + ' trigger'} .value=${pulse} class="trigger" data-tip=${info}
            aria-valuetext="${s?.count ?? 0} hits · ${signalPercent(pulse)}"></meter>
          <output data-tip=${info} aria-live="off" aria-label=${name + ' input in dB'}>
            ${s?.input && s.input > 1e-6 ? Math.round(amplitudeDb(s.input)) : '−∞'}
          </output>`
      })}`
  }
}
customElements.define('scene-meters', SceneMeters)
