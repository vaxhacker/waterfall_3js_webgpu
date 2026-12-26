import { css, html, LitElement, nothing, type PropertyValues } from 'lit'
import { grainLanes } from '../sim/grain-score'
import { drumLanes } from '../sim/break-score'
import { isPictureLane, isTrigger, pictureTarget, sceneSensors, scoreSource, sensorIndex } from '../sim/scene-signals'
import type { ChainLane, Parameter } from '../sim/settings'
import type { Request } from '../sim/input-source'
import { signalName } from './input-routing'
import { foundation } from './foundation'
import panel from './styles/route-panel.css'

const banks = ['Input', 'Scene', 'Synesthesia', 'Patterns'] as const
type Bank = typeof banks[number]
function bankFor(id: number): Bank {
  return scoreSource(id) ? 'Patterns' : isPictureLane(id) ? 'Synesthesia' : sensorIndex(id) >= 0 ? 'Scene' : 'Input'
}

/** One set of source buttons for the matrix and the destination's SC socket.
 * Looking through another bank never changes an assignment. */
class RouteSources extends LitElement {
  static override properties = {
    lane: { type: Number }, mode: {}, destination: {}, bank: { state: true }, trigger: { state: true },
  }
  declare lane?: ChainLane | 0
  declare mode?: Request
  declare destination?: Parameter
  declare private bank: Bank
  declare private trigger: boolean
  static override styles = [...foundation, panel, css`
    :host { display:grid; gap:6px; min-width:0; }
    div { display:flex; flex-wrap:wrap; gap:4px; }
    button.route-key:not(.toggle,.pin) { flex:auto; text-transform:none; padding:4px 6px; letter-spacing:0; }
    button.route-key[aria-pressed=true]:not(.toggle,.pin) { background:#80edd7; color:#0d201e; }
    .bank button.route-key:not(.toggle,.pin) { background:#14181d; color:#d7e1ea; }
    .bank button.route-key[aria-pressed=true]:not(.toggle,.pin) { color:#ffd189; border-color:currentColor; }
    button:disabled { opacity:.5; }
  `]
  protected override willUpdate(changes: PropertyValues<this>) {
    if (!this.bank || changes.has('lane')) {
      this.bank = bankFor(this.lane ?? 4)
      this.trigger = isTrigger(this.lane ?? 4)
    }
  }
  private browse(bank: Bank) {
    this.bank = bank
    // In the matrix keep Map paired with a visible source. A socket only
    // commits when a specific reading has been clicked.
    if (this.destination || bank === bankFor(this.lane ?? 4)) return
    if (bank === 'Input') return this.choose(0)
    if (bank === 'Patterns') return this.choose(drumLanes[0].id)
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
    const blocked = this.destination && !pictureTarget(this.destination)
    return html`<div class="bank" role="group" aria-label="Source type">
      ${banks.map(bank => html`<button type="button" class="route-key" aria-pressed=${bank === this.bank}
        ?disabled=${bank === 'Synesthesia' && blocked}
        data-tip=${bank === 'Synesthesia' && blocked ? 'Color readings support visuals, water sounds and effects.' : nothing}
        @click=${() => this.browse(bank)}>${bank}</button>`)}
    </div>
    ${scene ? html`<div class="bank" role="group" aria-label="Response">
      ${[false,true].map(trigger => html`<button type="button" class="route-key" aria-pressed=${trigger === this.trigger}
        @click=${() => {
          this.trigger = trigger
          const row = sceneSensors[sensorIndex(this.lane ?? 0)]
          if (!this.destination && row && isPictureLane(row.level) === picture) this.choose(trigger ? row.trigger : row.level)
        }}>${trigger ? 'Trigger' : 'Level'}</button>`)}
    </div>` : nothing}
    <div role="group" aria-label="Sources">
      ${scene ? sceneSensors.filter(s => isPictureLane(s.level) === picture)
        .map(s => this.source(this.trigger ? s.trigger : s.level, s.name, s.tip))
        : this.bank === 'Patterns' ? [...drumLanes,...grainLanes].map(s => this.source(s.id, s.name, s.tip))
        : ([0,1,2,3] as const).map(id => this.source(id, signalName(id, this.mode)))}
    </div>`
  }
}
customElements.define('route-sources', RouteSources)
