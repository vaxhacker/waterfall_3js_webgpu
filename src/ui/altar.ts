import { appTitles } from '../app-titles'
import { html, nothing, svg, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import {
  altarDefaults, altarForms, altarKeys, altarMarks, altarStones, darkInscription, sculptures,
  type AltarForm, type AltarMark, type AltarSettings, type AltarStone,
} from '../sim/altar'
import { inscriptions } from '../sim/altar-glyphs'
import { controls, defaults, type Parameter, type Settings } from '../sim/settings'
import { InstrumentPanel } from './instrument-panel'
import { KeepFocus } from './keep-focus'
import { displayValue } from './parameter-help'
import { matchesRecipe } from './preset-picker'
import { stoneColors } from './altar-projection'
import { slabDefaults, slabKeys, slabLooks, type Slab } from '../sim/monolith'
import './altar-study'
import './face-picker'
import './device-power'
import styles from './styles/altar.css'

// The whole design can be recalled in a single edit, even in preview.
// Power and modulation belong to the scene.
const studyKeys = [...altarKeys,...slabKeys]
const cutStone = { altarGilt: 0, altarTrim: 0, altarStroke: 0.63, altarScale: 0.5, altarPulse: 0 }
const designs = {
  Monolith: { ...altarDefaults, ...slabDefaults, altarForm: 'Monolith', altarStone: 'Obsidian', sigil: 0, altarTrim: 0, altarPulse: 0 },
  'Black sabbath': {
    ...cutStone, altarScale: 0.84, altarForm: 'Black star', altarStone: 'Basalt', altarMark: 'Inverted star', sigil: 0.34, altarHue: -5,
  },
  'Pagan grove': {
    ...cutStone, altarForm: 'Sacred grove', altarStone: 'Basalt', altarMark: 'Solar wheel', sigil: 0.18, altarHue: 32,
  },
  'Wiccan moon': {
    ...cutStone, altarForm: 'Moon chalice', altarStone: 'Alabaster', altarMark: 'Three moons', sigil: 0.12, altarHue: -83,
  },
  Yemayá: {
    ...cutStone, altarForm: 'Sopera', altarStone: 'Basalt', altarMark: 'Tides', sigil: 0.18, altarHue: -133,
  },
  'Chac Mool': {
    ...cutStone, altarForm: 'Chac Mool', altarStone: 'Alabaster', altarMark: 'Mountain', sigil: 0, altarHue: 171,
  },
  'Ember star': { ...altarDefaults, sigil: defaults.sigil },
  'Sun forge': {
    altarForm: 'Sun gate', altarStone: 'Bronze', altarMark: 'Solar wheel', altarGilt: 88,
    sigil: 1.82, altarHue: 35, altarTrim: 1.42, altarStroke: 1.14, altarScale: 1, altarPulse: 16,
  },
  Moonwell: {
    altarForm: 'Moon arch', altarStone: 'Obsidian', altarMark: 'Three moons', altarGilt: 24,
    sigil: 1.52, altarHue: -102, altarTrim: 0.64, altarStroke: 0.91, altarScale: 0.94, altarPulse: 32,
  },
  'Lotus pool': {
    altarForm: 'Stepped', altarStone: 'Malachite', altarMark: 'Lotus', altarGilt: 68,
    sigil: 1.63, altarHue: -31, altarTrim: 0.35, altarStroke: 0.84, altarScale: 1, altarPulse: 22,
  },
  'True north': {
    altarForm: 'Twin spires', altarStone: 'Alabaster', altarMark: 'Compass rose', altarGilt: 52,
    sigil: 1.38, altarHue: -147, altarTrim: 0.78, altarStroke: 0.96, altarScale: 1, altarPulse: 0,
  },
  'High pass': {
    altarForm: 'Sun gate', altarStone: 'Basalt', altarMark: 'Mountain', altarGilt: 12,
    sigil: 1.22, altarHue: 146, altarTrim: 0, altarStroke: 1.28, altarScale: 0.83, altarPulse: 8,
  },
  Undertow: {
    altarForm: 'Moon arch', altarStone: 'Malachite', altarMark: 'Tides', altarGilt: 0,
    sigil: 1.95, altarHue: 178, altarTrim: 1.55, altarStroke: 1.18, altarScale: 0.93, altarPulse: 42,
  },
} satisfies Record<string, Omit<AltarSettings, 'altar'> & Partial<Slab>>
type Design = keyof typeof designs

const featured = ['Black sabbath','Pagan grove','Wiccan moon','Yemayá','Chac Mool','Monolith'] as const

const portals: Record<AltarForm,string> = {
  'Black star': 'M14 7h50v5H14ZM18 13h42v21H18ZM11 35h56v6H11Z',
  Monolith: 'M29 3L46 1V40L29 42Z',
  'Sacred grove': 'M17 0L61 2V6H17ZM20 6H31L32 18H19ZM47 6H57L59 18H46Z',
  'Moon chalice': 'M24 0Q39 19 54 0C63 24 15 24 24 0ZM33 6H45L43 9H35Z',
  Sopera: 'M23 8Q25 3 36 3V0H42V3Q53 3 55 8ZM23 9H55Q55 16 46 18H32Q23 16 23 9M23 9C11 7 19 17 25 15L24 13Q18 11 23 11M55 9C67 7 59 17 53 15L54 13Q60 11 55 11',
  'Chac Mool': 'M17 18V14L24 14L24 10L20 8L20 3L24 1H30L32 5L30 9L36 13H41L50 4H54L60 14L64 16V18ZM34 8H45L43 11H36Z',
  Stepped: 'M20 10l2-2h2l2 2v2h-1v7h-4v-7h-1ZM52 10l2-2h2l2 2v2h-1v7h-4v-7h-1Z',
  'Twin spires': 'M20 7l3-6 3 6-1 4v8h-4v-8ZM52 7l3-6 3 6-1 4v8h-4v-8ZM30 19v-4l2-6 2 6v4zM44 19v-4l2-6 2 6v4z',
  'Moon arch': 'M20 19a19 18 0 1 1 38 0h-5a14 14 0 1 0-28 0Z',
  'Sun gate': 'M19 4h10l5-3h10l5 3h10v3H19zM21 7h4v12h-4zM53 7h4v12h-4z',
}
function formDiagram(form: AltarForm, stone = '#b08458', light = '#ffde9e') {
  if (form === 'Black star') return svg`<path fill=${stone} stroke="#ffedc690" d=${portals[form]}/>
    <g transform="translate(19.5 12) scale(.5)">${markDiagram('Inverted star',light)}</g>`
  if (form === 'Monolith') return svg`<path stroke="#e3c48a" fill="#040309" d=${portals.Monolith}/>
    <path fill="#9a8a82" d="M47 1L51 3V41L47 40Z"/>`
  return svg`<g fill=${stone}>
    <path fill-rule="evenodd" stroke="#ffedc690" d=${portals[form]}/>
    ${form === 'Moon arch' ? svg`<path fill=${light}
      d="M32 6a7 7 0 1 0 14 0q-7 11-14 0M39 5l1 2 2 1-2 1-1 2-1-2-2-1 2-1Z"/>` : nothing}
    ${form === 'Sun gate' ? svg`<path fill=${light} fill-rule="evenodd"
      d="M39 6l2 3 5-1-2 3 6 2-6 2 2 3-5-1-2 3-2-3-5 1 2-3-6-2 6-2-2-3 5 1ZM36 13a3 3 0 1 0 6 0 3 3 0 1 0-6 0"/>` : nothing}
    ${sculptures.includes(form) ? svg`
      <path d="M18 18h42v3H18ZM21 22h36v14H21ZM15 37h48v5H15Z"/>
      <path stroke="#fff6" d="M18 18h42M15 37h48"/>
      <circle cx="39" cy="29" r="3" stroke=${light} fill="none"/>
    ` : svg`
    <path d="M21 21h36v16H21Z"/>
    <path d="M17 18h44v4H17ZM17 35h44v3H17ZM14 38h50v4H14Z"/>
    <path fill="#0006" d="M21 22h36v3H21ZM27 23h24v12H27zM14 40h50v2H14Z"/>
    <path fill="#fff5" d="M17 18h44v1H17ZM14 38h50v2H14ZM23 23h2v12h-2ZM53 23h2v12h-2Z"/>
    <path stroke=${light} d="M17 20h44M17 36h44"/>
    <circle cx="39" cy="29" r="4.5" stroke=${light} fill="none"/>
    <path fill=${light} d="m39 26 2 3-2 3-2-3ZM26 24l2 5-2 5-2-5ZM52 24l2 5-2 5-2-5Z"/>
    `}
  </g>`
}

// A cut face of each material, viewed in the same light.
const grain = {
  Basalt: svg`<path fill="#25222d80" d="M0 8 7 10l6 10-9-6ZM21 0h12l-8 7ZM25 15l11 7-5 3ZM37 5l7-5v8Z"/>
    <path stroke="#d8d1cb85" d="m5 6 2-1m7 9 2 1m-4-9 3 1m2 12 3-1m4-8 1 1m9-2 1 2m4 5 2-1M6 20l2 1"/>`,
  Alabaster: svg`<path stroke="#b980536e" stroke-width="3" d="M1 16Q13 17 14 9T28 2M19 24Q23 16 34 17T43 6"/>
    <path stroke="#fff9de" d="M0 16Q13 16 14 8T28 1M18 25Q24 14 31 16T44 4M28 16 32 9 38 7"/>`,
  Malachite: svg`<path stroke="#094d40" stroke-width="4" d="M2 4Q8 22 22 13T42 17M12 1Q13 9 18 6T34 2"/>
    <path stroke="#93edaf" d="M1 5Q8 23 22 14T43 18M13 0Q14 8 18 5T35 1M3 16Q8 27 21 20T37 24"/>`,
  Bronze: svg`<path fill="#5f2f20" d="M0 0h11L3 25H0ZM25 25 33 0h11v8l-6 17Z"/>
    <path fill="#ffc179" d="M7 25 16 0h2L9 25ZM11 25 20 0h6L17 25Z"/>
    <path stroke="#84c5a2" stroke-width="2" d="m33 19 6-4 4 1M2 4l5-2M26 23l4-1"/>`,
  Obsidian: svg`<path fill="#0c0b17" d="M0 0h26L9 9 0 18ZM12 25 44 0v25Z"/>
    <path fill="#8d82bc" d="M2 11 26 0 9 10 0 18ZM21 18 44 0 31 15Z"/>
    <path stroke="#e2deff" d="M2 11 24 1M27 14 42 2"/>`,
}
const surface = (stone: AltarStone) => `rgb(${stoneColors[stone].join(' ')})`
function finishDiagram(stone: AltarStone) {
  return svg`<g transform="translate(9 10)">
    <path fill=${surface(stone)} d="M0 0 15-8 59-2v25l-15 8-44-6Z"/>
    <path fill="#03021875" d="M44 6 59-2v25l-15 8Z"/>
    <path fill="#fff5df63" d="M0 0 15-8 59-2 44 6Z"/>
    <g transform="matrix(1 .136 0 1 0 0)" fill="none">${grain[stone]}</g>
    <path stroke="#fffad4ad" fill="none" d="M0 0 44 6 59-2M44 6v25M15-8 59-2"/>
  </g>`
}
function markDiagram(mark: AltarMark, ink: string) {
  const strokes = inscriptions[mark]
  return svg`<g transform="translate(39 22) scale(43 -43)" stroke=${ink} fill="none" stroke-width=".036"
      stroke-linecap="round">
    ${strokes.rings.map(([x,y,r]) => svg`<circle cx=${x} cy=${y} r=${r}/>`)}
    ${strokes.lines.map(([[x,y],[u,v]]) => svg`<path d=${`M${x} ${y}L${u} ${v}`}/>`)}
  </g>`
}
// The crest and the picker share the same positive-Y-up inscription as
// the stone. Mirror only the two crescents, never the central seal.
const crest = (mark: AltarMark) => html`<svg class="crest" viewBox="0 0 78 44" aria-hidden="true">
  <defs>
    <linearGradient id="foil" x2=".25" y2="1">
      <stop stop-color="#ffebac"/><stop offset=".53" stop-color="#db9857"/><stop offset="1" stop-color="#fff3b9"/>
    </linearGradient>
  </defs>
  <g fill="url(#foil)">
    ${[1, -1].map(side => svg`<path transform=${`translate(39 22) scale(${side} 1)`}
      d="M22-15C42-12 42 12 22 15C34 9 34-9 22-15Z"/>`)}
  </g>
  ${markDiagram(mark,'currentColor')}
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
const marks = choices(altarMarks,mark => markDiagram(mark,'var(--seal, #ffcf7e)'))
const gallery = choices(Object.keys(designs) as Design[],id => {
  const { altarForm, altarStone, altarHue, altarMark } = designs[id]
  if (altarForm === 'Monolith' || altarForm === 'Black star') return formDiagram(altarForm)
  const ink = `hsl(${altarHue} 100% 75%)`
  return svg`<g transform="translate(-10 4) scale(.82)">${formDiagram(altarForm,surface(altarStone),ink)}</g>
    <g transform="translate(30 5) scale(.76)">${markDiagram(altarMark,ink)}</g>`
})
const locked = 'Choose Light sigil or raise Altar glow to adjust the colour, edge light and pulse.'
const lightHint = 'Set Altar glow to 1× and unlock the lighting controls.'
const hues = [
  ['Sapphire',-144], ['Amethyst',-88], ['Rose',-32], ['Ruby',0], ['Amber',36], ['Jade',153],
] as const

export class AltarStudio extends InstrumentPanel {
  static override styles = [...super.styles,styles]
  static override properties = {
    page: {state:true}, inspector: {state:true}, live: { attribute: false }, readTime: {attribute:false},
  }
  declare live?: Settings
  declare readTime?: () => number

  declare private page: number
  declare private inspector: 'slab' | 'altar' | undefined
  openSetting(field: string) {
    const keys: readonly string[] = slabKeys
    const i = keys.indexOf(field)
    this.inspector = i < 0 ? 'altar' : 'slab'
    if (i >= 0) this.page = Math.floor(i / 6)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    const old = changed.get('settings')
    if (old && old.altarForm !== this.settings.altarForm) this.inspector = undefined
  }

  constructor() {
    super()
    this.page = 0
    // Lighting the sigil removes its shortcut. Keep the keyboard on the sigil picker.
    new KeepFocus(this, () =>
      this.renderRoot.querySelector('face-picker[setting=altarMark]')?.shadowRoot?.querySelector('button')?.focus({preventScroll:true}))
  }

  protected override shouldUpdate(changed: PropertyValues<this>) {
    const previous = changed.get('live')
    const live = this.live
    if (changed.size !== 1 || !previous || !live) return super.shouldUpdate(changed)
    return studyKeys.some(key => previous[key] !== live[key])
  }

  private sample(change: Partial<Settings>) {
    return html`<altar-study sample .settings=${{...this.settings,...change}}></altar-study>`
  }
  private readonly form = (altarForm: AltarForm) => this.sample({altarForm})
  private readonly finish = (altarStone: AltarStone) => this.sample({altarStone})
  private readonly mark = (altarMark: AltarMark) => this.sample({altarMark})
  private readonly design = (id: Design) => this.sample(designs[id])

  private choose<K extends 'altarForm'|'altarStone'|'altarMark'>(key: K, value: Settings[K]) {
    if (this.settings[key] !== value) this.tune({[key]: value})
  }

  private palette() {
    return html`<div class="palette" role="group" aria-label="Glow colours">
      ${hues.map(([name,altarHue]) => html`<button type="button" aria-label=${`${name} glow`}
        aria-pressed=${this.settings.altarHue === altarHue} data-tip=${`${name} · ${altarHue}°`}
        style=${`--hue:${altarHue}`} @click=${() => this.editOwn({altarHue})}></button>`)}
    </div>`
  }

  private level(key: Parameter, rotary = false) {
    const value = this.live?.[key]
    const [name,,,step] = controls[key]
    const digits = String(step).split('.')[1]?.length ?? 0
    const mapped = value !== undefined && (!!this.settings.routes[key] || value !== this.settings[key])
    const reading = mapped ? displayValue(key, Number(value.toFixed(digits))) : ''
    const dim = darkInscription(this.settings,key)
    return html`<div class="level" data-param=${key} data-tip=${dim ? locked : nothing}
      aria-label=${dim ? `${name} ${displayValue(key,this.settings[key])}` : nothing}
      role=${dim ? 'group' : nothing} aria-disabled=${dim ? 'true' : nothing}>
      <div ?inert=${dim} aria-hidden=${dim ? 'true' : nothing}>
        ${rotary ? this.dial(key,name) : this.slider(key,name)}
        ${key === 'altarHue' ? this.palette() : nothing}
        ${mapped ? html`<output aria-label=${`Live ${name}`} aria-live="off">Live ${reading}</output>` : nothing}
      </div>
    </div>`
  }

  private looks() {
    return html`<h4>Monolith presets</h4>
      <div class="looks">
        ${Object.entries(slabLooks).map(([name,patch]) => {
          const look = {...slabDefaults,...patch}
          return html`<button type="button" aria-pressed=${matchesRecipe(this.settings,look)}
            @click=${() => this.editOwn({...look,altarForm:'Monolith'})}>
            <i style=${`--tone:${look.slabHue};--value:${look.slabValue}%`}></i>${name}</button>`
        })}
      </div>
      <p class="dimensions">${this.settings.slabHeight} × ${this.settings.slabWidth} × ${this.settings.slabDepth} m</p>
      <button class="back" type="button" @click=${() => this.editOwn({
        slabHeight:slabDefaults.slabHeight, slabWidth:slabDefaults.slabWidth, slabDepth:slabDefaults.slabDepth
      })}>Restore 9 ∶ 4 ∶ 1</button>`
  }

  private slabControls() {
    const groups = ['Shape','Surface','Light','Motion']
    const keys = slabKeys.slice(this.page*6, this.page*6+6)
    return html`<section class="light" aria-label="Monolith controls">
      <div class="pages" role="group" aria-label="Monolith settings">
        ${groups.map((name,i) => html`<button type="button" aria-pressed=${this.page === i}
          @click=${() => { this.page = i }}>${name}</button>`)}
      </div>
      ${keys.map(key => this.level(key))}
      <button type="button" class="back"
        @click=${() => this.editOwn(Object.fromEntries(keys.map(key => [key,slabDefaults[key]])))}>
        Reset ${groups[this.page]}</button>
    </section>`
  }

  protected override render() {
    const s = this.settings
    const live = this.live ?? s
    const monolith = s.altarForm === 'Monolith'
    const slab = this.inspector ? this.inspector === 'slab' : monolith
    const dim = darkInscription(s,'altarHue')
    const current = gallery.find(({id}) => matchesRecipe(s,designs[id]))?.id
    return html`<article aria-label=${appTitles.altar} style=${`--seal:${live.sigil ? `hsl(${live.altarHue} 100% 79%)` : '#cfaf88'}`}>
      <header>
        ${guard([live.altarMark], () => crest(live.altarMark))}<h2>${appTitles.altar}</h2>
        <div class="power">
          <device-power label="Stone altar" field="altar" .enabled=${s.altar}
            hint="Place the shrine in the shallows. Switch off to keep editing the preview alone."
            @power-change=${(e: CustomEvent<boolean>) => this.tune({altar:e.detail})}></device-power>
          ${this.pin('altar','Stone altar')}
        </div>
        <div class="design">
          ${branch}<span>Design</span>
          <face-picker frames label="Altar design" placeholder="Custom" .value=${current}
            hint="Preview thirteen designs. Choose one to set the form and finish. Power and routing stay as set."
            .options=${gallery} .preview=${this.design}
            @choose=${(e: CustomEvent<Design>) => this.editOwn(designs[e.detail])}></face-picker>
          ${branch}
        </div>
      </header>
      <div class="featured" role="group" aria-label="Sculpted altars">
        ${featured.map(id => html`<button type="button" aria-label=${id} aria-pressed=${id === 'Monolith' ? monolith : current === id}
          data-tip=${id === 'Monolith' ? 'Shape a Monolith or choose a preset.' : `Apply ${id} · ${designs[id].altarForm} in ${designs[id].altarStone}`}
          @click=${() => { this.inspector = undefined; if (id !== 'Monolith' || !monolith) this.editOwn(designs[id]) }}>
          <span aria-hidden="true"><svg viewBox="0 0 78 44">${formDiagram(designs[id].altarForm,surface(designs[id].altarStone))}</svg></span>
          <strong>${id}</strong>
        </button>`)}
      </div>
      ${monolith !== slab ? html`<button class="back" @click=${() => { this.inspector = undefined }}>
        Back to ${s.altarForm} · editing inactive controls</button>` : nothing}
      <div class="desk">
        <section class="stone" aria-label="Stonework">
          <h3>Stonework</h3>
          <h4>Shrine form ${this.pin('altarForm','Shrine form')}</h4>
          <face-picker frames label="Shrine form" setting="altarForm" .value=${s.altarForm}
            hint="Change the silhouette on the same stone foundation." .options=${forms} .preview=${this.form}
            @choose=${(e: CustomEvent<AltarForm>) => this.choose('altarForm',e.detail)}></face-picker>
          ${slab ? this.looks() : html`
          <h4>Shrine finish ${this.pin('altarStone','Shrine finish')}</h4>
          <face-picker frames label="Shrine finish" setting="altarStone" .value=${s.altarStone}
            hint="Choose the shrine surface. Basalt retains the scene stone." .options=${finishes} .preview=${this.finish}
            @choose=${(e: CustomEvent<AltarStone>) => this.choose('altarStone',e.detail)}></face-picker>
          <h4>Sigil ${dim ? html`<button class="ignite" type="button" data-tip=${lightHint}
            aria-description=${lightHint} @click=${() => this.tune({sigil:defaults.sigil})}>Light sigil</button>` : nothing}${this.pin('altarMark','Sigil')}</h4>
          <face-picker frames label="Sigil" setting="altarMark" .value=${s.altarMark}
            hint="The carving stays visible even with the glow off." .options=${marks} .preview=${this.mark}
            @choose=${(e: CustomEvent<AltarMark>) => this.choose('altarMark',e.detail)}></face-picker>
          ${this.level('altarGilt')}
          `}
        </section>
        <div class="model">
          <p ?data-active=${live.altar} data-tip=${s.altar
            ? 'The scene adds its own lighting, surface wear and reflected colour.'
            : 'Switch on Stone altar to place this design in the shallows.'}><i></i>${live.altar ? 'In scene' : 'Preview only'}</p>
          <altar-study .settings=${live} .readTime=${this.readTime} .running=${this.running}></altar-study>
        </div>
        ${slab ? this.slabControls() : html`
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
        `}
      </div>
    </article>`
  }
}
customElements.define('altar-studio', AltarStudio)
