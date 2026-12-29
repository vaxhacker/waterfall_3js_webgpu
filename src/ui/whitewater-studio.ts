import { emit } from '@waterfallsim/studio/ui/events'
import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { DesignTransit } from '@waterfallsim/studio/scene/designer-flow'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import { sliderLabel } from '@waterfallsim/studio/ui/catalog'
import { cobaltFace, limit, mix, type CobaltFace } from '@waterfallsim/studio/ui/cobalt-face'
import { SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import styles from './styles/whitewater-studio.css'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import { foldPages, impactPages, sheetPages } from '@waterfallsim/studio/ui/whitewater'
import '@waterfallsim/studio/ui/curtain-section'
import { ownedByline } from '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/page-rocker'
import '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/water-fader'

/** Names for a fader too narrow for the full one. */
const captions: Partial<Record<Parameter, string>> = {
  airPath: 'Aeration', fallChunks: 'Breakup', sheetTessellation: 'Tessellation', fallGrain: 'Fine air', fallRoll: 'Currents',
  fallScale: 'Scale', foamJoin: 'Froth', threadScale: 'Frequency', fallShear: 'Variation', threadSoftness: 'Softness',
  rollWater: 'Curl', crestRefract: 'Refraction', crestGlint: 'Glints', fallScatter: 'Backlight', fallThickness: 'Thickness',
  sheetLocal: 'Reflections', sheetBlur: 'Mirror blur', sheetRipple: 'Ripple', sheetHaze: 'Diffusion', sheetLuster: 'Mirror gain',
  plumeHeight: 'Height', plumeSpread: 'Spread', plunge: 'Impulse', toeLift: 'Rebound', toeReach: 'Reach', sprayGrain: 'Fineness',
  rockSpray: 'Rock spray', plumeDensity: 'Opacity', impactWidth: 'Depth', impactSurge: 'Surge', stainStreaks: 'Streaks',
}
type Bank = 'sheet' | 'impact'
/** The faders need this much room. A narrower window shows the face smaller. */
const narrowest = 386
const box = (left: number, top: number, width?: number, height?: number) =>
  `left:${left.toFixed(1)}px;top:${top.toFixed(1)}px${width === undefined ? '' : `;width:${width.toFixed(1)}px`}${height === undefined ? '' : `;height:${height}px`}`

/** WHITEWATER: the falls tear diagonally through a cobalt fairing. Faders for
 * the sheet stand above it, those for the impact below. */
export class WhitewaterStudio extends SettingsPanel {
  static override properties = {
    live: { attribute: false },
    running: { type: Boolean },
    readTime: { attribute: false },
    readTransit: { attribute: false },
    wide: { state: true },
    zoom: { state: true },
    turned: { state: true },
    chosen: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare live?: SettingsPanel['settings']
  declare running?: boolean
  declare readTime?: () => number
  declare readTransit?: () => DesignTransit | undefined
  declare private wide: number
  declare private zoom: number
  declare private turned: Record<Bank, number>
  /** The setting on the strip: the last one touched or focused. */
  declare private chosen: Parameter
  private face: CobaltFace | undefined
  private measure() {
    const room = this.clientWidth
    this.wide = room && limit(room, narrowest, 640)
    this.zoom = Math.min(1, room / narrowest)
  }

  constructor() {
    super()
    observeSize(this, () => this.measure())
    this.wide = 0
    this.zoom = 1
    this.turned = { sheet: 0, impact: 0 }
    this.chosen = 'airPath'
  }
  override connectedCallback() {
    super.connectedCallback()
    this.measure()
  }
  protected override willUpdate(changes: PropertyValues) {
    if (!changes.has('wide')) return
    const before = this.face
    this.face = this.wide ? cobaltFace(this.wide) : undefined
    if (before && before.compact !== this.face?.compact) this.turned = { sheet: 0, impact: 0 }
  }
  private pages(bank: Bank) {
    const pages = bank === 'sheet' ? sheetPages : impactPages
    return foldPages(pages, this.face?.compact ? 3 : 4)
  }

  /** Turn to the page with a setting first. */
  async reveal(field: Field) {
    // The face is laid out by its size, a frame after the window opens.
    if (!this.face) await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    await this.updateComplete
    for (const bank of ['sheet', 'impact'] as const) {
      const page = this.pages(bank).findIndex(({ fields }) => fields.some((key) => key === field))
      if (page < 0) continue
      this.turned = { ...this.turned, [bank]: page }
      await this.updateComplete
      return revealSetting(this, field)
    }
    return false
  }

  private readonly take = (event: Event) => {
    for (const el of event.composedPath()) {
      if (el === event.currentTarget) return
      const key = el instanceof HTMLElement && (el.dataset.key ?? el.dataset.grip)
      if (key) this.chosen = key as Parameter
    }
  }
  private fader(key: Parameter, bank: Bank, i: number, count: number, face: CobaltFace) {
    const { lerp, width: W, compact } = face, label = controls[key][0]
    const upper = bank === 'sheet'
    const x = upper ? lerp(191, 342) + lerp(18, 38) * i : lerp(21, 28)
    const width = upper ? W - lerp(19, 29) - x : lerp(144, 183) + lerp(12, 29) * i
    const y = upper ? mix(lerp(108, 135), lerp(294, 389) - 72, i / (count - 1)) : lerp(398, 479) + i * lerp(57, 64)
    const fits = label.length * (compact ? 6.7 : 7.7) <= width - (compact ? 66 : 71)
    return html`<water-fader compact direct ?narrow=${compact} data-key=${key} ?data-mapped=${!!this.settings.routes[key]}
      .param=${key} .label=${label} .caption=${fits ? undefined : captions[key]} .mask=${0} .value=${this.settings[key]}
      style=${`${box(x, y, width)};--ticks:${width < 196 ? 10 : 20}`}></water-fader>`
  }
  private bank(bank: Bank, face: CobaltFace) {
    const { lerp, width: W, compact } = face, upper = bank === 'sheet'
    const pages = this.pages(bank), at = Math.min(this.turned[bank], pages.length - 1), page = pages[at]
    if (!page) return
    const left = upper ? lerp(173, 310) : lerp(21, 28), right = upper ? W - lerp(19, 29) : lerp(161, 189)
    const word = lerp(58, 95) + 18, line = right - left - word - 91, roomy = line > 60
    const where = html`<em>${at + 1}/${pages.length}</em> ${page.title}`
    return html`<section aria-label=${bank === 'sheet' ? 'Sheet' : 'Impact'}>
      <div class="cap" style=${box(left, upper ? lerp(59, 79) : lerp(351, 424), right - left, 44)}>
        ${line > 12 ? html`<span class="rule" aria-hidden="true" style=${`margin-left:${word}px`}>${roomy ? where : ''}</span>` : ''}
        <page-rocker ?narrow=${compact} .pages=${pages.map(({ title }) => title)} .page=${at} .subject=${bank}
          @turn=${(e: CustomEvent<number>) => { this.turned = { ...this.turned, [bank]: e.detail } }}></page-rocker>
      </div>
      ${roomy ? '' : html`<span class="where" aria-hidden="true"
        style=${box(left, upper ? lerp(93, 112) : lerp(383, 463), upper ? right - left - 78 : compact ? 74 : 150)}>${where}</span>`}
      ${repeat(page.fields, (key) => key, (key, i) => this.fader(key, bank, i, compact ? 3 : 4, face))}
    </section>`
  }

  protected override render() {
    const { face } = this
    if (!face) return
    const { lerp, width: W, height, compact } = face, flag = lerp(157, 270), name = sliderLabel(this.chosen)
    return html`<div class="face" ?data-compact=${compact} style=${`width:${W}px;height:${height}px;zoom:${this.zoom}`}
      @focusin=${this.take} @pointerup=${this.take} @tune=${this.take}>
      <curtain-section .wide=${W} .settings=${this.settings} .live=${this.live} .running=${this.running}
        .readTime=${this.readTime} .readTransit=${this.readTransit}></curtain-section>
      <div class="flag" style=${box(flag, lerp(13, 21), W - flag - lerp(16, 23), Math.round(lerp(44, 45)))}>
        <div class="plate" aria-hidden="true"><i>PRESET</i><svg viewBox="0 0 32 22"><path d="M10 8l6 6 6-6"/></svg></div>
        <preset-picker instant compact subject="Whitewater" .bank=${appBanks.whitewater} .settings=${this.settings}
          hint="Sets the falling sheet, the impact and its spray. Pool foam stays as it is."></preset-picker>
      </div>
      ${this.bank('sheet', face)}${this.bank('impact', face)}
      <maker-mark byline=${ownedByline}></maker-mark>
    </div>
    <div class="strip" role="group" aria-label=${`Mapping and pin for ${name}`}>
      <strong>${name}</strong>
      <button class="cinematic" type="button" title="Open Cinematic in Performance"
        @click=${() => emit(this, 'open-cinematic', undefined)}>Cinematic ↗</button>
      ${this.routing(this.chosen, name)}</div>`
  }
}
customElements.define('whitewater-studio', WhitewaterStudio)
