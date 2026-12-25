import { html, svg, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { guard } from 'lit/directives/guard.js'
import { assignable } from '../../../simulation/modulation/modulation'
import { channels, controls, type Parameter, type Settings } from '../../../simulation/settings/settings'
import { searchSettings } from '../../settings/catalog'
import { emit, lfoColors, SettingsPanel } from '../../settings/fields'
import { icon } from '../../controls/icons'
import { display, percent, targetLabel } from '../sidechain/input-routing'
import type { ParameterRoutes } from '../parameter-routes'
import { pathFor } from '../../settings/paths'
import styles from './lfo-patch.css'

const sources = [
  ...channels.map((name, i) => ({ name, bit: 1 << i, color: lfoColors[name] })),
  { name: 'Sidechain', bit: 16, color: '#fa91bc' },
]
const quick: Parameter[] = ['flow', 'spray', 'mist', 'ripple', 'bloom', 'wind', 'audioLevel', 'macro1']

/** A physical patch row for one destination, using the same five switches
 * and range editor as the scene controls. Browsing never writes a mapping. */
export class LfoPatch extends SettingsPanel {
  static override properties = {
    live: { attribute: false },
    target: { state: true },
    query: { state: true },
    index: { state: true },
    limit: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare live: Settings
  declare private target: Parameter
  declare private query: string
  declare private index: number
  declare private limit: number
  private results: Parameter[] = []

  constructor() {
    super()
    this.query = ''
    this.index = 0
    this.limit = 30
  }
  protected override willUpdate(changed: PropertyValues) {
    const keys = Object.keys(this.settings.routes) as Parameter[]
    this.target ??= keys.find(key => (this.settings.routes[key] ?? 0) & 15) ?? 'flow'
    if (changed.has('settings') || changed.has('query')) {
      this.results = this.query.trim()
        ? searchSettings(this.query, this.settings).filter((key): key is Parameter =>
            Object.hasOwn(controls, key) && assignable(key as Parameter))
        : [...new Set([...keys, ...quick])]
    }
  }
  private async edit(key: Parameter, bit: number) {
    this.target = key
    await this.updateComplete
    const routes = this.renderRoot.querySelector<ParameterRoutes>('parameter-routes')
    routes?.scrollIntoView({ block: 'nearest' })
    await routes?.openAmount(bit)
  }
  private choose(key: Parameter) {
    this.target = key
    this.renderRoot.querySelector<HTMLElement>('#picker')?.hidePopover()
    this.renderRoot.querySelector<HTMLElement>('.destination')?.focus({ preventScroll: true })
  }
  private reset(query: string) {
    this.query = query
    this.index = 0
    this.limit = 30
    this.renderRoot.querySelector('#results')?.scrollTo(0, 0)
  }
  private async key(event: KeyboardEvent) {
    event.stopPropagation()
    const direction = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    if (direction && this.results.length) {
      event.preventDefault()
      this.index = Math.max(0, Math.min(this.results.length - 1, this.index + direction))
      this.limit = Math.max(this.limit, this.index + 1)
      await this.updateComplete
      this.renderRoot.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
    } else if (event.key === 'Enter' && this.results[this.index]) {
      event.preventDefault()
      this.choose(this.results[this.index]!)
    }
  }
  private picker(label: string) {
    return html`<button class="destination" popovertarget="picker" aria-label=${'Choose destination · ' + label}
        aria-description="Search for a setting to patch. Selecting the destination leaves the current connections unchanged."
        @click=${() => this.reset('')}>
        <span>${label}</span>${icon('down', 14)}
      </button>
      <div id="picker" popover="auto" @toggle=${(e: ToggleEvent) => {
        if (e.newState === 'open') this.renderRoot.querySelector('input')?.focus()
      }}>
        <input type="search" role="combobox" placeholder="Find a destination" aria-label="Find a destination"
          aria-description="Search settings and macro names. Arrow keys move through matches. Enter selects a destination."
          aria-expanded="true" aria-controls="results" aria-autocomplete="list" autocomplete="off"
          aria-activedescendant=${this.results[this.index] ? 'option-' + this.index : nothing}
          .value=${this.query} @keydown=${this.key}
          @input=${(e: Event) => this.reset((e.currentTarget as HTMLInputElement).value)}>
        <div id="results" role="listbox" aria-label="Destinations">
          ${this.results.slice(0, this.limit).map((key, i) => html`<button role="option" id=${'option-' + i}
            aria-selected=${i === this.index} tabindex="-1" @click=${() => this.choose(key)}>
            <span>${targetLabel(this.settings, key)}</span><small>${pathFor(key)}</small>
          </button>`)}
          ${this.results.length ? nothing : html`<small>No matching destinations</small>`}
          ${this.results.length > this.limit
            ? html`<button @click=${() => { this.limit += 30 }}>More destinations</button>` : nothing}
        </div>
      </div>`
  }
  private connections() {
    const s = this.settings
    const keys = Object.keys(s.routes) as Parameter[]
    const routes = sources.flatMap(source =>
      keys.filter(key => s.routes[key]! & source.bit).map(key => ({ key, ...source })))
    const saved = [s.routeAmounts, s.routeRanges, s.chainLanes].some(map => Object.keys(map).length)
    if (!routes.length && !saved) return nothing
    return html`<footer>
      <div class="maplist" role="group" aria-label="Mappings">
        ${repeat(routes, ({ key, bit }) => key + bit, ({ key, bit, color, name }) => {
          const label = targetLabel(s, key)
          const amount = percent(s.routeAmounts[key]?.[bit] ?? 1)
          const range = s.routeRanges[key]?.[bit]
          const detail = range ? ` · ${display(key, range.min)} – ${display(key, range.max)}` : ''
          return html`<div class="route" style=${'--signal:' + color}>
            <button class="edit" aria-label=${'Edit ' + name + ' to ' + label}
              aria-description=${'Change amount ' + amount + detail + ' and mapping range.'}
              @click=${() => this.edit(key, bit)}>
              <b>${name === 'Sidechain' ? 'SC' : name}</b><span>${label}</span><output>${amount}${detail}</output>
            </button>
            <button class="remove" aria-label=${'Unmap ' + name + ' from ' + label}
              aria-description=${'Amount ' + amount + '. Activate to disconnect.'}
              @click=${() => emit(this, 'map-lfo', { key, bit })}>${icon('close', 14)}</button>
          </div>`
        })}
      </div>
      <button class="clear" aria-label="Clear all mappings"
        aria-description="Remove all LFO and sidechain connections, including their saved amounts and custom ranges."
        @click=${() => this.tune({ routes: {}, routeAmounts: {}, routeRanges: {}, chainLanes: {} })}>
        Clear LFO + SC
      </button>
    </footer>`
  }
  private patchboard(label: string) {
    const mask = this.settings.routes[this.target] ?? 0
    return html`<div class="jacks">
      ${this.routing(this.target, label)}
      ${svg`<svg class="cords" viewBox="0 0 200 52" preserveAspectRatio="none" aria-hidden="true">
        ${sources.map(({ bit, color }, i) => {
          const x = 20 + 40 * i
          const d = `M${x},1 C${x},${50 - 4 * i} 21,${3 + i * 6} 21,52`
          return mask & bit ? svg`<g style=${'--signal:' + color}>
              <path d=${d} stroke="#05070bf2" stroke-width="8"/>
              <path d=${d} stroke="var(--signal)" stroke-width="5.7"/>
              <path d=${d} stroke="#fff8" stroke-width="1.6" transform="translate(0,-1)"/>
            </g>` : nothing
        })}
      </svg>`}
      <div class="destination-row">
        <i class=${mask ? 'plug' : ''} aria-hidden="true"></i>
        ${this.picker(label)}
      </div>
    </div>`
  }
  protected override render() {
    const key = this.target
    const s = this.settings
    const base = display(key, s[key])
    const live = display(key, this.live[key])
    return html`<div class="rail">
      <slot></slot>
      <section class="patch" aria-label="Patch bay">
        <strong>Patch bay</strong>
        ${guard([s, key, this.query, this.index, this.limit], () => this.patchboard(targetLabel(s, key)))}
        <div class="values" aria-live="off"><span>${base}</span> → <b>${live}</b></div>
      </section>
    </div>
    ${guard([s], () => this.connections())}`
  }
}
customElements.define('lfo-patch', LfoPatch)
