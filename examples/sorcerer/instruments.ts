import { LitElement, css, html, svg, nothing } from 'lit'
import { live } from 'lit/directives/live.js'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import { brassFace, position, setting } from '@sorcerersimulator/sdk/metal'

let gestureId = 0
const steps = Array.from(
  { length: 41 },
  (_, i) =>
    svg`<path transform="rotate(${i * 7 - 140} 50 50)" d=${i % 5 === 0 ? 'M50 3V12' : 'M50 7V11'} stroke=${i % 5 === 0 ? '#ffe1a1' : '#987344'} stroke-width=${i % 5 === 0 ? 2 : 1.1}/>`,
)
const trim = css`
  :host{display:block;min-width:0;font:13px/1.2 Georgia,serif;color:#fae6bf}
  *{box-sizing:border-box}
  .tag{letter-spacing:.085em;text-transform:uppercase;font-size:11px;color:#ffdfa6;text-shadow:0 1px 1px #100800;font-weight:600;overflow-wrap:anywhere}
  .well{background:linear-gradient(#100c08,#231c14);border:1px solid #906835;border-top-color:#513417;box-shadow:inset 0 2px 4px #030201,0 1px #edba6829;color:var(--jewel,#9de4c0);font:600 15px/1.2 ui-monospace,monospace;font-variant-numeric:tabular-nums;text-shadow:0 0 7px color-mix(in srgb,currentColor 40%,transparent);border-radius:3px}
`

