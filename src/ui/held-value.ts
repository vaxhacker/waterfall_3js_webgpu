import type { ReactiveController, ReactiveControllerHost } from 'lit'

/** The value of a control while a pointer or a key holds it, so automation
 * does not move it from under the hand. A hold that missed its end would
 * leave the control at an old value, so every way it can end is watched. */
export class HeldValue implements ReactiveController {
  value: number | undefined
  /** Whether the hand moved the control since it took it. */
  moved = false
  private watching: AbortController | undefined

  /** `changed` is told when a hold starts and when it ends, for a control whose setting is to stand still in the scene too. */
  constructor(private readonly host: ReactiveControllerHost, private readonly changed: () => void = () => {}) {
    host.addController(this)
  }

  press(event: PointerEvent, value: number) {
    // On a Mac, Control and a click open a menu that swallows the release.
    if (event.button || event.ctrlKey) return
    const signal = this.start(value)
    // Another finger may let go of something else.
    const over = ({ pointerId }: PointerEvent) => {
      if (pointerId === event.pointerId) this.end()
    }
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      addEventListener(name, over, { capture: true, signal })
  }

  /** A key steps the control, again and again while it is down. */
  key({ key }: KeyboardEvent, value: number) {
    if (this.value !== undefined || !/^(Arrow|Page|Home$|End$)/.test(key)) return
    addEventListener('keyup', this.end, { capture: true, signal: this.start(value) })
  }

  private start(value: number) {
    this.end()
    this.value = value
    this.moved = false
    this.watching = new AbortController()
    const { signal } = this.watching
    // Nothing more is heard once another window has the focus.
    addEventListener('blur', this.end, { signal })
    this.changed()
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
    if (this.value === undefined) return
    this.value = undefined
    this.changed()
    this.host.requestUpdate()
  }

  hostDisconnected() {
    this.end()
  }
}
