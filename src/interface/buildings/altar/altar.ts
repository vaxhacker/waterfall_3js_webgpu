import { html, nothing, svg, type PropertyValues } from 'lit'
import {
  altarForms, altarKeys, altarMarks, altarStones, darkInscription,
  type AltarForm, type AltarMark, type AltarStone,
} from '../../../simulation/buildings/altar/altar'
import { inscriptions } from '../../../simulation/buildings/altar/altar-glyphs'
import { controls, type Parameter, type Settings } from '../../../simulation/settings/settings'
import { InstrumentPanel } from '../../instruments/instrument-panel'
import { displayValue } from '../../settings/parameter-help'
import { stoneColors } from './altar-projection'
import './altar-study'
import '../../controls/face-picker'
import '../../effects/device-power'
import styles from './altar.css'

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
// The crest and the picker share the same positive-Y-up inscription as
// the stone. Mirror only the two crescents, never the central pentacle.
const crest = html`<svg class="crest" viewBox="0 0 78 44" aria-hidden="true">
  <defs>
    <linearGradient id="foil" x2=".25" y2="1">
      <stop stop-color="#ffebac"/><stop offset=".53" stop-color="#db9857"/><stop offset="1" stop-color="#fff3b9"/>
    </linearGradient>
  </defs>
  <g fill="url(#foil)">
    ${[1, -1].map(side => svg`<path transform=${`translate(39 22) scale(${side} 1)`}
      d="M22-15C42-12 42 12 22 15C34 9 34-9 22-15Z"/>`)}
  </g>
  ${markDiagram('Upright star')}
  <circle cx="39" cy="22" r="21" fill="none" stroke="#ffd190" stroke-dasharray="1 2"/>
</svg>`

const branch = html`<svg viewBox="0 0 136 40" aria-hidden="true" fill="#e8bb74">
  <g fill="none" stroke="#deab6d" stroke-width=".9">
    <path d="M0 20Q22 17 50 22T99 19Q114 15 127 20M2 23Q16 20 34 23T70 26"/>
    <path d="M115 20q-21-17-34-10t-17-2M32 19q10-9 23-6t18-5M57 24q33 11 50 0"/>
  </g>
  <path d="M21 17Q14 9 5 11Q13 19 21 17M44 14Q32 7 27 8Q35 15 44 14M51 24Q39 34 26 32Q38 24 51 24
    M64 12Q59 3 49 3Q52 10 64 12M77 10Q82 1 95 3Q87 9 77 10M100 11Q107 4 119 9Q109 14 100 11
    M91 27Q105 26 116 33Q98 34 91 27M73 29Q64 38 53 35Q59 29 73 29M116 20l9-3 9 3-9 3Z"/>
  <circle cx="23" cy="11" r="1.8"/><circle cx="84" cy="33" r="1.8"/>
</svg>`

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

  private level(key: Parameter, rotary = false) {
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
        ${rotary ? this.dial(key,name) : this.slider(key,name)}
        ${mapped ? html`<output aria-label=${'Live ' + name} aria-live="off">Live ${reading}</output>` : nothing}
      </div>
    </div>`
  }

  protected override render() {
    const s = this.settings
    const live = this.live ?? s
    const dim = darkInscription(s,'altarMark')
    return html`<article aria-label="ALT4R">
      <header>
        ${crest}<h2>ALT4R</h2>
        <div class="flourish" aria-hidden="true">${branch}<i></i>${branch}</div>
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
            <h4>Sigil ${dim ? html`<small>Glow off</small>` : nothing}${this.pin('altarMark','Sigil')}</h4>
            <face-picker frames label="Sigil" setting="altarMark" .value=${s.altarMark}
              hint="Place an upright seal on the front face." .options=${marks} .preview=${this.mark}
              @choose=${(e: CustomEvent<AltarMark>) => this.choose('altarMark',e.detail)}></face-picker>
          </div></div>
          ${this.level('altarGilt')}
        </section>
        <div class="model">
          <p ?data-active=${live.altar} data-tip=${s.altar
            ? 'The scene adds its own lighting, surface wear and reflected colour.'
            : 'Switch on Stone altar to place this design in the shallows.'}><i></i>${live.altar ? 'In scene' : 'Preview only'}</p>
          <altar-study .settings=${live} .readTime=${this.readTime} .running=${this.running}></altar-study>
        </div>
        <section class="light" aria-label="Illumination">
          <h3>Illumination</h3>
          ${this.level('sigil')}
          ${this.level('altarHue')}
          <div class="engraving">
            ${this.level('altarScale',true)}
            ${this.level('altarStroke',true)}
          </div>
          ${this.level('altarTrim')}
          ${this.level('altarPulse')}
        </section>
      </div>
    </article>`
  }
}
customElements.define('altar-studio', AltarStudio)
