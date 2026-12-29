import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { watchMeter } from '@waterfallsim/studio/ui/window-stack'
import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { entryBays } from '@waterfallsim/studio/scene/hall-programs'
import { liminal } from '@waterfallsim/studio/scene/liminal'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { HallView, drawPlan, travel } from '@waterfallsim/studio/ui/hall-view'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import styles from './styles/hall-screen.css'

const pictureFields = [...Object.keys(liminal.controls), 'hallBypass', 'riverEnabled'] as (keyof Settings)[]
const cameraTip =
  'Walk through a model of the gallery or inspect the final scene. This viewer never moves the scene camera.'
const lookTip =
  'Drag left or right to look around the preview. Use W and S to walk, A and D to turn. Press 0 or double-click to face forward.'
const walkTip =
  'Move toward the spillway in this preview. Drag or use the arrow keys. Home takes you back to the entrance.'
const roomTip =
  'A model of the gallery at pool level. Water and daylight are illustrative. See Scene camera for terrain, the actual falls and the final lighting.'
const handles = {
  tubePower: ['Tubes', 'Drag up for brighter fluorescents.'],
  hallWidth: ['Width', 'Drag right to widen the pool.'],
  hallMist: ['Haze', 'Drag up to fill the far end with mist.'],
} as const
type Handle = keyof typeof handles

