import { html, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { Family } from '../sim/mote-air'
import { airKeys, layerFor, moteLayers } from '../sim/mote-layers'
import { moteDefaults, moteRecipes } from '../sim/motes'
import type { Parameter, Settings } from '../sim/settings'
import type { Quench } from '../sim/steam'
import type { DesignTransit } from '../sim/designer-flow'
import { ChamberAir, type Readings } from './dryft-air'
import './dryft-chamber'
import './dryft-flow'
import './dryft-layer'
import { dryftPlate } from './dryft-plate'
import { emit, SettingsPanel, type Field } from './fields'
import { icon } from './icons'
import { instrumentFor } from './instrument-catalog'
import './log-gauge'
import './preset-picker'
import { revealSetting } from './reveal'
import { VisibleMeter } from './visible-meter'
import styles from './styles/dryft.css'

const airNames = { moteWind: 'Wind', moteTurbulence: 'Eddies', moteSeed: 'Seed' } as const

/** DRYFT edits the particle layers of the scene. Its chamber shows them where
 * the scene has them. The rows set how many, the bench beside them the shape. */
export class DryftStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, running: { type: Boolean }, preview: { type: Boolean },
    readTime: { attribute: false }, readTransit: { attribute: false }, readQuench: { attribute: false },
    layer: { state: true },
  }
  declare live?: Settings
  declare running?: boolean
  declare preview?: boolean
  declare readTime?: () => number
  declare readTransit?: () => DesignTransit
  declare readQuench?: () => Quench
  declare private layer: Family
  private drawn = -1
  private readonly air = new ChamberAir(() => ({
    settings: this.settings,
    live: this.live ?? this.settings,
    seconds: this.readTime?.() ?? 0,
    quench: this.readQuench?.(),
    transit: this.readTransit?.(),
  }))

  constructor() {
    super()
    this.layer = 'fog'
    this.compactSliders = true
    // The two views draw on their own clock while the scene runs. Counts are
    // read four times a second, and a paused scene is followed step by step.
    new VisibleMeter(this, 250, () => !this.preview, () => {
      if (this.air.sync().revision !== this.drawn) this.requestUpdate()
    })
  }
  private get moving() { return !!this.running && !this.preview }

  /** Modulation reaches the picture and the counts through their clocks. */
  protected override shouldUpdate(changes: PropertyValues<this>) {
    if (this.hasUpdated && changes.size === 1 && changes.has('live') && (this.moving || this.preview)) return false
    return super.shouldUpdate(changes)
  }

  async reveal(field: Field) {
    const layer = layerFor(field, this.layer)
    if (!layer && !(airKeys as readonly string[]).includes(field)) return false
    if (layer) this.layer = layer.id
    await this.updateComplete
    return revealSetting(this, field)
  }

  /** On a phone the shape controls sit below the rows, so bring them up. */
  private async shape(layer: Family) {
    this.layer = layer
    await this.updateComplete
    this.renderRoot.querySelector('.bank')?.scrollIntoView({ block: 'nearest' })
  }

  private openCause(event: CustomEvent<Parameter | 'fire'>) {
    const field = event.detail
    if (instrumentFor(field) === 'dryft') void this.reveal(field)
    // Its owner may be another app or a folder of settings.
    else emit(this, instrumentFor(field) ? 'open-apps' : 'open-section', field)
  }

  private header() {
    return html`<header>
      ${dryftPlate}
      <div class="recipe"><preset-picker subject="Atmosphere" instant compact .recipes=${moteRecipes} .settings=${this.settings}></preset-picker>
      <button type="button" class="reset" aria-label="Reset particles"
        aria-description="Restore the original particle settings. Keep the fire switch and scene wind unchanged."
        @click=${() => this.tune(moteDefaults)}>${icon('reset', 17)}</button></div>
    </header>`
  }

  private sources(readings: Readings) {
    const { falls, fire } = this.air.sources
    return html`<div class="rows" @select-layer=${(e: CustomEvent<Family>) => void this.shape(e.detail)}
        @open-cause=${this.openCause}>
        ${moteLayers.map((item, i) => {
          const reading = readings[i]
          return reading && html`<dryft-layer .layer=${item} .reading=${reading} ?selected=${item.id === this.layer}>
            ${guard([this.settings, this.pins], () => this.slider(item.amount, item.name))}
          </dryft-layer>`
        })}
      </div>
      <dryft-flow .readings=${readings} ?falls=${falls} ?fire=${fire}></dryft-flow>`
  }

  private bank() {
    const layer = moteLayers.find(({ id }) => id === this.layer)
    if (!layer) return nothing
    const shared = layer.id === 'ash' || layer.id === 'fireAsh'
    return html`<section class="bank" aria-label=${`${layer.name} shape`}>
      <h2>${layer.name}</h2>
      ${shared ? html`<small>Both kinds of ash share these flakes.</small>` : nothing}
      ${layer.id === 'flies' ? html`<small>For dark gnats, turn Firefly glow down to zero.</small>` : nothing}
      ${layer.source === 'Fire' ? html`<button type="button" class="link" @click=${() => emit(this, 'open-instrument', 'campfire')}
        aria-description="Open the fire itself. Douse, relight and shape the flame there.">Open Campfire ↗</button>` : nothing}
      <div class="shape">${this.sliders(...layer.keys)}</div>
    </section>`
  }

  protected override render() {
    const s = this.settings, { air } = this
    const readings = air.readings()
    this.drawn = air.revision
    const live = readings.reduce((sum, item) => sum + item.live, 0)
    const set = readings.reduce((sum, item) => sum + item.configured, 0)
    const lip = air.landings.slice(0, 25)
    const figures = {
      wind: air.wind, ...air.plume(), misty: !!readings[0]?.live, frozen: (this.live ?? s).freeze >= 100,
      landings: lip.filter(({ cover }) => cover > 0.05).length / lip.length,
      phase: this.moving ? readings.map(({ state }) => state).join() : String(air.revision),
    }
    return html`<article aria-label="DRYFT" ?inert=${this.preview}>
      ${guard([s], () => this.header())}
      <div class="bench">
        <section class="sources" aria-label="Particle layers">${this.sources(readings)}</section>
        <dryft-chamber .settings=${s} .air=${air} .figures=${figures} ?running=${this.moving}></dryft-chamber>
        <aside>
          <log-gauge label="Particles aloft" caption="ALOFT" .value=${live} .marker=${set} .top=${20000}
            .text=${`${live} aloft, ${set} set`}
            hint="Long hand: particles aloft in all eight layers. Violet mark: the total you have set. Each decade takes the same arc."></log-gauge>
          ${guard([s, this.pins, this.layer], () => this.bank())}
        </aside>
        ${guard([s, this.pins], () => html`<section class="currents" aria-label="Shared air currents">
          ${airKeys.map((key) => this.dial(key, airNames[key]))}</section>`)}
      </div>
    </article>`
  }
}
customElements.define('dryft-studio', DryftStudio)
