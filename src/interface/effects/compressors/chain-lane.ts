import { css, html, LitElement, nothing } from 'lit'
import { live } from 'lit/directives/live.js'
import { bassEdge, trebleEdge } from '../../../simulation/modulation/music/music-bands'
import { drumLanes } from '../../../simulation/instruments/drums/break-score'
import { grainLanes } from '../../../simulation/instruments/grains/grain-score'
import { firstSceneLane, isTrigger, isPictureLane, pictureSensors, pictureTarget, sceneSensors, scoreSource, sensorIndex, sensorLabel } from '../../../simulation/modulation/scene-signals'
import type { ChainLane, Parameter } from '../../../simulation/settings/settings'
import type { Sidechain } from '../../../simulation/modulation/sidechain/sidechain'
import { VisibleMeter } from '../../controls/visible-meter'
import { foundation } from '../../controls/foundation'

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
const combined = ['Combined', 'Use the full detector. Water includes all enabled sources.'] as const

/** Shared by the SC editor and the route list. When the source is
 * disconnected the paired names explain what reconnecting will do. */
class LaneSelector extends LitElement {
  static override properties = {
    field:{}, destination: {},
    lane: { type: Number },
    label: {},
    compact: { type: Boolean },
    detector: { type: Boolean },
    picturesOnly: { type: Boolean },
    choosing: { type: Boolean },
  }
  declare field?: Parameter
  declare destination?: Parameter
  declare lane?: ChainLane | -1
  declare label: string
  declare compact: boolean
  declare detector: boolean
  declare picturesOnly?: boolean
  declare choosing?: boolean
  private chain?: Sidechain
  private refresh = () => this.requestUpdate()

  override connectedCallback() {
    super.connectedCallback()
    this.dispatchEvent(new CustomEvent('get-chain', {
      detail: (c: Sidechain) => { this.chain = c }, bubbles: true, composed: true,
    }))
    this.chain?.addEventListener('status', this.refresh)
  }
  override disconnectedCallback() {
    this.chain?.removeEventListener('status', this.refresh)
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
    `,
  ]

  protected override render() {
    const mode = this.chain?.mode
    const choices = [combined, ...(mode === 'Water' ? water : music)]
    const lane = this.lane ?? 0
    const [title, help] = choices[lane] ?? combined
    const part = scoreSource(lane)
    const paired = !mode && water[lane - 1]
    const hint = part ? `${part.name} · ${part.tip}` : lane === -1 ? 'Self · Listen to the stereo mix before gain reduction.'
      : lane >= firstSceneLane ? sensorLabel(lane) + ' · ' + sceneSensors[sensorIndex(lane)]!.tip +
        (isTrigger(lane) ? ' Trigger a fresh pulse with retrigger delay.' : ' Follow the continuous level.')
      : paired ? `${title} / ${paired[0]} · ${help} ${paired[1]}` : `${title} · ${help}`
    const option = (id: number, name: string) => html`<option value=${id}
      ?disabled=${!this.detector && !this.choosing && isPictureLane(id) && (!this.destination || !pictureTarget(this.destination))}
      .selected=${live(lane === id)}>${name}</option>`
    return html`<label>
      ${this.compact ? nothing : this.detector ? 'Key' : 'Source'}
      <select data-setting=${this.field??nothing} class=${this.lane ? 'split' : ''} aria-label=${this.choosing ? 'Matrix source' : this.detector ? 'Bus glue key' : 'Sidechain source · ' + this.label}
        aria-description=${hint} data-tip=${hint}
        @keydown=${(e: KeyboardEvent) => { if (e.key !== 'Escape') e.stopPropagation() }}
        @change=${(e: Event) => {
          this.dispatchEvent(new CustomEvent('lane-change', {
            detail: Number((e.currentTarget as HTMLSelectElement).value),
          }))
        }}
      >
        ${this.detector ? option(-1, 'Self') : nothing}
        ${this.picturesOnly ? nothing : html`<optgroup label=${mode ? mode + ' input' : 'Selected input'}>
          ${choices.map(([name], i) => option(i, i && !mode ? name + ' / ' + water[i - 1]![0] : name))}
        </optgroup>
        <optgroup label="Scene · follow">
          ${physicalSensors.map(({ level }) => option(level, sensorLabel(level)))}
        </optgroup>
        <optgroup label="Scene · trigger">
          ${physicalSensors.map(({ trigger }) => option(trigger, sensorLabel(trigger)))}
        </optgroup>`}
        <optgroup label="Synesthesia · follow">
          ${pictureSensors.map(({ level }) => option(level, sensorLabel(level)))}
        </optgroup>
        <optgroup label="Synesthesia · trigger">
          ${pictureSensors.map(({ trigger }) => option(trigger, sensorLabel(trigger)))}
        </optgroup>
        ${!this.detector && !this.picturesOnly ? html`<optgroup label="Granular synth">
          ${grainLanes.map(({ id, name }) => option(id, name))}
        </optgroup>
        <optgroup label="Drum pattern">
          ${drumLanes.map(({ id, name }) => option(id, name))}
        </optgroup>` : nothing}
      </select>
    </label>`
  }
}
customElements.define('chain-lane', LaneSelector)

function db(value: number) {
  return value > 1e-6 ? Math.round(20 * Math.log10(value)) + ' dB' : '−∞ dB'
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
      const phase = this.adsr ? source?.envelope.stage ?? 'Idle' : 'Follow'
      const room = c.pickup?.lanes?.[i]
      const reading = room
        ? `Direct ${db(room.direct)} · return ${db(room.reflected)}`
        : `${phase} · ${db(source?.input ?? 0)}`
      const tip = help + ' ' + reading
      return html`<div class="lane" data-tip=${tip}>
        <label for=${name}>${name}</label>
        <meter id=${name} min="0" max="1" .value=${value}
          aria-description=${tip} aria-valuetext=${Math.round(value * 100) + '% · ' + reading}></meter>
        <span>${Math.round(value * 100)}%</span>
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
            aria-valuetext=${Math.round(100 * level) + '%'}></meter>
          <meter aria-label=${name + ' trigger'} .value=${pulse} class="trigger" data-tip=${info}
            aria-valuetext=${(s?.count ?? 0) + ' hits · ' + Math.round(100 * pulse) + '%'}></meter>
          <output data-tip=${info} aria-live="off" aria-label=${name + ' input in dB'}>
            ${s?.input && s.input > 1e-6 ? Math.round(20 * Math.log10(s.input)) : '−∞'}
          </output>`
      })}`
  }
}
customElements.define('scene-meters', SceneMeters)