/** The native slider supplies focus, wheel, keyboard and SDK rotary gestures. */
export class BrassDial extends LitElement {
  static override properties = {
    label: {},
    min: { type: Number },
    max: { type: Number },
    value: { type: Number },
    unit: {},
    stops: { attribute: false },
    compact: { type: Boolean, reflect: true },
  }
  declare label: string
  declare min: number
  declare max: number
  declare value: number
  declare unit: string
  declare stops: readonly string[] | undefined
  declare compact: boolean
  private readonly rotary = new RotaryDrag()
  gesture: string | undefined
  constructor() {
    super()
    this.label = 'Value'
    this.min = 0
    this.max = 100
    this.value = 0
    this.unit = ''
    this.compact = false
  }
  static override styles = [
    trim,
    css`
    :host{container-type:inline-size}
    .dial{display:grid;justify-items:center;align-content:start;gap:4px}
    .head{display:block;position:relative;width:min(100%,var(--knob,98px));aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#130f0a 48%,#090805 49% 53%,#231b123d 54% 65%,transparent 66%);isolation:isolate}
    .head:focus-within{outline:2px solid var(--jewel,#ffe29b);outline-offset:1px}
    .head svg,.head canvas,.head input,.index{position:absolute;inset:0;width:100%;height:100%;margin:0}
    .head canvas{filter:drop-shadow(1px 3px 3px #0009)}
    .head input{cursor:ns-resize;opacity:0;touch-action:pan-y;--dial-travel:182}
    .index{transform:rotate(var(--turn));pointer-events:none}
    .index:before,.index:after{content:'';position:absolute}
    .index:before{inset:17% 47% 62%;background:linear-gradient(to right,#251808,#120900 22%,#ffe29a 26% 71%,#281606 76%);box-shadow:0 1px 1px #311c12;clip-path:polygon(50% 0,100% 21%,100% 100%,0 100%,0 21%)}
    .index:after{inset:43%;border-radius:50%;background:radial-gradient(ellipse at 38% 25%,#fff 0 3%,var(--jewel,#6ccead) 22%,#160e0a 82%);box-shadow:0 0 0 1px #190c05,0 0 0 2px #ffdc8b,1px 2px 4px #210d09}
    .tag{min-height:1.3em;text-align:center}
    .well{width:100%;min-width:0;max-width:91px;text-align:center;padding:4px 1px;min-height:31px;appearance:textfield}
    .well::-webkit-inner-spin-button,.well::-webkit-outer-spin-button{-webkit-appearance:none}
    select.well{max-width:none;padding:4px 6px;cursor:pointer;font:17px Georgia,serif;min-height:35px}
    select.well option{background:#231911;color:#ffe4a9}
    .dial:has(select) .tag{justify-self:start}
    .dial:has(select) .head input{--dial-travel:96}
    .well:focus{outline:2px solid #ffdf89}
    :host([compact]) .dial{grid-template-columns:min(45%,80px) minmax(0,1fr);gap:3px 7px;align-items:center}
    :host([compact]) .head{grid-row:1 / span 2}
    :host([compact]) .tag{align-self:end}
    :host([compact]) .well{align-self:start}
    @container(max-width:130px){:host([compact]) .dial{grid-template-columns:1fr}}
    @media(forced-colors:active){.head input{opacity:1}.index,canvas,svg{display:none}}
  `,
  ]
  protected override firstUpdated() {
    const canvas = this.renderRoot.querySelector('canvas')!,
      ctx = canvas.getContext('2d')
    if (!ctx) return
    const { size, data } = brassFace()
    const frame = ctx.createImageData(size, size)
    frame.data.set(data)
    ctx.putImageData(frame, 0, 0)
  }
  override disconnectedCallback() {
    this.gesture = undefined
    this.rotary.end()
    super.disconnectedCallback()
  }
  private publish(value: number) {
    if (!Number.isFinite(value)) return
    const n = Math.max(this.min, Math.min(this.max, Math.round(value)))
    if (n === this.value) return
    this.value = n
    this.dispatchEvent(new CustomEvent('dial-input', { detail: n, composed: true, bubbles: true }))
  }
  private keyboard(event: KeyboardEvent) {
    const amount = event.shiftKey ? 10 : 1
    const page = Math.max(1, Math.round((this.max - this.min) / 10))
    const sizes: Record<string, number> = {
      Home: this.min,
      End: this.max,
      ArrowRight: this.value + amount,
      ArrowUp: this.value + amount,
      ArrowDown: this.value - amount,
      ArrowLeft: this.value - amount,
      PageUp: this.value + page,
      PageDown: this.value - page,
    }
    if (!Object.hasOwn(sizes, event.key)) return
    event.preventDefault()
    this.publish(sizes[event.key]!)
  }
  protected override render() {
    const fraction = position(this.value, this.min, this.max)
    const span = this.max - this.min > 300 ? 10000 : Math.max(1, this.max - this.min)
    const title = 'Drag up or right to increase. Hold Shift for fine control. On touch, drag sideways.'
    return html`<div class="dial"><div class="head" style=${'--turn:' + (fraction * 280 - 140) + 'deg'} title=${title}>
    <svg viewBox="0 0 100 100" aria-hidden="true">
    <path d="M22.7 82.6 A42.5 42.5 0 1 1 77.3 82.6" stroke="#674c28" stroke-width="1" fill="none"/>
    ${steps}
    <path d="M25.6 79.1 A38 38 0 1 1 74.4 79.1" pathLength="1" stroke="var(--jewel,#9de4c0)" stroke-width="2" stroke-dasharray=${fraction + ' 1'} fill="none"/>
    <path d="M50 87l4 5-4 5-4-5z" fill="#e1b464" />
    </svg>
    <canvas width="200" height="200" aria-hidden="true"></canvas><div class="index"></div>
    <input type="range" aria-label=${this.label + ' dial'} min="0" max=${span} step="1"
     .value=${live(String(Math.round(fraction * span)))} aria-valuetext=${this.stops?.[this.value] ?? this.value + ' ' + this.unit}
     @keydown=${this.keyboard}
     @pointerdown=${(e: PointerEvent) => {
       if (e.button === 0 && !e.ctrlKey) {
         this.gesture = 'rotary-' + ++gestureId
         this.rotary.start(e, fraction * span)
       }
     }}
     @pointermove=${(e: PointerEvent) => this.rotary.move(e)}
     @pointerup=${(e: PointerEvent) => this.rotary.move(e)}
     @lostpointercapture=${(e: PointerEvent) => {
       this.rotary.end(e)
       this.gesture = undefined
     }}
     @wheel=${(e: WheelEvent) => this.rotary.wheel(e)}
     @input=${(e: Event) => this.publish(setting((e.target as HTMLInputElement).valueAsNumber / span, this.min, this.max))}>
    </div>
    <label class="tag" for="amount">${this.label}${this.unit ? ' ' + this.unit : ''}</label>
    ${
      this.stops
        ? html`<select id="amount" class="well" @change=${(e: Event) => this.publish((e.target as HTMLSelectElement).selectedIndex)}>
      ${this.stops.map((label, i) => html`<option .selected=${live(i === this.value)}>${label}</option>`)}
    </select>`
        : html`<input class="well" id="amount" type="number" required min=${this.min} max=${this.max} step="1" .value=${live(String(this.value))}
     @keydown=${(e: KeyboardEvent) => {
       const input = e.target as HTMLInputElement
       if (e.key === 'Escape' || e.key === 'Enter') {
         e.stopPropagation()
         e.preventDefault()
         if (e.key === 'Escape') input.value = String(this.value)
         input.blur()
       }
     }}
     @change=${(e: Event) => {
       const input = e.target as HTMLInputElement
       if (input.checkValidity()) this.publish(input.valueAsNumber)
       else {
         input.reportValidity()
         input.value = String(this.value)
       }
     }}>`
    }
    </div>`
  }
}

const ticks = Array.from(
  { length: 31 },
  (_, i) =>
    svg`<path transform="rotate(${i * 3.6 - 54} 90 79)" d=${i % 5 === 0 ? 'M90 12v10' : 'M90 14v5'} stroke=${i > 24 ? '#ad3520' : '#4a2a12'} stroke-width=${i % 5 === 0 ? 1.7 : 0.95}/>`,
)

