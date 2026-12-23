import { html, LitElement, nothing, svg, type PropertyValues } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import type { Family } from '../sim/mote-air'
import { fitCrop, inPicture, type PictureCamera, pictureAspect, type SceneCrop, wholeScene } from '../sim/scene-crop'
import { controls, type Parameter, type Settings } from '../sim/settings'
import type { ChamberAir, Readings } from './dryft-air'
import { deskLayer, type DeskView, parts } from './dryft-desk'
import { type Grip, type GripId, type Guides, readGuides } from './dryft-guides'
import { dryftMark } from './dryft-mark'
import { emit } from './events'
import { icon } from './icons'
import './picture-grip'
import type { GripPlace } from './picture-grip'
import { PressDrag } from './press-drag'
import './scene-glass'
import { reading, travel } from './setting-step'
import focus from './styles/focus.css'
import styles from './styles/dryft-picture.css'
import './wind-vane'

const nowhere: Guides = { grips: [], traces: [], dots: [] }
/** Pressing a handle opens its layer at the setting it moves up and down. */
export interface OpenLayer { readonly layer: Family; readonly key: Parameter }

/** The running scene behind glass, with a handle on every layer that has a
 * place in it. The handles follow the camera with each picture. */
export class DryftPicture extends LitElement {
  static override properties = {
    settings: { attribute: false }, live: { attribute: false }, air: { attribute: false }, readings: { attribute: false }, view: { attribute: false },
    camera: { attribute: false }, watchVideo: { attribute: false }, phone: { type: Boolean, reflect: true }, active: {},
    guides: { state: true }, near: { state: true }, held: { state: true }, clean: { state: true },
  }
  static override styles = [focus, styles]
  declare settings: Settings
  declare live: Settings
  declare air: ChamberAir
  declare readings: Readings
  declare view: DeskView
  declare camera?: PictureCamera | undefined
  declare watchVideo?: VideoFeed | undefined
  declare phone: boolean
  declare active: Parameter | undefined
  declare private guides: Guides
  declare private near: GripId | undefined
  declare private held: boolean
  declare private clean: boolean
  private crop: SceneCrop = wholeScene
  private placed = ''
  private size = { width: 1, height: 1 }
  private hold: { grip: Grip, start: Partial<Settings>, move: ReturnType<Grip['grab']> } | undefined
  private readonly resize = new ResizeObserver(entries => {
    const box = entries.at(-1)?.contentRect
    if (!box?.width) return
    this.size = { width: box.width, height: box.height }
    this.place()
  })

