import { html, nothing, svg, type PropertyValues } from 'lit'
import {
  altarForms, altarKeys, altarMarks, altarStones, darkInscription,
  type AltarForm, type AltarMark, type AltarStone,
} from '../sim/altar'
import { inscriptions } from '../sim/altar-glyphs'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { InstrumentPanel } from './instrument-panel'
import { displayValue } from './parameter-help'
import { stoneColors } from './altar-projection'
import './altar-study'
import './face-picker'
import './device-power'
import styles from './styles/altar.css'

const portals: Record<AltarForm,string> = {
  Stepped: 'M21 9h4v10h-4zM53 9h4v10h-4z',
  'Twin spires': 'M21 7l2-6 2 6v12h-4zM53 7l2-6 2 6v12h-4zM30 19v-4l2-6 2 6v4zM44 19v-4l2-6 2 6v4z',
  'Moon arch': 'M20 19a19 18 0 1 1 38 0h-5a14 14 0 1 0-28 0Z',
  'Sun gate': 'M19 5h40v3H19zM21 8h4v11h-4zM53 8h4v11h-4zM33 13a6 6 0 1 0 12 0a6 6 0 1 0-12 0 M36 13a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
}
function formDiagram(form: AltarForm) {
  return svg`<path fill-rule="evenodd" fill="#d5b383" d=${portals[form]}/>
    <path fill="#b08458" d="M23 21h32v16H23Z"/>
    <path fill="#ffde9e" d="M20 18h38v4H20ZM20 36h38v2H20ZM17 39h44v2H17Z"/>
    <path fill="#48322b" d="M27 23h24v12H27z"/>
    <circle cx="39" cy="29" r="4" stroke="#f2bb73" fill="none"/>`
}
function finishDiagram(stone: AltarStone) {
  return svg`<g transform="translate(10,1)">
    <path fill=${`rgb(${stoneColors[stone].join(' ')})`} d="M1 11 18 2l36 3v26l-15 10-38-5Z"/>
    <path fill="#0006" d="M39 15 54 5v26l-15 10Z"/>
    <path fill="#fff6" d="M1 11 18 2l36 3-15 10Z"/>
    <path stroke="#fff4" fill="none" d="M4 10 18 21l-2 5 17 14m-19-27 12 5 4 7 9-1 14-7"/>
    <path stroke="#0003" fill="none" d="M3 22 10 26l9 9m19 1-6-3-4-10-8-9"/>
  </g>`
}
function markDiagram(mark: AltarMark) {
  const strokes = inscriptions[mark]
  return svg`<g transform="translate(39 22) scale(43 -43)" stroke="#ffcf7e" fill="none" stroke-width=".036"
      stroke-linecap="round">
    ${strokes.rings.map(([x,y,r]) => svg`<circle cx=${x} cy=${y} r=${r}/>`)}
    ${strokes.lines.map(([[x,y],[u,v]]) => svg`<path d=${`M${x} ${y}L${u} ${v}`}/>`)}
  </g>`
}
function choices<T extends string>(options: readonly T[], sketch: (name: T) => ReturnType<typeof svg>) {
  return options.map(id => {
    const diagram = html`<svg viewBox="0 0 78 44" aria-hidden="true">
      <rect width="78" height="44" rx="3" fill="#0c101c"/>${sketch(id)}
    </svg>`
    return { id, label: id, thumbnail:diagram, diagram }
  })
}
const forms = choices(altarForms,formDiagram)
const finishes = choices(altarStones,finishDiagram)
const marks = choices(altarMarks,markDiagram)
const locked = 'Raise Altar glow to show the engraving and edge light.'
const lamps = ['sigil','altarHue','altarScale','altarStroke','altarTrim','altarPulse'] as const

export class AltarStudio extends InstrumentPanel {
  static override styles = [...super.styles,styles]
  static override properties = {
    live: { attribute: false }, readTime: {attribute:false},
  }
  declare live?: Settings
  declare readTime?: () => number

  protected override shouldUpdate(changed: PropertyValues<this>) {
    const previous = changed.get('live')
    const live = this.live
    if (changed.size !== 1 || !previous || !live) return super.shouldUpdate(changed)
    return altarKeys.some(key => previous[key] !== live[key])
  }

  private sample(change: Partial<Settings>) {
    return html`<altar-study sample .settings=${{...this.settings,...change}}></altar-study>`
  }
  private readonly form = (altarForm: AltarForm) => this.sample({altarForm})
  private readonly finish = (altarStone: AltarStone) => this.sample({altarStone})
  private readonly mark = (altarMark: AltarMark) => this.sample({altarMark})

