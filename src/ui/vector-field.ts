/**
 * A square with a stick in it and something in each of its four corners. Drag
 * the stick to blend them. Give it two signed percentage dials, names and
 * pictures for the corners and a path for the stick.
 */
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing, svg } from 'lit'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { wf33Blend } from '@waterfallsim/studio/scene/wf33-path'
import { PadControl } from '@waterfallsim/studio/ui/pad-control'
import { travel } from '@waterfallsim/studio/ui/setting-step'
import focus from './styles/focus.css'
import styles from './styles/vector-field.css'

/** Right and up, each from -1 to 1. */
export type FieldPlace = readonly [right: number, up: number]
export interface FieldCorner {
  name: string
  /** One cycle of its wave as an SVG path in a box of 100 by 40. */
  wave: string
}

const corners = ['a', 'b', 'c', 'd'] as const
const gains = new Float64Array(4)

/** A tap places the stick. A drag moves it from its own position.
 * @fires tune the changed axes, in the scene's units
 * @cssprop --a, --b, --c, --d colors of the corners, in reading order */
export class VectorField extends PadControl {
  static override styles = [focus, styles]
  static override properties = {
    corners: { attribute: false }, base: { attribute: false }, axes: { attribute: false }, now: { attribute: false },
    way: { attribute: false }, on: { type: Boolean, reflect: true }, hint: {},
  }
  /** In reading order. */
  declare corners: readonly FieldCorner[]
  /** Where the stick was put, and where its path has it now. */
  declare base: Settings
  declare axes: readonly [Parameter, Parameter]
  declare now: FieldPlace
  /** The path around its own place. Empty when it stays there. */
  declare way: readonly FieldPlace[]
  /** Something sounds. */
  declare on: boolean
  declare hint: string

  constructor() {
    super()
    this.corners = []
    this.way = []
    this.now = [0, 0]
    this.on = false
    this.hint = ''
  }

  private trace?: { way: readonly FieldPlace[]; path: string }
  protected get padSettings() { return this.base }
  protected override get padMode() { return this.axes }
  protected override get fineStep() { return 10 }
  protected nudge(dx: number, dy: number) {
    const [x, y] = this.axes
    return dx ? { [x]: travel(x, this.base[x], dx) } : { [y]: travel(y, this.base[y], dy) }
  }
  protected project(event: PointerEvent) {
    const [x, y] = this.axes
    const before = this.base
    // Capture on the grip itself so a double-click reaches it. Its
    // throw is half the width available for fine drags on the well.
    const target = event.currentTarget as HTMLElement
    const grip = target.classList.contains('cap')
    const well = target.closest<HTMLElement>('.well')
    if (grip) well?.focus({ preventScroll: true })
    const box = well?.getBoundingClientRect()
    if (!box?.width || !box.height) return () => undefined
    const scale = grip ? 400 : 200
    return {
      press: () => {
        if (grip) return
        // A tap resolves on release. Another editor may already have
        // taken one axis in the meantime.
        const right = travel(x, 0, 200 * (event.clientX - box.left) / box.width - 100)
        const up = travel(y, 0, 100 - 200 * (event.clientY - box.top) / box.height)
        const patch: Partial<Record<Parameter, number>> = {}
        if (right !== before[x] && this.base[x] === before[x]) patch[x] = right
        if (up !== before[y] && this.base[y] === before[y]) patch[y] = up
        if (Object.keys(patch).length) this.tune(patch)
      },
      move: (across: number, down: number) => ({
        [x]: travel(x, before[x], scale * across / box.width),
        [y]: travel(y, before[y], -scale * down / box.height),
      }),
    }
  }

  protected override render() {
    const { now, base, axes, way } = this
    if (!base || !axes) return nothing
    const own: FieldPlace = [base[axes[0]] / 100, base[axes[1]] / 100]
    wf33Blend(now[0], now[1], gains)
    const lights = corners.map((id, i) => `--${id}-on:${(gains[i]! ** 2).toFixed(3)}`).join(';')
    const across = ([right]: FieldPlace) => 50 + 25 * right
    const down = ([, up]: FieldPlace) => 41 - 25 * up
    if (this.trace?.way !== way) {
      const path = way.map((place, i) => `${i ? 'L' : 'M'}${across(place).toFixed(2)} ${down(place).toFixed(2)}`).join('')
      this.trace = { way, path }
    }
    const track = this.trace.path
    // The fixed bearing, bezel and shaft share one center. The hand and
    // its travel stay above that center when the joystick is at rest.
    const pivot = 53
    const x = across(now) - 50, y = down(now) - pivot
    // Project a circular grip perpendicular to the rod. Its minor axis
    // shortens with the tilt and its rim extends back toward the pivot.
    const reach = Math.hypot(x, y), bearing = Math.atan2(x, -y)
    const tilt = Math.min(1, reach / 55)
    const shaft = `height:${reach}%;transform:rotate(${bearing}rad)`
    const grip = `--bearing:${bearing}rad;--face:${Math.sqrt(1 - tilt ** 2)};--rim:${tilt * 5}cqi`
    return html`<div class="well" style=${`${lights};--pivot:${pivot}%`} role="group" tabindex="0" aria-label="Vector control" data-tip=${this.hint || nothing}
        aria-description=${`Left–right ${base[axes[0]]}, down–up ${base[axes[1]]}. Use arrow keys to move the stick. Shift moves ten steps.`}
        @pointerdown=${this.start} @pointermove=${this.move} @pointerup=${this.stop} @pointercancel=${this.stop} @keydown=${inputDispatcher.focused(this.key)}>
      ${corners.map((id) => html`<i class="light ${id}"></i>`)}
      ${this.corners.map(({ name, wave }, i) => html`<figure class=${corners[i] ?? ''}>
        <svg viewBox="0 0 100 40" preserveAspectRatio="none">${svg`<path d=${wave}/>`}</svg>
        <figcaption>${name}</figcaption></figure>`)}
      <i class="socket"></i>
      ${track ? html`<svg class="way" viewBox="0 0 100 100">${svg`<path d=${`${track}Z`}/>`}</svg>
        <i class="own" style=${`left:${across(own)}%;top:${down(own)}%`}></i>` : nothing}
      <i class="shaft" style=${shaft}></i>
      <div class="stick" style=${`left:${across(now)}%;top:${down(now)}%;${grip}`}>
        <i class="cap" @pointerdown=${this.start}
          @dblclick=${(event: MouseEvent) => {
            event.stopPropagation()
            const [horizontal, vertical] = this.axes
            if (this.base[horizontal] || this.base[vertical])
              this.tune({ [horizontal]: 0, [vertical]: 0 })
          }}><i class="grip"></i></i></div>
    </div>`
  }
}
customElements.define('vector-field', VectorField)
