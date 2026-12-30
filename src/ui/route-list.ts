import { routeReading } from '@waterfallsim/studio/scene/device-routes'
import { appLinks } from '@waterfallsim/studio/ui/events'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, LitElement, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { channels, destination } from '@waterfallsim/studio/scene/modulation'
import { isMacro, macroKeys } from '@waterfallsim/studio/scene/macro-dials'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { emit, lfoColors } from '@waterfallsim/studio/ui/fields'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import routeStyles from './styles/route-list.css'

const oscillators = channels.map((name, i) => ({ name, bit: 1 << i, color: lfoColors[name] }))
const sidechain = [{ name: 'Sidechain', bit: 16, color: '#fa91bc' }]

/** List each active connection once, including parameters driven by several sources. */
export class RouteList extends LitElement {
  private readonly allowAppLinks = appLinks(this)
  static override properties = {
    routes: { attribute: false },
    macroMap: { attribute: false },
    amounts: { attribute: false },
    sidechain: { type: Boolean },
    live: { attribute: false },
  }
  declare routes: Settings['routes']
  declare macroMap?: Settings['macroMap']
  declare amounts?: Settings['routeAmounts']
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
          const action = (this.sidechain ? `Open ${appTitles.sensor} for ` : 'Unmap ' + name + ' from ') + label
          const percent = Math.round((this.amounts?.[key]?.[bit] ?? 1) * 100)
          const amount = (percent > 0 ? '+' : '') + percent + '%'
          const [, , , step, unit] = controls[key]
          const digits = Math.max(0, Math.min(3, String(step).split('.')[1]?.length ?? 0))
          if (this.sidechain && !this.allowAppLinks()) return html`<span class="route-readout">
            ${label} · ${this.live ? routeReading(this.live,key).toFixed(digits) + unit : amount}
          </span>`
          return html`<button
            type="button"
            class=${this.live ? 'active' : ''}
            style=${'--signal:' + color}
            aria-label=${action}
            aria-description=${'Amount ' + amount + '. ' + (this.sidechain ? 'Edit in the Sens0R matrix.'
              : 'Activate to disconnect. Drag ' + name + ' beside the slider to adjust its amount.')}
            @click=${() => this.sidechain ? emit(this,'open-input',{target:key}) : emit(this, 'map-lfo', { key, bit })}
          >
            ${this.sidechain ? label : name + ' → ' + label}
            ${
              this.live
                ? html`<span aria-hidden="true">${routeReading(this.live,key).toFixed(digits)}${unit}</span>`
                : this.amounts
                  ? html`<span>${amount}</span>`
                  : nothing
            } ${this.sidechain ? '↗' : '×'}
          </button>`
        },
      )}
    </div>`
  }
}
customElements.define('route-list', RouteList)
