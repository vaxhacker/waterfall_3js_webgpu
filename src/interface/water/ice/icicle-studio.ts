import { html, nothing, type PropertyValues } from 'lit'
import { iceBlocked, iceCone, iceShown } from '../../../simulation/water/ice/ice-cone'
import type { Parameter, Settings } from '../../../simulation/settings/settings'
import { sliderLabel } from '../../settings/catalog'
import { emit, SettingsPanel } from '../../settings/fields'
import './ice-face'
import { iceChanged, iceReason, type IcicleKey } from './ice-forms'
import { boundsOf, chest, fraction, halfOf, type PanelKey, panelKeys, ticketsOf, tipOf } from './ice-layout'
import '../../shell/maker-mark'
import '../../encyclopedia/parts/drag-handle'
import styles from './icicle-studio.css'

/** Icicle: a bagged ice chest with the frozen falls behind its glass door.
 * The picture is paint. A shared slider lies over every painted control and
 * does the work. */
export class IcicleStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false, hasChanged: iceChanged },
    running: { type: Boolean },
    preview: { type: Boolean, reflect: true },
    readTime: { attribute: false },
    size: { state: true },
    chosen: { state: true },
    held: { state: true },
  }
  declare live?: Settings
  declare running?: boolean
  declare preview?: boolean
  declare readTime?: () => number
  private declare size: string
  /** The setting on the strip: the last one touched or focused. */
  private declare chosen: IcicleKey
  /** The setting that has the keyboard. */
  private declare held: Parameter | ''
  private layout = chest(640, 756)
  private readonly fit = new ResizeObserver(([entry]) => {
    if (!entry) return
    const { width, height } = entry.contentRect
    if (width && height) this.size = `${Math.round(width)} ${Math.round(height)}`
  })

  constructor() {
    super()
    this.size = '640 756'
    this.chosen = 'freeze'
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
    if (width !== this.layout.width || height !== this.layout.height) this.layout = chest(width, height)
  }

  private readonly take = (event: Event) => {
    const path = event.composedPath(), input = path[0] as HTMLElement
    const key = path.find((el): el is HTMLElement => el instanceof HTMLElement && !!el.dataset.key)?.dataset.key as IcicleKey | undefined
    if (key) this.chosen = key
    if (event.type === 'focusin') this.held = key && input.matches('input[type=range]:focus-visible') ? key : ''
  }

  /** A shared slider spread over the face. The style places its track, its
   * name and its value; the numbers come from the layout. */
  private spot(key: IcicleKey, kind: string, place: Record<string, number>) {
    const style = Object.entries(place).map(([name, value]) => `--${name}:${value.toFixed(1)}px`).join(';')
    const ring = boundsOf(this.layout, key, this.settings)
    return html`<div class=${`spot ${kind}`} data-key=${key} style=${style}>
      <flow-slider .param=${key} .label=${sliderLabel(key)} .rotary=${kind === 'knob' || kind === 'thermometer'} .compact=${true} .direct=${true}
        .idleHint=${key in iceCone.defaults ? iceBlocked(this.settings) : undefined}
        .mask=${0} .value=${this.settings[key]}></flow-slider>
      <i data-ring style=${`left:${ring.x}px;top:${ring.y}px;width:${ring.width}px;height:${ring.height}px`}></i>
      ${this.settings.routes[key] ? html`<i class="lamp" title="Mapped"></i>` : nothing}
    </div>`
  }
  private onPanel(key: PanelKey) {
    const part = this.layout.parts[key], text = { 'name-x': part.name.x, 'name-y': part.name.y, 'value-x': part.value.x, 'value-y': part.value.y }
    if ('r' in part) return this.spot(key, part.kind, { x: part.x, y: part.y, reach: part.r * 2, ...text })
    const middle = (part.from + part.to) / 2, reach = Math.abs(part.to - part.from)
    return this.spot(key, part.kind, part.kind === 'lever' ? { x: part.x, y: middle, reach, ...text } : { x: middle, y: part.y, reach, ...text })
  }
  /** The painted grip under the keyboard, for high contrast mode only. */
  private ring(key: Parameter) {
    const { layout, settings: s } = this, { rail, glass, falls } = layout, part = layout.parts[key as PanelKey]
    const along = (from: number, to: number) => from + (to - from) * fraction(key, s[key])
    const at = key === 'freeze' ? [[along(rail.from, rail.to), rail.y]]
      : key === 'icicles' ? [[glass.x + falls.stem.x, glass.y + tipOf(falls, s)]]
      : key === 'iceRidge' ? [-1, 1].map(side => [glass.x + falls.belly.x + side * halfOf(falls, s), glass.y + falls.belly.y])
      : part.kind === 'lever' ? [[part.x, along(part.from, part.to)]]
      : part.kind === 'slide' ? [[along(part.from, part.to), part.y]] : []
    return at.map(([x, y]) => html`<i class="ring" style=${`left:${x}px;top:${y}px`}></i>`)
  }

  protected override render() {
    const { layout, settings: s, preview, chosen } = this, now = iceShown(this.live ?? s), name = sliderLabel(chosen)
    const { width, height, phone, margin, rail, glass, falls, badge, strip, slogan } = layout, { stem, belly } = falls
    const ticket = ticketsOf(falls, s), tag = ({ x, y }: { x: number; y: number }) => ({ 'tag-x': glass.x + x, 'tag-y': glass.y + y })
    const running = !!this.running && !preview, reason = iceReason(s, now, this.readTime?.() ?? 0, running)
    return html`<article aria-label="Icicle" ?inert=${preview} ?data-phone=${phone}
      @focusin=${this.take} @pointerup=${this.take} @tune=${this.take} @focusout=${() => { this.held = '' }}>
      <ice-face .layout=${layout} .settings=${s} .live=${now} .running=${running} .preview=${!!preview}></ice-face>
      <h1>Icicle. Pure as the falls.</h1>
      <maker-mark style=${`left:${phone ? 20 : 32}px;top:${slogan.y + 3}px`}></maker-mark>
      ${this.spot('freeze', 'freeze', {
        x: (rail.from + rail.to) / 2, y: rail.y, reach: rail.to - rail.from,
        'name-x': margin + 4, 'name-y': rail.y - (phone ? 7 : 0), 'value-x': phone ? margin + 27 : rail.from - 41, 'value-y': rail.y + (phone ? 11 : 0),
      })}
      <p class="now" role="img" aria-label=${`Now ${Math.round(now.freeze)}% frozen. ${reason}`} data-tip=${reason}
        style=${`left:${badge.x}px;top:${badge.y}px;width:${badge.r * 2}px`}></p>
      ${this.spot('icicles', 'ticket length', {
        x: glass.x + stem.x, y: glass.y + (stem.from + stem.to) / 2, reach: stem.to - stem.from, ...tag(ticket.icicles),
      })}
      ${this.spot('iceRidge', 'ticket radius', {
        x: glass.x + belly.x + (belly.from + belly.to) / 2, y: glass.y + belly.y, reach: belly.to - belly.from, ...tag(ticket.iceRidge),
      })}
      ${preview ? nothing : html`<drag-handle data-key="iceRidge" label="Radius of all icicles, left side" hint="Drag outward to thicken every icicle."
        .value=${s.iceRidge} .min=${.25} .max=${2.5} .step=${.01} .text=${`${s.iceRidge}×`} .width=${width} .height=${height}
        .at=${[glass.x + belly.x - halfOf(falls, s), glass.y + belly.y]} .along=${[(belly.from - belly.to) / 2.25, 0]}
        @adjust=${(e: CustomEvent<number>) => {
          e.stopPropagation()
          emit(this, 'tune', { iceRidge: Number(e.detail.toFixed(2)) })
        }}></drag-handle>`}
      ${panelKeys.map(key => this.onPanel(key))}
      <div class="strip" role="group" aria-label=${`Mapping and pin for ${name}`} style=${`top:${strip.y}px;height:${strip.height}px`}>
        <strong>${name}</strong>${this.routing(chosen, name)}</div>
      ${this.held ? this.ring(this.held) : nothing}
    </article>`
  }
}
customElements.define('icicle-studio', IcicleStudio)