  private choose<K extends 'altarForm'|'altarStone'|'altarMark'>(key: K, value: Settings[K]) {
    if (this.settings[key] !== value) this.tune({[key]: value})
  }

  private level(key: Parameter) {
    const value = this.live?.[key]
    const [name,,,step] = controls[key]
    const digits = String(step).split('.')[1]?.length ?? 0
    const mapped = value !== undefined && (!!this.settings.routes[key] || value !== this.settings[key])
    const reading = mapped ? displayValue(key, Number(value.toFixed(digits))) : ''
    const dim = darkInscription(this.settings,key)
    return html`<div class="level" data-param=${key} data-tip=${dim ? locked : nothing}
      aria-label=${dim ? name + ' ' + displayValue(key,this.settings[key]) : nothing}
      role=${dim ? 'group' : nothing} aria-disabled=${dim ? 'true' : nothing}>
      <div ?inert=${dim} aria-hidden=${dim ? 'true' : nothing}>
        ${this.slider(key, name, mapped ? html`<output aria-label=${'Live ' + name} aria-live="off">→ ${reading}</output>` : undefined)}
      </div></div>`
  }

  protected override render() {
    const s = this.settings
    const live = this.live ?? s
    const dim = darkInscription(s,'altarMark')
    return html`<article aria-label="ALT4R">
      <header>
        <svg viewBox="0 0 42 42" width="38" height="38" aria-hidden="true">
          <g stroke="#d39c54" stroke-width="1.15" fill="none">
            <path d="M5 34v-9a16 16 0 0 1 32 0v9M2 38h38M21 1v11M5 6l6 8M37 6l-6 8"/>
            <circle cx="21" cy="23" r="8"/>
          </g>
          <path d="M21 15l3 8-3 8-3-8Z" fill="#ffdfa4"/>
        </svg>
        <h2>ALT4R</h2>
        <div class="flourish"></div>
        <div class="power">
          <device-power label="Stone altar" field="altar" .enabled=${s.altar}
            hint="Place the shrine in the shallows. Switch off to keep editing the preview alone."
            @power-change=${(e: CustomEvent<boolean>) => this.tune({altar:e.detail})}></device-power>
          ${this.pin('altar','Stone altar')}
        </div>
      </header>
      <div class="desk">
        <section class="stone" aria-label="Stonework">
          <h3>Stonework</h3>
          <h4>Shrine form ${this.pin('altarForm','Shrine form')}</h4>
          <face-picker frames label="Shrine form" setting="altarForm" .value=${s.altarForm}
            hint="Change the silhouette on the same stone foundation." .options=${forms} .preview=${this.form}
            @choose=${(e: CustomEvent<AltarForm>) => this.choose('altarForm',e.detail)}></face-picker>
          <h4>Shrine finish ${this.pin('altarStone','Shrine finish')}</h4>
          <face-picker frames label="Shrine finish" setting="altarStone" .value=${s.altarStone}
            hint="Choose the shrine surface. Basalt retains the scene stone." .options=${finishes} .preview=${this.finish}
            @choose=${(e: CustomEvent<AltarStone>) => this.choose('altarStone',e.detail)}></face-picker>
          <div data-tip=${dim ? locked : nothing}><div ?inert=${dim} aria-hidden=${dim ? 'true' : nothing}>
            <h4>Sigil ${this.pin('altarMark','Sigil')}</h4>
            <face-picker frames label="Sigil" setting="altarMark" .value=${s.altarMark}
              hint="Place an upright seal on the front face." .options=${marks} .preview=${this.mark}
              @choose=${(e: CustomEvent<AltarMark>) => this.choose('altarMark',e.detail)}></face-picker>
          </div></div>
          ${this.level('altarGilt')}
        </section>
        <div class="model">
          <p ?data-active=${s.altar} data-tip=${s.altar
            ? 'The scene adds its own lighting, surface wear and reflected colour.'
            : 'Switch on Stone altar to place this design in the shallows.'}><i></i>${s.altar ? 'In scene' : 'Preview only'}</p>
          <altar-study .settings=${live} .readTime=${this.readTime} .running=${this.running}></altar-study>
        </div>
        <section class="light" aria-label="Illumination">
          <h3>Illumination ${dim ? html`<small data-tip=${locked}>Glow off</small>` : nothing}</h3>
          ${lamps.map(key => this.level(key))}
        </section>
      </div>
    </article>`
  }
}
customElements.define('altar-studio', AltarStudio)
