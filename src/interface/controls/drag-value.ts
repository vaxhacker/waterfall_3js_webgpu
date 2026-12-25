import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { valueScale, type ValueScale } from '../../simulation/settings/value-scale'
import { emit, focusWindow } from './events'
import part from './console-part.css'
import styles from './drag-value.css'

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
export class DragValue extends LitElement {
  static override properties = {
    label: {}, value: { type: Number }, text: {}, unit: {}, entry: {}, help: {},
    scale: { attribute: false }, parse: { attribute: false }, active: { type: Boolean, reflect: true },
    whole: { type: Boolean }, travel: { type: Number }, disabled: { type: Boolean }, editing: { state: true }, wrong: { state: true },
  }
  static override styles = [part, styles]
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
    const input = this.renderRoot.querySelector('input')
    input?.focus({ preventScroll: true })
    input?.select()
  }
  private async finish(commit: boolean, focus = false) {
    const input = this.renderRoot.querySelector('input')
    if (!this.editing || !input) return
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
    if (button) focusWindow(button)
  }
  private take(e: PointerEvent) {
    if (this.disabled || this.grab || !e.isPrimary || e.button !== 0) return false
    this.grab = { id: e.pointerId, x: e.clientX, y: e.clientY, at: this.travel ? this.value : this.scale.to(this.value), moved: false }
    window.addEventListener('keydown', this.escape, true)
    return true
  }
  private down(e: PointerEvent) {
    if (this.take(e)) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  /** A press on text that is open and untouched. It can be a second click,
   * which closes the text, or the start of a drag. The button that follows a
   * drag is not there yet, so the window does. */
  private reopen(e: PointerEvent) {
    if (!this.take(e)) return
    const listening = new AbortController(), { signal } = listening
    window.addEventListener('pointermove', event => {
      const held = this.grab
      if (!held) return listening.abort()
      this.move(event)
      if (!held.moved || !this.editing) return
      this.editing = false
      void this.rest()
    }, { signal })
    const done = (event: PointerEvent) => {
      if (event.pointerId !== e.pointerId) return
      listening.abort()
      const clicked = this.grab?.moved === false
      this.stop(event.type === 'pointercancel')
      this.spent = true
      if (clicked) void this.finish(false, true)
    }
    window.addEventListener('pointerup', done, { signal })
    window.addEventListener('pointercancel', done, { signal })
  }
  private readonly escape = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !this.grab) return
    e.preventDefault()
    e.stopImmediatePropagation()
    this.stop(true)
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
  private stop(cancel = false) {
    const g = this.grab
    if (!g) return
    delete this.grab
    this.spent = g.moved || cancel
    window.removeEventListener('keydown', this.escape, true)
    if (g.moved) emit(this, cancel ? 'drag-cancel' : 'drag-end', undefined)
  }
  private key(e: KeyboardEvent) {
    const move = +(e.key === 'ArrowRight' || e.key === 'ArrowUp') - +(e.key === 'ArrowLeft' || e.key === 'ArrowDown')
    if (!move || this.disabled || e.ctrlKey || e.altKey || e.metaKey) return
    e.preventDefault()
    e.stopPropagation()
    const { step, round } = this.scale
    emit(this, 'value-use', undefined)
    emit(this, 'value-input', round(this.value + move * step * (e.shiftKey ? 10 : 1)))
  }
  private type(e: KeyboardEvent) {
    e.stopPropagation()
    if (e.key !== 'Enter' && e.key !== 'Escape') return
    e.preventDefault()
    void this.finish(e.key === 'Enter', true)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    // The same place can show another value next. Never carry a draft over.
    if (changed.get('label')) {
      this.editing = false
      this.stop()
    }
  }
  override disconnectedCallback() {
    this.stop()
    this.editing = false
    super.disconnectedCallback()
  }
  protected override render() {
    if (!this.editing) return html`<button type="button" data-entry ?disabled=${this.disabled} aria-label=${'Edit value · ' + this.label}
      aria-description=${`${this.text}. ${this.help ?? 'Drag it, use the arrow keys, or click to type a value.'}`} data-tip=${this.help ?? nothing}
      @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${() => this.stop(true)}
      @lostpointercapture=${() => this.stop()} @keydown=${this.key} @click=${(e: MouseEvent) => {
        // A finger's own mouse events come after it lifts and would close
        // text opened any earlier than its click.
        if (!e.detail || !this.spent) void this.edit()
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
      @blur=${() => this.finish(true)} @keydown=${this.type}><i>${this.unit}</i></label>
      <span id="range" hidden>${this.parse ? this.help : `From ${min} to ${max}. Enter applies and Escape cancels.`}</span>
      ${this.wrong ? html`<small role="alert">${this.parse ? this.help : `${min} to ${max}`}</small>` : nothing}`
  }
}
customElements.define('drag-value', DragValue)
