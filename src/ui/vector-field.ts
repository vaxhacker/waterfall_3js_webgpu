/**
 * A square with a stick in it and something in each of its four corners. Drag
 * the stick to blend them. Knows nothing about sound: it takes names, pictures
 * and places, and reports where the stick was put.
 */
import { html, LitElement, nothing, svg } from 'lit'
import { wf33Blend } from '../sim/wf33-path'
import { emit } from './events'
import { PressDrag, snap } from './press-drag'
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
const share = (value: number) => snap(value, -1, 1, 0.01)

/** It takes the pointer only. Give each direction its own slider beside it, for
 * the keyboard and for screen readers.
 *
 * @fires place the stick's own place, as FieldPlace
 * @cssprop --a, --b, --c, --d colors of the corners, in reading order */
export class VectorField extends LitElement {
  static override styles = styles
  static override properties = {
    corners: { attribute: false }, own: { attribute: false }, now: { attribute: false },
    way: { attribute: false }, on: { type: Boolean, reflect: true }, hint: {},
  }
  /** In reading order. */
  declare corners: readonly FieldCorner[]
  /** Where the stick was put, and where its path has it now. */
  declare own: FieldPlace
  declare now: FieldPlace
  /** The path around its own place. Empty when it stays there. */
  declare way: readonly FieldPlace[]
  /** Something sounds. */
  declare on: boolean
  declare hint: string
  private readonly pull = new PressDrag()

  constructor() {
    super()
    this.corners = []
    this.way = []
    this.own = this.now = [0, 0]
    this.on = false
    this.hint = ''
  }

  private put(right: number, up: number) {
    const place = [share(right), share(up)] as const
    if (place[0] !== this.own[0] || place[1] !== this.own[1]) emit<FieldPlace>(this, 'place', place)
  }
  private readonly grab = (event: PointerEvent) => {
    // The grip takes its own pointer capture so the browser delivers
    // double-clicks to it. Ignore its bubbling press at the well.
    if (this.pull.active) return
    const before = this.own
    const target = event.currentTarget as HTMLElement
    const box = target.closest('.well')?.getBoundingClientRect()
    if (!box) return
    // The grip travels inside the socket. Dragging it directly follows the
    // hand. The full pad still accepts fine drags and taps at the corners.
    const grip = target.classList.contains('cap')
    const travel = grip ? .25 : .5
    this.pull.start(event, {
      press: () => !grip && this.put(((event.clientX - box.x) / box.width) * 2 - 1, 1 - ((event.clientY - box.y) / box.height) * 2),
      move: (across, down) => this.put(before[0] + across / (travel * box.width), before[1] - down / (travel * box.height)),
      undo: () => emit<FieldPlace>(this, 'place', before),
    })
  }

  protected override render() {
    const { now, own, way, pull } = this
    wf33Blend(now[0], now[1], gains)
    const lights = corners.map((id, i) => `--${id}-on:${(gains[i]! ** 2).toFixed(3)}`).join(';')
    const across = ([right]: FieldPlace) => (50 + 25 * right).toFixed(2)
    const down = ([, up]: FieldPlace) => (41 - 25 * up).toFixed(2)
    const track = way.map((place, i) => `${i ? 'L' : 'M'}${across(place)} ${down(place)}`).join('')
    const x = 25 * now[0], y = -15 - 25 * now[1]
    const shaft = `height:${Math.hypot(x, y)}%;transform:rotate(${Math.atan2(x, -y)}rad)`
    return html`<div class="well" style=${lights} aria-hidden="true" data-tip=${this.hint || nothing}
        @pointerdown=${this.grab} @pointermove=${pull.move} @pointerup=${pull.end} @pointercancel=${pull.cancel}>
      ${corners.map((id) => html`<i class="light ${id}"></i>`)}
      ${this.corners.map(({ name, wave }, i) => html`<figure class=${corners[i] ?? ''}>
        <svg viewBox="0 0 100 40" preserveAspectRatio="none">${svg`<path d=${wave}/>`}</svg>
        <figcaption>${name}</figcaption></figure>`)}
      <i class="socket"></i>
      ${track ? html`<svg class="way" viewBox="0 0 100 100">${svg`<path d=${`${track}Z`}/>`}</svg>
        <i class="own" style=${`left:${across(own)}%;top:${down(own)}%`}></i>` : nothing}
      <i class="shaft" style=${shaft}></i>
      <div class="stick" style=${`left:${across(now)}%;top:${down(now)}%`}>
        <i class="shade"></i><i class="cap" @pointerdown=${this.grab}
          @dblclick=${(event: MouseEvent) => {
            event.stopPropagation()
            this.put(0, 0)
          }}></i></div>
    </div>`
  }
}
customElements.define('vector-field', VectorField)
