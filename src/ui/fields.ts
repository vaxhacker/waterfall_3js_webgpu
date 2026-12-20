import { isMacro } from '../sim/macro-dials'
import { macroLabel } from '../sim/macros'
import { desktopFor } from '../sim/desktops'
import { choices, isChoice, isSwitch, switches, sliderLabel } from './catalog'
import './precise-value'
import './route-range'
import focusStyles from './styles/focus.css'
import sliderStyles from './styles/slider.css'
import selectStyles from './styles/select.css'
import settingsStyles from './styles/settings.css'
import { foundation } from './foundation'
import { LitElement, html, nothing, type TemplateResult, type PropertyDeclarations } from 'lit'
import { advice } from './advice'
import { controls, type Parameter, type RouteRange, type Settings } from '../sim/settings'
import { assignable, channels, type Channel } from '../sim/modulation'
import { icon, type Icon } from './icons'

export const lfoColors: Record<Channel, string> = {
  A: 'var(--aqua)',
  B: '#ffb471',
  C: '#c9a4ff',
  D: '#ffe675',
}
export type SettingKey<T> = { [K in keyof Settings]: Settings[K] extends T ? K : never }[keyof Settings]
export type Field = SettingKey<number | string | boolean>

export function emit<T>(node: Element, name: string, detail: T) {
  node.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
}

export class FlowSlider extends LitElement {
  static override properties = {
    mask: { type: Number },
    param: { type: String },
    value: { type: Number },
    label: {},
    compact: { type: Boolean },
    mapping: { state: true },
    amounts: { attribute: false },
    ranges: { attribute: false },
    sources: { attribute: false },
    editing: { state: true },
  }
  declare mask: number
  declare param: Parameter
  declare value: number
  declare label: string | undefined
  declare compact: boolean
  declare mapping: boolean
  declare amounts?: Partial<Record<number, number>>
  declare ranges?: Partial<Record<number, RouteRange>>
  declare sources?: Settings
  declare private editing: number
  private hold = 0
  private held = false

