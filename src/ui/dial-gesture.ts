import type { LitElement } from 'lit'
import type { SettingHold } from '@waterfallsim/studio/scene/drivers'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import { controlAvailable } from '@waterfallsim/studio/ui/concealed'
import { emit } from '@waterfallsim/studio/ui/events'
import { HeldValue } from '@waterfallsim/studio/ui/held-value'
import type { RangeKind } from '@waterfallsim/studio/ui/knob-response'
import { RotaryDrag, rotaryDraft } from '@waterfallsim/studio/ui/rotary'
import type { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'

/** Bind one native range or rotary input. Keep the parameter that was
 * taken even if Lit has already set the next one when the hand releases.
 * A listener volume needs its field for draft pickup even though it
 * does not participate in scene holds. */
export class DialGesture {
  private drag?: RotaryDrag
  private readonly hand: HeldValue

  constructor(
    private readonly host: LitElement & { scene?: object | undefined },
    private readonly gestures: SceneGesture,
    private readonly field: () => Parameter | undefined,
    holdScene?: () => boolean,
  ) {
    let key: Parameter | undefined
    this.hand = new HeldValue(host, () => {
      if (this.hand.value !== undefined) key = holdScene?.() === false ? undefined : field()
      if (key) emit<SettingHold>(host, 'hold-setting', { key, hold: this.hand })
    })
  }

  get value() { return this.hand.value }
  follows(visit: object) {
    const pointer = this.hand.pointerFor(visit)
    return pointer !== undefined && this.gestures.follow(pointer, visit)
  }
  move(value: number) { this.hand.move(value) }
  readonly end = (event?: Event) => {
    if (event?.type === 'lostpointercapture' && !this.hand.owns((event as PointerEvent).pointerId)) return
    this.hand.end()
    this.drag?.end()
  }
  reset() {
    this.end()
    delete this.drag // Discard accumulated wheel travel on a cut.
  }
  press(event: PointerEvent, value: number, rotary?: number | ((value: number) => number), kind: RangeKind = 'dial') {
    const target = event.currentTarget as HTMLInputElement | null
    if (!target) return
    const scene = this.host.scene, key = this.field()
    const handoff = rotary === undefined ? undefined : rotaryDraft(this.host, key)
    if (rotary !== undefined && (event.ctrlKey || (handoff && !event.isPrimary) || !controlAvailable(target))) {
      event.preventDefault()
      return
    }
    const release = rotary === undefined ? undefined : (up: PointerEvent) => {
      // A cut or reassignment can already be pending Lit's next update.
      const visit = this.host.scene
      if (key === this.field() && (scene === visit || (visit && this.hand.pointerFor(visit) === up.pointerId))) this.drag?.move(up)
    }
    if (!this.hand.press(event, value, release)) return
    const signal = this.hand.signal
    this.gestures.watch(event, () => { if (this.hand.signal === signal) this.end() })
    if (rotary === undefined) return
    this.drag ??= new RotaryDrag()
    signal?.addEventListener('abort', () => this.drag?.end(event), { once: true })
    // The hold uses setting units. A log range has its own coordinates.
    const take = handoff && (() => {
      if (signal?.aborted || scene !== this.host.scene || key !== this.field()) return
      const applied = handoff()
      if (applied === undefined || signal?.aborted) return
      this.hand.move(applied)
      return typeof rotary === 'function' ? rotary(applied) : applied
    })
    this.drag.start(event, typeof rotary === 'function' ? rotary(value) : rotary, take, kind)
  }
  turn(event: PointerEvent) { this.drag?.move(event) }
  wheel(event: WheelEvent) {
    this.drag ??= new RotaryDrag()
    this.drag.wheel(event)
  }
  key(event: KeyboardEvent, value: number) {
    if (!this.hand.key(event, value)) return false
    if (this.hand.signal) this.gestures.watchKey(this.hand.signal, this.end)
    return true
  }
}
