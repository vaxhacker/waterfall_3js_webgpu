import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { assignable } from '../sim/modulation'
import { defaults, type Parameter, type Settings } from '../sim/settings'
import { advice } from './advice'
import { readPins } from './catalog'
import { emit } from './events'
import type { ExactText } from './exact-text'
import type { Field } from './fields'
import { icon } from './icons'
import { typeKey, type PadKey } from './number-pad'
import { togglePin } from './pins'
import './setting-sources'
import { updateWindowStyle } from './window-theme'
import styles from './styles/setting-card.css'

/** What the app knows about its settings. It answers `setting-facts`. */
export interface SettingFacts {
  /** The settings as they are saved, before anything moves them. */
  readonly base: Settings
  /** The scene as it was loaded. */
  readonly origin?: Settings | undefined
}
export type AskFacts = (facts: SettingFacts) => void

const padKeys = /^([\d.\-]|Backspace|Enter)$/

/** The details of one setting for a finger: its exact number with a number
 * pad, the values of the scene and the default, its pin, and what moves it.
 * It opens inside the control it belongs to, so it wears the look of its app
 * and its events take the way the control's own events take.
 *
 * @fires tune, map-lfo, route-amount as the control does
 * @fires setting-facts with an AskFacts
 * @fires card-close
 */
export class SettingCard extends LitElement {
  static override styles = styles
  static override properties = {
    param: {}, label: {}, value: { type: Number }, text: {}, exact: { attribute: false }, anchor: { attribute: false },
    bare: { type: Boolean }, draft: { state: true }, wrong: { state: true }, pins: { state: true },
  }
  declare param: Parameter
  declare label: string
  /** The set value, without automation. Without one, the app is asked. */
  declare value?: number | undefined
  /** The value in the words of its control. */
  declare text?: string | undefined
  declare exact: ExactText
  /** What it opens beside where there is room. */
  declare anchor?: Element | undefined
  /** The setting is a choice. Its number says nothing. */
  declare bare?: boolean
  /** The number while it is typed. */
  private declare draft: string | undefined
  private declare wrong: boolean
  private declare pins: readonly Field[]
  private facts: SettingFacts | undefined
  private timer = 0
  private held = false

  constructor() {
    super()
    this.wrong = false
    this.pins = readPins()
    // What it changes comes back through the app, not through a property.
    for (const type of ['tune', 'map-lfo', 'route-amount']) this.addEventListener(type, () => this.requestUpdate())
    this.addEventListener('keydown', this.key)
  }

  override connectedCallback() {
    super.connectedCallback()
    this.popover = 'manual'
    this.role = 'dialog'
    this.listen(true)
  }
  override disconnectedCallback() {
    this.listen(false)
    this.rest()
    super.disconnectedCallback()
  }
  private listen(on: boolean) {
    for (const type of ['pointerdown', 'focusin']) {
      if (on) document.addEventListener(type, this.outside, true)
      else document.removeEventListener(type, this.outside, true)
    }
  }
  // A press on its own control closes it there.
  private readonly outside = (event: Event) => {
    const path = event.composedPath()
    if (path.includes(this) || (this.anchor && path.includes(this.anchor))) return
    this.finish()
  }

  private get now() { return this.value ?? this.facts?.base[this.param] as number | undefined }

  /** Set the typed number. Without a valid one, the value stays. */
  private commit() {
    const { draft, exact, param } = this
    if (draft === undefined) return true
    const value = exact.parse(draft)
    if (value === undefined) return false
    this.draft = undefined
    this.wrong = false
    emit(this, 'tune', { [param]: value })
    return true
  }
  /** Close it and keep what was typed, as leaving a text field does. */
  finish() {
    this.commit()
    emit(this, 'card-close', undefined)
  }
  private set(value: number) {
    this.draft = undefined
    this.wrong = false
    emit(this, 'tune', { [this.param]: value })
  }
  private type(key: PadKey) {
    if (key === 'Enter') {
      if (this.commit()) this.finish()
      else this.wrong = true
      return
    }
    this.wrong = false
    // The first digit replaces the number. The sign and Delete change it.
    const start = this.draft ?? (/\d|\./.test(key) || this.now === undefined ? '' : this.exact.typed(this.now))
    this.draft = typeKey(start, key)
  }
  private readonly key = (event: KeyboardEvent) => {
    event.stopPropagation()
    const target = event.composedPath()[0]
    if (event.key === 'Escape') {
      event.preventDefault()
      this.draft = undefined
      this.finish()
    } else if (target instanceof Element && target.matches('[role=spinbutton]')) {
      const way = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0
      if (way) this.nudge(way)
      else if (padKeys.test(event.key)) this.type(event.key as PadKey)
      else return
      event.preventDefault()
    }
  }
  private nudge(way: 1 | -1) {
    const typed = this.draft === undefined ? this.now : this.exact.parse(this.draft) ?? this.now
    const value = typed === undefined ? undefined : this.exact.parse(this.exact.next(typed, way))
    if (value !== undefined) this.set(value)
  }
  private readonly rest = () => clearInterval(this.timer)
  private step(way: 1 | -1, face: string, name: string) {
    return html`<button type="button" class="step" aria-label=${`${name} ${this.label}`}
      @pointerdown=${() => {
        this.rest()
        this.held = false
        const start = performance.now()
        this.timer = window.setInterval(() => {
          if (performance.now() - start < 450) return
          this.held = true
          this.nudge(way)
        }, 75)
      }}
      @pointerup=${this.rest} @pointerleave=${this.rest} @pointercancel=${this.rest}
      @click=${(event: MouseEvent) => { if (!this.held || !event.detail) this.nudge(way) }}>${face}</button>`
  }
  private known(name: string, value: number) {
    return html`<button type="button" aria-pressed=${value === this.now} @click=${() => this.set(value)}>${name} <b>${this.exact.words(value)}</b></button>`
  }