  private cancelHold() {
    clearTimeout(this.hold)
  }
  override disconnectedCallback() {
    this.cancelHold()
    super.disconnectedCallback()
  }
  private async openAmount(bit: number) {
    this.cancelHold()
    this.editing = bit
    await this.updateComplete
    this.renderRoot.querySelector<HTMLInputElement>('.amount input')?.focus()
  }
  private closeAmount() {
    this.renderRoot.querySelector<HTMLButtonElement>(`[data-bit="${this.editing}"]`)?.focus()
    this.editing = 0
  }
  private routeButton(label: string, bit: number, channel?: Channel) {
    const name = channel ? 'LFO ' + channel : 'Sidechain'
    const color = channel ? lfoColors[channel] : '#fa91bc'
    const amount = Math.round((this.amounts?.[bit] ?? 1) * 100)
    return html`<button
      class=${channel ? '' : 'sidechain'}
      style=${'--signal:' + color}
      data-bit=${bit}
      aria-label=${name + ' · ' + label}
      aria-keyshortcuts="ArrowDown"
      aria-expanded=${this.editing === bit}
      aria-pressed=${!!(this.mask & bit)}
      data-tip=${'Amount ' + amount + '%. Click to toggle. Hold or press ↓ to adjust.'}
      aria-description="Click to toggle. Hold or press the down arrow to adjust the amount."
      @pointerdown=${(e: PointerEvent) => {
        this.cancelHold()
        this.held = false
        if (e.button === 0 && e.isPrimary)
          this.hold = window.setTimeout(() => {
            this.held = true
            void this.openAmount(bit)
          }, 440)
      }}
      @pointerup=${this.cancelHold}
      @pointerleave=${this.cancelHold}
      @pointercancel=${this.cancelHold}
      @contextmenu=${(e: Event) => {
        e.preventDefault()
        this.held = true
        void this.openAmount(bit)
      }}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault()
          e.stopPropagation()
          void this.openAmount(bit)
        }
      }}
      @click=${(e: MouseEvent) => {
        this.cancelHold()
        if (this.held && e.detail) return
        this.editing = 0
        emit(this, 'map-lfo', { key: this.param, bit })
      }}
    >
      ${channel ?? '●'}
    </button>`
  }
  private amountEditor(label: string) {
    const bit = this.editing
    const name = bit === 16 ? 'Sidechain' : 'LFO ' + channels[Math.log2(bit)]
    const value = Math.round((this.amounts?.[bit] ?? 1) * 100)
    return html`<div
      class="amount"
      @keydown=${(e: KeyboardEvent) => {
        e.stopPropagation()
        if (e.key === 'Escape' || e.key === 'Enter') {
          e.preventDefault()
          this.closeAmount()
        }
      }}
    >
      <div class="row">
        <label for="amt">${name} amount <output>${value}%</output></label>
        <button class="map" aria-label="Close amount" @click=${this.closeAmount}>${icon('close', 14)}</button>
      </div>
      <input
        id="amt"
        type="range"
        min="-100"
        max="100"
        step="1"
        .value=${String(value)}
        aria-description="Set the strength of this connection. Negative values reverse the signal."
        aria-label=${name + ' amount · ' + label}
        aria-valuetext=${value + '%'}
        style="--fill:${(value + 100) / 2}%"
        @input=${(e: Event) =>
          emit(this, 'route-amount', {
            key: this.param,
            bit,
            amount: (e.currentTarget as HTMLInputElement).valueAsNumber / 100,
          })}
      />
      <route-range
        .param=${this.param}
        .range=${this.ranges?.[bit]}
        .mic=${bit === 16}
        .depth=${bit === 16 ? this.sources?.chainDepth : this.sources?.[`depth${channels[Math.log2(bit)]!}`]}
        @edit-range=${(e: CustomEvent<RouteRange | null>) => emit(this, 'route-amount', { key: this.param, bit, amount: this.amounts?.[bit] ?? 1, range: e.detail })}
      >
      </route-range>
    </div>`
  }
  static override styles = [focusStyles, sliderStyles]
  protected override render() {
    const [name, min, max, step, unit] = controls[this.param]
    const label = this.label ?? name
    const value = this.value
    const log = this.param === 'viscosity'
    const pct = log ? Math.log(value / min) / Math.log(max / min) : (value - min) / (max - min)
    const digits = String(step).split('.')[1]?.length ?? 0
    const display = value.toFixed(digits) + (unit === '%' || unit === '×' ? '' : ' ') + unit
    const set = (event: Event) => {
      const x = (event.target as HTMLInputElement).valueAsNumber
      const raw = log ? min * (max / min) ** (x / 1000) : x
      emit(this, 'tune', { [this.param]: Number(raw.toFixed(digits)) })
    }
    const mappable = assignable(this.param)
    const mapped = [...channels, 'Sidechain'].filter((_, i) => this.mask & (1 << i)).join(', ')
    const routing =
      !mappable || (this.compact && !this.mapping)
        ? nothing
        : html`<div class="channels ${this.compact ? 'routing' : ''}">
            ${this.compact ? 'LFO' : nothing}
            ${channels.map((letter, i) => this.routeButton(label, 1 << i, letter))}
            ${this.routeButton(label, 16)}
          </div>`
    return html`<div class="row">
        <label data-tip=${advice[this.param]} for="v"><span>${label}</span></label>
        <precise-value .param=${this.param} .value=${value} .text=${display} .label=${label}></precise-value>
        ${
          !mappable
            ? nothing
            : !this.compact
              ? routing
              : html`<button
                  class=${mapped ? 'map active' : 'map'}
                  aria-label=${'Map LFO · ' + label}
                  aria-expanded=${!!this.mapping}
                  aria-description=${
                    (mapped ? 'Mapped to ' + mapped + '. ' : '') +
                    'Choose A–D to animate this setting or the dot to follow sound. Hold a source to adjust its strength.'
                  }
                  @click=${() => {
                    this.mapping = !this.mapping
                    this.editing = 0
                  }}
                >
                  ${icon('math', 17)}
                </button>`
        }
        <slot></slot>
      </div>
      <input
        id="v"
        type="range"
        min=${log ? 0 : min}
        max=${log ? 1000 : max}
        step=${log ? 1 : step}
        .value=${String(log ? Math.round(pct * 1000) : value)}
        aria-valuetext=${display}
        data-tip=${advice[this.param]}
        aria-description=${advice[this.param]}
        style="--fill:${pct * 100}%"
        @input=${set}
      />
      ${this.compact ? routing : nothing} ${mappable && this.editing ? this.amountEditor(label) : nothing}`
  }
}
customElements.define('flow-slider', FlowSlider)

