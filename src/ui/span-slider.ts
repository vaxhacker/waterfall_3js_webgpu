import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { controlStyles } from '@waterfallsim/studio/ui/control-styles'
import spanSlider from './styles/span-slider.css'

type Handle = 'from' | 'to'
export interface Span {
  from: number
  to: number
}
interface Drag extends Span {
  pointer: number
  start: number
  mode: Handle | 'move' | 'draw'
  track: DOMRect
}

const ticks = 1000
const percent = (x: number) => (x / 10).toFixed(1)
const clip = (value: number, low = 0, high = ticks) => Math.min(high, Math.max(low, value))

/** A tenth-percent region with two independent edges. The handles face out
 * so even a one-tick region is editable with touch, mouse or keyboard. */
export class SpanSlider extends LitElement {
  static override styles = [...controlStyles, spanSlider]
  static override properties = {
    compact: { type: Boolean, reflect: true },
    label: {},
    from: { type: Number },
    to: { type: Number },
    position: { type: Number },
  }
  declare compact: boolean
  declare label: string
  declare from: number
  declare to: number
  declare position?: number
  private drag?: Drag

  private send(from: number, to: number) {
    if (from === this.from && to === this.to) return
    emit<Span>(this, 'span-change', { from, to })
  }
  private setEdge(edge: Handle, value: number) {
    if (edge === 'from') this.send(clip(value, 0, this.to - 1), this.to)
    else this.send(this.from, clip(value, this.from + 1))
  }
  private tick(x: number, track: DOMRect) {
    return Math.round(((x - track.left) * ticks) / Math.max(1, track.width))
  }
  private begin(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || this.drag) return
    const rail = e.currentTarget as HTMLElement
    const edge = (e.target as HTMLElement).dataset.edge as Handle | undefined
    const track = rail.getBoundingClientRect()
    const start = this.tick(e.clientX, track)
    const { from, to } = this
    const mode = e.shiftKey ? 'draw' : (edge ?? (start < from || start > to ? 'draw' : 'move'))
    e.preventDefault()
    rail.setPointerCapture(e.pointerId)
    this.drag = { pointer: e.pointerId, mode, start, from, to, track }
    if (edge) (e.target as HTMLElement).focus({ preventScroll: true })
  }
  private move(e: PointerEvent) {
    const drag = this.drag
    if (!drag || drag.pointer !== e.pointerId) return
    const { mode, start, from, to, track } = drag
    const end = this.tick(e.clientX, track)
    if (mode === 'draw') {
      if (clip(end) !== clip(start)) this.send(clip(Math.min(start, end)), clip(Math.max(start, end)))
    } else if (mode === 'move') {
      const delta = clip(end - start, -from, ticks - to)
      this.send(from + delta, to + delta)
    } else this.setEdge(mode, drag[mode] + end - start)
  }
  private release(e: PointerEvent) {
    if (this.drag?.pointer === e.pointerId) delete this.drag
  }
  private edge(which: Handle) {
    const left = which === 'from'
    const label = `${this.label} ${left ? 'start' : 'end'}`
    const value = this[which]
    const min = left ? 0 : this.from + 1
    const max = left ? this.to - 1 : ticks
    return html`<span data-edge=${which} tabindex="0" role="slider" aria-label=${label}
      aria-valuemin=${min / 10} aria-valuemax=${max / 10} aria-valuenow=${value / 10}
      aria-valuetext=${percent(value) + '%'}
      aria-description="Use arrows for 0.1%, Shift and arrows for 1%, or Page Up and Page Down for 5%."
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
        const step = e.shiftKey ? 10 : 1
        const keys: Record<string, number> = {
          ArrowRight: value + step,
          ArrowUp: value + step,
          ArrowLeft: value - step,
          ArrowDown: value - step,
          Home: min,
          End: max,
          PageUp: value + 50,
          PageDown: value - 50,
        }
        if (!Object.hasOwn(keys, e.key)) return
        e.stopPropagation()
        e.preventDefault()
        this.setEdge(which, keys[e.key]!)
      })}
    ></span>`
  }
  private field(edge: Handle) {
    const left = edge === 'from'
    const name = `${this.label} ${left ? 'start' : 'end'} in percent`
    return html`<label><input type="number" min=${left ? 0 : (this.from + 1) / 10}
      max=${left ? (this.to - 1) / 10 : 100} step="0.1" aria-label=${name}
      .value=${percent(this[edge])}
      @change=${(e: Event) => {
        const el = e.currentTarget as HTMLInputElement
        if (Number.isFinite(el.valueAsNumber)) this.setEdge(edge, Math.round(el.valueAsNumber * 10))
        el.value = percent(this[edge])
      }}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
        if (e.key === 'Escape' || e.key === 'Enter') {
          e.preventDefault()
          e.stopPropagation()
          const el = e.currentTarget as HTMLInputElement
          if (e.key === 'Escape') el.value = percent(this[edge])
          el.blur()
        }
      })}
    >%</label>`
  }
  protected override render() {
    return html`${this.compact ? null : html`<div class="values">${this.field('from')}<span>${this.label} range</span>${this.field('to')}</div>`}
    <div class="track" style=${`--from:${percent(this.from)}%;--to:${percent(this.to)}%`}
      title="Drag the ends to trim, the middle to move or Shift-drag to draw. Double-click to reset."
      @pointerdown=${this.begin} @pointermove=${this.move} @pointerup=${this.release}
      @pointercancel=${this.release} @lostpointercapture=${this.release}
      @dblclick=${() => this.send(0, ticks)}
    >
      <div class="span"></div>
      ${this.position === undefined ? null : html`<i style=${`left:${this.position * 100}%`}></i>`}
      ${this.edge('from')}${this.edge('to')}
    </div>`
  }
}
customElements.define('span-slider', SpanSlider)
