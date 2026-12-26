import { html, nothing, type PropertyValues } from 'lit'
import { webRecipes, webWorld } from '../../../simulation/buildings/worlds/vr-world'
import type { Settings } from '../../../simulation/settings/settings'
import { sliderLabel } from '../../settings/catalog'
import { type Field, SettingsPanel } from '../../settings/fields'
import '../../shell/maker-mark'
import './menu-tabs'
import '../../settings/preset-picker'
import { revealSetting } from '../../settings/reveal'
import styles from './wrlds-studio.css'
import './thumb-wheel'
import './world-icon'
import './world-view'
import { drawnAmount, isWorldKey, type ModelId, modelIds, modelKeys, wheelKeys, worldChanged, type WorldKey, worldKeys, worldTabs, worldText } from './wrlds-settings'

const hues = new Set<WorldKey>(['vrSailDye', 'vrMachHue'])
const amount = (key: WorldKey, s: Settings) => worldText(key, s[key])

/** WRLDS.WRL: an examiner for the VRML models in the scene. The shelf chooses
 * a model, the four wheels place and size it, and the list below holds every
 * setting in the open tab. */
export class WrldsStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false, hasChanged: worldChanged },
    running: { type: Boolean },
    preview: { type: Boolean, reflect: true },
    readTime: { attribute: false },
    readSails: { attribute: false },
    tab: { state: true },
    picked: { state: true },
    touched: { state: true },
    narrow: { state: true },
  }
  declare live?: Settings
  declare running?: boolean
  declare preview?: boolean
  declare readTime?: () => number
  declare readSails?: () => number | undefined
  private declare tab: string
  private declare picked: ModelId
  /** The setting last used or focused. Its mapping sits in the status line. */
  private declare touched: WorldKey | undefined
  private declare narrow: boolean
  private readonly fit = new ResizeObserver(([entry]) => {
    if (entry?.contentRect.width) this.narrow = entry.contentRect.width < 500
  })

  constructor() {
    super()
    this.picked = 'mill'
    this.tab = worldTabs[1]?.id ?? ''
    this.narrow = false
  }
  override connectedCallback() {
    super.connectedCallback()
    this.fit.observe(this)
  }
  override disconnectedCallback() {
    this.fit.disconnect()
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    // Open on a model the scene already has.
    if (!this.hasUpdated && this.settings && !this.settings.vrMill) {
      const there = modelIds.find(id => drawnAmount(id, this.settings) > 0)
      if (there) this.pick(there)
    }
  }
  private get open() { return worldTabs.find(tab => tab.id === this.tab) ?? worldTabs[0]! }

  private pick(id: ModelId) {
    this.picked = id
    if (!this.open.models.includes(id)) this.tab = worldTabs.find(tab => tab.models.includes(id))?.id ?? this.tab
  }
  private readonly show = (event: CustomEvent<string>) => {
    event.stopPropagation()
    this.tab = event.detail
    this.touched = undefined
    const [first] = this.open.models
    if (first && !this.open.models.includes(this.picked)) this.picked = first
    this.renderRoot.querySelector('.rows')?.scrollTo(0, 0)
  }
  /** Open the right tab for a jump from search. */
  async reveal(field: Field) {
    if (!isWorldKey(field)) return false
    const home = worldTabs.find(tab => tab.keys.includes(field))
    if (home) {
      this.tab = home.id
      const id = modelIds.find(model => modelKeys[model] === field || (wheelKeys[model] as readonly unknown[]).includes(field) && field !== 'vrMachYaw')
      if (id && home.models.includes(id)) this.picked = id
      else if (home.models[0] && !home.models.includes(this.picked)) this.picked = home.models[0]
    }
    await this.updateComplete
    return revealSetting(this, field)
  }
  private readonly take = (event: Event) => {
    for (const el of event.composedPath()) {
      if (el === event.currentTarget) return
      const key = (el as { param?: unknown }).param ?? (el instanceof HTMLElement ? el.dataset.key : undefined)
      if (isWorldKey(key)) {
        this.touched = key
        return
      }
    }
  }

  private value(key: WorldKey, name = sliderLabel(key)) {
    return html`<precise-value class="value" .param=${key} .label=${name} .value=${this.settings[key]} .text=${amount(key, this.settings)}></precise-value>`
  }
  private wheel(place: 'left' | 'across' | 'heading' | 'right') {
    const key = wheelKeys[this.picked][{ left: 0, across: 1, heading: 2, right: 3 }[place]] as WorldKey | undefined
    const upright = place === 'left' || place === 'right', name = key && sliderLabel(key)
    return html`<thumb-wheel class=${place} ?upright=${upright} .toward=${place === 'left' && key !== 'vrAltitude'}
        .param=${key} .label=${name ?? ''} .value=${key ? this.settings[key] : 0}></thumb-wheel>
      <div class=${`foot ${place}`}>${key ? html`<span>${name}</span>${this.value(key, name)}` : nothing}</div>`
  }
  private shelf() {
    return html`<div class="shelf" role="group" aria-label="Models">${modelIds.map(id => {
      const key = modelKeys[id], name = sliderLabel(key), on = id === this.picked
      return html`<div class=${on ? 'pick' : ''}>
        <button type="button" aria-label=${name} aria-pressed=${on} aria-description=${`Point the wheels and handles at this model. In the scene: ${amount(key, this.settings)}.`}
          @click=${() => this.pick(id)}><world-icon .model=${id} .settings=${this.settings}></world-icon><span>${name}</span></button>
        ${this.value(key, name)}</div>`
    })}</div>`
  }
  private list() {
    return html`<div class="rows" role="group" aria-label=${this.tab}>
      ${this.open.keys.map(key => html`<flow-slider class=${hues.has(key) ? 'hue' : ''} .param=${key} .label=${sliderLabel(key)}
        .compact=${true} .direct=${true} .mask=${0} .value=${this.settings[key]}></flow-slider>`)}
      <preset-picker instant .recipes=${webRecipes} .base=${webWorld.defaults} .settings=${this.settings} subject="VRML worlds"></preset-picker>
    </div>`
  }
  private status() {
    const { touched } = this, name = touched && sliderLabel(touched)
    return html`<footer>${touched && name
      ? html`<div class="strip" role="group" aria-label=${`Mapping and pin for ${name}`}><span>${name}</span>${this.routing(touched, name)}</div>`
      : html`<span>${this.tab}: ${this.open.keys.length} of ${worldKeys.length} settings</span>`}<maker-mark></maker-mark></footer>`
  }
  protected override render() {
    const { settings: s, preview, narrow } = this
    return html`<article ?inert=${preview} ?data-narrow=${narrow} @focusin=${this.take} @pointerdown=${this.take} @tune=${this.take}>
      <div class="inner">
        <menu-tabs label="WRLDS settings" .tabs=${worldTabs} .selected=${this.tab} .narrow=${narrow} @change-view=${this.show}></menu-tabs>
        <section class="exam" aria-label="Examiner">
          <world-view ?small=${narrow} .settings=${s} .live=${this.live ?? s} .picked=${this.picked} .running=${!!this.running && !preview} .readTime=${this.readTime} .readSails=${this.readSails}></world-view>
          ${(['left', 'across', 'heading', 'right'] as const).map(place => this.wheel(place))}
        </section>
        ${this.shelf()}${this.list()}${this.status()}
      </div>
    </article>`
  }
}
customElements.define('wrlds-studio', WrldsStudio)
