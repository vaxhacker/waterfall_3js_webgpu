import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { LitElement, html, nothing } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { live } from 'lit/directives/live.js'
import type { SettingHold } from '@waterfallsim/studio/scene/drivers'
import { exactValue } from '@waterfallsim/studio/scene/recipe'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import { afterInputBlur, controlAvailable } from '@waterfallsim/studio/ui/concealed'
import { ControlScene } from '@waterfallsim/studio/ui/control-scene'
import { emit } from '@waterfallsim/studio/ui/events'
import { HeldValue } from '@waterfallsim/studio/ui/held-value'
import { endsOf, shareOf, timeAt, type TimeSpan } from '@waterfallsim/studio/ui/time-span'
import focus from './styles/focus.css'
import styles from './styles/precise-value.css'

export type ValueKey = (event: KeyboardEvent) => string | undefined

/** Resolve keys at the nearest owning window, including within nested Lit controls. */
const requestKeys = 'get-value-keys'
export function provideValueKeys(host: HTMLElement, bindings: () => ValueKey | undefined) {
  host.addEventListener(requestKeys, event => {
    const resolve = bindings()
    if (!resolve) return
    event.stopPropagation()
    ;(event as CustomEvent<(resolve: ValueKey) => void>).detail(resolve)
  })
}

/** Editor-local constraints. A coarser rotary step still allows exact entry. */
export interface DialOptions {
  labels?: readonly string[]
  range?: readonly [min: number, max: number, step: number]
  kilohertz?: boolean
  exactOnDoubleClick?: boolean
}

// Expand on commit, including a draft handed straight to a drag.
function hertz(text: string) {
  const match = /^(?:(\d+)k(\d{1,3})|(\d+(?:[.,]\d{1,3})?)\s*k(?:hz)?)$/i.exec(text.trim())
  if (!match) return text
  const number = match[3]?.replace(',', '.') ?? match[1] + '.' + match[2]
  return String(Math.round(Number(number) * 1000))
}

interface Draft {
  keys?: ValueKey
  field: Parameter
  visit: object | undefined
  text: string
  composing: boolean
}

/** Keep the input isolated from live slider text while a value is typed. */
export class PreciseValue extends LitElement {
  static override properties = {
    scene: { attribute: false },
    dialOptions: { attribute: false },
    param: {},
    label: {},
    value: { type: Number },
    text: {},
    live: {},
    count: { type: Number },
    span: { attribute: false },
    entry: { type: Boolean, reflect: true },
    editing: { type: Boolean, reflect: true },
  }
  static override styles = [focus, styles]
  declare scene?: object | undefined
  declare param: Parameter
  declare dialOptions?: DialOptions | undefined
  declare label: string
  declare value: number
  declare text: string
  /** Shown in place of the text while automation moves the value. The set
   * value is still the one that is typed. */
  declare live?: string | undefined
  /** How many of the things shown a value of 1 stands for, as in bars. They
   * are then typed as well as shown. */
  declare count?: number
  /** The seconds that 0 and 1 stand for. Then seconds are typed. */
  declare span?: TimeSpan | undefined
  /** A direct-entry parameter has no slider or separate readout. */
  declare entry?: boolean
  declare editing: boolean
  private draft: Draft | undefined
  private readonly hand = new HeldValue(this, () => {
    const key = this.draft?.field
    if (this.hand.value === undefined) this.clear()
    if (key) emit<SettingHold>(this, 'hold-setting', { key, hold: this.hand })
  })

  constructor() {
    super()
    ControlScene.connect(this)
  }
  private current({ visit, field }: Draft) {
    return this.isConnected && this.scene === visit && this.param === field
  }
  private clear() {
    this.draft = undefined
    this.editing = false
  }
  private close() {
    if (this.hand.signal) this.hand.end()
    else this.clear()
  }

