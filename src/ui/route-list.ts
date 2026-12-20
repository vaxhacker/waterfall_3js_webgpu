import { html, LitElement, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { channels, destination } from '../sim/modulation'
import { isMacro, macroKeys } from '../sim/macro-dials'
import type { Parameter, Settings } from '../sim/settings'
import { emit, lfoColors } from './fields'
import { foundation } from './foundation'
import routeStyles from './styles/route-list.css'

const oscillators = channels.map((name, i) => ({ name, bit: 1 << i, color: lfoColors[name] }))
const sidechain = [{ name: 'Sidechain', bit: 16, color: '#fa91bc' }]

/** List each active connection once, including parameters driven by several sources. */
export class RouteList extends LitElement {
  static override properties = {
    routes: { attribute: false },
    macroMap: { attribute: false },
    amounts: { attribute: false },
    sidechain: { type: Boolean },
  }
  declare routes: Settings['routes']
  declare macroMap?: Settings['macroMap']
  declare amounts?: Settings['routeAmounts']
  declare sidechain: boolean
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
          return html`<button
            type="button"
            style=${'--signal:' + color}
            aria-label=${remove}
            aria-description=${this.amounts ? 'Amount ' + amount : nothing}
            data-tip=${this.amounts ? remove + ' · ' + amount : remove}
            @click=${() => emit(this, 'map-lfo', { key, bit })}
          >
            ${this.sidechain ? label : name + ' → ' + label}
            ${this.amounts ? html`<span>${amount}</span>` : nothing} ×
          </button>`
        },
      )}
    </div>`
  }
}
customElements.define('route-list', RouteList)
