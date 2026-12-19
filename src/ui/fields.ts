import { LitElement, css, html, nothing, type PropertyDeclarations } from 'lit'
import { advice } from './advice'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { assignable, channels, type Channel } from '../sim/modulation'
import { icon, type Icon } from './icons'
import { shared } from './shared'

export const lfoColors: Record<Channel, string> = {
  A: 'var(--aqua)',
  B: '#ffb471',
  C: '#c9a4ff',
  D: '#ffe675',
}
type SettingKey<T> = { [K in keyof Settings]: Settings[K] extends T ? K : never }[keyof Settings]

export function emit<T>(node: Element, name: string, detail: T) {
  node.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
}

export class FlowSlider extends LitElement {
  static override properties = { mask: { type: Number }, param: { type: String }, value: { type: Number } }
  declare mask: number
  declare param: Parameter
  declare value: number
  static override styles = css`
    :host {
      display: block;
      font-size: 13px;
    }
    .row {
      display: flex;
      gap: 4px;
      align-items: center;
    }
    .row button {
      font: 600 10px system-ui;
      border: 1px solid #ffffff42;
      border-radius: 5px;
      flex: none;
      height: 19px;
      width: 19px;
      cursor: pointer;
      background: #0b141893;
      color: #c5d5d8;
      padding: 0;
    }
    .row button[aria-pressed='true'] {
      background: var(--signal);
      border-color: var(--signal);
      box-shadow: 0 0 6px color-mix(in srgb, var(--signal) 45%, transparent);
      color: #0b1514;
    }
    .row button:hover {
      border-color: white;
    }
    label {
      flex: 1;
      display: flex;
      align-items: baseline;
      min-width: 0;
      gap: 4px;
      justify-content: space-between;
      line-height: 19px;
    }
    label span {
      overflow-wrap: anywhere;
    }
    output {
      white-space: nowrap;
      color: var(--aqua);
      font-size: 12px;
      font-weight: 550;
      font-variant-numeric: tabular-nums;
    }
    input {
      appearance: none;
      height: 20px;
      cursor: pointer;
      width: 100%;
      display: block;
      margin: 3px 0 0;
      background: transparent;
      accent-color: var(--aqua);
    }
    input::-webkit-slider-runnable-track {
      background: linear-gradient(90deg, var(--aqua) var(--fill), #ffffff29 var(--fill));
      height: 4px;
      border-radius: 6px;
    }
    input::-moz-range-track {
      background: linear-gradient(90deg, var(--aqua) var(--fill), #ffffff29 var(--fill));
      height: 4px;
      border-radius: 6px;
    }
    input::-webkit-slider-thumb {
      appearance: none;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: var(--aqua);
      margin-top: -4px;
      box-shadow:
        0 0 0 2px #142724,
        0 0 10px #51ffcc70;
    }
    input::-moz-range-thumb {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: var(--aqua);
      border: 2px solid #142724;
    }
    input:hover::-webkit-slider-thumb {
      background: white;
      transform: scale(1.14);
    }
  `
  protected override render() {
    const [label, min, max, step, unit] = controls[this.param]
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
    return html`<div class="row">
        <label data-tip=${advice[this.param]} for="v"
          ><span>${label}</span><output>${display}</output></label
        >${assignable(this.param) ? channels.map((letter, i) => html`<button style=${'--signal:' + lfoColors[letter]} aria-label=${`LFO ${letter} · ${label}`} title=${`Map ${label} to LFO ${letter}`} aria-pressed=${!!(this.mask & (1 << i))} @click=${() => emit(this, 'map-lfo', { key: this.param, bit: 1 << i })}>${letter}</button>`) : ''}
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
      />`
  }
}
customElements.define('flow-slider', FlowSlider)

