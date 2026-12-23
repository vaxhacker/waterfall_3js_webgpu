import { html, nothing, type PropertyValues } from 'lit'
import type { PerspectiveCamera } from 'three'
import { controls, type Settings } from '../sim/settings'
import { advice } from './advice'
import { sliderLabel } from './catalog'
import { emit } from './events'
import { LivePicture, type Sheet, showPicture } from './live-picture'
import './precise-value'
import focus from './styles/focus.css'
import styles from './styles/world-view.css'
import { VisibleMeter } from './visible-meter'
import { handleMesh } from './world-backdrop'
import { worldRenderer } from './world-gl'
import { cameraAt, handles, nearestValue, onPicture, poseFor, type Handle, type Pose } from './world-space'
import { type ModelId, worldChanged, worldText } from './wrlds-settings'

const still = matchMedia('(prefers-reduced-motion: reduce)')
const glideTime = 420

/** The examiner: the scene's own models in a small valley, with two handles
 * on the chosen one. The picture shows live values and the handles set the
 * authored ones. */
export class WorldView extends LivePicture {
  static override styles = [focus, styles]
  static override properties = {
    settings: { attribute: false },
    live: { attribute: false, hasChanged: worldChanged },
    picked: {},
    running: { type: Boolean },
    readTime: { attribute: false },
    size: { state: true },
  }
  declare settings: Settings
  declare live: Settings
  declare picked: ModelId
  declare running?: boolean
  declare readTime?: () => number
  private declare size: string
  /** The view being left, while the camera moves to another model. */
  private leaving: { pose: Pose; since: number } | undefined
  private pose: Pose | undefined
  private camera: PerspectiveCamera | undefined
  private sails = 0
  private clock = -1
  private grab?: { id: number; handle: Handle; dx: number; dy: number } | undefined
  private readonly fit = new ResizeObserver(([entry]) => {
    const { width = 0, height = 0 } = entry?.contentRect ?? {}
    if (width && height) this.size = `${width} ${height}`
  })

