import { html, nothing } from 'lit'
import { channels } from '../sim/modulation'
import type { ChainLane, RouteRange } from '../sim/settings'
import { firstSceneLane, scoreSource } from '../sim/scene-signals'
import { laneGroups } from './chain-lane'
import { emit } from './events'
import { MappingRow } from './mapping-row'
import styles from './styles/mapping-line.css'

/** A mapping-row for a low console: one line of flat keys. The amount, range
 * and input lie side by side in the space the owner leaves for them, inside
 * its nearest positioned element at --amount-inset. Every sidechain input is
 * a key, so no list opens over the picture. Escape closes the amount. */
export class MappingLine extends MappingRow {
  static override styles = [...MappingRow.styles, styles]
  protected override get amountFace() {
    return html`<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M2 12q5-16 10 0t10 0"/></svg>Mod`
  }
  constructor() {
    super()
    this.addEventListener('keydown', event => {
      if (!this.editing) return
      event.stopPropagation()
      if (event.key !== 'Escape') return
      event.preventDefault()
      this.closeAmount()
    })
  }
  private edit(change: { amount?: number; lane?: ChainLane; range?: RouteRange | null }) {
    const bit = this.editing
    emit(this, 'route-amount', { key: this.param, bit, amount: this.amounts?.[bit] ?? 1, ...change })
  }
  private lanes(label: string, lane: number) {
    return html`<div class="lanes" role="group" aria-label=${`Sidechain source · ${label}`}>
      ${laneGroups(this.chain?.mode).map(group => html`<span>${group.label}</span>${group.options.map(([id, name]) => html`<button type="button"
        aria-pressed=${id === lane} @click=${() => this.edit({ lane: id as ChainLane })}>${name}</button>`)}`)}
    </div>`
  }
  protected override amountEditor(label: string) {
    const bit = this.editing, { param, sources } = this
    const side = bit === 16, lane = sources?.chainLanes[param] ?? 0
    const letter = side ? undefined : channels[Math.log2(bit)]!
    const name = letter ? `LFO ${letter}` : 'Sidechain', value = Math.round((this.amounts?.[bit] ?? 1) * 100)
    return html`<div class="amount" role="group" aria-label=${`${name} mapping · ${label}`}>
      <div class="share">
        <label for="amt">${name} amount<output>${value}%</output></label>
        <input id="amt" type="range" min="-100" max="100" step="1" .value=${String(value)} style=${`--fill:${(value + 100) / 2}%`}
          aria-label=${`${name} amount · ${label}`} aria-valuetext=${`${value}%`}
          aria-description="Editing connects this source. Zero stops its effect and negative values reverse it."
          @input=${(e: Event) => this.edit({ amount: (e.currentTarget as HTMLInputElement).valueAsNumber / 100 })}>
        ${side ? this.lanes(label, lane) : nothing}
      </div>
      <route-range .param=${param} .range=${this.ranges?.[bit]} .mic=${side}
        .depth=${letter ? sources?.[`depth${letter}`] : scoreSource(lane) ? 100 : lane >= firstSceneLane ? sources?.sceneDepth : sources?.chainDepth}
        @edit-range=${(e: CustomEvent<RouteRange | null>) => this.edit({ range: e.detail })}></route-range>
    </div>`
  }
}
customElements.define('mapping-line', MappingLine)