export class FlowSelect extends LitElement {
  static override properties = { label: {}, field: {}, value: {}, options: { attribute: false } }
  declare label: string
  declare field: SettingKey<string>
  declare value: string
  declare options: readonly string[]
  static override styles = css`
    label {
      display: block;
      color: #d2deda;
      font-size: 13px;
    }
    div {
      display: flex;
      align-items: center;
      position: relative;
      margin-top: 9px;
    }
    select {
      appearance: none;
      border: 1px solid #ffffff21;
      border-radius: 9px;
      background: #ffffff0d;
      color: #f5fffc;
      cursor: pointer;
      padding: 0 32px 0 12px;
      width: 100%;
      height: 40px;
      font: inherit;
      font-size: 14px;
      font-weight: 500;
    }
    option {
      background: hsl(var(--tint) 11%);
    }
    select:hover {
      background: #ffffff18;
    }
    select:focus-visible {
      outline: 2px solid var(--aqua);
    }
    svg {
      position: absolute;
      pointer-events: none;
      right: 12px;
    }
    svg:first-child {
      left: 12px;
      color: var(--aqua);
    }
    svg + select {
      padding-left: 40px;
    }
  `
  protected override render() {
    return html`<label data-tip=${advice[this.field]}
      >${this.label}
      <div>
        ${this.field === 'liquid' ? icon('droplet', 18) : ''}
        <select
          aria-label=${this.label}
          aria-description=${advice[this.field]}
          @change=${(e: Event) => emit(this, 'tune', { [this.field]: (e.target as HTMLSelectElement).value })}
        >
          ${this.options.map((o) => html`<option ?selected=${o === this.value}>${o}</option>`)}</select
        >${icon('down', 16)}
      </div></label
    >`
  }
}
customElements.define('flow-select', FlowSelect)

// Keep the controls in the owning panel's shadow root so layout, focus and
// composed tune/map-lfo events work the same in standalone and nested panels.
export abstract class SettingsPanel extends LitElement {
  static override properties: PropertyDeclarations = { settings: { attribute: false } }
  declare settings: Settings

  static override styles = [
    shared,
    css`
      .replay {
        padding: 9px;
        color: var(--aqua);
        border: 1px solid #ffffff29;
      }
      .toggle {
        justify-content: space-between;
        font-size: 13px;
      }
      .toggle.with-switch {
        background: none;
        color: inherit;
      }
      .switch {
        display: flex;
        width: 30px;
        border-radius: 12px;
        background: #ffffff31;
        padding: 3px;
      }
      .switch:before {
        content: '';
        width: 12px;
        height: 12px;
        background: #e8eeee;
        border-radius: 50%;
      }
      [aria-pressed='true'] .switch {
        justify-content: end;
        background: var(--aqua);
      }
      [aria-pressed='true'] .switch:before {
        background: #142020;
      }
      small {
        font-size: 12px;
        line-height: 1.55;
        color: #b2caca;
      }
    `,
  ]

  protected tune(patch: Partial<Settings>) {
    emit(this, 'tune', patch)
  }

  protected sliders(...keys: Parameter[]) {
    return keys.map(
      (key) =>
        html`<flow-slider
          .param=${key}
          .mask=${this.settings.routes[key] ?? 0}
          .value=${this.settings[key]}
        ></flow-slider>`,
    )
  }

  protected select(label: string, field: SettingKey<string>, options: readonly string[]) {
    return html`<flow-select
      .label=${label}
      .field=${field}
      .options=${options}
      .value=${this.settings[field]}
    ></flow-select>`
  }

  protected toggle(
    label: string,
    field: SettingKey<boolean>,
    options: { icon?: Icon; text?: boolean } = {},
  ) {
    const on = this.settings[field]
    return html`<button
      class=${options.text ? 'toggle' : 'toggle with-switch'}
      aria-label=${label}
      data-tip=${advice[field]}
      aria-description=${advice[field]}
      aria-pressed=${on}
      @click=${() => this.tune({ [field]: !on })}
    >
      ${options.icon ? icon(options.icon, 19) : nothing} ${label}
      ${options.text ? html`<span>${on ? 'On' : 'Off'}</span>` : html`<span class="switch"></span>`}
    </button>`
  }
}
