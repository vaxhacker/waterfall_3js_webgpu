import { LitElement, type PropertyDeclarations, type ReactiveController } from 'lit'
import type { Parameter } from '../sim/settings'
import { HeldSettings } from './held-value'
import { SceneGesture } from './scene-gesture'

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
    for (const key of this.touched) this.holds.end(key)
    this.touched.clear()
    this.owner = this.panel.scene
  }
  begin(event: PointerEvent | KeyboardEvent, key: Parameter, value: number) {
    if (event instanceof KeyboardEvent && event.repeat && !this.holds.holding(key)) {
      // The focus can survive the cut along with its OS key repeat.
      event.preventDefault()
      return false
    }
    this.touched.add(key)
    if (event instanceof KeyboardEvent) this.holds.key(event, key, value)
    else if (!this.holds.holding(key)) this.holds.press(event, key, value)
    return true
  }
  move(key: Parameter, value: number) { this.holds.move(key, value) }
  end(key: Parameter) { this.holds.end(key) }
}

/** An interactive part of an editor. Preserve its DOM, focus and canvas while
 * retiring captured input when the parent supplies a new loaded visit. */
export abstract class ScenePart extends LitElement {
  static override properties: PropertyDeclarations = { scene: { attribute: false } }
  declare scene?: object | undefined
  protected readonly gestures = new SceneGesture(this)
  protected readonly hands = new SceneHands(this)
}