/** Analogue face with a selectable exact reading. */
export class BrassMeter extends LitElement {
  static override properties = { label: {}, value: { type: Number }, max: { type: Number }, unit: {} }
  declare label: string
  declare value: number
  declare max: number
  declare unit: string
  constructor() {
    super()
    this.label = 'Load'
    this.value = 0
    this.max = 100
    this.unit = ''
  }
  static override styles = [
    trim,
    css`
    :host{display:grid;text-align:center;gap:6px}
    .body{position:relative;background:linear-gradient(145deg,#603617,#ffdc87 17%,#77502d 31%,#46200d 62%,#d9a55a 85%,#53351c);padding:4px;border-radius:10px 10px 5px 5px;box-shadow:0 3px 5px #080502b3,inset 0 1px #fae2a366}
    .face{position:relative;overflow:hidden;border-radius:6px 6px 3px 3px;background:radial-gradient(ellipse at 50% 100%,#fff3c0,#ebca88 65%,#bc8542);box-shadow:inset 0 2px 9px #3e1704,inset 0 0 0 2px #2d160a}
    svg{width:100%;display:block}
    .face:after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(137deg,#fff2 9%,#fff3 26%,transparent 26.6%,transparent 31%,#fff2 32%,transparent 52%)}
    .needle{transform-origin:90px 79px;transform:rotate(var(--bearing));transition:transform .3s cubic-bezier(.21,1.26,.48,1)}
    .tag{font-size:12px}
    .read{display:flex;gap:5px;flex-wrap:wrap;justify-content:center;align-items:center}
    .well{font-size:13px;line-height:1.4;padding:1px 6px}
    @media(prefers-reduced-motion:reduce){.needle{transition:none}}
  `,
  ]
  protected override render() {
    const amount = this.max > 0 ? Math.min(1, Math.max(0, this.value / this.max)) : 0
    return html`<div class="body" aria-hidden="true"><div class="face">
    <svg viewBox="0 0 180 82"><path d="M36 40Q90 -17 144 40" stroke="#7e4e22" stroke-width=".7" fill="none"/>
    <path d="M35 39.2A68 68 0 0 1 126.4 21.6" stroke="#664019" stroke-width="1.2" fill="none"/>
    <path d="M126.4 21.6A68 68 0 0 1 145 39.2" stroke="#a02a12" stroke-width="3" fill="none"/>
    ${ticks}<g fill="#553016" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="13">
    <text x="25" y="54">0</text><text x="90" y="36">½</text><text x="153" y="54">${this.max}</text></g>
    <path d="M14 68h36l6-4 6 4h9m38 0h9l6-4 6 4h36" fill="none" stroke="#936028"/>
    <path class="needle" d="M88 81L89.4 12H90.6L92 81Z" fill="#87221a" style=${'--bearing:' + (amount * 108 - 54) + 'deg'}/>
    <circle cx="90" cy="79" r="9" fill="#311d10" stroke="#ab803d" stroke-width="2"/><circle cx="90" cy="79" r="4" fill="#97652d"/>
    </svg></div></div><div class="read"><span class="tag">${this.label}</span><span class="well">${this.value} / ${this.max}${this.unit ? ' ' + this.unit : nothing}</span></div>`
  }
}

export function defineInstruments() {
  if (!customElements.get('brass-dial')) customElements.define('brass-dial', BrassDial)
  if (!customElements.get('brass-meter')) customElements.define('brass-meter', BrassMeter)
}
export function dial(
  label: string,
  value: number,
  change: (n: number, group?: string) => void,
  min = 0,
  max = 999,
  compact = false,
) {
  return html`<brass-dial .label=${label} .value=${live(value)} .min=${min} .max=${max} .compact=${compact}
    @dial-input=${(e: CustomEvent<number>) => change(e.detail, (e.currentTarget as BrassDial).gesture)}></brass-dial>`
}
export const meter = (label: string, value: number, max: number, unit = '') =>
  html`<brass-meter .label=${label} .value=${value} .max=${max} .unit=${unit}></brass-meter>`

/** A detent for each named stop. The selected index is zero-based. */
export function selector(
  label: string,
  stops: readonly string[],
  selected: number,
  change: (index: number, group?: string) => void,
) {
  if (!stops.length) return nothing
  if (stops.length === 1) return html`<strong>${label} · ${stops[0]}</strong>`
  return html`<brass-dial compact .label=${label} .stops=${stops} .value=${live(selected)} .min=${0} .max=${stops.length - 1}
    @dial-input=${(e: CustomEvent<number>) => change(e.detail, (e.currentTarget as BrassDial).gesture)}></brass-dial>`
}