  constructor() {
    super()
    this.view = { at: 'mix' }
    this.guides = nowhere
    this.phone = this.held = this.clean = false
  }
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    super.disconnectedCallback()
  }

  /** As much of the picture as the glass can show, low enough that the
   * landing and the bank in front of it are both in view. */
  private readonly cut = (shape: number) => {
    const { camera } = this
    if (!camera) return wholeScene
    const { site } = this.air, foot = inPicture(camera, site.x, 1.1, site.z + 1.2)
    const inside = foot && foot.x > -0.2 && foot.x < 1.2 && foot.y > 0 && foot.y < 1.3
    return fitCrop(pictureAspect(camera), shape, inside && this.phone ? foot.x : 0.5, inside ? foot.y : 0.5)
  }
  /** Follow the camera, the water and the settings. Draw only a change. */
  private readonly place = () => {
    const { camera } = this, { width, height } = this.size
    if (!camera || !this.air) return
    this.air.sync()
    this.crop = this.cut(width / height)
    const guides = readGuides({ camera, crop: this.crop, width, height, settings: this.settings, live: this.live, air: this.air, view: this.view, phone: this.phone })
    const placed = JSON.stringify([guides, width, height], (_, value) => typeof value === 'number' ? Math.round(value * 2) / 2 : value)
    // Handles also carry the authored values a drag starts from.
    this.latest = guides
    if (placed === this.placed) return
    this.placed = placed
    this.guides = guides
  }
  private latest: Guides = nowhere

  protected override willUpdate(changed: PropertyValues<this>) {
    if ((['settings', 'live', 'view', 'camera', 'phone'] as const).some(name => changed.has(name))) this.place()
    if (changed.has('view')) this.near = undefined
  }

  private at({ x, y }: GripPlace) {
    const box = this.getBoundingClientRect()
    return { x: x - box.left, y: y - box.top }
  }
  private grab(id: GripId, place: GripPlace) {
    const grip = this.latest.grips.find(item => item.id === id)
    if (!grip) return
    const start = Object.fromEntries(grip.keys.flatMap(key => key ? [[key, this.settings[key]]] : [])) as Partial<Settings>
    this.hold = { grip, start, move: grip.grab(this.at(place)) }
    this.near = id
    this.held = true
  }
  private drag(place: GripPlace) {
    const patch = this.hold?.move?.(this.at(place))
    if (patch) this.set(patch)
  }
  private set(patch: Partial<Settings>) {
    const changed = (Object.keys(patch) as Parameter[]).filter(key => patch[key] !== this.settings[key])
    if (!changed.length) return
    if (this.view.at === 'layer') emit(this, 'pick-setting', changed.at(-1))
    emit(this, 'tune', patch)
  }
  private drop() {
    this.hold = undefined
    this.held = false
  }
  private undo() {
    if (this.hold) this.set(this.hold.start)
  }
  private step({ keys: [kx, ky], id, down }: Grip, { x, y }: GripPlace) {
    const move = (key: Parameter, by: number) => ({ [key]: travel(key, this.settings[key], by * controls[key][3]) })
    if (id === 'left' || id === 'right') this.set(move(kx, x * (id === 'left' ? -1 : 1) + y))
    else if (x) this.set(move(kx, x))
    else if (ky) this.set(move(ky, down ? -y : y))
  }
  private open({ layer, keys }: Grip) {
    const key = keys[1] ?? keys[0], { view } = this
    if (view.at === 'layer' && view.layer === layer) emit(this, 'pick-setting', this.active === key ? undefined : key)
    else emit<OpenLayer>(this, 'open-layer', { layer, key })
  }

  /** The bank, the plume and the air around a handle can be dragged too. */
  private readonly pull = new PressDrag()
  private readonly start = (event: PointerEvent) => {
    // Handles, the vane and the corner buttons answer for themselves.
    if (event.composedPath().some(node => node instanceof HTMLButtonElement)) return
    const { clientX: x, clientY: y } = event, id = this.clean ? undefined : this.under(this.at({ x, y }), event.pointerType === 'touch' ? 56 : 80)
    this.pull.start(event, {
      press: () => emit(this, 'close-desk', undefined),
      begin: () => { if (id) this.grab(id, { x, y }) },
      move: (across, down) => this.drag({ x: x + across, y: y + down }),
      undo: () => this.undo(),
      end: () => this.drop(),
    })
  }
  private under({ x, y }: GripPlace, reach: number): GripId | undefined {
    const { grips, ring } = this.guides
    const [near] = grips.map(grip => ({ id: grip.id, d: Math.hypot(this.inside(grip).x - x, this.inside(grip).y - y) })).sort((a, b) => a.d - b.d)
    if (near && near.d < reach) return near.id
    return ring && Math.hypot((x - ring.x) / ring.rx, (y - ring.y) / ring.ry) < 1.05 ? 'bank' : undefined
  }
  private readonly hover = (event: PointerEvent) => {
    if (this.held || event.pointerType === 'touch') return
    const near = this.clean ? undefined : this.under(this.at({ x: event.clientX, y: event.clientY }), 96)
    if (near === this.near) return
    this.near = near
    emit(this, 'note-layer', this.guides.grips.find(({ id }) => id === near)?.layer)
  }
  private readonly leave = () => {
    if (this.held || !this.near) return
    this.near = undefined
    emit(this, 'note-layer', undefined)
  }

  /** A handle whose place is outside the glass waits at its edge. */
  private inside({ x, y }: GripPlace) {
    const { width, height } = this.size, edge = 24
    return { x: Math.min(width - edge, Math.max(edge, x)), y: Math.min(height - edge, Math.max(edge, y)) }
  }
  private handle(grip: Grip) {
    const { layer, keys: [kx, ky], id } = grip, spot = this.inside(grip), { name, hue } = deskLayer(layer)
    const state = this.readings.find(item => item.id === layer)?.state, side = id === 'left' || id === 'right'
    const which = side ? ` · ${id}` : '', values = [kx, ky].flatMap(key => key ? [`${controls[key][0]} ${reading(key, this.settings[key])}.`] : []).join(' ')
    return html`<picture-grip data-grip=${id} style=${`left:${spot.x}px;top:${spot.y}px`} .hue=${hue} .ways=${side ? 'side' : 'all'}
      .label=${`${name} · ${[kx, ky].flatMap(key => key ? [parts[key]?.[0]] : []).join(' and ')}${which}`} .text=${values}
      ?asleep=${state === 'closed' || state === 'blocked'} ?large=${this.view.at !== 'mix'} ?data-away=${spot.x !== grip.x || spot.y !== grip.y}
      @grip-grab=${(e: CustomEvent<GripPlace>) => this.grab(id, e.detail)} @grip-move=${(e: CustomEvent<GripPlace>) => this.drag(e.detail)}
      @grip-end=${this.drop} @grip-cancel=${this.undo} @grip-step=${(e: CustomEvent<GripPlace>) => this.step(grip, e.detail)}
      @grip-tap=${() => this.open(grip)} @focusin=${() => { this.near = id }}></picture-grip>`
  }
  /** Names and values of what the hand is on. */
  private words(grip: Grip) {
    return grip.keys.flatMap(key => key ? [`${parts[key]?.[0]} ${reading(key, this.settings[key])}`] : [])
  }
  private notes() {
    const grip = this.guides.grips.find(({ id }) => id === this.near)
    if (!grip) return nothing
    if (!this.held) return html`<p class="legend" aria-hidden="true"><b>${deskLayer(grip.layer).name}</b>${this.words(grip).map((text, i) => html`<span>${i ? '↕' : '↔'} ${text}</span>`)}</p>`
    const { x, y } = this.inside(grip)
    return html`<p class="read" aria-hidden="true" style=${`left:clamp(110px,${x}px,calc(100% - 110px));top:${y < 130 ? y + 46 : y - 46}px`}>${this.words(grip).join('   ·   ')}</p>`
  }
  private button(at: 'presets' | 'engine', name: string, symbol: 'layers' | 'sliders', hint: string) {
    return html`<button type="button" class="corner" aria-label=${hint} aria-expanded=${this.view.at === at}
      @click=${() => emit(this, 'open-desk', at)}>${icon(symbol, 16)}<span>${name}</span></button>`
  }
  protected override render() {
    const { guides, near, settings } = this, family = guides.grips.find(({ id }) => id === near)?.layer
    const { pull, clean, view } = this, vane = view.at === 'mix' || view.at === 'presets' || (view.at === 'engine' && !view.page)
    return html`<div class="glass" ?data-clean=${clean} @pointerdown=${this.start} @pointermove=${(e: PointerEvent) => { pull.move(e); this.hover(e) }}
        @pointerup=${pull.end} @pointercancel=${pull.cancel} @pointerleave=${this.leave} @keydown=${pull.escape}>
      <scene-glass .watchVideo=${this.watchVideo} .cut=${this.cut} label="The scene, live, with its airborne particles" @scene-frame=${this.place}></scene-glass>
      <div class="tint"></div>${dryftMark}<div class="glint"></div>
      ${clean ? nothing : html`<svg class="traces" aria-hidden="true">
          ${guides.traces.map(({ layer, d, dash }) => svg`<path d=${d} ?data-lit=${layer === family} stroke-dasharray=${dash ? '3 5' : 'none'}/>`)}
          ${guides.dots.map(({ x, y }) => svg`<circle cx=${x} cy=${y} r="2.3" ?data-lit=${!!family}/>`)}</svg>
        ${guides.grips.map(grip => this.handle(grip))}
        ${vane ? html`<wind-vane param="moteWind" .value=${settings.moteWind} .wind=${this.live.wind * this.live.moteWind}></wind-vane>` : nothing}
        ${this.notes()}
        <div class="corners">${this.button('presets', 'Presets', 'layers', 'Presets')}${this.button('engine', 'Engine', 'sliders', 'Engine settings')}</div>`}
      <button type="button" class="corner eye" aria-label=${clean ? 'Show guides' : 'Hide guides'} @click=${() => { this.clean = !clean }}>${icon(clean ? 'hide' : 'eye', 18)}</button>
    </div>`
  }
}
customElements.define('dryft-picture', DryftPicture)
