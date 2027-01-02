import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from './styles/focus.css'
import face from './styles/dial-face.css'
import styles from './styles/step-values.css'

export interface StepEdit {
  index: number
  values: readonly number[]
}

/** A row of percentage sliders for any length of loop. The owner supplies
 * immutable values and the active length. Moving the playhead is independent
 * of edits, so even a fast clock leaves the focused slider in place.
 * Set the dials attribute for rotary indicators instead of level bars.
 * Set wrap and --step-columns to arrange the bars in rows.
 * @fires step-select index of the focused slider
 * @fires step-edit StepEdit with a complete row, including the inactive tail
 */
export class StepValues extends LitElement {
  static override styles = [focus, face, styles]
  static override properties = {
    maximum: { type: Number }, captions: { attribute: false },
    label: {}, values: { attribute: false }, length: { type: Number }, selected: { type: Number },
  }
  declare label: string
  maximum = 100
  declare captions?: readonly string[]
  declare values: readonly number[]
  declare length: number
  declare selected: number
  private drag: {
    id: number
    last: number
    touch?: { x: number; y: number }
    dial?: { x: number; y: number; value: number; level: number }
  } | undefined
  private current = -1

  constructor() {
    super()
    this.label = ''
    this.values = []
    this.length = Infinity
    this.selected = -1
  }

  set playhead(index: number) {
    if (index === this.current) return
    const cells = this.renderRoot?.querySelector('.bars')?.children
    cells?.[this.current]?.removeAttribute('data-head')
    cells?.[index]?.setAttribute('data-head', '')
    this.current = index
  }
  protected override render() {
    return html`<div class="bars" @pointerdown=${this.paint} @pointermove=${this.paint}
      @pointerup=${this.finish} @lostpointercapture=${() => { this.drag = undefined }}>
      ${this.values.map((v, i) => html`<div role="slider" tabindex=${i === Math.max(0, this.selected) ? 0 : -1}
        aria-orientation="vertical" aria-valuemin="0" aria-valuemax=${this.maximum} aria-valuenow=${v}
        aria-label=${`${this.label} step ${i + 1}`} aria-valuetext=${this.captions ? this.captions[i] + ' · ' + v : nothing} ?data-tail=${i >= this.length}
        ?data-edit=${this.selected === i} ?data-head=${this.current === i}
        title=${`${i + 1} · ${v}${this.maximum === 100 ? '%' : ''}`} @focus=${() => emit(this, 'step-select', i)}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.keys(e, i, v))}><i style=${`--level:${v / this.maximum}`}></i>
        ${this.captions ? html`<span class="caption"><small>${i + 1}</small>${this.captions[i]}</span>` : nothing}
        <span class="scale"><span class="dial-face" style=${`--angle:${(v - 50) * 2.8}deg`}></span></span></div>`)}
    </div>`
  }
  private finish(e: PointerEvent) {
    if (this.drag?.id !== e.pointerId) return
    const bar = (e.currentTarget as HTMLElement).children[this.drag.last]
    this.drag = undefined
    if (bar instanceof HTMLElement) bar.focus({ preventScroll: true })
  }
  private paint(e: PointerEvent) {
    if (!this.values.length || !e.isPrimary) return
    if (e.type === 'pointermove' && this.drag?.id !== e.pointerId) return
    const bars = e.currentTarget as HTMLElement
    const rect = bars.getBoundingClientRect()
    // A wrapped touch strip keeps a stroke in its starting row. The last
    // cell can then reach zero without painting the row underneath it.
    const cell = this.hasAttribute('wrap') ? bars.firstElementChild?.getBoundingClientRect() : undefined
    const columns = cell?.width ? Math.max(1, Math.round(rect.width / cell.width)) : this.values.length
    const height = cell?.height || rect.height
    const caption = this.captions ? bars.querySelector('.caption')?.getBoundingClientRect().height ?? 0 : 0
    const row = this.drag ? Math.floor(this.drag.last / columns) :
      Math.max(0, Math.min(Math.ceil(this.values.length / columns) - 1, Math.floor((e.clientY - rect.top) / height)))
    const column = Math.floor((e.clientX - rect.left) * columns / rect.width)
    const hit = row * columns + Math.max(0, Math.min(columns - 1, column))
    // A short final row can end before the right edge of the strip.
    if (e.type === 'pointerdown' && hit >= this.values.length) return
    let index = Math.min(this.values.length - 1, hit)
    let value = Math.max(0, Math.min(this.maximum, Math.round(this.maximum * (rect.top + (row + 1) * height - caption - e.clientY) / (height - caption))))
    if (e.type === 'pointerdown') {
      if (e.button !== 0) return
      bars.setPointerCapture(e.pointerId)
      this.drag = { id: e.pointerId, last: index }
      emit(this, 'step-select', index)
      // On touch screens a tap selects a step for exact entry. Drag to paint.
      if (e.pointerType === 'touch' && !this.hasAttribute('dials')) {
        this.drag.touch = { x: e.clientX, y: e.clientY }
        return
      }
      // A single dial turns relative to where it was grabbed. Once the
      // pointer crosses a step, draw the entire stroke in absolute levels.
      if (this.hasAttribute('dials')) {
        this.drag.dial = { x: e.clientX, y: e.clientY, value: this.values[index]!, level: value }
        return
      }
    }
    const d = this.drag
    if (!d || d.id !== e.pointerId) return
    if (d.touch) {
      if (Math.hypot(e.clientX - d.touch.x, e.clientY - d.touch.y) < 5) return
      delete d.touch
    }
    // Use the live row so a gesture never restores unrelated edits.
    const values = [...this.values]
    if (d.dial) {
      // Keep an off-centre vertical turn on its original step through small
      // sideways movements. A deliberate sweep still paints across the row.
      const slop = Math.min(rect.width / this.values.length * .75, e.pointerType === 'touch' ? 10 : 5)
      if (Math.abs(e.clientX - d.dial.x) < slop) index = d.last
      if (index === d.last) {
        value = Math.max(0, Math.min(this.maximum, Math.round(d.dial.value + (d.dial.y - e.clientY) * this.maximum / rect.height)))
        d.dial.level = value
      } else {
        values[d.last] = d.dial.level
        delete d.dial
      }
    }
    const start = values[d.last]!, distance = Math.abs(index - d.last)
    if (!distance && start === value) return
    // Fill cells crossed between pointer samples in either direction.
    for (let n = 1; n < distance; n++)
      values[d.last + Math.sign(index - d.last) * n] = Math.round(start + (value - start) * n / distance)
    values[index] = value
    d.last = index
    emit<StepEdit>(this, 'step-edit', { index, values })
  }
  private keys(e: KeyboardEvent, index: number, v: number) {
    const jump = e.shiftKey ? 10 : 1, count = this.values.length
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + count) % count
      const cell = (e.currentTarget as HTMLElement).parentElement?.children[next]
      if (cell instanceof HTMLElement) cell.focus()
    } else {
      const values = [...this.values]
      if (e.key === 'Home' || e.key === 'End') values[index] = e.key === 'Home' ? 0 : this.maximum
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
        values[index] = Math.max(0, Math.min(this.maximum, v + (e.key === 'ArrowUp' ? jump : -jump)))
      else return
      if (values[index] !== v) emit<StepEdit>(this, 'step-edit', { index, values })
    }
    e.preventDefault()
    e.stopPropagation()
  }
}
customElements.define('step-values', StepValues)
