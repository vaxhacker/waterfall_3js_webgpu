import { css, html, LitElement, nothing, type PropertyValues } from 'lit'
import { grainLanes } from '../sim/grain-score'
import { drumLanes } from '../sim/break-score'
import { isPictureLane, isTrigger, pictureTarget, sceneSensors, scoreSource, sensorIndex } from '../sim/scene-signals'
import type { ChainLane, Parameter } from '../sim/settings'
import type { Request } from '../sim/input-source'
import { signalName } from './input-routing'
import { foundation } from './foundation'
import panel from './styles/route-panel.css'

const banks = ['Scene', 'Synesthesia', 'Drums & grains', 'Input'] as const
type Bank = typeof banks[number]
function bankFor(id: number): Bank {
  return scoreSource(id) ? 'Drums & grains' : isPictureLane(id) ? 'Synesthesia' : sensorIndex(id) >= 0 ? 'Scene' : 'Input'
}

/** Browsing never changes a connection. Matrix choices set the next Map
 * source. In a socket the last row explicitly names what will be attached. */
class RouteSources extends LitElement {
  static override properties = {
    lane: { type: Number }, mode: {}, destination: {}, bank: { state: true }, trigger: { state: true },
    inputOnly: { type: Boolean, attribute:'input-only' },
  }
  declare lane?: ChainLane | 0
  declare mode?: Request
  declare destination?: Parameter
  declare inputOnly: boolean
  declare private bank: Bank
  declare private trigger: boolean
  static override styles = [...foundation, panel, css`
    :host { container-type:inline-size; display:grid; gap:7px; min-width:0; }
    .group { display:grid; grid-template-columns:74px minmax(0,1fr); gap:6px; align-items:baseline; }
    .caption { font:600 11px/1.3 ui-monospace,monospace; color:#d1deeb; }
    .choices { display:grid; gap:4px; grid-template-columns:repeat(auto-fit,minmax(min(95px,100%),1fr)); }
    .bank { grid-template-columns:repeat(auto-fit,minmax(min(105px,100%),1fr)); }
    .mode { grid-template-columns:repeat(2,minmax(0,1fr)); }
    button.route-key:not(.toggle,.pin) { min-width:0; text-transform:none; padding:5px 4px; letter-spacing:0; gap:4px; flex-wrap:wrap; line-height:1.3; }
    button.route-key[aria-pressed=true]:not(.toggle,.pin) { background:#80edd7; color:#0d201e; box-shadow:inset 0 -2px #368979; }
    button.route-key[aria-pressed=true]::before { content:'✓'; }
    .mode span { font-weight:500; }
    small { line-height:1.4; color:#c2d4df; font-size:11px; }
    @container (width >= 580px) {
      .choices:not(.bank,.mode):has(:nth-child(5)) { grid-template-columns:repeat(5,minmax(0,1fr)); }
    }
    @container (width < 460px) {
      .group { grid-template-columns:minmax(0,1fr); gap:4px; }
      .choices { grid-template-columns:repeat(2,minmax(0,1fr)); }
      .mode span { flex-basis:100%; }
    }
    @container (230px <= width < 460px) {
      .bank { grid-template-columns:repeat(3,minmax(0,1fr)); }
      .bank:has(:nth-child(4)) { grid-template-columns:repeat(2,minmax(0,1fr)); }
    }
  `]
  protected override willUpdate(changes: PropertyValues<this>) {
    if (!this.bank || changes.has('lane') || changes.has('mode')) {
      const selected = bankFor(this.lane ?? 4)
      this.bank = selected === 'Input' && !this.mode ? 'Scene' : selected
      this.trigger = isTrigger(this.lane ?? 4)
    }
  }
  private browse(bank: Bank) {
    this.bank = bank
    if (this.destination || bank === bankFor(this.lane ?? 4)) return
    if (bank === 'Input') return this.choose(0)
    if (bank === 'Drums & grains') return this.choose(drumLanes[0].id)
    const row = sceneSensors.find(s => isPictureLane(s.level) === (bank === 'Synesthesia'))
    if (row) this.choose(this.trigger ? row.trigger : row.level)
  }
  private choose(id: ChainLane | 0) {
    this.dispatchEvent(new CustomEvent('lane-change', { detail: id }))
  }
  private source(id: ChainLane | 0, label: string, tip?: string) {
    return html`<button class="route-key" type="button" aria-label=${signalName(id, this.mode)}
      aria-pressed=${id === this.lane} data-tip=${tip ?? nothing} data-lane=${id}
      @click=${() => this.choose(id)}>${label}</button>`
  }
  protected override render() {
    const picture = this.bank === 'Synesthesia'
    const scene = picture || this.bank === 'Scene'
    const available = banks.filter(bank => (bank !== 'Input' || this.mode)
      && (bank !== 'Synesthesia' || !this.destination || pictureTarget(this.destination)))
    const response = scene ? html`<div class="group" role="group" aria-label="Response">
      <span class="caption">Response</span>
      <div class="choices mode">
        ${[false,true].map(trigger => html`<button type="button" class="route-key" aria-pressed=${trigger === this.trigger}
          aria-label=${trigger ? 'Trigger' : 'Level'} aria-description=${trigger ? 'One pulse per event' : 'Follow the strength'}
          @click=${() => {
            this.trigger = trigger
            const row = sceneSensors[sensorIndex(this.lane ?? 0)]
            if (!this.destination && row && isPictureLane(row.level) === picture) this.choose(trigger ? row.trigger : row.level)
          }}>${trigger ? 'Trigger' : 'Level'} <span>${trigger ? 'Pulse per event' : 'Follow strength'}</span></button>`)}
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
    ${this.destination ? response : nothing}
    <div class="group" role="group" aria-label="Readings">
      <span class="caption">${this.destination ? 'Connect' : group}</span>
      <div class="choices">
        ${scene ? sceneSensors.filter(s => isPictureLane(s.level) === picture)
          .map(s => this.source(this.trigger ? s.trigger : s.level, s.name, s.tip))
          : this.bank === 'Drums & grains' ? [...drumLanes,...grainLanes].map(s => this.source(s.id, s.name, s.tip))
          : ([0,1,2,3] as const).map(id => this.source(id, signalName(id, this.mode)))}
      </div>
    </div>
    ${this.destination ? nothing : response}
    ${this.bank === 'Input' ? html`<small>${this.mode === 'Water'
      ? 'Water mix follows the whole pickup. The other readings isolate one part of it.'
      : signalName(0, this.mode) + ' follows the whole sound. Bass, Midrange and Treble each follow one band.'}</small>`
      : this.bank === 'Drums & grains' ? html`<small>These pulses come from the drum and grain sequencers.</small>` : nothing}`
  }
}
customElements.define('route-sources', RouteSources)