  constructor() {
    super()
    this.size = '490 288'
    new VisibleMeter(this, 33, () => this.moving, () => this.repaint())
  }
  override connectedCallback() {
    super.connectedCallback()
    this.fit.observe(this)
  }
  override disconnectedCallback() {
    this.fit.disconnect()
    super.disconnectedCallback()
  }
  /** Whether anything in the picture turns or flies by itself. */
  private get moving() {
    const s = this.live
    return !!this.running && !!s && !still.matches && (
      (s.vrMill > 0 && s.vrSails !== 0) || (s.vrShips > 0 && s.vrSpeed !== 0) || ((s.vrTemple > 0 || s.vrShapes > 0) && s.vrSpin !== 0))
  }
  private get box() {
    const [width = 490, height = 288] = this.size.split(' ').map(Number)
    return { width, height }
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.get('picked') && this.pose && !still.matches) this.leaving = { pose: this.pose, since: performance.now() }
    this.aim()
  }
  private aim() {
    const { width, height } = this.box, aspect = width / height
    let pose = poseFor(this.picked, this.settings, aspect)
    if (this.leaving) {
      const t = Math.min(1, (performance.now() - this.leaving.since) / glideTime), ease = t * t * (3 - 2 * t), { pose: old } = this.leaving
      pose = { fov: pose.fov, target: old.target.clone().lerp(pose.target, ease), from: old.from.clone().lerp(pose.from, ease) }
      if (t === 1) this.leaving = undefined
      else requestAnimationFrame(() => this.requestUpdate())
    }
    this.pose = pose
    this.camera = cameraAt(pose, aspect)
  }
  /** The sails keep their angle when their speed changes, as in the scene. */
  private turnSails(s: Settings) {
    const time = this.readTime?.() ?? 0, { clock } = this
    this.sails = clock < 0 || time < clock ? time * s.vrSails : this.sails + (time - clock) * s.vrSails
    this.sails -= Math.floor(this.sails)
    this.clock = time
    return time
  }
  protected override *paint({ width, height, density }: Sheet) {
    const gl = worldRenderer(), canvas = this.renderRoot.querySelector('canvas'), { camera, pose, live, settings } = this
    if (!gl || !canvas || !camera || !pose) return
    const time = this.turnSails(live), size = pose.from.length() / 16.5
    const marks = handles[this.picked].map(handle => {
      const [, low, high] = controls[handle.key]
      return handleMesh(handle, settings[handle.key], settings, (high - low) / 400, size)
    })
    gl.view({ camera, settings: live, time, sails: this.sails, picked: this.picked, handles: marks }, Math.round(width * density), Math.round(height * density))
    showPicture(canvas, gl.canvas)
  }

  private spot(handle: Handle, value: number) {
    const { width, height } = this.box
    return this.camera ? onPicture(handle.path(value, this.settings), this.camera, width, height) : { x: 0, y: 0 }
  }
  private start(event: PointerEvent, handle: Handle) {
    if (!event.isPrimary || event.button !== 0) return
    event.preventDefault()
    const input = event.currentTarget as HTMLInputElement, at = this.spot(handle, this.settings[handle.key])
    input.focus({ preventScroll: true })
    input.setPointerCapture(event.pointerId)
    this.grab = { id: event.pointerId, handle, dx: event.clientX - at.x, dy: event.clientY - at.y }
  }
  private readonly move = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    const { key } = grab.handle, [, low, high, step] = controls[key], places = String(step).split('.')[1]?.length ?? 0
    const near = nearestValue(value => this.spot(grab.handle, value), event.clientX - grab.dx, event.clientY - grab.dy, this.settings[key], low, high)
    const next = Number(Math.min(high, low + Math.round((near - low) / step) * step).toFixed(places))
    if (next !== this.settings[key]) emit(this, 'tune', { [key]: next })
  }
  private readonly drop = () => { this.grab = undefined }

  /** Each label takes the first free place beside its handle, on the picture
   * and clear of both handles and of the other label. */
  private labels(spots: readonly { x: number; y: number }[], names: readonly string[]) {
    const { width, height } = this.box, small = width < 420, tall = small ? 22 : 24
    const taken = spots.map(({ x, y }) => ({ x: x - 15, y: y - 15, w: 30, h: 30 }))
    return spots.map(({ x, y }, i) => {
      const wide = (names[i]?.length ?? 0) * (small ? 6.4 : 7) + (small ? 62 : 72)
      const left = [x - wide - 20, y - 12], right = [x + 20, y - 12], above = [x - wide * .5, y - tall - 20], below = [x - wide * .5, y + 20]
      const corner = [x - wide * .75, y - tall - 20], under = [x - wide * .8, y + 20]
      const places = i ? small ? [under, below, above, right, left] : [corner, above, right, below, left]
        : small ? [corner, above, left, right, below] : [left, right, corner, above, below]
      const fit = ([a = 0, b = 0]: readonly number[]) => ({ x: Math.max(7, Math.min(a, width - wide - 9)), y: Math.max(7, Math.min(b, height - tall - 9)), w: wide, h: tall })
      const clear = (box: ReturnType<typeof fit>) => taken.every(other =>
        box.x >= other.x + other.w || other.x >= box.x + box.w || box.y >= other.y + other.h + 4 || other.y >= box.y + box.h + 4)
      const box = places.map(fit).find(clear) ?? fit(places[0] ?? [])
      taken.push(box)
      return box
    })
  }
  protected override render() {
    const pair = handles[this.picked], s = this.settings
    const spots = pair.map(handle => this.spot(handle, s[handle.key]))
    const names = pair.map(({ key }) => sliderLabel(key)), places = this.labels(spots, names)
    return html`<canvas aria-hidden="true"></canvas>
      ${pair.map((handle, i) => {
        const { key } = handle, [, low, high, step] = controls[key], { x, y } = spots[i]!, { width, height } = this.box, name = names[i]!
        return html`<input class="grip" type="range" data-key=${key} min=${low} max=${high} step=${step} .value=${String(s[key])}
            aria-label=${`${name}, on the model`} aria-valuetext=${worldText(key, s[key])} aria-description=${advice[key]} data-tip=${advice[key]}
            style=${`left:${Math.max(8, Math.min(width - 8, x)).toFixed(1)}px;top:${Math.max(8, Math.min(height - 8, y)).toFixed(1)}px`}
            @input=${(e: Event) => emit(this, 'tune', { [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}
            @pointerdown=${(e: PointerEvent) => this.start(e, handle)} @pointermove=${this.move} @pointerup=${this.drop} @pointercancel=${this.drop}>`
      })}
      ${pair.map(({ key }, i) => html`<div class="tag" data-key=${key} style=${`left:${places[i]!.x.toFixed(1)}px;top:${places[i]!.y.toFixed(1)}px`}>
        <span>${names[i]}</span><precise-value .param=${key} .label=${names[i]!} .value=${s[key]} .text=${worldText(key, s[key])}></precise-value></div>`)}
      ${worldRenderer() ? nothing : html`<p>This browser cannot draw the models. Every control still works.</p>`}`
  }
}
customElements.define('world-view', WorldView)
