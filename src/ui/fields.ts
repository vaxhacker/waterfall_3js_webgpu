import { LitElement, css, html } from 'lit'
import { advice } from './advice'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { assignable } from '../sim/modulation'
import { icon } from './icons'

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
      gap: 6px;
      align-items: center;
    }
    .row button {
      font: 600 10px system-ui;
      border: 1px solid #ffffff42;
      border-radius: 50%;
      height: 18px;
      width: 18px;
      cursor: pointer;
      background: #0b141893;
      color: #c5d5d8;
      padding: 0;
    }
    .row button[aria-pressed='true'] {
      background: var(--aqua);
      color: #0b1514;
    }
    .row button:last-child[aria-pressed='true'] {
      background: #ffb471;
    }
    .row button:hover {
      border-color: white;
    }
    label {
      flex: 1;

      display: flex;
      align-items: baseline;
      justify-content: space-between;
      line-height: 19px;
    }
    output {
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
      background: #74f4dc;
      margin-top: -4px;
      box-shadow:
        0 0 0 2px #142724,
        0 0 10px #51ffcc70;
    }
    input::-moz-range-thumb {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #74f4dc;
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
        >${assignable(this.param) ? ['A', 'B'].map((letter, i) => html`<button aria-label=${`LFO ${letter} · ${label}`} title=${`Map ${label} to LFO ${letter}`} aria-pressed=${!!(this.mask & (1 << i))} @click=${() => emit(this, 'map-lfo', { key: this.param, bit: 1 << i })}>${letter}</button>`) : ''}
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
  declare field: Exclude<keyof Settings, 'routes'>
  declare value: string
  declare options: readonly string[]
  static override styles = css`
    .row {
      display: flex;
      gap: 6px;
      align-items: center;
    }
    .row button {
      font: 600 10px system-ui;
      border: 1px solid #ffffff42;
      border-radius: 50%;
      height: 18px;
      width: 18px;
      cursor: pointer;
      background: #0b141893;
      color: #c5d5d8;
      padding: 0;
    }
    .row button[aria-pressed='true'] {
      background: var(--aqua);
      color: #0b1514;
    }
    .row button:last-child[aria-pressed='true'] {
      background: #ffb471;
    }
    .row button:hover {
      border-color: white;
    }
    label {
      flex: 1;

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
      background: #12201f;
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