  protected override willUpdate() {
    emit<AskFacts>(this, 'setting-facts', facts => { this.facts = facts })
    this.ariaLabel = `Details · ${this.label}`
  }
  protected override firstUpdated() {
    // A wallpaper colors the panel around a drawn slider, not what opens from it.
    const control = this.getRootNode() instanceof ShadowRoot ? (this.getRootNode() as ShadowRoot).host.getRootNode() : undefined
    if (this.facts && control instanceof ShadowRoot && control.host.hasAttribute('dressed')) updateWindowStyle(this.style, this.facts.base)
    this.showPopover()
    this.place()
    this.renderRoot.querySelector<HTMLElement>('.number output, .close')?.focus({ preventScroll: true })
  }
  /** At the bottom of a phone. Beside its control where there is room. */
  private place() {
    if (innerWidth <= 600 || !this.anchor) return
    const { left, right, top } = this.anchor.getBoundingClientRect(), { offsetWidth: width, offsetHeight: height } = this
    const beside = right + 12 + width <= innerWidth - 8 ? right + 12 : left - width - 12
    this.style.inset = `${Math.max(8, Math.min(innerHeight - height - 8, top - 60))}px auto auto ${Math.max(8, Math.min(innerWidth - width - 8, beside))}px`
  }
  protected override updated(changed: PropertyValues) {
    if (changed.has('wrong') && this.wrong) this.renderRoot.querySelector<HTMLElement>('.number output')?.focus({ preventScroll: true })
  }

  protected override render() {
    const { param, label, exact, facts, draft, wrong, bare, pins } = this, now = this.now
    const pinned = pins.includes(param), { base, origin } = facts ?? {}
    const text = draft ?? (this.text ?? (now === undefined ? '' : exact.words(now)))
    return html`<header>
        <h2>${label}</h2>
        <button type="button" class="pin" aria-pressed=${pinned} aria-label=${`${pinned ? 'Unpin' : 'Pin'} ${label}`}
          @click=${() => { this.pins = togglePin(param, pins) }}>${icon('pin', 19)}</button>
        <button type="button" class="close" aria-label="Close details" @click=${this.finish}>${icon('close', 20)}</button>
      </header>
      ${bare || now === undefined ? nothing : html`<div class="number">
          ${this.step(-1, '−', 'Lower')}
          <output tabindex="0" role="spinbutton" aria-label=${label} aria-valuenow=${now} aria-valuetext=${text} aria-invalid=${wrong}
            aria-description=${`From ${exact.range}.`} ?data-typed=${draft !== undefined}>${text}</output>
          ${this.step(1, '+', 'Raise')}
        </div>
        ${wrong ? html`<p class="wrong" role="alert">${exact.request}</p>` : nothing}
        <div class="known">${origin ? this.known('Scene', origin[param]) : nothing}${this.known('Default', defaults[param])}</div>
        <number-pad .whole=${exact.whole} .signed=${exact.signed} @pad-key=${(event: CustomEvent<PadKey>) => this.type(event.detail)}></number-pad>`}
      ${base && assignable(param) ? html`<setting-sources .param=${param} .label=${label} .sources=${base} .mask=${base.routes[param] ?? 0}
        .amounts=${base.routeAmounts?.[param]} .ranges=${base.routeRanges?.[param]}></setting-sources>` : nothing}
      <p class="about">${advice[param]} <span>${bare ? nothing : `${exact.range}.`}</span></p>`
  }
}
customElements.define('setting-card', SettingCard)
