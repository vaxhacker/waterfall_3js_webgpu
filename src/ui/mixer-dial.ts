import type { LitElement } from 'lit'
import type { SettingHold } from '../sim/drivers'
import type { Parameter } from '../sim/settings'
import { emit } from './events'
import { HeldValue } from './held-value'
import { RotaryDrag } from './rotary'
import type { SceneGesture } from './scene-gesture'

/** One drag and hold per control, even on a strip with four tone knobs.
 * A listener volume has no scene parameter to hold. */
export class MixerDial {
  private readonly drag = new RotaryDrag()
  private readonly hand: HeldValue

  constructor(host: LitElement, private readonly gestures: SceneGesture, field: () => Parameter | undefined) {
    this.hand = new HeldValue(host, () => {
      const key = field()
      if (key) emit<SettingHold>(host, 'hold-setting', { key, hold: this.hand })
    })
  }

  get value() { return this.hand.value }
  move(value: number) { this.hand.move(value) }
  private pointer: number | undefined
  readonly end = (event?: Event) => {
    if (event?.type === 'lostpointercapture' && (event as PointerEvent).pointerId !== this.pointer) return
    this.pointer = undefined
    this.hand.end()
    this.drag.end()
  }
  press(event: PointerEvent, value: number, rotary?: number) {
    if (event.button || event.ctrlKey) return
    if (this.hand.value !== undefined && this.pointer !== undefined) return event.preventDefault()
    if (event.isPrimary === false && rotary !== undefined) return event.preventDefault()
    this.pointer = event.pointerId
    this.hand.press(event, value)
    if (!event.currentTarget) return
    this.gestures.watch(event, this.end)
    if (rotary !== undefined) this.drag.start(event, rotary)
  }
  turn(event: PointerEvent) { this.drag.move(event) }
  key(event: KeyboardEvent, value: number) {
    if (event.repeat && this.value === undefined) return event.preventDefault()
    if (this.hand.value === undefined) this.pointer = undefined
    this.hand.key(event, value)
    if (this.hand.signal) this.gestures.watchKey(this.hand.signal, this.end)
  }
}
