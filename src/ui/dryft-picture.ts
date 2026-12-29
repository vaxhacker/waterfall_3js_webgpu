import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { html, type LitElement, nothing, svg, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { PerspectiveCamera } from 'three'
import type { Family } from '@waterfallsim/studio/scene/mote-air'
import { wholeScene } from '@waterfallsim/studio/scene/scene-crop'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import type { ChamberAir, Readings } from '@waterfallsim/studio/ui/dryft-air'
import { deskLayer, type DeskView, parts } from '@waterfallsim/studio/ui/dryft-desk'
import { type Grip, type GripId, type Guides, readGuides } from '@waterfallsim/studio/ui/dryft-guides'
import { dryftMark } from '@waterfallsim/studio/ui/dryft-mark'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'
import { PadControl } from '@waterfallsim/studio/ui/pad-control'
import '@waterfallsim/studio/ui/particle-chamber'
import { PictureGrip } from '@waterfallsim/studio/ui/picture-grip'
import { reading, travel } from '@waterfallsim/studio/ui/setting-step'
import focus from './styles/focus.css'
import styles from './styles/dryft-picture.css'
import '@waterfallsim/studio/ui/wind-vane'

const nowhere: Guides = { grips: [], traces: [], dots: [] }
type GripPlace = Pick<Grip, 'x' | 'y'>
/** Pressing a handle opens its layer at the setting it moves up and down. */
export interface OpenLayer { readonly layer: Family; readonly key: Parameter }

/** The mixer and the glass share one view. Grips follow the source of
 * each layer and the page of controls open below it. */
export class DryftPicture extends PadControl {
  static override properties = {
    settings: { attribute: false }, live: { attribute: false }, air: { attribute: false }, readings: { attribute: false }, view: { attribute: false },
    phone: { type: Boolean, reflect: true }, active: {},
    guides: { state: true }, near: { state: true }, full: { type: Boolean },
  }
  static override styles = [focus, styles]
  declare settings: Settings
  declare live: Settings
  declare air: ChamberAir
  declare readings: Readings
  declare view: DeskView
  declare phone: boolean
  declare active: Parameter | undefined
  declare private guides: Guides
  declare private near: GripId | undefined
  declare full: boolean
  /** It looks into the vessel from the front and never moves. */
  private readonly camera = new PerspectiveCamera(12)
  private placed = ''
  private size = { width: 1, height: 1 }
  protected get padSettings() { return this.settings }
  protected override get padMode() { return this.full ? undefined : this.view }
  protected override get fineStep() { return 10 }

  constructor() {
    super()
    observeSize(this, entries => {
      const box = entries.at(-1)?.contentRect
      if (!box?.width) return
      this.size = { width: box.width, height: box.height }
      this.frame()
      this.place()
      // A paused scene draws again only when it is asked.
      this.renderRoot.querySelector<LitElement>('particle-chamber')?.requestUpdate()
    })
    this.view = { at: 'mix' }
    this.guides = nowhere
    this.phone = this.full = false
  }

  /** Keep the landing, the fire and the swarms in view at any shape. */
  private frame() {
    const { camera } = this, { width, height } = this.size, middle = -.5, room = Math.max(9.8, 13 * height / width)
    camera.aspect = width / height
    // Look down enough to give a front/back drag on the fog some travel.
    const distance = room / 2 / Math.tan(camera.fov * Math.PI / 360)
    camera.position.set(middle, 1.9 + .32 * distance, 1 + .9474 * distance)
    camera.lookAt(middle, 1.9, 1)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  /** Follow the water and the settings. Draw only a change. */
  private readonly place = () => {
    const { camera } = this, { width, height } = this.size
    if (!this.air || this.full) return
    this.air.sync()
    const guides = readGuides({ camera, crop: wholeScene, width, height, settings: this.settings, live: this.live, air: this.air, view: this.view, phone: this.phone })
    const placed = JSON.stringify([guides, width, height], (_, value) => typeof value === 'number' ? Math.round(value * 2) / 2 : value)
    // Handles also carry the authored values a drag starts from.
    this.latest = guides
    if (placed === this.placed) return
    this.placed = placed
    this.guides = guides
  }
  private latest: Guides = nowhere

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    if ((['settings', 'live', 'view', 'phone', 'full'] as const).some(name => changed.has(name))) this.place()
    if (changed.has('view') || changed.has('full')) this.near = undefined
    // A layer can leave the mixer under a key while the pointer is
    // elsewhere. Retire before the focused button leaves the document.
    const focused = this.shadowRoot?.activeElement
    const grips = this.visibleGrips
    if (focused instanceof PictureGrip && !grips.some(grip => grip.id === focused.dataset.grip)) {
      this.gestures.retire()
      this.hands.endAll()
    }
    if (this.near && !grips.some(grip => grip.id === this.near)) {
      this.near = undefined
      this.gestures.retire()
    }
  }

  private at({ x, y }: GripPlace) {
    const box = this.getBoundingClientRect()
    return { x: x - box.left, y: y - box.top }
  }
  protected project(event: PointerEvent) {
    const { clientX: x, clientY: y, currentTarget } = event, jewel = currentTarget instanceof PictureGrip
    const at = this.at({ x, y }), id = jewel ? currentTarget.dataset.grip : this.under(at, event.pointerType === 'touch' ? 40 : 46)
    // The drawn spot follows live modulation. Freeze its authored projection
    // at pointerdown, even when nothing moves until the next picture.
    const grip = this.latest.grips.find(item => item.id === id), project = grip?.grab(at)
    this.near = grip?.id
    return {
      press: () => jewel && grip ? this.open(grip) : emit(this, 'close-desk', undefined),
      move: (across: number, down: number) => project?.(this.at({ x: x + across, y: y + down })),
    }
  }
  protected override tune(patch: Partial<Record<Parameter, number>>) {
    if (this.view.at === 'layer') emit(this, 'pick-setting', Object.keys(patch).at(-1))
    super.tune(patch)
  }
  protected nudge(x: number, y: number, event: KeyboardEvent) {
    const { grip: id } = (event.currentTarget as PictureGrip).dataset
    const grip = this.latest.grips.find(item => item.id === id)
    if (!grip) return {}
    const { keys: [kx, ky], down, reverseX } = grip
    const move = (key: Parameter, by: number) => ({ [key]: travel(key, this.settings[key], by * controls[key][3]) })
    if (id === 'left' || id === 'right') return move(kx, x * (id === 'left' ? -1 : 1) + y)
    if (x) return move(kx, reverseX ? -x : x)
    return ky ? move(ky, down ? -y : y) : {}
  }
  private open({ layer, keys }: Grip) {
    const key = keys[1] ?? keys[0], { view } = this
    if (view.at === 'layer' && view.layer === layer) emit(this, 'pick-setting', this.active === key ? undefined : key)
    else emit<OpenLayer>(this, 'open-layer', { layer, key })
  }

  /** The bank, the plume and the air around a handle can be dragged too. */
  private readonly startGlass = (event: PointerEvent) => {
    // Handles, the vane and the corner buttons answer for themselves.
    if (event.composedPath().some(node => node instanceof HTMLButtonElement)) return
    if (this.full) {
      // Keep Escape in this window after touching the expanded glass.
      event.preventDefault()
      this.renderRoot.querySelector<HTMLButtonElement>('.expand')?.focus({ preventScroll: true })
      return
    }
    this.start(event)
  }
  private get visibleGrips() {
    const { view, readings } = this
    if (view.at === 'layer') return this.guides.grips
    if (view.at !== 'mix') return []
    return this.guides.grips.filter(grip => readings.some(item => item.id === grip.layer && item.live))
  }
  private under({ x, y }: GripPlace, reach: number): GripId | undefined {
    const grips = this.visibleGrips, ring = this.guides.ring
    const [near] = grips.map(grip => ({ id: grip.id, d: Math.hypot(this.inside(grip).x - x, this.inside(grip).y - y) })).sort((a, b) => a.d - b.d)
    if (near && near.d < reach) return near.id
    return grips.some(g => g.id === 'bank') && ring && Math.hypot((x - ring.x) / ring.rx, (y - ring.y) / ring.ry) < 1.05 ? 'bank' : undefined
  }
  private readonly hover = (event: PointerEvent) => {
    if (!(event.target instanceof PictureGrip)) this.move(event)
    if (this.full || this.dragging || event.pointerType === 'touch') return
    const near = this.under(this.at({ x: event.clientX, y: event.clientY }), 46)
    if (near === this.near) return
    this.near = near
    emit(this, 'note-layer', this.guides.grips.find(({ id }) => id === near)?.layer)
  }
  private readonly leave = () => {
    if (this.dragging || !this.near) return
    this.near = undefined
    emit(this, 'note-layer', undefined)
  }

  /** A handle whose place is outside the glass waits at its edge. */
  private inside({ x, y }: GripPlace) {
    const { width, height } = this.size, edge = 25
    return { x: Math.min(width - edge, Math.max(edge, x)), y: Math.min(height - 67, Math.max(48, y)) }
  }
  private handle(grip: Grip) {
    const { layer, keys: [kx, ky], id } = grip, spot = this.inside(grip), { name, hue } = deskLayer(layer)
    const state = this.readings.find(item => item.id === layer)?.state, side = id === 'left' || id === 'right'
    const which = side ? ` · ${id}` : '', values = [kx, ky].flatMap(key => key ? [`${controls[key][0]} ${reading(key, this.settings[key])}.`] : []).join(' ')
    const caption = this.view.at === 'mix' ? layer === 'fog' ? 'Fog' : layer === 'mist' ? 'Mist' : name : ''
    return html`<picture-grip data-grip=${id} data-caption=${side ? '' : caption} style=${`left:${spot.x}px;top:${spot.y}px;--ink:${hue}`} .hue=${hue} .ways=${side ? 'side' : 'all'}
      .label=${`${name} · ${[kx, ky].flatMap(key => key ? [parts[key]?.[0]] : []).join(' and ')}${which}`} .text=${values}
      ?asleep=${state === 'closed' || state === 'blocked'} ?large=${this.view.at !== 'mix'} ?data-away=${spot.x !== grip.x || spot.y !== grip.y}
      @pointerdown=${this.start} @pointermove=${this.move} @keydown=${inputDispatcher.focused(this.key)}
      @click=${(e: MouseEvent) => { if (!e.detail) this.open(grip) }} @focusin=${() => { this.near = id }}></picture-grip>`
  }
  /** Names and values of what the hand is on. */
  private words(grip: Grip) {
    return grip.keys.flatMap(key => {
      if (!key) return []
      const label = key === 'fogX' ? 'Left/right' : key === 'fogZ' ? 'Depth' : parts[key]?.[0]
      return [`${label} ${reading(key, this.settings[key])}`]
    })
  }
  private notes() {
    const grip = this.visibleGrips.find(({ id }) => id === this.near) ?? (this.view.at === 'layer' ? this.visibleGrips[0] : undefined)
    if (!grip) {
      if (this.view.at === 'engine' && !this.view.page) return html`<p class="legend">Scene wind ${this.live.wind.toFixed(2)} m/s × ${this.live.moteWind.toFixed(2)} = ${(this.live.wind * this.live.moteWind).toFixed(2)} m/s</p>`
      if (this.view.at !== 'mix') return nothing
      const hint = this.visibleGrips.length ? 'Drag a handle to move' : 'Click a tube for settings'
      return html`<p class="cue">Drag a tube to mix · ${hint}</p>`
    }
    if (!this.dragging) return html`<p class="legend" aria-hidden="true"><b>${this.phone ? 'Drag' : `Drag ${deskLayer(grip.layer).name}`}</b>${this.words(grip).map((text, i) => html`<span>${i ? '↕' : '↔'} ${text}</span>`)}</p>`
    const { x, y } = this.inside(grip)
    return html`<p class="read" aria-hidden="true" style=${`left:clamp(110px,${x}px,calc(100% - 110px));top:${y < 130 ? y + 46 : y - 46}px`}>${this.words(grip).join('   ·   ')}</p>`
  }
  private button(at: 'presets' | 'engine', name: string, symbol: 'layers' | 'sliders', hint: string) {
    return html`<button type="button" class="corner" aria-label=${hint} aria-expanded=${this.view.at === at}
      @click=${() => emit(this, 'open-desk', at)}>${icon(symbol, 16)}<span>${name}</span></button>`
  }
  private mixer() {
    const empty = !this.readings.some(item => item.live)
    const light = !this.settings.fire || this.air.doused
    const full = !light && this.readings.every(item => item.configured)
    return html`<div class="mix" ?data-empty=${empty}>
      ${empty ? html`<strong>${this.phone ? 'The vat is empty · Drag a tube' : 'The vat is empty'}</strong>` : nothing}
      ${full ? nothing : html`<button type="button" class="fill" aria-label="Mix all"
        aria-description=${light ? 'Fill empty tubes and light the campfire' : 'Fill empty tubes'}
        @click=${() => emit(this, 'mix-all', undefined)}>
        ${icon('similar', 18)} Mix all</button>
        ${light ? html`<small>Lights campfire</small>` : nothing}`}
    </div>`
  }
  protected override render() {
    const { guides, near, settings } = this, grips = this.visibleGrips, family = grips.find(({ id }) => id === near)?.layer
    const { full, view } = this, vane = view.at === 'mix' || view.at === 'presets' || (view.at === 'engine' && !view.page)
    const noted = view.at === 'layer' ? view.layer : family
    return html`<div class="glass" tabindex="-1" ?data-full=${full} @pointerdown=${this.startGlass} @pointermove=${this.hover}
        @pointerup=${this.stop} @pointercancel=${this.stop} @pointerleave=${this.leave} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => { if (e.key === 'Escape') this.key(e) })}>
      <particle-chamber .air=${this.air} .camera=${this.camera} .readings=${this.readings}
        .noted=${full ? undefined : noted} @chamber-frame=${this.place}></particle-chamber>
      <div class="tint"></div>${dryftMark}<div class="glint"></div>
      ${!full && view.at === 'mix' ? this.mixer() : nothing}
      ${!full ? html`<svg class="traces" aria-hidden="true">
          ${guides.traces.map(({ layer, d, dash }) => svg`<path d=${d} ?data-lit=${layer === noted} ?data-bank=${layer === 'fog' && grips.some(g => g.id === 'bank')} style=${`stroke:${deskLayer(layer).hue}`} stroke-dasharray=${dash ? '3 5' : 'none'}/>`)}
          ${guides.dots.map(({ x, y }) => svg`<circle cx=${x} cy=${y} r="2.3" ?data-lit=${!!noted}/>`)}</svg>
        ${repeat(grips, grip => grip.id, grip => this.handle(grip))}
        ${vane ? html`<wind-vane .scene=${this.scene} ?inert=${this.phone && (view.at === 'engine' || (!!family && !this.dragging))}
          param="moteWind" .value=${settings.moteWind} .wind=${this.live.wind * this.live.moteWind}></wind-vane>` : nothing}
        ${this.notes()}
        <div class="corners">${this.button('presets', 'Presets', 'layers', 'Presets')}${this.button('engine', 'Motion', 'sliders', 'Motion settings')}</div>` : nothing}
      <button type="button" class="corner expand" aria-expanded=${full} @click=${() => emit(this, 'toggle-vat', undefined)}>
        ${icon(full ? 'collapse' : 'expand', 16)}${full ? 'Show mixer' : 'Full vat'}</button>
    </div>`
  }
}
customElements.define('dryft-picture', DryftPicture)
