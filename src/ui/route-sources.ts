import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { grainLanes } from '@waterfallsim/studio/scene/grain-score'
import { drumLanes } from '@waterfallsim/studio/scene/break-score'
import { isPictureLane, isTrigger, pictureTarget, sceneSensors, scoreSource, sensorIndex } from '@waterfallsim/studio/scene/scene-signals'
import type { ChainLane, Parameter } from '@waterfallsim/studio/scene/settings'
import type { Request } from '@waterfallsim/studio/scene/input-source'
import { signalName, simulationSources } from '@waterfallsim/studio/ui/input-routing'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import panel from './styles/route-panel.css'
import { sensorMarks } from '@waterfallsim/studio/ui/sensor-marks'
import styles from './styles/route-sources.css'
import terminal from './styles/signal-terminal.css'

const banks = ['Scene', 'Synesthesia', 'Drums & grains', 'Input'] as const
type Bank = typeof banks[number]
function bankFor(id: number): Bank {
  return scoreSource(id) ? 'Drums & grains' : isPictureLane(id) ? 'Synesthesia' : sensorIndex(id) >= 0 ? 'Scene' : 'Input'
}

/** Browsing never changes a connection. Matrix choices set the next Map
 * source. In a socket the last row explicitly names what will be attached. */
export class RouteSources extends LitElement {
  /** A socket can focus this control without knowing its shadow layout. */
  override focus(options?: FocusOptions) {
    const selected = this.renderRoot.querySelector<HTMLButtonElement>('button[aria-pressed=true]')
    const button = selected ?? this.renderRoot.querySelector<HTMLButtonElement>('button:not(:disabled)')
    button?.focus(options)
  }
  static override properties = {
    pickOnly: { type: Boolean }, lane: { type: Number }, mode: {}, destination: {}, bank: { state: true }, trigger: { state: true },
    inputOnly: { type: Boolean, attribute:'input-only' },
  }
  declare lane?: ChainLane | 0
  declare mode?: Request
  declare destination?: Parameter
  declare inputOnly: boolean
  /** A mixer browses without implicitly connecting the first lane in each bank. */
  declare pickOnly: boolean
  declare private bank: Bank
  declare private trigger: boolean
  private readonly simulation = simulationSources(this)
  static override styles = [...foundation, panel, styles, terminal]
  private available(bank: Bank) {
    if (bank === 'Scene' || bank === 'Synesthesia') return this.simulation()
    if (bank === 'Input') return !!this.mode && (this.mode !== 'Water' || this.simulation())
    return true
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (!this.bank || changes.has('lane') || changes.has('mode') || !this.available(this.bank)) {
      const selected = bankFor(this.lane ?? 4)
      this.bank = this.available(selected) ? selected : this.simulation() ? 'Scene'
        : this.available('Input') ? 'Input' : 'Drums & grains'
      this.trigger = isTrigger(this.lane ?? 4)
    }
  }
  private browse(bank: Bank) {
    this.bank = bank
    if (this.pickOnly || this.destination || bank === bankFor(this.lane ?? 4)) return
    if (bank === 'Input') return this.choose(0)
    if (bank === 'Drums & grains') return this.choose(drumLanes[0].id)
    const row = sceneSensors.find(s => isPictureLane(s.level) === (bank === 'Synesthesia'))
    if (row) this.choose(this.trigger ? row.trigger : row.level)
  }
  private choose(id: ChainLane | 0) {
    this.dispatchEvent(new CustomEvent('lane-change', { detail: id }))
  }
  private source(id: ChainLane | 0, label: string, tip?: string) {
    const mark = sensorMarks[sensorIndex(id)]
    return html`<button class="route-key" type="button" aria-label=${signalName(id, this.mode)}
      aria-pressed=${id === this.lane} data-tip=${tip ?? nothing} data-lane=${id}
      @click=${() => this.choose(id)}>
      ${mark ? html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d=${mark}></path></svg>` : nothing}
      ${label}
    </button>`
  }
  /** Without a scene there are few enough sources for one list. */
  private everything() {
    const group = (name: string, choices: unknown) => html`<div class="group" role="group" aria-label=${name}>
      <span class="caption">${name}</span><div class="choices">${choices}</div>
    </div>`
    return html`${group('Drums', drumLanes.map(s => this.source(s.id, s.name, s.tip)))}
      ${group('Grains', grainLanes.map(s => this.source(s.id, s.name, s.tip)))}
      ${this.available('Input') ? group('Sound', ([0,1,2,3] as const).map(id => this.source(id, signalName(id, this.mode)))) : nothing}`
  }
  protected override render() {
    if (this.pickOnly && !this.simulation()) return this.everything()
    const picture = this.bank === 'Synesthesia'
    const scene = picture || this.bank === 'Scene'
    const available = banks.filter(bank => this.available(bank)
      && (bank !== 'Synesthesia' || !this.destination || pictureTarget(this.destination)))
    const response = scene ? html`<div class="group" role="group" aria-label="Response">
      <span class="caption">Response</span>
      <div class="choices mode">
        ${[false,true].map(trigger => html`<button type="button" class="route-key" aria-pressed=${trigger === this.trigger}
          aria-label=${trigger ? 'Trigger' : 'Level'} aria-description=${trigger ? 'One pulse per event' : 'Follow the strength'}
          @click=${() => {
            this.trigger = trigger
            const row = sceneSensors[sensorIndex(this.lane ?? 0)]
            if (!this.destination && !this.pickOnly && row && isPictureLane(row.level) === picture) this.choose(trigger ? row.trigger : row.level)
          }}><b>${trigger ? 'Trigger' : 'Level'}</b> <span>${trigger ? 'Pulse per event' : 'Follow strength'}</span></button>`)}
      </div>
    </div>` : nothing
    const group = picture ? 'Picture' : scene ? 'Reading' : this.bank === 'Drums & grains' ? 'Sequencer' : 'Measure'
    return html`${this.inputOnly ? nothing : html`<div class="group" role="group" aria-label="Source">
      <span class="caption">Source</span>
      <div class="choices bank">
        ${available.map(bank => html`<button type="button" class="route-key" aria-label=${bank}
          aria-pressed=${bank === this.bank} @click=${() => this.browse(bank)}>${bank}</button>`)}
      </div>
    </div>`}
    ${this.destination || this.pickOnly ? response : nothing}
    <div class="group" role="group" aria-label="Readings">
      <span class="caption">${this.destination ? 'Connect' : group}</span>
      <div class="choices">
        ${scene ? sceneSensors.filter(s => isPictureLane(s.level) === picture)
          .map(s => this.source(this.trigger ? s.trigger : s.level, s.name, s.tip))
          : this.bank === 'Drums & grains' ? [...drumLanes,...grainLanes].map(s => this.source(s.id, s.name, s.tip))
          : ([0,1,2,3] as const).map(id => this.source(id, signalName(id, this.mode)))}
      </div>
    </div>
    ${this.destination || this.pickOnly ? nothing : response}
    ${this.bank === 'Input' ? html`<small>${this.mode === 'Water'
      ? 'Water mix follows the whole pickup. The other readings isolate one part of it.'
      : signalName(0, this.mode) + ' follows the whole sound. Bass, Midrange and Treble each follow one band.'}</small>`
      : this.bank === 'Drums & grains' ? html`<small>These pulses come from the drum and grain sequencers.</small>` : nothing}`
  }
}
customElements.define('route-sources', RouteSources)