export class FlowSelect extends LitElement {
  static override properties = { label: {}, field: {}, value: {}, options: { attribute: false } }
  declare label: string
  declare field: SettingKey<string>
  declare value: string
  declare options: readonly string[]
  static override styles = [focusStyles, selectStyles]
  private readonly option = (o: string) =>
    html`<option value=${o} ?selected=${o === this.value}>${(this.field === 'liquid' || this.field === 'liquidB') && o === 'Liquid metal' ? 'Mercury · Liquid metal' : o}</option>`
  private choices() {
    if (this.field !== 'theme') return this.options.map(this.option)
    const groups = new Map<string, string[]>()
    for (const value of this.options) {
      const key = desktopFor(value)?.group ?? 'Glass'
      const list = groups.get(key) ?? []
      list.push(value)
      groups.set(key, list)
    }
    return Array.from(
      groups,
      ([label, list]) => html`<optgroup label=${label}>${list.map(this.option)}</optgroup>`,
    )
  }
  protected override render() {
    return html`<div class="row">
        <label data-tip=${advice[this.field]} for="v">${this.label}</label><slot></slot>
      </div>
      <div class="input" data-tip=${advice[this.field]}>
        ${this.field === 'liquid' ? icon('droplet', 18) : ''}
        <select
          id="v"
          aria-label=${this.label}
          aria-description=${advice[this.field]}
          @change=${(e: Event) => emit(this, 'tune', { [this.field]: (e.target as HTMLSelectElement).value })}
        >
          ${this.choices()}</select
        >${icon('down', 16)}
      </div>`
  }
}
customElements.define('flow-select', FlowSelect)

// Keep the controls in the owning panel's shadow root so layout, focus and
// composed tune/map-lfo events work the same in standalone and nested panels.
export abstract class SettingsPanel extends LitElement {
  static override properties: PropertyDeclarations = {
    settings: { attribute: false },
    pins: { attribute: false },
    compactSliders: { type: Boolean },
  }
  declare settings: Settings
  declare pins: readonly Field[] | undefined
  declare compactSliders?: boolean

  static override styles = [...foundation, settingsStyles]

  protected control(key: Field) {
    if (isChoice(key)) return this.select(choices[key][0], key, choices[key][1])
    if (isSwitch(key)) return this.toggle(switches[key], key)
    return this.slider(key, isMacro(key) ? macroLabel(this.settings, key) : sliderLabel(key))
  }
  protected tune(patch: Partial<Settings>) {
    emit(this, 'tune', patch)
  }

  protected pin(field: Field, label: string) {
    if (!this.pins) return nothing
    const pinned = this.pins.includes(field)
    const action = (pinned ? 'Unpin ' : 'Pin ') + label
    return html`<button
      class="pin"
      aria-label=${action}
      aria-description=${pinned ? 'Remove this shortcut from Favorites.' : 'Keep this control in Favorites across scenes.'}
      aria-pressed=${pinned}
      @click=${(e: Event) => emit(e.currentTarget as Element, 'pin-setting', field)}
    >
      ${icon('pin', 15)}
    </button>`
  }

  protected slider(key: Parameter, label: string = controls[key][0], action?: TemplateResult) {
    return html`<flow-slider
      .param=${key}
      .label=${label}
      .compact=${!!this.pins || !!this.compactSliders}
      .mask=${this.settings.routes[key] ?? 0}
      .amounts=${this.settings.routeAmounts?.[key]}
      .ranges=${this.settings.routeRanges?.[key]}
      .sources=${this.settings}
      .value=${this.settings[key]}
      >${action}${this.pin(key, label)}</flow-slider
    >`
  }

  protected sliders(...keys: Parameter[]) {
    return keys.map((key) => this.slider(key))
  }

  protected select(label: string, field: SettingKey<string>, options: readonly string[]) {
    return html`<flow-select
      .label=${label}
      .field=${field}
      .options=${options}
      .value=${this.settings[field]}
      >${this.pin(field, label)}</flow-select
    >`
  }

  protected toggle(label: string, field: SettingKey<boolean>, options: { icon?: Icon; text?: boolean } = {}) {
    const on = this.settings[field]
    const toggle = html`<button
      class=${options.text ? 'toggle' : 'toggle with-switch'}
      aria-label=${label}
      data-setting=${field}
      data-tip=${advice[field]}
      aria-description=${advice[field]}
      aria-pressed=${on}
      @click=${() => this.tune({ [field]: !on })}
    >
      ${options.icon ? icon(options.icon, 19) : nothing} ${label}
      ${options.text ? html`<span>${on ? 'On' : 'Off'}</span>` : html`<span class="switch"></span>`}
    </button>`
    return this.pins ? html`<div class="toggle-row">${toggle}${this.pin(field, label)}</div>` : toggle
  }
}
