import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, type PropertyDeclarations } from 'lit'
import { MudMonitor, type MudShot } from '@waterfallsim/studio/graphics/mud-monitor'
import { mudAt, mudPoint, mudView, pullVent, ventAt, ventNear } from '@waterfallsim/studio/scene/mud-basin'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import { boiling } from '@waterfallsim/studio/scene/thermal'
import { emit } from '@waterfallsim/studio/ui/events'
import { PressDrag } from '@waterfallsim/studio/ui/press-drag'
import { SceneGlass } from '@waterfallsim/studio/ui/scene-glass'
import styles from './styles/mud-glass.css'

/** What a drag asks for. */
export type VentPlace = Pick<Settings, 'ventSpread' | 'ventZ'>

/** A mud basin of its own, boiling the way the settings say. Any of its vents
 * can be dragged: `place-vents` then reports the spread and the center that put
 * it under the hand. The sliders beside it do the same for the keyboard. */
export class MudGlass extends SceneGlass {
  static override styles = [super.styles, styles]
  static override properties: PropertyDeclarations = {
    ...super.properties, settings: { attribute: false }, live: { attribute: false }, held: { state: true },
  }
  /** The scene's own values, which a drag starts from. */
  declare settings: Settings
  /** What they are right now, with automation. */
  declare live?: Settings | undefined
  /** The vent in the hand or under the pointer, or -1. */
  declare private held: number
  private readonly pull = new PressDrag()
  private stopKeys?: () => void

  constructor() {
    super()
    this.settings = defaults
    this.held = -1
    this.label = 'An example of the mud basin, live'
  }
  protected override look(): MudShot {
    const shot: MudShot = {
      mud: 'example',
      settings: () => this.now,
      size: () => this.size,
      held: () => this.held,
      failed: () => { this.failed = true },
      open: (canvas) => new MudMonitor(canvas, shot),
    }
    return shot
  }
  private get now() { return this.live ?? this.settings }
  private get shape() { return this.size.across / (this.size.down || 1) }
  override disconnectedCallback() {
    this.drop()
    super.disconnectedCallback()
  }
  /** Lets go of a vent and puts nothing back. For a scene that is no longer the same. */
  drop() {
    this.pull.drop()
    this.held = -1
  }
  protected override updated(changed: Map<PropertyKey, unknown>) {
    super.updated(changed)
    if (changed.has('held') || changed.has('settings') || changed.has('live')) this.again()
  }

  /** The vent under a point of the page, or -1. A finger gets more room than a mouse. */
  private at(point: { clientX: number, clientY: number }, room: number) {
    const box = this.getBoundingClientRect(), { shape, now } = this
    if (!box.width || !box.height) return -1
    const across = 2 * (point.clientX - box.left) / box.width - 1, up = 1 - 2 * (point.clientY - box.top) / box.height
    return ventNear(mudView(shape), shape, now, .8 * boiling(now).radius, across, up, 2 * room / box.width)
  }
  private readonly hover = (event: PointerEvent) => {
    this.pull.move(event)
    if (!this.pull.dragging && event.pointerType !== 'touch') this.held = this.at(event, 12)
  }
  private readonly leave = () => { if (!this.pull.dragging) this.held = -1 }
  /** Only a finger on a vent keeps the page from scrolling. */
  private readonly touch = {
    handleEvent: (event: TouchEvent) => {
      const finger = event.touches.length === 1 && event.touches[0]
      if (finger && this.at(finger, 24) >= 0) event.preventDefault()
    },
    passive: false,
  }
  private readonly grab = (event: PointerEvent) => {
    const vent = this.at(event, event.pointerType === 'touch' ? 24 : 12)
    if (vent < 0) return
    const { ventCount, ventSpread, ventZ } = this.settings, start = { ventCount, ventSpread, ventZ }
    const view = mudView(this.shape), [across, up] = mudPoint(view, ...ventAt(vent, start))
    const place = (patch: VentPlace) => { emit(this, 'place-vents', patch) }
    this.held = vent
    this.pull.start(event, {
      begin: () => { this.stopKeys = inputDispatcher.register('drag', this.pull.escape) },
      move: (right, down) => {
        const point = mudAt(view, across + 2 * right / this.clientWidth, up - 2 * down / this.clientHeight)
        place(pullVent(vent, start, ...point))
      },
      undo: () => place({ ventSpread, ventZ }),
      end: () => this.stopKeys?.(),
    })
  }
  private readonly up = (event: PointerEvent) => {
    this.pull.end(event)
    this.held = event.pointerType === 'touch' ? -1 : this.at(event, 12)
  }
  private readonly lose = (event: PointerEvent) => {
    this.pull.cancel(event)
    this.held = -1
  }
  protected override render() {
    return html`${super.render()}
      <div class="hand" ?data-vent=${this.held >= 0} aria-hidden="true" @touchstart=${this.touch} @pointerdown=${this.grab}
        @pointermove=${this.hover} @pointerup=${this.up} @pointercancel=${this.lose} @pointerleave=${this.leave}></div>`
  }
}
customElements.define('mud-glass', MudGlass)
