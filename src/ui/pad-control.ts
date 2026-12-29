import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { css, type CSSResultArray, type PropertyValues } from 'lit'
import { assignable } from '@waterfallsim/studio/scene/destinations'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { PressDrag } from '@waterfallsim/studio/ui/press-drag'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'

type Values = Partial<Record<Parameter, number>>
/** A handle that opens on a tap starts moving only after the slack.
 * PressDrag supplies the accumulated distance, including fine movement. */
interface Pull {
  press(): void
  move(across: number, down: number): Values | undefined
}
type Project = ((event: PointerEvent) => Values | undefined) | Pull
type Grip = {
  id: number
  target: HTMLElement
  lastX: number
  lastY: number
  from: Settings
  project: Project
  pull?: PressDrag
  axes: Map<Parameter, GestureAxis>
}

/** A pad supplies its own projection in scene units. One pointer can move
 * several settings, and each starts its own hold on its first change. */
export abstract class PadControl extends ScenePart {
  static override styles: CSSResultArray = [css`
    canvas[data-manual-hold] + span, .glass[data-manual-hold] + figcaption {
      box-shadow: inset 0 -3px var(--hold-color, #f5b64b);
    }
  `]
  protected abstract get padSettings(): Settings
  protected abstract project(event: PointerEvent): Project
  /** Right and up are positive. */
  protected abstract nudge(dx: number, dy: number, event: KeyboardEvent): Values
  protected get fineStep() { return .1 }
  protected get padMode(): unknown { return undefined }
  protected get dragging() { return this.activeDrag?.pull?.dragging ?? !!this.activeDrag }
  private activeDrag?: Grip
  private binding: unknown
  private readonly presses = new Set<string>()

  constructor() {
    super()
    this.addEventListener('keyup', inputDispatcher.focused(event => this.presses.delete(event.key)))
    this.addEventListener('focusout', () => this.presses.clear())
  }

  override disconnectedCallback() {
    this.presses.clear()
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('scene') || this.binding !== this.padMode) {
      this.binding = this.padMode
      this.presses.clear()
      this.gestures.retire()
      this.hands.endAll()
    }
  }
  protected tune(patch: Values) { emit(this, 'tune', patch) }
  private apply(event: PointerEvent | KeyboardEvent, values: Values, drag?: Grip) {
    const patch: Values = {}
    for (const key of Object.keys(values) as Parameter[]) {
      const next = values[key]
      if (next === undefined || !Number.isFinite(next)) continue
      const now = this.padSettings[key]
      // Keep the complete explicit camera shot together. Its six fields
      // participate in cancellation, without taking a modulation hold.
      const movable = assignable(key)
      if (!movable) patch[key] = next
      if (drag) {
        let axis = drag.axes.get(key)
        if (!axis) {
          if (next === drag.from[key]) continue
          axis = new GestureAxis(drag.from[key])
          drag.axes.set(key, axis)
        }
        if (axis.move(next, now) === now) continue
      }
      if (!movable || next === now || !this.hands.begin(event, key, now)) continue
      this.hands.move(key, next)
      patch[key] = next
    }
    if (Object.keys(patch).length) this.tune(patch)
  }
  protected start(event: PointerEvent) {
    if (event.button || event.ctrlKey || !event.isPrimary || this.activeDrag) return
    event.preventDefault()
    const target = event.currentTarget as HTMLElement
    target.focus({ preventScroll: true })
    const drag: Grip = {
      id: event.pointerId, target, lastX: event.clientX, lastY: event.clientY,
      from: this.padSettings, project: this.project(event), axes: new Map(),
    }
    this.activeDrag = drag
    const retire = () => {
      if (this.activeDrag === drag) this.stop()
    }
    const { project } = drag
    if (typeof project !== 'function') {
      drag.pull = new PressDrag()
      drag.pull.start(event, {
        press: project.press,
        move: (dx, dy, pointer) => {
          const values = project.move(dx, dy)
          if (values) this.apply(pointer, values, drag)
        },
      })
      this.gestures.watch(event, retire)
      return
    }
    this.gestures.capture(event, retire)
    this.move(event)
  }
  protected move(event: PointerEvent) {
    const drag = this.activeDrag
    if (!drag || drag.id !== event.pointerId) return
    drag.lastX = event.clientX
    drag.lastY = event.clientY
    if (typeof drag.project !== 'function') return drag.pull?.move(event)
    const values = drag.project(event)
    if (values) this.apply(event, values, drag)
  }
  protected stop(event?: PointerEvent | KeyboardEvent) {
    const drag = this.activeDrag
    if (!drag) return
    if (event && 'pointerId' in event) {
      if (event.pointerId !== drag.id) return
      if (event.type === 'pointerup' && (drag.lastX !== event.clientX || drag.lastY !== event.clientY)) this.move(event)
    }
    delete this.activeDrag
    if (event?.type === 'pointerup' && 'pointerId' in event) drag.pull?.end(event)
    else drag.pull?.drop()
    if (event?.type === 'pointercancel' || event?.type === 'keydown') {
      const patch: Values = {}
      for (const [key, axis] of drag.axes) {
        const current = this.padSettings[key]
        const before = axis.cancel(current)
        if (before !== current) patch[key] = before
      }
      if (Object.keys(patch).length) this.tune(patch)
    }
    for (const key of drag.axes.keys()) this.hands.end(key)
    if (drag.target.hasPointerCapture(drag.id)) drag.target.releasePointerCapture(drag.id)
    this.requestUpdate()
  }
  /** Controls with Home, End or page steps can supply a value in the
   * same units as a drag and use the same repeat and ownership rules. */
  protected key(event: KeyboardEvent, stepValues?: Values) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')
    const dy = Number(event.key === 'ArrowUp') - Number(event.key === 'ArrowDown')
    if (this.activeDrag && event.key === 'Escape') this.stop(event)
    else if (!this.activeDrag && (stepValues || dx || dy)) {
      if (!event.repeat) this.presses.add(event.key)
      if (this.presses.has(event.key)) {
        const step = event.shiftKey ? this.fineStep : 1
        this.apply(event, stepValues ?? this.nudge(dx * step, dy * step, event))
      }
    } else return
    event.stopPropagation()
    event.preventDefault()
  }
}
