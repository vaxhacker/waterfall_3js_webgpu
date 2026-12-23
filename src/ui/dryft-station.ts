import { html, nothing } from 'lit'
import { moteDefaults, moteRecipes } from '../sim/motes'
import type { Family } from '../sim/mote-air'
import { controls, type Parameter, type Settings } from '../sim/settings'
import './bank-plan'
import './brass-regulator'
import './brass-switch'
import type { ChamberAir, Readings } from './dryft-air'
import { desk, deskLayer, type DeskPage, type DeskView, parts } from './dryft-desk'
import { emit, type Field, SettingsPanel } from './fields'
import { icon } from './icons'
import './mapping-row'
import type { MappingRow } from './mapping-row'
import './preset-strip'
import type { PresetPainter } from './preset-strip'
import { travel } from './setting-step'
import styles from './styles/dryft-station.css'

const airPage: DeskPage = { name: 'Air', keys: ['moteWind', 'moteTurbulence', 'moteSeed'], axes: ['moteWind', 'moteTurbulence'] }
const enginePages = ['Air', 'Sources', 'Explorer'] as const
/** Vapor and particles that DRYFT does not make, with a setting of each. */
const elsewhere: readonly (readonly [string, string, Field])[] = [
  ['Precipitation', 'Weather', 'rain'], ['Liquid spray', 'Waterfall', 'spray'], ['Exhaust', 'City', 'cityExhaust'], ['Machine fog', 'Fog machine', 'fogClouds'],
]
/** The tubes use the same bend, so a short bar means the same here. */
export const tubeCurve = 2

/** The eight amounts a preset leaves in the tubes of this scene. */
const score = (settings: Settings): PresetPainter => (canvas, patch) => {
  const paint = canvas.getContext('2d')
  if (!paint) return
  paint.setTransform(canvas.width / 106, 0, 0, canvas.height / 76, 0, 0)
  paint.clearRect(0, 0, 106, 76)
  paint.lineCap = 'round'
  const line = (x: number, from: number, to: number, color: string, width: number) => {
    paint.strokeStyle = color
    paint.lineWidth = width
    paint.beginPath()
    paint.moveTo(x, from)
    paint.lineTo(x, to)
    paint.stroke()
  }
  for (const [i, { amount, hue }] of desk.entries()) {
    const value = patch[amount] ?? settings[amount], h = 3 + 50 * (value / controls[amount][2]) ** (1 / tubeCurve), x = 11 + i * 12
    line(x, 10, 65, '#090610', 8)
    paint.globalAlpha = value ? 0.88 : 0.2
    line(x, 65 - h, 65, hue, 5)
    paint.globalAlpha = 1
    paint.fillStyle = '#f8e2bb'
    paint.fillRect(x - 2.5, 64.3 - h, 5, 1.45)
  }
}

/** The open side of the console: the pages of a layer, the shared air, the
 * sources, or the presets. It never leaves its place under the picture. */
