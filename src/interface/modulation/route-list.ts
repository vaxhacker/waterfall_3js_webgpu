import { html, LitElement, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { channels, destination, selectLane } from '../../simulation/modulation/modulation'
import { isMacro, macroKeys } from '../../simulation/modulation/macros/macro-dials'
import { controls, type ChainLane, type Parameter, type Settings } from '../../simulation/settings/settings'
import '../effects/compressors/chain-lane'
import { emit, lfoColors } from '../settings/fields'
import { foundation } from '../controls/foundation'
import routeStyles from './route-list.css'

const oscillators = channels.map((name, i) => ({ name, bit: 1 << i, color: lfoColors[name] }))
const sidechain = [{ name: 'Sidechain', bit: 16, color: '#fa91bc' }]

/** List each active connection once, including parameters driven by several sources. */
export class RouteList extends LitElement {
  static override properties = {
    routes: { attribute: false },
    macroMap: { attribute: false },
    amounts: { attribute: false },
    lanes: { attribute: false },
    sidechain: { type: Boolean },
    live: { attribute: false },
  }
  declare routes: Settings['routes']
  declare macroMap?: Settings['macroMap']
  declare amounts?: Settings['routeAmounts']
  declare lanes?: Settings['chainLanes']
  declare sidechain: boolean
  declare live?: Settings
  static override styles = [...foundation, routeStyles]

  protected override render() {
    const keys = Object.keys(this.routes) as Parameter[]
    const sources = this.sidechain ? sidechain : oscillators
    const connections = sources.flatMap((source) =>
      keys.filter((key) => this.routes[key]! & source.bit).map((key) => ({ ...source, key })),
    )
    if (!connections.length) return nothing
    return html`<div
      class="maplist"
      role="group"
      aria-label=${this.sidechain ? 'Sidechain mappings' : 'LFO mappings'}
    >
      ${repeat(
        connections,
        ({ key, bit }) => bit + ':' + key,
        ({ name, key, bit, color }) => {
          const slot = isMacro(key) && this.macroMap?.[macroKeys.indexOf(key)]
          const label = slot ? destination(key) + ' · ' + slot.label : destination(key)
          const remove = (this.sidechain ? 'Remove sidechain from ' : 'Unmap ' + name + ' from ') + label
          const percent = Math.round((this.amounts?.[key]?.[bit] ?? 1) * 100)
          const amount = (percent > 0 ? '+' : '') + percent + '%'
          const [, , , step, unit] = controls[key]
          const digits = Math.max(0, Math.min(3, String(step).split('.')[1]?.length ?? 0))
          const button = html`<button
            type="button"
            class=${this.live ? 'active' : ''}
            style=${'--signal:' + color}
            aria-label=${remove}
            aria-description=${'Amount ' + amount + '. Activate to disconnect. To adjust, hold ' +
              (this.sidechain ? 'the pink dot' : name) + ' beside the slider or press ↓ on it.'}
            @click=${() => emit(this, 'map-lfo', { key, bit })}
          >
            ${this.sidechain ? label : name + ' → ' + label}
            ${
              this.live
                ? html`<span aria-hidden="true">${this.live[key].toFixed(digits)}${unit}</span>`
                : this.amounts
                  ? html`<span>${amount}</span>`
                  : nothing
            } ×
          </button>`
          if (!this.sidechain) return button
          return html`<div class="connection">
            <chain-lane compact .label=${label} .lane=${this.lanes?.[key]}
              @lane-change=${(e: CustomEvent<ChainLane | 0>) =>
                emit(this, 'tune', selectLane(this.lanes ?? {}, key, e.detail))}
            ></chain-lane>
            ${button}
          </div>`
        },
      )}
    </div>`
  }
}
customElements.define('route-list', RouteList)
