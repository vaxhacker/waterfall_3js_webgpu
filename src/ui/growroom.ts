import { html, nothing, svg, type PropertyValues } from 'lit'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { hempForms, plantLayouts } from '../sim/scenery'
import { InstrumentPanel } from './instrument-panel'
import { displayValue } from './parameter-help'
import { banks, canopy, detailGate, details, growroomKeys } from './growroom-settings'
import { foliageInk, formProfile } from './growroom-leaf'
import './device-power'
import './face-picker'
import './growroom-view'
import styles from './styles/growroom.css'

type Form = Settings['hempForm']
type Layout = Settings['plantLayout']
const colors: Record<Form, string> = {
  'Classic fans': '#62dc88', 'Regular hemp': '#82cc50', 'Low screen of green': '#a8dc74',
  'Tall stand': '#c4dc6b', 'Northern Lights': '#d093ea', Indica: '#69c9b4', Sativa: '#d2d05e',
}

// The compact picker drawings distinguish the silhouettes and planting
// patterns even when the larger, non-interactive sample is out of view.
function tree(form: Form) {
  const shape = formProfile(form)
  const high = 10 + shape.height * 11
  const broad = shape.reach * 46
  const leaf = colors[form]
  return html`<svg viewBox="0 0 78 44" aria-hidden="true">
    <rect width="78" height="44" rx="4" fill="#102e26" />
    <path d="M0 12H78M0 26H78M16 0V44M62 0V44" stroke="#345448" stroke-width=".7"/>
    <path d="M2 41H76" stroke="#bf9e64"/>
    <g transform="translate(39 41)">
      <path d=${'M0 0V-' + high} stroke="#d2c681"/>
      ${Array.from({length: shape.branches}, (_, i) => {
        const t = i / shape.branches
        const x = broad * (1 - t * 0.6)
        const y = -high * (shape.start + (1 - shape.start) * t)
        return svg`<path d=${`M0 ${y}l${x} -5 -3 5 7 3 -11 -1 3 3 Z M0 ${y}l${-x} -5 3 5 -7 3 11 -1 -3 3Z`}
          fill=${leaf} opacity=${0.58 + t * 0.5}/>`
      })}
      ${shape.flower ? svg`<ellipse cy=${-high + 1} rx=${shape.radius * 35} ry="3.8" fill="#ffb570"/>` : nothing}
    </g>
  </svg>`
}
const sites: Record<Layout, readonly number[]> = {
  'Wild bank': [8, 11, 21, 29, 17, 9, 29, 19, 9, 36, 59, 7, 65, 23, 52, 31, 70, 34],
  Waterside: [25, 5, 23, 14, 28, 23, 26, 36, 47, 8, 52, 16, 50, 28, 48, 37],
  Grove: [9, 12, 14, 17, 10, 22, 19, 12, 25, 32, 29, 37, 63, 18, 59, 27, 67, 27, 64, 34],
  Cultivated: [13, 7, 13, 17, 13, 27, 13, 37, 24, 7, 24, 17, 24, 27, 24, 37, 56, 7, 56, 17, 56, 27, 56, 37],
}
function layout(pattern: Layout) {
  const points = sites[pattern]
  return html`<svg viewBox="0 0 78 44" aria-hidden="true">
    <rect width="78" height="44" rx="4" fill="#173c2d"/>
    <path d="M32 0Q42 22 33 44H43Q52 22 41 0" fill="#55cbbb"/>
    ${points.map((x, i) => i % 2 ? nothing : svg`<circle cx=${x} cy=${points[i + 1]} r="3.6"
      fill="#aad875" stroke="#152f27"/>`)}
  </svg>`
}
const emblem = html`<svg viewBox="0 0 56 44" width="56" height="44" aria-hidden="true">
  <path fill="none" stroke="#d8b571" stroke-width="1.5" d="M4 38V23Q4 12 28 2Q52 12 52 23V38M0 41H56"/>
  <g fill="#b2e979" stroke="#103425" stroke-width=".5">
    ${[-3,-2,-1,0,1,2,3].map(i => svg`<path transform=${`translate(28 35) rotate(${i * 31}) scale(1 ${1 - Math.abs(i) * 0.125})`}
      d="M0 0Q-6-19 0-29Q6-19 0 0"/>`)}
  </g>
  <path stroke="#c8d781" stroke-width="1.5" d="M28 34v7"/>
</svg>`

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
  private readonly forms = options(hempForms, tree)
  private readonly layouts = options(plantLayouts, layout)

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live')
    const live = this.live
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return growroomKeys.some(key => previous[key] !== live[key]) ||
      previous.sway !== live.sway || previous.hempFlex !== live.hempFlex || previous.breeze !== live.breeze
  }

  private readonly previewForm = (hempForm: Form) => this.sample({ hempForm })
  private readonly previewLayout = (plantLayout: Layout) => this.sample({ plantLayout })
  private sample(patch: Partial<Settings>) {
    const s = this.settings
    const sample = {
      ...s, foliage: true, hemp: Math.max(46, s.hemp), shrubs: Math.max(26, s.shrubs),
      grass: Math.max(28, s.grass), ...patch,
    }
    return html`<growroom-view sample .settings=${sample}></growroom-view>`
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
    const { leaf } = foliageInk(live)
    const status = !s.foliage ? 'Bank off · leaf sample only'
      : !live.hemp ? 'Hemp at 0% · leaf sample only' : null
    const locked = classic ? 'Fixed by Classic fans' : !s.hempFlower && !s.routes.hempFlower ? 'Sheen off · no flowers' : null
    return html`<article aria-label="Growroom">
      <header>
        <h2>${emblem}Growroom</h2>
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
          <span data-tip="A shape study remains visible even when the bank is empty.">Leaf sample</span>
        </figcaption>
      </figure>
      <div class="controls">
        <section class="hemp" aria-label="Hemp">
          <h3>Hemp appearance ${this.pin('hempForm', 'Hemp appearance')}</h3>
          <face-picker frames setting="hempForm" label="Hemp appearance" .value=${s.hempForm}
            hint="Change the hemp silhouette and palette. Classic fans have fixed details." .options=${this.forms} .preview=${this.previewForm}
            @choose=${(e: CustomEvent<Form>) => this.choose('hempForm', e.detail)}></face-picker>
          ${canopy.map(key => this.level(key))}
          <div class="tone-study" data-tip="Leaf sample from the shaded folds to the backlit tips.">
            <div class="specimen" aria-hidden="true">
              ${Array.from({ length: 11 }, (_, i) => html`<i style=${'background-color:' + leaf(i / 10)}></i>`)}
            </div>
            <div class="tones"><span>Shade</span><span>Backlight</span></div>
            ${status ? html`<p>${status}</p>` : nothing}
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
