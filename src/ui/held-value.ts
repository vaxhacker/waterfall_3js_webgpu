import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import type { LitElement, ReactiveController, ReactiveControllerHost } from 'lit'
import type { SettingHold } from '@waterfallsim/studio/scene/drivers'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import { retireWhenHidden, type SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
import { emit } from '@waterfallsim/studio/ui/events'

// A pad can own several settings on the same element. Only the last
// release clears its outline.
const lights = new WeakMap<Element, number>()
function light(target: Element, signal: AbortSignal) {
  lights.set(target, (lights.get(target) ?? 0) + 1)
  target.toggleAttribute('data-manual-hold', true)
  signal.addEventListener('abort', () => {
    const left = lights.get(target)! - 1
    if (left) lights.set(target, left)
    else {
      lights.delete(target)
      target.removeAttribute('data-manual-hold')
    }
  }, { once: true })
}

const stepKey = /^(Arrow(Left|Right|Up|Down)|Page(Up|Down)|Home|End)$/

/** The value of a control while a pointer or a key holds it, so automation
 * does not move it from under the hand. A hold that missed its end would
 * leave the control at an old value, so every way it can end is watched. */
export class HeldValue implements ReactiveController {
  value: number | undefined
  /** Whether the hand moved the control since it took it. */
  moved = false
  private watching: AbortController | undefined
  private pointer: number | undefined
  private carried: object | undefined
  carry(visit: object) {
    if (this.pointer !== undefined) this.carried = visit
  }
  pointerFor(visit: object) {
    return this.carried === visit ? this.pointer : undefined
  }
  private readonly keys = new Set<string>()
  /** Observers can release their indicators even when a cached editor
   * disconnects before the end event could bubble out of its root. */
  get signal() { return this.watching?.signal }
  owns(pointerId: number) { return this.pointer === pointerId }

  /** `changed` is told when a hold starts and when it ends, for a control whose setting is to stand still in the scene too. */
  constructor(private readonly host: ReactiveControllerHost, private readonly changed: () => void = () => {}) {
    host.addController(this)
  }

  /** An exact value stays in hand through typing, including key releases.
   * Its editor decides whether a blur accepts the draft before ending it. */
  draft(input: HTMLInputElement, value: number) {
    return this.start(value, input)
  }

  press(event: PointerEvent, value: number, release?: (up: PointerEvent) => void) {
    if (event.type === 'pointerup' || event.type === 'pointercancel') return false
    // On a Mac, Control and a click open a menu that swallows the release.
    if ((event.button && event.type !== 'pointermove') || event.ctrlKey) return false
    // Another touch can hold another range, never steal this one.
    if (this.pointer !== undefined) {
      if (event.pointerId !== this.pointer) event.preventDefault()
      return false
    }
    const signal = this.start(value, event.currentTarget)
    if (signal.aborted) return false
    this.pointer = event.pointerId
    // Another finger may let go of something else.
    const over = (up: PointerEvent) => {
      if (up.pointerId !== event.pointerId) return
      try {
        // A relative control needs the release coordinate before its
        // hold ends. Cancel and capture loss carry no such edit.
        if (up.type === 'pointerup') release?.(up)
      } finally {
        if (this.signal === signal) this.end()
      }
    }
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      addEventListener(name, over, { capture: true, signal })
    return true
  }

  /** A key steps the control, again and again while it is down. */
  key(event: KeyboardEvent, value: number) {
    const { key } = event
    if (!stepKey.test(key)) return false
    // A repeated key can outlive its visit, even after another key on
    // this control has already started a new edit.
    if (this.pointer !== undefined || (event.repeat && !this.keys.has(key))) {
      event.preventDefault()
      return false
    }
    if (this.keys.size) {
      this.keys.add(key)
      return true
    }
    const signal = this.start(value, event.currentTarget)
    if (signal.aborted) return false
    this.keys.add(key)
    event.currentTarget?.addEventListener('blur', this.end, { signal })
    inputDispatcher.register('release', up => {
      if (this.keys.delete(up.key) && !this.keys.size) this.end()
    }, signal)
    return true
  }

  private start(value: number, target: EventTarget | null) {
    this.end()
    this.value = value
    this.moved = false
    this.watching = new AbortController()
    const { signal } = this.watching
    if (target && typeof Element !== 'undefined' && target instanceof Element) light(target, signal)
    retireWhenHidden(target ?? (this.host instanceof EventTarget ? this.host : null), signal, this.end)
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
    const watching = this.watching
    this.watching = undefined
    this.pointer = undefined
    this.carried = undefined
    this.keys.clear()
    if (this.value === undefined) return
    this.value = undefined
    watching?.abort()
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
  owns(key: Parameter, pointerId: number) {
    return !!this.hands.get(key)?.owns(pointerId)
  }
  value(key: Parameter, now: number) {
    return this.hands.get(key)?.value ?? now
  }
  press(event: PointerEvent, key: Parameter, now: number) {
    const hold = this.hand(key)
    if (!hold.press(event, now)) return false
    const signal = hold.signal
    this.gestures?.watch(event, () => { if (hold.signal === signal) hold.end() })
    return true
  }
  /** Give it the key presses of the slider. */
  key(event: KeyboardEvent, key: Parameter, now: number) {
    const hand = this.hand(key)
    if (!hand.key(event, now)) return false
    if (hand.signal) this.gestures?.watchKey(hand.signal, hand.end)
    return true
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