  protected override willUpdate() {
    if (this.draft && (!this.editing || !this.current(this.draft))) this.close()
  }
  override disconnectedCallback() {
    this.close()
    super.disconnectedCallback()
  }
  /** Turn the figure into a text field. */
  async edit() {
    if (this.draft || !this.isConnected) return
    const { count, span, value } = this
    const text = span ? timeAt(span, value).toFixed(1) : String(count ? Math.round(value * count) : value)
    this.draft = { visit: this.scene, field: this.param, text, composing: false }
    const draft = this.draft
    emit(this, requestKeys, (keys: ValueKey) => { draft.keys = keys })
    this.editing = true
    await this.updateComplete
    if (this.draft !== draft) return
    const input = this.renderRoot.querySelector('input')
    if (!input || !this.current(draft) || !controlAvailable(input)) return this.close()
    input.focus()
    if (this.draft !== draft) return
    if (!this.current(draft) || this.shadowRoot?.activeElement !== input) return this.close()
    if (!this.hand.draft(input, value).aborted) input.select()
  }
  /** A relative drag must start at the typed number. A scrolling finger
   * may turn later, so keep only this exact draft eligible for transfer. */
  handoff(field: Parameter, visit: object | undefined) {
    const { draft } = this
    const input = this.shadowRoot?.activeElement
    if (!draft || draft.field !== field || draft.visit !== visit || !(input instanceof HTMLInputElement)) return
    return () => {
      if (this.shadowRoot?.activeElement === input) return this.finish(draft, input, true)
    }
  }
  private finish(draft: Draft, input: HTMLInputElement, commit: boolean, focus = false) {
    if (!this.editing || this.draft !== draft) return
    if (!this.current(draft) || !controlAvailable(input) || draft.composing) {
      this.close()
      return
    }
    let applied: number | undefined
    if (commit) {
      const text = this.dialOptions?.kilohertz ? hertz(input.value) : input.value
      const typed = this.count && text.trim() ? String(Number(text) / this.count) : text
      const value = this.span ? shareOf(this.span, input.value) : exactValue(this.param, typed)
      const bounds = this.dialOptions?.range
      if (value === undefined || (bounds && (value < bounds[0] || value > bounds[1]))) {
        if (focus) {
          const [, min, max, step] = controls[this.param]
          const [lo, hi] = bounds ?? [min, max] as const
          const per = this.count ?? 1, ends = this.span ? endsOf(this.span).map(end => end.toFixed(1)) : [lo * per, hi * per]
          input.setCustomValidity(`Enter ${step === 1 ? 'a whole number' : 'a number'} from ${ends.join(' to ')}.`)
          input.reportValidity()
          return
        }
      } else if (input.value !== draft.text) {
        // Applying the edit can itself move focus and send a second blur.
        this.editing = false
        applied = value
        this.hand.move(value)
        emit(this, 'tune', { [draft.field]: value })
      }
    }
    if (this.draft === draft) this.close()
    if (focus && this.entry) {
      // Keep the next shortcut inside this window, even after a cancellation.
      if (this.shadowRoot?.activeElement === input) this.focus({ preventScroll: true })
    } else if (focus) void this.refocus(draft)
    return applied
  }
  private async refocus(draft: Draft) {
    await this.updateComplete
    // A guide or another field may already have taken focus during tune.
    if (!this.draft && this.current(draft) && this.ownerDocument.activeElement === this.ownerDocument.body)
      this.renderRoot.querySelector('button')?.focus({ preventScroll: true })
  }
  protected override render() {
    const [, low, high] = controls[this.param]
    const [min, max] = this.dialOptions?.range ?? [low, high] as const
    const range = this.span ? `${endsOf(this.span).map(end => end.toFixed(1)).join(' to ')} s`
      : this.count ? `${min * this.count} to ${max * this.count}` : `${min} to ${displayValue(this.param, max)}`
    const { draft } = this
    if (!this.entry && (!draft || !this.editing)) {
      return html`<button
        part="value"
        type="button"
        aria-label=${'Edit value · ' + this.label}
        aria-description=${`Current value ${this.count || this.span ? this.text : displayValue(this.param, this.value)}${this.live ? `, moved to ${this.live}` : ''}. Enter a value from ${range}.`}
        @click=${this.edit}
      >
        <output aria-live="off">${this.live ?? this.text}</output>
      </button>`
    }
    const input = html`<input
      part="value"
      aria-label=${this.entry ? this.label : 'Exact value · ' + this.label}
      aria-description=${this.entry ? `From ${range}.` : `Manual hold. From ${range}.`}
      data-setting=${this.entry ? this.param : nothing}
      type="text"
      inputmode="decimal"
      autocomplete="off"
      .value=${draft ? draft.text : live(this.live ?? this.text)}
      @focus=${this.edit}
      @compositionstart=${() => { if (draft) draft.composing = true }}
      @compositionend=${() => { if (draft) draft.composing = false }}
      @input=${(e: Event) => (e.currentTarget as HTMLInputElement).setCustomValidity('')}
      @blur=${(e: FocusEvent) => {
        const input = e.currentTarget as HTMLInputElement
        input.setCustomValidity('')
        if (draft) afterInputBlur(e, el => this.finish(draft, el, true))
      }}
      @keydown=${inputDispatcher.focused((event: KeyboardEvent) => {
        event.stopPropagation()
        if (!draft || event.isComposing || draft.composing || event.keyCode === 229) return
        const action = draft.keys ? draft.keys(event)
          : event.key === 'Escape' ? 'cancel' : event.key === 'Enter' ? 'accept' : undefined
        if (action === 'cancel' || action === 'accept') {
          event.preventDefault()
          this.finish(draft, event.currentTarget as HTMLInputElement, action === 'accept', true)
        }
      })}
    />`
    return this.entry ? keyed(this.scene, keyed(this.param, input)) : keyed(draft, input)
  }
}
customElements.define('precise-value', PreciseValue)
