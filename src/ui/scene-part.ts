import { LitElement, type PropertyDeclarations, type ReactiveController } from 'lit'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import { ControlScene } from '@waterfallsim/studio/ui/control-scene'
import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'

type Panel = LitElement & { scene?: object | undefined }

/** A drawn handle can affect several parameters. Start a hold only on a
 * parameter the pointer actually moves, and retire keyboard holds on a cut. */
export class SceneHands implements ReactiveController {
  private readonly holds: HeldSettings
  private readonly touched = new Set<Parameter>()
  private owner: object | undefined

  constructor(private readonly panel: Panel) {
    this.holds = new HeldSettings(panel)
    panel.addController(this)
  }
  hostUpdate() {
    if (this.owner === this.panel.scene) return
    this.endAll()
    this.owner = this.panel.scene
  }
  endAll() {
    for (const key of this.touched) this.holds.end(key)
    this.touched.clear()
  }
  begin(event: PointerEvent | KeyboardEvent, key: Parameter, value: number) {
    // The last coordinate can arrive on pointerup, after the window
    // listener already released the hold. Never start a hold on that event.
    if (event.type === 'pointerup') return !this.holds.holding(key) || this.holds.owns(key, (event as PointerEvent).pointerId)
    const taken = event instanceof KeyboardEvent ? this.holds.key(event, key, value)
      : this.holds.owns(key, event.pointerId) || this.holds.press(event, key, value)
    if (taken) this.touched.add(key)
    return taken
  }
  holding(key: Parameter) { return this.holds.holding(key) }
  value(key: Parameter, now: number) { return this.holds.value(key, now) }
  move(key: Parameter, value: number) { this.holds.move(key, value) }
  end(key: Parameter) {
    this.touched.delete(key)
    this.holds.end(key)
  }
}

/** An interactive part of an editor. Preserve its DOM, focus and canvas while
 * retiring captured input when the parent supplies a new loaded visit. */
export abstract class ScenePart extends LitElement {
  static override properties: PropertyDeclarations = { scene: { attribute: false } }
  declare scene?: object | undefined
  protected readonly gestures = new SceneGesture(this)
  protected readonly hands = new SceneHands(this)

  constructor() {
    super()
    ControlScene.connect(this)
  }
}
