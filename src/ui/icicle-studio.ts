import { html, nothing, type PropertyValues } from 'lit'
import type { Parameter, Settings } from '../sim/settings'
import { emit, SettingsPanel } from './fields'
import './ice-face'
import { iceChanged, iceState } from './ice-forms'
import { faderOf, fraction, halfOf, iceLayout, shelves, tipOf } from './ice-layout'
import './ice-reason'
import { iceTitle } from './ice-title'
import './maker-mark'
import './reference/drag-handle'
import styles from './styles/icicle-studio.css'

/** Icicle: a hanging glacier with its settings cut into it. The picture is
 * paint. A shared slider lies over every painted grip and does the work. */
export class IcicleStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false, hasChanged: iceChanged },
    running: { type: Boolean },
    preview: { type: Boolean, reflect: true },
    readTime: { attribute: false },
    shelf: { state: true },
    size: { state: true },
    held: { state: true },
  }
  declare live?: Settings
  declare running?: boolean
  declare preview?: boolean
  declare readTime?: () => number
  private declare shelf: number
  private declare size: string
  /** The setting that has the keyboard. */
  private declare held: Parameter | ''
  private layout = iceLayout(640, 756)
  private readonly fit = new ResizeObserver(([entry]) => {
    if (!entry) return
    const { width, height } = entry.contentRect
    if (width && height) this.size = `${Math.round(width)} ${Math.round(height)}`
  })

  constructor() {
    super()
    this.compactSliders = true
    this.shelf = 0
    this.size = '640 756'
    this.held = ''
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) this.watchSize()
  }
  override disconnectedCallback() {
    this.fit.disconnect()
    super.disconnectedCallback()
  }
  protected override firstUpdated() { this.watchSize() }
  private watchSize() {
    const face = this.renderRoot.querySelector('article')
    if (face) this.fit.observe(face)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    const [width = 640, height = 756] = this.size.split(' ').map(Number)
    if (width !== this.layout.width || height !== this.layout.height) this.layout = iceLayout(width, height)
  }

  /** Search, Tab and a screen reader reach every shelf. Bring up the one
   * that holds the setting in hand. */
  private readonly take = (event: FocusEvent) => {
    const path = event.composedPath(), input = path[0] as HTMLElement
    const key = path.find((el): el is HTMLElement => el instanceof HTMLElement && !!el.dataset.key)?.dataset.key as Parameter | undefined
    this.held = key && input.matches('input[type=range]:focus-visible') ? key : ''
    const shelf = shelves.findIndex(({ keys }) => (keys as readonly string[]).includes(key ?? ''))
    if (shelf >= 0) this.shelf = shelf
  }

  /** A shared slider spread over the face. The style places its track, its
   * name and its value; the numbers come from the layout. */
  private spot(key: Parameter, kind: string, place: Record<string, number>, shown = true) {
    const style = Object.entries(place).map(([name, value]) => `--${name}:${value.toFixed(1)}px`).join(';')
    return html`<div class=${`spot ${kind}${shown ? '' : ' away'}`} data-key=${key} style=${style}>${this.slider(key)}</div>`
  }
  private ring(key: Parameter) {
    const { layout, settings: s } = this, { rail, stem, belly } = layout
    const column = shelves.flatMap(({ keys }) => keys.map((name, i) => [name, i] as const)).find(([name]) => name === key)?.[1] ?? 0
    const at = key === 'freeze' ? [[rail.from + (rail.to - rail.from) * fraction(key, s.freeze), rail.y]]
      : key === 'icicles' ? [[stem.x, tipOf(layout, s)]]
      : key === 'iceRidge' ? [-1, 1].map(side => [belly.x + side * halfOf(layout, s), belly.y])
      : [[layout.columns[column] ?? 0, faderOf(layout, key, s)]]
    return at.map(([x, y]) => html`<i class="ring" style=${`left:${x}px;top:${y}px`}></i>`)
  }

  protected override render() {
    const { layout, settings: s, preview } = this, now = this.live ?? s
    const { width, height, phone, rail, stem, belly, fader, foot, sea, columns } = layout
    const tip = tipOf(layout, s), low = tip + 72 > sea + 24, reach = phone ? 42 : 68
    return html`<article aria-label="Icicle" ?inert=${preview} ?data-phone=${phone} @focusin=${this.take} @focusout=${() => { this.held = '' }}>
      <ice-face .layout=${layout} .settings=${s} .live=${now} .keys=${shelves[this.shelf]?.keys ?? []}
        .running=${!!this.running && !preview} .preview=${!!preview}></ice-face>
      <h1>${iceTitle}</h1>
      <maker-mark></maker-mark>
      ${this.spot('freeze', 'freeze', { x: (rail.from + rail.to) / 2, y: rail.y, reach: rail.to - rail.from })}
      <p class="now">Now <strong>${Math.round(now.freeze)}%</strong></p>
      ${this.spot('icicles', 'length', {
        x: stem.x, y: (stem.from + stem.to) / 2, reach: stem.to - stem.from,
        'tag-x': low ? stem.x + (phone ? 114 : 128) : stem.x, 'tag-y': low ? tip : tip + (phone ? 46 : 49),
      })}
      ${this.spot('iceRidge', 'radius', {
        x: belly.x + (belly.from + belly.to) / 2, y: belly.y, reach: belly.to - belly.from,
        'tag-x': Math.min(belly.x, width - (phone ? 98 : 118)), 'tag-y': belly.y - (phone ? 42 : 46),
      })}
      ${preview ? nothing : html`<drag-handle data-key="iceRidge" label="Radius of all icicles, left side" hint="Drag outward to thicken every icicle."
        .value=${s.iceRidge} .min=${.25} .max=${2.5} .step=${.01} .text=${`${s.iceRidge}×`} .width=${width} .height=${height}
        .at=${[belly.x - halfOf(layout, s), belly.y]} .along=${[(belly.from - belly.to) / 2.25, 0]}
        @adjust=${(e: CustomEvent<number>) => {
          e.stopPropagation()
          emit(this, 'tune', { iceRidge: Number(e.detail.toFixed(2)) })
        }}></drag-handle>`}
      <p class="state" style=${`left:${width * .711}px;top:${sea - (phone ? 25 : 29)}px`}>
        <svg viewBox="0 0 20 18" aria-hidden="true"><path d="M1 6q2.3-2.5 4.5 0t4.5 0 4.5 0 4.5 0M1 11q2.3-2.5 4.5 0t4.5 0 4.5 0 4.5 0"/></svg>${iceState(now)}</p>
      <nav aria-label="Controls on the ice shelf" style=${`top:${(sea + foot) / 2 + 2}px`}>
        ${shelves.map(({ name }, i) => html`<button aria-pressed=${i === this.shelf} @click=${() => { this.shelf = i }}><span>${name}</span></button>`)}
      </nav>
      ${shelves.map(({ name, keys }, page) => html`<section aria-label=${name}>${keys.map((key, i) => this.spot(key, 'fader', {
        x: columns[i] ?? 0, y: (fader.top + fader.bottom) / 2, reach: fader.bottom - fader.top, foot, value: fader.value, half: reach,
      }, page === this.shelf))}</section>`)}
      <ice-reason ?hidden=${this.shelf !== 1} style=${`left:${columns[3]}px;top:${foot + 26}px`}
        .asked=${s} .now=${now} .running=${!!this.running && !preview} .readTime=${this.readTime}></ice-reason>
      ${this.held ? this.ring(this.held) : nothing}
    </article>`
  }
}
customElements.define('icicle-studio', IcicleStudio)
