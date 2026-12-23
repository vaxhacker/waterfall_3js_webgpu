import { html, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { DesignTransit } from '../sim/designer-flow'
import { controls, type Parameter } from '../sim/settings'
import { curtainRecipes } from '../sim/whitewater'
import { hasJapanese } from './japanese-type'
import { cobaltFace, mix, type CobaltFace } from './cobalt-face'
import { SettingsPanel, type Field } from './fields'
import styles from './styles/whitewater-studio.css'
import type { WaterFader } from './water-fader'
import { foldPages, impactPages, sheetPages } from './whitewater'
import './curtain-section'
import { ownedByline } from './maker-mark'
import './page-rocker'
import './preset-picker'
import './water-fader'

/** Names for a fader too narrow for the full one. */
const captions: Partial<Record<Parameter, string>> = {
  airPath: 'Aeration', fallChunks: 'Breakup', sheetTessellation: 'Tessellation', fallGrain: 'Fine air', fallRoll: 'Currents',
  fallScale: 'Scale', foamJoin: 'Froth', threadScale: 'Frequency', fallShear: 'Variation', threadSoftness: 'Softness',
  rollWater: 'Curl', crestRefract: 'Refraction', crestGlint: 'Glints', fallScatter: 'Backlight', fallThickness: 'Thickness',
  sheetLocal: 'Reflections', sheetBlur: 'Mirror blur', sheetRipple: 'Ripple', sheetHaze: 'Diffusion', sheetLuster: 'Mirror gain',
  plumeHeight: 'Height', plumeSpread: 'Spread', plunge: 'Impulse', toeLift: 'Rebound', toeReach: 'Reach', sprayGrain: 'Fineness',
  rockSpray: 'Rock spray', plumeDensity: 'Opacity', impactWidth: 'Depth', impactSurge: 'Surge',
}
type Bank = 'sheet' | 'impact'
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
    turned: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare live?: SettingsPanel['settings']
  declare running?: boolean
  declare readTime?: () => number
  declare readTransit?: () => DesignTransit | undefined
  declare private wide: number
  declare private turned: Record<Bank, number>
  private face: CobaltFace | undefined
  private readonly resize = new ResizeObserver(() => { this.wide = Math.min(640, this.clientWidth) })

  constructor() {
    super()
    this.wide = 0
    this.turned = { sheet: 0, impact: 0 }
  }
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    super.disconnectedCallback()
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

  /** Turn to the page with a setting and focus its fader. */
  async reveal(field: Field) {
    await this.updateComplete
    for (const bank of ['sheet', 'impact'] as const) {
      const page = this.pages(bank).findIndex(({ fields }) => fields.some((key) => key === field))
      if (page < 0) continue
      this.turned = { ...this.turned, [bank]: page }
      await this.updateComplete
      const fader = [...this.renderRoot.querySelectorAll<WaterFader>('water-fader')].find(({ param }) => param === field)
      await fader?.updateComplete
      fader?.scrollIntoView({ block: 'nearest' })
      const input = fader?.shadowRoot?.querySelector('input')
      input?.focus({ preventScroll: true })
      return !!input
    }
    return false
  }

  private fader(key: Parameter, bank: Bank, i: number, count: number, face: CobaltFace) {
    const { lerp, width: W, compact } = face, label = controls[key][0]
    const upper = bank === 'sheet'
    const x = upper ? lerp(191, 342) + lerp(18, 38) * i : lerp(21, 28)
    const width = upper ? W - lerp(19, 29) - x : lerp(144, 183) + lerp(12, 29) * i
    const y = upper ? mix(lerp(108, 135), lerp(294, 389) - 72, i / (count - 1)) : lerp(398, 479) + i * lerp(57, 64)
    const fits = label.length * (compact ? 6.7 : 7.7) <= width - (compact ? 66 : 71)
    return html`<water-fader compact ?narrow=${compact} .param=${key} .label=${label} .caption=${fits ? undefined : captions[key]}
      style=${`${box(x, y, width)};--ticks:${width < 196 ? 10 : 20};${upper ? '' : '--strip-right:auto;--strip-left:0'}`}
      .mask=${this.settings.routes[key] ?? 0} .amounts=${this.settings.routeAmounts?.[key]}
      .ranges=${this.settings.routeRanges?.[key]} .sources=${this.settings} .value=${this.settings[key]}
      >${this.pin(key, label)}</water-fader>`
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
    const { lerp, width: W, height, compact } = face, flag = lerp(157, 270)
    return html`<div class="face" ?data-compact=${compact} style=${`width:${W}px;height:${height}px`}>
      <curtain-section .wide=${W} .settings=${this.settings} .live=${this.live} .running=${this.running}
        .readTime=${this.readTime} .readTransit=${this.readTransit}></curtain-section>
      ${hasJapanese() ? html`${compact ? '' : html`<span class="kana" lang="ja" aria-hidden="true" style=${box(lerp(66, 101), lerp(214, 252))}>ホワイトウォーター</span>`}
        <span class="tagline" lang="ja" aria-hidden="true" style=${`top:${lerp(306, 396)}px`}>滝を、${compact ? html`<br>` : ''}浴びろ。</span>` : ''}
      <div class="flag" style=${box(flag, lerp(13, 21), W - flag - lerp(16, 23), Math.round(lerp(44, 45)))}>
        <div class="plate" aria-hidden="true"><i>PRESET</i><svg viewBox="0 0 32 22"><path d="M10 8l6 6 6-6"/></svg></div>
        <preset-picker instant compact subject="Whitewater" .recipes=${curtainRecipes} .settings=${this.settings}
          hint="Sets the falling sheet, the impact and its spray. Pool foam stays as it is."></preset-picker>
      </div>
      ${this.bank('sheet', face)}${this.bank('impact', face)}
      <maker-mark .japanese=${hasJapanese() ? '株式会社ウォーターフォール' : undefined} byline=${ownedByline}></maker-mark>
    </div>`
  }
}
customElements.define('whitewater-studio', WhitewaterStudio)
