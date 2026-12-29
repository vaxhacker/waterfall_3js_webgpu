import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing } from 'lit'
import { valueScale, type ValueScale } from '@waterfallsim/studio/scene/value-scale'
import { afterInputBlur, controlAvailable } from '@waterfallsim/studio/ui/concealed'
import { ConsoleControl } from '@waterfallsim/studio/ui/console-control'
import { emit, focusWindow } from '@waterfallsim/studio/ui/events'
import part from './styles/console-part.css'
import styles from './styles/drag-value.css'

/** What a part of a console says about one value. The owner keeps the value,
 * decides what a change means and can undo a cancelled drag. */
export type ValueEvents = {
  /** A new value, once for every step of a drag or key. */
  'value-input': number
  /** The value came into use, so its mapping can be shown. */
  'value-use': undefined
  /** Clicked again: put its mapping away. */
  'value-done': undefined
  'drag-start': undefined
  'drag-end': undefined
  /** Escape or an interruption. The owner restores what it had. */
  'drag-cancel': undefined
}

const number = (text: string) => {
  const input = text.trim().replace('−', '-').replace(',', '.')
  return input && Number.isFinite(Number(input)) ? Number(input) : undefined
}

/** A large reading that is also its own control. Drag it sideways or
 * upwards, step it with the arrow keys, or click it and type in its place. */
export class DragValue extends ConsoleControl {
  static override properties = {
    ...super.properties,
    label: {}, value: { type: Number }, text: {}, unit: {}, entry: {}, help: {},
    scale: { attribute: false }, parse: { attribute: false }, active: { type: Boolean, reflect: true },
    whole: { type: Boolean }, travel: { type: Number }, disabled: { type: Boolean }, editing: { state: true }, wrong: { state: true },
  }
  static override styles = [...super.styles, ...part, ...styles]
  declare label: string
  declare value: number
  /** The formatted value with its unit. */
  declare text: string
  declare unit: string
  /** Text to start typing from. Without it the plain number. */
  declare entry?: string | undefined
  declare help?: string | undefined
  declare scale: ValueScale
  /** Read typed text. Without it a number within the scale. */
  declare parse?: ((text: string) => number | undefined) | undefined
  declare active?: boolean
  /** Take whole numbers only. */
  declare whole?: boolean
  /** Change for one pixel of a drag. Without it the scale covers 720. */
  declare travel?: number | undefined
  declare disabled?: boolean
  declare private editing: boolean
  declare private wrong: boolean
  private grab?: { id: number, x: number, y: number, at: number, moved: boolean, across?: boolean }
  /** The text as it opened. The value can move on by itself while someone types. */
  private start = ''
  /** The last press has done its work, so the click that follows has none. */
  private spent = false

