import { css, type LitElement, type PropertyDeclarations } from 'lit'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'

export const colorHold = [css`
  [data-manual-hold] {
    outline: 2px solid var(--hold-color, #f5b64b);
    outline-offset: 2px;
  }
`]

/** The charts show a live grade. Relative input and Undo work in the saved grade. */
export abstract class ColorPanel extends SettingsPanel {
  static override properties: PropertyDeclarations = { base: { attribute: false } }
  static override styles = [...super.styles, colorHold]
  declare base?: Settings
  get scene() { return this.editVisit }
  protected override get writtenDials() { return this.base ?? super.writtenDials }
}

/** Keep the coordinates of a drawn control together for one gesture, but
 * claim each setting only when that axis moves. A late release has no vote. */
export class ColorDrag<T> {
  private readonly gestures: SceneGesture
  private readonly hands: HeldSettings
  private grab?: { pointer: number; handle: T; axes: Map<Parameter, GestureAxis> }

  constructor(host: LitElement & { readonly scene?: object | undefined }) {
    this.gestures = new SceneGesture(host)
    this.hands = new HeldSettings(host, this.gestures)
  }
  get handle() { return this.grab?.handle }
  start(event: PointerEvent, handle: T) {
    if (this.grab || event.button || event.ctrlKey) {
      event.preventDefault()
      return false
    }
    const pointer = event.pointerId
    this.grab = { pointer, handle, axes: new Map() }
    this.gestures.capture(event, () => {
      if (this.grab?.handle === handle) delete this.grab
    })
    return true
  }
  current(event: PointerEvent) {
    return this.grab?.pointer === event.pointerId ? this.grab.handle : undefined
  }
  readonly end = (event: PointerEvent) => {
    if (this.grab?.pointer === event.pointerId) delete this.grab
  }
  retire() { this.gestures.retire() }

  change(event: PointerEvent | KeyboardEvent, key: Parameter, current: number, next: number, start = current) {
    if (event instanceof KeyboardEvent) {
      if (!this.hands.key(event, key, current)) return false
    } else {
      const grab = this.grab
      if (!grab || event.pointerId !== grab.pointer) return false
      let axis = grab.axes.get(key)
      if (!axis) {
        axis = new GestureAxis(start)
        grab.axes.set(key, axis)
      }
      if (axis.move(next, current) === current) return false
      if (event.type !== 'pointerup' && !this.hands.owns(key, event.pointerId) && !this.hands.press(event, key, current)) return false
    }
    if (next === current) return false
    this.hands.move(key, next)
    return true
  }
}
