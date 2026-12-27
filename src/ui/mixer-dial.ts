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
    let key: Parameter | undefined
    this.hand = new HeldValue(host, () => {
      if (this.hand.value !== undefined) key = field()
      if (key) emit<SettingHold>(host, 'hold-setting', { key, hold: this.hand })
    })
  }

  get value() { return this.hand.value }
  move(value: number) { this.hand.move(value) }
  readonly end = (event?: Event) => {
    if (event?.type === 'lostpointercapture' && !this.hand.owns((event as PointerEvent).pointerId)) return
    this.hand.end()
    this.drag.end()
  }
  press(event: PointerEvent, value: number, rotary?: number) {
    if (!this.hand.press(event, value) || !event.currentTarget) return
    const signal = this.hand.signal
    this.gestures.watch(event, () => { if (this.hand.signal === signal) this.end() })
    if (rotary === undefined) return
    this.drag.start(event, rotary)
    signal?.addEventListener('abort', () => this.drag.end(event), { once: true })
  }
  turn(event: PointerEvent) { this.drag.move(event) }
  key(event: KeyboardEvent, value: number) {
    if (!this.hand.key(event, value)) return false
    if (this.hand.signal) this.gestures.watchKey(this.hand.signal, this.end)
    return true
  }
}
