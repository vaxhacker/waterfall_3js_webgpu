import type { LitElement, ReactiveController, ReactiveControllerHost } from 'lit'
import type { SettingHold } from '../sim/drivers'
import type { Parameter } from '../sim/settings'
import type { SceneGesture } from './scene-gesture'
import { emit } from './events'

/** The value of a control while a pointer or a key holds it, so automation
 * does not move it from under the hand. A hold that missed its end would
 * leave the control at an old value, so every way it can end is watched. */
export class HeldValue implements ReactiveController {
  value: number | undefined
  /** Whether the hand moved the control since it took it. */
  moved = false
  private watching: AbortController | undefined
  /** Observers can release their indicators even when a cached editor
   * disconnects before the end event could bubble out of its root. */
  get signal() { return this.watching?.signal }


  /** `changed` is told when a hold starts and when it ends, for a control whose setting is to stand still in the scene too. */
  constructor(private readonly host: ReactiveControllerHost, private readonly changed: () => void = () => {}) {
    host.addController(this)
  }

  press(event: PointerEvent, value: number) {
    // On a Mac, Control and a click open a menu that swallows the release.
    if ((event.button && event.type !== 'pointermove') || event.ctrlKey) return
    const signal = this.start(value, event.currentTarget)
    // Another finger may let go of something else.
    const over = ({ pointerId }: PointerEvent) => {
      if (pointerId === event.pointerId) this.end()
    }
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      addEventListener(name, over, { capture: true, signal })
  }

  /** A key steps the control, again and again while it is down. */
  key(event: KeyboardEvent, value: number) {
    const { key } = event
    if (this.value !== undefined || !/^(Arrow|Page|Home$|End$)/.test(key)) return
    const signal = this.start(value, event.currentTarget)
    addEventListener('keyup', up => {
      if (up.key === key) this.end()
    }, { capture: true, signal })
  }

  private start(value: number, target: EventTarget | null) {
    this.end()
    this.value = value
    this.moved = false
    this.watching = new AbortController()
    const { signal } = this.watching
    if (target && 'toggleAttribute' in target && target instanceof HTMLElement) {
      target.toggleAttribute('data-manual-hold', true)
      signal.addEventListener('abort', () => target.removeAttribute('data-manual-hold'), { once: true })
      target.addEventListener('blur', this.end, { signal })
    }
    // Nothing more is heard once another window has the focus.
    addEventListener('blur', this.end, { signal })
    this.changed()
    this.host.requestUpdate()
    return signal
  }

  /** The hand moved the control. */
  move(value: number) {
    if (this.value === undefined) return
    this.value = value
    this.moved = true
  }

  readonly end = () => {
    this.watching?.abort()
    this.watching = undefined
    if (this.value === undefined) return
    this.value = undefined
    this.changed()
    this.host.requestUpdate()
  }

  hostDisconnected() {
    this.end()
  }
}

/** For a window that draws the sliders of several settings itself. Each stays
 * under the hand like a shared one, and two fingers can hold two. */
export class HeldSettings {
  private readonly hands = new Map<Parameter, HeldValue>()

  constructor(private readonly host: LitElement, private readonly gestures?: SceneGesture) {}

  /** What the slider shows: the value in the hand, or else the one in play. */
  holding(key: Parameter) {
    return this.hands.get(key)?.value !== undefined
  }
  value(key: Parameter, now: number) {
    return this.hands.get(key)?.value ?? now
  }
  press(event: PointerEvent, key: Parameter, now: number) {
    const hold = this.hand(key)
    hold.press(event, now)
    if (hold.signal && !event.ctrlKey) this.gestures?.watch(event, hold.end)
  }
  /** Give it the key presses of the slider. */
  key(event: KeyboardEvent, key: Parameter, now: number) {
    const hand = this.hand(key)
    if (event.repeat && hand.value === undefined && this.gestures) {
      event.preventDefault()
      return
    }
    hand.key(event, now)
    if (hand.signal) this.gestures?.watchKey(hand.signal, hand.end)
  }
  /** The hand moved the slider. */
  move(key: Parameter, value: number) {
    this.hands.get(key)?.move(value)
  }
  end(key: Parameter) {
    this.hands.get(key)?.end()
  }
  private hand(key: Parameter) {
    const known = this.hands.get(key)
    if (known) return known
    const hold: HeldValue = new HeldValue(this.host, () => emit<SettingHold>(this.host, 'hold-setting', { key, hold }))
    this.hands.set(key, hold)
    return hold
  }
}