  constructor() {
    super()
    this.label = this.text = this.unit = ''
    this.value = 0
    this.scale = valueScale(0, 1, .01)
    this.editing = this.wrong = false
  }
  private read(text: string) {
    if (this.parse) return this.parse(text)
    const value = number(text), { min, max } = this.scale
    return value === undefined || value < min || value > max || this.whole && !Number.isInteger(value) ? undefined : value
  }
  private async edit() {
    this.wrong = false
    this.start = this.entry ?? String(this.value)
    this.editing = true
    emit(this, 'value-use', undefined)
    await this.updateComplete
    if (!this.isConnected || !this.editing) return
    const input = this.renderRoot.querySelector('input')
    input?.focus({ preventScroll: true })
    input?.select()
  }
  private async finish(commit: boolean, focus = false) {
    const input = this.renderRoot.querySelector('input')
    if (!this.editing || !input) return
    if (this.disabled || !controlAvailable(input)) {
      this.editing = false
      return
    }
    const value = this.read(input.value)
    if (commit && value === undefined && focus) {
      this.wrong = true
      input.select()
      return
    }
    this.editing = false
    if (commit && value !== undefined && input.value !== input.defaultValue) emit(this, 'value-input', value)
    if (!focus) return
    emit(this, 'value-done', undefined)
    await this.rest()
  }
  /** Give the keyboard back to the number after its text has closed. */
  private async rest() {
    await this.updateComplete
    const button = this.renderRoot.querySelector('button')
    if (button && this.isConnected) focusWindow(button)
  }
  private take(e: PointerEvent, target?: HTMLElement) {
    if (this.disabled) return
    const signal = this.press(e, target)
    if (!signal) return
    this.grab = { id: e.pointerId, x: e.clientX, y: e.clientY, at: this.travel ? this.value : this.scale.to(this.value), moved: false }
    return signal
  }
  /** The input is replaced with a button on the first move. Capture on the
   * stable host so the second press can drag straight through that change. */
  private reopen(e: PointerEvent) {
    const signal = this.take(e, this)
    if (!signal) return
    this.addEventListener('pointermove', event => {
      this.move(event)
      if (!this.grab?.moved || !this.editing) return
      this.editing = false
      void this.rest()
    }, { signal })
    this.addEventListener('pointerup', event => {
      if (event.pointerId !== e.pointerId) return
      const clicked = this.grab?.moved === false
      this.stop()
      this.spent = true
      if (clicked) void this.finish(false, true)
    }, { signal })
  }
  private move(e: PointerEvent) {
    const g = this.grab
    if (!g || g.id !== e.pointerId) return
    const dx = e.clientX - g.x, dy = g.y - e.clientY
    if (!g.moved) {
      if (Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 9 : 6)) return
      g.moved = true
      g.across = Math.abs(dx) >= Math.abs(dy)
      emit(this, 'value-use', undefined)
      emit(this, 'drag-start', undefined)
    }
    // Shift gears down from wherever the hand is now.
    const { min, max, round, from } = this.scale, by = (g.across ? dx : dy) * (e.shiftKey ? .1 : 1)
    g.at = this.travel ? Math.min(max, Math.max(min, g.at + by * this.travel)) : Math.min(1, Math.max(0, g.at + by / 720))
    g.x = e.clientX
    g.y = e.clientY
    const next = round(this.travel ? g.at : from(g.at))
    if (next !== this.value) emit(this, 'value-input', next)
  }
  private up(e: PointerEvent) {
    if (this.grab?.id === e.pointerId) this.stop()
  }
  protected override stop(cancel = false) {
    const g = this.grab
    if (!g) return
    delete this.grab
    this.spent = g.moved || cancel
    this.release(g.moved, cancel)
  }
  private key(e: KeyboardEvent) {
    const move = +(e.key === 'ArrowRight' || e.key === 'ArrowUp') - +(e.key === 'ArrowLeft' || e.key === 'ArrowDown')
    if (!move || this.disabled || e.ctrlKey || e.altKey || e.metaKey) return
    this.keyStep(e, () => {
      const { step, round } = this.scale
      emit(this, 'value-use', undefined)
      emit(this, 'value-input', round(this.value + move * step * (e.shiftKey ? 10 : 1)))
    })
  }
  private type(e: KeyboardEvent) {
    e.stopPropagation()
    if (e.isComposing || e.keyCode === 229 || (e.key !== 'Enter' && e.key !== 'Escape')) return
    e.preventDefault()
    void this.finish(e.key === 'Enter', true)
  }
  protected override retire() {
    this.editing = false
    super.retire()
  }
  protected override render() {
    if (!this.editing) return html`<button type="button" data-entry ?disabled=${this.disabled} aria-label=${'Edit value · ' + this.label}
      aria-description=${this.describe(`${this.text}. ${this.help ?? 'Drag it, use the arrow keys, or click to type a value.'}`)} data-tip=${this.help ?? nothing}
      @pointerdown=${this.take} @pointermove=${this.move} @pointerup=${this.up} @keydown=${inputDispatcher.focused(this.key)} @click=${(e: MouseEvent) => {
        // A finger's own mouse events come after it lifts and would close
        // text opened any earlier than its click.
        if (!this.grab && (!e.detail || !this.spent)) void this.edit()
      }}
      ><output aria-live="off">${this.text}</output></button>`
    const { start, scale: { min, max } } = this
    return html`<label ?data-wrong=${this.wrong} @pointerdown=${(e: PointerEvent) => {
        const input = this.renderRoot.querySelector('input')
        if (!input || input.value !== input.defaultValue || input.selectionStart !== 0 || input.selectionEnd !== input.value.length) return
        e.preventDefault()
        this.reopen(e)
      }}><input data-entry type="text" inputmode=${min < 0 || this.parse ? 'text' : 'decimal'} autocomplete="off" spellcheck="false"
      .defaultValue=${start} aria-label=${'Exact value · ' + this.label} aria-invalid=${this.wrong} aria-describedby="range"
      style=${`width:${start.length + .25}ch`}
      @input=${(e: Event) => {
        const input = e.currentTarget as HTMLInputElement
        input.style.width = Math.max(1, input.value.length) + .25 + 'ch'
        this.wrong = false
      }}
      @blur=${(e: Event) => afterInputBlur(e, input => {
        if (this.renderRoot.contains(input)) void this.finish(true)
      })} @keydown=${inputDispatcher.focused(this.type)}><i>${this.unit}</i></label>
      <span id="range" hidden>${this.parse ? this.help : `From ${min} to ${max}. Enter applies and Escape cancels.`}</span>
      ${this.wrong ? html`<small role="alert">${this.parse ? this.help : `${min} to ${max}`}</small>` : nothing}`
  }
}
customElements.define('drag-value', DragValue)