export class DryftStation extends SettingsPanel {
  static override properties = {
    view: { attribute: false }, active: {}, air: { attribute: false }, readings: { attribute: false }, phone: { type: Boolean, reflect: true }, amount: { state: true },
    chosen: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare view: DeskView
  declare active: Parameter | undefined
  declare air: ChamberAir
  declare readings: Readings
  declare phone: boolean
  /** The amount of a modulation source is open over the tray. */
  declare private amount: boolean
  declare private chosen: string
  /** How frozen the falls were before the switch stopped them. */
  private thaw = 0

  constructor() {
    super()
    this.view = { at: 'mix' }
    this.phone = false
    this.amount = false
    this.chosen = ''
  }
  protected override willUpdate(changed: Map<PropertyKey, unknown>) {
    if (!changed.has('view')) return
    this.chosen = ''
    this.amount = false
  }
  private go(view: DeskView) { emit(this, 'open-view', view) }
  /** One level up. False when the console is ready to close. */
  back() { return this.renderRoot.querySelector<MappingRow>('mapping-row')?.back() ?? false }
  private step(key: Parameter, way: number) {
    const value = this.settings[key], next = travel(key, value, way * controls[key][3])
    if (next !== value) this.tune({ [key]: next })
  }

  private heading(tabs: readonly string[], page: number, turn: (page: number) => void, title = '', action: unknown = nothing) {
    const { view } = this, deeper = this.amount || (view.at === 'engine' && !!view.from)
    return html`<header><button type="button" class="back" @click=${() => { if (!this.back()) emit(this, 'close-desk', undefined) }}>
        ${icon('left', 16)}<span>${deeper ? 'Back' : 'Mixer'}</span></button>
      ${tabs.length > 1 ? html`<nav>${tabs.map((name, i) => html`<button type="button" data-page=${i} aria-pressed=${i === page} @click=${() => turn(i)}>${name}</button>`)}</nav>` : nothing}
      ${title ? html`<h2>${title}</h2>` : nothing}${action}</header>`
  }
  private regulator(key: Parameter, hue: string, bare = false) {
    const [label, form] = parts[key] ?? [controls[key][0], 'lens' as const]
    return html`<brass-regulator .param=${key} .value=${this.settings[key]} .label=${label} .form=${form} .hue=${hue}
      ?active=${this.active === key} ?bare=${bare}></brass-regulator>`
  }
  /** The setting in hand, or what a hand can do. */
  private foot(shared?: string) {
    const key = this.active
    if (!key) return html`<p class="foot cue">${icon('swap', 14)}Drag to adjust · ${this.phone ? 'Tap' : 'Click'} a value to type or map${shared && !this.phone ? html`<em>Shared with ${shared}</em>` : nothing}</p>`
    const [name] = controls[key], pinned = this.pins?.includes(key) ?? false
    return html`<div class="foot hand"><div class="nudge">
        <button type="button" aria-label=${`Decrease ${name}`} @click=${() => this.step(key, -1)}>${icon('minus', 15)}</button>
        <span>${parts[key]?.[0]}</span>
        <button type="button" aria-label=${`Increase ${name}`} @click=${() => this.step(key, 1)}>${icon('plus', 15)}</button></div>
      <mapping-row wide heading="" .param=${key} .value=${this.settings[key]} .label=${name} .mask=${this.settings.routes[key] ?? 0} .pinned=${pinned}
        .amounts=${this.settings.routeAmounts?.[key]} .ranges=${this.settings.routeRanges?.[key]} .sources=${this.settings}
        @amount-open=${(e: CustomEvent<boolean>) => { this.amount = e.detail }}></mapping-row></div>`
  }
  private controls({ keys, shared }: DeskPage, hue: string) {
    const plan = keys[0] === 'fogX'
    return html`<div class="tray" ?inert=${this.amount}>${plan ? html`<div class="chart"><bank-plan .settings=${this.settings} .landings=${this.air.landings.slice(0, 25)}></bank-plan>
          <div>${this.regulator('fogX', hue, true)}${this.regulator('fogZ', hue, true)}</div></div>` : nothing}
        ${keys.slice(plan ? 2 : 0).map(item => this.regulator(item, hue))}</div>${this.foot(shared)}`
  }

  private layer(view: DeskView & { at: 'layer' }) {
    const { pages, hue, id } = deskLayer(view.layer), page = pages[view.page] ?? pages[0]!
    const source = id === 'mist' ? 'Waterfall' : id === 'fireAsh' || id === 'embers' ? 'Campfire' : ''
    return html`${this.heading(pages.map(item => item.name), view.page, next => this.go({ ...view, page: next }), pages.length > 1 ? '' : page.name,
      source ? html`<button type="button" class="source" @click=${() => this.go({ at: 'engine', page: 1, from: view })}>${icon(source === 'Waterfall' ? 'droplet' : 'flame', 16)}${source}${icon('right', 14)}</button>` : nothing)}
      ${this.controls(page, hue)}`
  }

  private sources() {
    const { falls, fire } = this.air.sources, { settings: s } = this, mist = this.readings.find(({ id }) => id === 'mist')
    const frozen = s.freeze >= 100
    const pressFalls = () => {
      if (frozen) this.tune({ freeze: this.thaw })
      else if (!falls && mist?.field) emit(this, 'open-cause', mist.field)
      else {
        this.thaw = s.freeze
        this.tune({ freeze: 100 })
      }
    }
    const pressFire = () => {
      // Doused logs stay switched on. They need lighting, as in Campfire.
      if (s.fire && !fire) emit(this, 'hearth-action', 'relight')
      else this.tune({ fire: !s.fire })
    }
    const stopped = mist?.cause === 'gate shut' ? 'Gate shut' : 'Stopped'
    return html`<div class="switches">
        <brass-switch label="Waterfall" .state=${frozen ? 'Frozen' : falls ? 'Flowing' : stopped} .on=${falls} hue="#9cdaff" @switch-press=${pressFalls}></brass-switch>
        <brass-switch label="Campfire" .state=${fire ? 'Burning' : s.fire ? 'Doused' : 'Fire out'} .on=${fire} @switch-press=${pressFire}></brass-switch></div>
      <dl>${(['mist', 'fireAsh', 'embers'] as const).map(id => {
        const { name, hue } = deskLayer(id)
        return html`<div style=${`--ink:${hue}`}><dt>${name}</dt><dd>${this.live(id)} live</dd></div>`
      })}</dl>
      <p class="status">These change the scene · Ground fog and falling ash need no source</p>`
  }
  private live(id: Family) { return this.readings.find(item => item.id === id)?.live ?? 0 }

  private index() {
    return html`<div class="index">${desk.map(({ id, name, hue }) => html`<button type="button" style=${`--ink:${hue}`} @click=${() => this.go({ at: 'layer', layer: id, page: 0 })}>${name}</button>`)}</div>
      <div class="router" role="group" aria-label="Other sources of vapor">${elsewhere.map(([name, owner, field]) =>
        html`<button type="button" @click=${() => emit(this, 'open-cause', field)}>${name}<span>${owner} ↗</span></button>`)}</div>`
  }
  private painted: { amounts: string, paint: PresetPainter } | undefined
  /** Changes with the amounts, so the prints are drawn again only then. */
  private painter() {
    const amounts = desk.map(({ amount }) => this.settings[amount]).join()
    if (this.painted?.amounts !== amounts) this.painted = { amounts, paint: score(this.settings) }
    return this.painted.paint
  }
  private presets() {
    const note = moteRecipes.find(({ name }) => name === this.chosen)?.description
    const total = this.readings.reduce((sum, { live }) => sum + live, 0)
    return html`${this.heading([], 0, () => {}, '', html`<button type="button" class="source reset" aria-label="Reset particles"
        @click=${() => { this.chosen = ''; this.tune(moteDefaults) }}>${icon('reset', 16)}Reset</button>`)}
      <preset-strip rail label="Atmosphere presets" .presets=${moteRecipes} .settings=${this.settings} .paint=${this.painter()}
        @recipe-applied=${(e: CustomEvent<string>) => { this.chosen = e.detail }}></preset-strip>
      <p class="status" role="status">${note ? html`<span><strong>${this.chosen}</strong> · ${note}</span>` : `${total} particles aloft · Each bar is one tube`}</p>`
  }

  protected override render() {
    const { view } = this
    if (view.at === 'mix') return nothing
    if (view.at === 'layer') return this.layer(view)
    if (view.at === 'presets') return this.presets()
    return html`${this.heading(enginePages, view.page, page => this.go({ ...view, page }))}
      ${view.page === 1 ? this.sources() : view.page === 2 ? this.index() : this.controls(airPage, '#d4adff')}`
  }
}
customElements.define('dryft-station', DryftStation)