export class HallScreen extends ScenePart {
  static override properties = {
    settings: { attribute: false },
    live: { attribute: false },
    watchVideo: { attribute: false },
    readTime: { attribute: false },
    running: { type: Boolean },
    position: { state: true },
    angle: { state: true },
    camera: { state: true },
    fallback: { state: true },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare live?: Settings
  declare watchVideo?: VideoFeed
  declare readTime?: () => number
  declare running?: boolean
  declare private position: number
  declare private angle: number
  declare private camera: boolean
  declare private fallback: boolean

  constructor() {
    super()
    observeSize(this, () => this.refresh())
    this.position = 0
    this.angle = 0
    this.camera = false
    this.fallback = false
  }
  private renderer: HallView | undefined
  private release: (() => void) | undefined
  private feed: VideoFeed | undefined
  private frame = 0
  private timer = 0
  private time = 0
  private draft = false
  private visible = false
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private stopWatching?: () => void
  private look: { id: number; start: number; x: number } | undefined
  private readonly drag = new RotaryDrag()
  private gesture: { id: number; input: HTMLInputElement; key: Handle; axis: GestureAxis } | undefined

  private get result() {
    return this.live ?? this.settings
  }
  private get stage() {
    return this.camera && !!this.watchVideo
  }
  private get off() {
    return this.result.hallBypass || this.result.hallBays === 0
  }
  private get preview() {
    const s = this.result
    return this.off ? Object.assign(draftFrame(s), { hallBays: s.hallBays || entryBays, hallBypass: false }) : s
  }
  override connectedCallback() {
    super.connectedCallback()
    this.stopWatching = watchMeter(this, visible => {
      this.visible = visible
      this.refresh()
    })
    document.addEventListener('visibilitychange', this.refresh)
    this.reduced.addEventListener('change', this.refresh)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.stopWatching?.()
    delete this.stopWatching
    document.removeEventListener('visibilitychange', this.refresh)
    this.reduced.removeEventListener('change', this.refresh)
    this.visible = false
    this.look = undefined
    this.finish()
    this.close()
  }
  private close() {
    this.sleep()
    this.renderer?.close()
    this.renderer = undefined
  }
  /** Stop drawing. The renderer stays, so coming back needs no new shaders. */
  private sleep() {
    clearTimeout(this.timer)
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.draft = false
    this.release?.()
    this.feed = this.release = undefined
  }
  protected override updated(changes: PropertyValues<this>) {
    if (this.gesture && !this.gesture.axis.tracks(this.settings[this.gesture.key])) this.finish()
    const previous = changes.get('live') ?? changes.get('settings')
    if (
      previous &&
      changes.size === Number(changes.has('live')) + Number(changes.has('settings')) &&
      pictureFields.every((key) => previous[key] === this.result[key])
    )
      return
    this.refresh()
  }
  private readonly refresh = () => {
    if (!this.visible || document.hidden || !this.isConnected) return this.sleep()
    if (this.stage && this.watchVideo) {
      if (this.feed === this.watchVideo) return
      this.sleep()
      const stage = this.renderRoot.querySelector<HTMLCanvasElement>('.stage')
      if (!stage) return
      this.feed = this.watchVideo
      this.release = this.watchVideo(stage)
      return
    }
    if (this.release) this.sleep()
    clearTimeout(this.timer)
    if (!this.frame) this.frame = requestAnimationFrame(this.paint)
  }
  private readonly paint = () => {
    this.frame = 0
    const canvas = this.renderRoot.querySelector<HTMLCanvasElement>(this.fallback ? '.plan' : '.room')
    if (!canvas) return
    if (this.renderer?.busy) {
      this.draft = true
      this.timer = window.setTimeout(this.refresh, 40)
      return
    }
    const scale = this.draft
      ? Math.min(1, 440 / canvas.clientWidth, 270 / canvas.clientHeight)
      : Math.min(1.45, 760 / canvas.clientWidth, 450 / canvas.clientHeight)
    const w = Math.round(canvas.clientWidth * scale),
      h = Math.round(canvas.clientHeight * scale)
    if (!w || !h) return
    const s = this.preview
    if (this.fallback) {
      drawPlan(canvas, s, this.position, w, h)
      return
    }
    try {
      if (!this.renderer) {
        const gl = canvas.getContext('webgl2', { alpha: false, antialias: false })
        if (!gl) return this.usePlan()
        this.renderer = new HallView(gl)
      }
      if (!this.renderer.ready) return this.refresh()
      const steady = this.reduced.matches
      const playing = this.running && !this.off && !steady
      if (playing && this.readTime) this.time = this.readTime()
      this.renderer.paint(s, this.position, this.angle, steady ? 0 : this.time, steady, w, h)
      if (
        playing &&
        this.readTime &&
        s.tubeMotion &&
        s.tubePower &&
        s.tubeFault < 1 &&
        (s.tubeFlicker || s.tubeFailures)
      )
        this.timer = window.setTimeout(
          this.refresh,
          this.draft ? 400 : s.tubeFailures || s.tubeFlicker > 0.1 ? 125 : 320,
        )
      else if (this.draft)
        this.timer = window.setTimeout(() => {
          this.draft = false
          this.refresh()
        }, 280)
    } catch (error) {
      console.warn('Using the gallery plan', error)
      this.usePlan()
    }
  }
  private usePlan() {
    this.close()
    this.fallback = true
  }

  private turn(e: PointerEvent) {
    if (!this.look || this.look.id !== e.pointerId) return
    const width = (e.target as HTMLInputElement).clientWidth
    const next = this.look.start + ((e.clientX - this.look.x) * 150) / width
    this.angle = Math.max(-180, Math.min(180, Math.round(next)))
  }
  private endLook(cancel = false) {
    if (cancel && this.look) this.angle = this.look.start
    this.look = undefined
  }
  private move(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const key = e.key.toLowerCase()
    if (key === 'escape' && this.look) this.endLook(true)
    else if (key === '0') this.angle = 0
    else if (key === 'a' || key === 'd')
      this.angle = Math.max(-180, Math.min(180, this.angle + (key === 'd' ? 5 : -5)))
    else if (key === 'w' || key === 's') {
      const distance = travel(this.preview)
      if (distance > 0) this.position = Math.min(1, Math.max(0, this.position + (key === 'w' ? 1 : -1) / distance))
    } else return
    e.preventDefault()
    e.stopPropagation()
  }
  private explorer() {
    return html`<label class="look" data-tip=${lookTip}>
      <input class="direction" type="range" min="-180" max="180" .value=${String(this.angle)}
        aria-label="Look around the gallery" aria-valuetext=${`${this.angle}°`} aria-description=${lookTip}
        aria-keyshortcuts="W A S D 0" @keydown=${inputDispatcher.focused(this.move)}
        @input=${(e: Event) => {
          const input = e.target as HTMLInputElement
          // Chrome also moves a native range to wherever a finger lands.
          if (this.look) input.valueAsNumber = this.angle
          else this.angle = input.valueAsNumber
        }}
        @pointerdown=${(e: PointerEvent) => {
          e.preventDefault()
          if (this.look || !e.isPrimary || e.button !== 0 || e.ctrlKey) return
          const input = e.target as HTMLInputElement
          input.focus({ preventScroll: true })
          this.gestures.capture(e, () => this.endLook(), () => this.endLook(true))
          this.look = { id: e.pointerId, start: this.angle, x: e.clientX }
        }}
        @pointermove=${this.turn} @pointerup=${(e: PointerEvent) => {
          if (this.look?.id !== e.pointerId) return
          this.turn(e)
          this.endLook()
        }}
        @pointercancel=${(e: PointerEvent) => { if (this.look?.id === e.pointerId) this.endLook(true) }}
        @lostpointercapture=${(e: PointerEvent) => { if (this.look?.id === e.pointerId) this.endLook(true) }}
        @blur=${() => this.endLook(true)}
        @dblclick=${() => {
          this.angle = 0
        }}>
      <span class="bearing">${this.angle ? `${(this.angle > 0 ? '→ ' : '← ') + Math.abs(this.angle)}°` : '↔ Drag to look'}</span>
    </label>`
  }

  private begin(e: PointerEvent, key: Handle) {
    if (this.gesture || !e.isPrimary || e.button !== 0 || e.ctrlKey) return e.preventDefault()
    const input = e.currentTarget as HTMLInputElement
    const start = this.settings[key]
    if (!this.hands.begin(e, key, start)) return e.preventDefault()
    this.drag.start(e, start)
    this.gestures.watch(e, () => this.finish(), () => this.finish(true))
    this.gesture = { id: e.pointerId, input, key, axis: new GestureAxis(start) }
  }
  private finish(cancel = false, event?: PointerEvent) {
    if (event && event.pointerId !== this.gesture?.id) return
    const grab = this.gesture
    if (!grab) return
    this.gesture = undefined
    this.hands.end(grab.key)
    this.drag.end()
    if (cancel) {
      const current = this.settings[grab.key]
      const restored = grab.axis.cancel(current)
      grab.input.valueAsNumber = restored
      if (restored !== current) emit(this, 'tune', { [grab.key]: restored })
    }
  }
  private handle(key: Handle) {
    const [label, action] = handles[key]
    const [name, min, max, step, unit] = controls[key]
    const value = this.settings[key]
    const tip = `${action} Shift slows the drag. Use arrows for single steps and Escape to cancel.`
    const formatted = value.toFixed(2) + unit
    return html`<label class="target ${key}" data-tip=${tip}>
      <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" aria-hidden="true">
        <path d="M10 2V18M5 7L10 2L15 7M5 13L10 18L15 13" stroke-width="1.8" />
      </svg>
      <span>${label}</span><b>${formatted}</b>
      <input type="range" data-undo-field=${key} min=${min} max=${max} step=${step} .value=${String(value)}
        aria-label=${`Preview · ${name}`} aria-valuetext=${formatted} aria-description=${tip}
        @input=${(e: Event) => {
          const input = e.currentTarget as HTMLInputElement
          const current = this.settings[key]
          const next = this.gesture?.input === input ? this.gesture.axis.move(input.valueAsNumber, current) : input.valueAsNumber
          if (next === current) {
            input.valueAsNumber = current
            return
          }
          this.hands.move(key, next)
          emit(this, 'tune', { [key]: next })
        }}
        @pointerdown=${(e: PointerEvent) => this.begin(e, key)}
        @pointermove=${(e: PointerEvent) => this.drag.move(e)}
        @pointerup=${(e: PointerEvent) => this.finish(false, e)}
        @pointercancel=${(e: PointerEvent) => this.finish(true, e)}
        @lostpointercapture=${(e: PointerEvent) => this.finish(true, e)}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
          if (e.key === 'Escape' && this.gesture?.input === e.currentTarget) {
            e.preventDefault()
            e.stopPropagation()
            this.finish(true)
          } else this.hands.begin(e, key, value)
        })}>
    </label>`
  }

  private status() {
    if (this.stage) return this.off ? 'Gallery off' : 'Scene camera'
    if (this.off) return `Power off · ${this.settings.hallBays} saved`
    return this.fallback ? 'Gallery plan' : 'Room preview'
  }

  protected override render() {
    const s = this.preview
    const room = this.fallback ? 'Floor plan. 3D walkthrough unavailable.' : roomTip
    const length = s.hallLength * s.hallBays
    const metres = Math.round(this.position * travel(s) * 10) / 10
    const screenTip = this.stage ? 'The scene with the current camera and grade.' : room
    return html`<div class="screen">
      <canvas class="room" ?hidden=${this.stage || this.fallback} role="img" aria-label="Gallery interior"
        aria-description=${roomTip} @webglcontextlost=${this.usePlan}></canvas>
      <canvas class="plan" ?hidden=${this.stage || !this.fallback} role="img" aria-label=${room}></canvas>
      <canvas class="stage" ?hidden=${!this.stage} role="img" aria-label="Scene camera output"></canvas>
      <div class="status" ?data-off=${this.off} data-tip=${screenTip} role="status">${this.status()}</div>
      ${
        this.stage
          ? nothing
          : html`
        <div class="size" data-tip="Preview length, measured from the spillway to the last bay.">
          ${this.off ? 'Preview ' : ''}${s.hallBays} ${s.hallBays === 1 ? 'bay' : 'bays'} · ${length.toFixed(1)} m
        </div>
        ${this.fallback ? nothing : this.explorer()}
        ${this.handle('tubePower')}${this.handle('hallWidth')}${this.handle('hallMist')}`
      }
    </div>
    <div class="walk">
      <label data-tip=${walkTip}>Walk
        <input type="range" min="0" max="1000" .value=${String(Math.round(this.position * 1000))}
          aria-label="Walk the gallery" aria-description=${walkTip} aria-valuetext=${`${metres} m from the entrance`}
          ?disabled=${this.stage || !travel(s)}
          style=${`--bay:${100 / s.hallBays}%`}
          @input=${(e: Event) => {
            this.position = (e.target as HTMLInputElement).valueAsNumber / 1000
          }}>
      </label>
      <output aria-live="off">${this.stage ? '—' : `${metres.toFixed(1)} m`}</output>
      ${
        this.watchVideo
          ? html`<select aria-label="Gallery camera" data-tip=${cameraTip} aria-description=${cameraTip}
        @change=${(e: Event) => {
          this.camera = (e.target as HTMLSelectElement).value === 'stage'
        }}>
        <option value="room" .selected=${!this.stage}>${this.fallback ? 'Floor plan' : 'Walkthrough'}</option>
        <option value="stage" .selected=${this.stage}>Scene camera</option>
      </select>`
          : nothing
      }
    </div>`
  }
}
customElements.define('hall-screen', HallScreen)
