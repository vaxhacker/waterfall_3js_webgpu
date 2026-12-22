import { html, nothing, type PropertyValues } from 'lit'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { hempForms, plantLayouts } from '../sim/scenery'
import { InstrumentPanel } from './instrument-panel'
import { displayValue } from './parameter-help'
import { banks, canopy, detailGate, details, growroomKeys } from './growroom-settings'
import { css, plantInk, type Ink } from './growroom-ink'
import { formThumb, patternThumb } from './growroom-thumbs'
import { GrowroomView } from './growroom-view'
import './device-power'
import './face-picker'
import './hemp-mark'
import './tone-strip'
import styles from './styles/growroom.css'

type Form = Settings['hempForm']
type Layout = Settings['plantLayout']

function options<T extends string>(ids: readonly T[], draw: (id: T) => ReturnType<typeof html>) {
  return ids.map(id => {
    const diagram = draw(id)
    return { id, label: id, diagram, thumbnail: diagram }
  })
}

export class GrowroomStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { live: { attribute: false } }
  declare live?: Settings
  private readonly forms = options(hempForms, formThumb)
  private readonly layouts = options(plantLayouts, patternThumb)

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live')
    const live = this.live
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return growroomKeys.some(key => previous[key] !== live[key]) ||
      previous.sway !== live.sway || previous.hempFlex !== live.hempFlex || previous.breeze !== live.breeze
  }

  // One view serves every choice in a menu. It keeps the last picture up while
  // it draws the next one, so browsing never flashes an empty pane.
  private readonly tryout = new GrowroomView()
  private readonly previewForm = (hempForm: Form) => this.sample('plant', { hempForm })
  private readonly previewLayout = (plantLayout: Layout) => this.sample('pattern', { plantLayout })
  private sample(part: 'plant' | 'pattern', patch: Partial<Settings>) {
    const s = this.settings
    this.tryout.sample = part
    this.tryout.settings = {
      ...s, foliage: true, hemp: Math.max(46, s.hemp), shrubs: Math.max(26, s.shrubs),
      grass: Math.max(28, s.grass), ...patch,
    }
    return html`${this.tryout}`
  }

  private choose<K extends 'hempForm' | 'plantLayout'>(key: K, value: Settings[K]) {
    if (this.settings[key] !== value) this.tune({ [key]: value })
  }

  private level(key: Parameter) {
    const value = this.live?.[key]
    const [name, , , step] = controls[key]
    const digits = String(step).split('.')[1]?.length ?? 0
    const live = value !== undefined && (!!this.settings.routes[key] || value !== this.settings[key])
    const reading = live ? displayValue(key, Number(value.toFixed(digits))) : ''
    const gate = detailGate(key, this.settings)
    return html`<div class="level" data-param=${key} role=${gate ? 'group' : nothing}
      aria-disabled=${gate ? 'true' : nothing} aria-description=${gate?.hint ?? nothing}
      aria-label=${gate ? name + ' ' + displayValue(key, this.settings[key]) : nothing}
      data-tip=${gate?.hint ?? nothing}>
      <div ?inert=${!!gate} aria-hidden=${gate ? 'true' : nothing}>
        ${this.slider(key, name, live ? html`<output aria-live="off" aria-label=${'Live ' + name}>→ ${reading}</output>` : undefined)}
      </div>
    </div>`
  }

  protected override render() {
    const s = this.settings
    const live = this.live ?? s
    const classic = s.hempForm === 'Classic fans'
    const ink = plantInk(live)
    const tones = (tone: (light: number) => Ink) => Array.from({ length: 11 }, (_, i) => css(tone(i / 10)))
    const status = !s.foliage ? 'Vegetation is off. The bench still shows the plant.'
      : !live.hemp ? 'No hemp at 0%. The bench still shows the plant.' : null
    const locked = classic ? 'Fixed by Classic fans' : !s.hempFlower && !s.routes.hempFlower ? 'Sheen off · no flowers' : null
    return html`<article aria-label="Growroom">
      <header>
        <h2><hemp-mark></hemp-mark>Growroom</h2>
        <div class="master">
          <device-power field="foliage" label="Vegetation" .enabled=${s.foliage} hint="Show bank plants, vines and evergreens. Palms have a separate count."
            @power-change=${(e: CustomEvent<boolean>) => this.tune({ foliage: e.detail })}></device-power>
          ${this.pin('foliage', 'Vegetation')}
        </div>
      </header>
      <figure>
        <growroom-view .settings=${live} .running=${this.running}></growroom-view>
        <figcaption>
          <span><i ?data-lit=${s.foliage}></i>${!s.foliage ? 'Vegetation off' : 'Bank preview'}</span>
          <span data-tip="The potted plant stays visible even when the bank is empty.">On the bench</span>
        </figcaption>
      </figure>
      <div class="controls">
        <section class="hemp" aria-label="Hemp">
          <h3>Hemp appearance ${this.pin('hempForm', 'Hemp appearance')}</h3>
          <face-picker frames setting="hempForm" label="Hemp appearance" .value=${s.hempForm}
            hint="Change the hemp silhouette and palette. Classic fans have fixed details." .options=${this.forms} .preview=${this.previewForm}
            @choose=${(e: CustomEvent<Form>) => this.choose('hempForm', e.detail)}></face-picker>
          ${canopy.map(key => this.level(key))}
          <div class="tone-study" data-tip="Colors from the shaded folds to the backlit tips.">
            <tone-strip label="Leaf" .tones=${tones(ink.leaf)}></tone-strip>
            <tone-strip label="Flower" ?inert=${classic} .tones=${tones(ink.bract)}></tone-strip>
            <div class="tones"><span>Shade</span><span>Backlight</span></div>
            <p>${status}</p>
          </div>
        </section>
        <section class="details" aria-label="Hemp details">
          <h3>Leaf &amp; flower ${classic ? html`<small>
            <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
              <path d="M5 7V5a3 3 0 0 1 6 0v2M3 7h10v7H3Z" stroke="currentColor" stroke-width="1.6" fill="none"/>
            </svg> Fixed</small>` : nothing}</h3>
          <p>${locked ?? nothing}</p>
          ${details.map(key => this.level(key))}
        </section>
        <section class="banks" aria-label="Bank vegetation">
          <h3>Planting pattern ${this.pin('plantLayout', 'Planting pattern')}</h3>
          <face-picker frames setting="plantLayout" label="Planting pattern" .value=${s.plantLayout}
            hint="Change how plant groups are arranged along the banks." .options=${this.layouts} .preview=${this.previewLayout}
            @choose=${(e: CustomEvent<Layout>) => this.choose('plantLayout', e.detail)}></face-picker>
          ${banks.map(key => this.level(key))}
        </section>
      </div>
    </article>`
  }
}
customElements.define('growroom-studio', GrowroomStudio)
