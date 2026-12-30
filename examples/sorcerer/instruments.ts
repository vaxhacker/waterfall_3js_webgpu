import { LitElement, css, html, svg, nothing } from 'lit'
import { live } from 'lit/directives/live.js'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import { brassFace, position, setting } from '@sorcerersimulator/sdk/metal'

let gestureId = 0
const turn = (fraction: number) => fraction * 280 - 140
function graduations(count: number) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const major = count <= 12 || i === count || i % 5 === 0
    return svg`<path transform="rotate(${turn(i / count)} 50 50)"
      d=${major ? 'M50 2.5L51.6 5.5 50 9.5 48.4 5.5Z' : 'M49.4 5H50.6V9H49.4Z'}
      fill=${major ? '#ffe2a2' : '#c49760'}/>`
  })
}
const steps = graduations(40)
const trim = css`
  :host{display:block;min-width:0;font:13px/1.2 Georgia,serif;color:#fae6bf}
  *{box-sizing:border-box}
  .tag{letter-spacing:.085em;text-transform:uppercase;font-size:11px;color:#ffdfa6;text-shadow:0 1px 1px #100800;font-weight:600;overflow-wrap:anywhere}
  .well{background:linear-gradient(#100c08,#231c14);border:1px solid #906835;border-top-color:#513417;box-shadow:inset 0 2px 4px #030201,0 1px #edba6829;color:var(--jewel,#9de4c0);font:600 15px/1.2 ui-monospace,monospace;font-variant-numeric:tabular-nums;text-shadow:0 0 7px color-mix(in srgb,currentColor 40%,transparent);border-radius:3px}
  .read,.read .well,.tag,input.well{-webkit-user-select:text;user-select:text}
  ::selection{background:#f8cd7b;color:#171008;text-shadow:none}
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
  private pointer: number | undefined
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
    .dial{display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;align-content:start;gap:4px}
    .head{display:block;position:relative;width:min(100%,var(--knob,98px));aspect-ratio:1;border-radius:50%;isolation:isolate;
      background:radial-gradient(circle,#100c08 50%,#060403 55%,#19130e 56% 67%,transparent 68%)}
    .head:focus-within{outline:2px solid var(--jewel,#ffe29b);outline-offset:1px}
    .head svg,.head canvas,.head input,.index{position:absolute;inset:0;width:100%;height:100%;margin:0}
    .head svg{pointer-events:none;user-select:none}
    .head canvas{filter:drop-shadow(1px 2px 2px #000a)}
    .head input{cursor:ns-resize;opacity:0;touch-action:pan-y;--dial-travel:182}
    .head:has(:active) canvas{filter:drop-shadow(0 1px 1px #000a) brightness(1.1)}
    .index{transform:rotate(var(--turn));pointer-events:none;background:
      radial-gradient(circle at 36% 50%,#efc87a 1.3%,#190f0999 1.9%,transparent 2.5%),
      radial-gradient(circle at 64% 50%,#efc87a 1.3%,#190f0999 1.9%,transparent 2.5%),
      radial-gradient(circle at 50% 64%,#efc87a 1.3%,#190f0999 1.9%,transparent 2.5%)}
    .index:before,.head:after{content:'';position:absolute;pointer-events:none}
    .index:before{inset:11.5% 46% 61%;
      background:linear-gradient(to right,#5b3916,#130c05 25%,#fff5cd 28%,var(--jewel,#9de4c0) 70%,#100b04 73%,#3c210e);
      clip-path:polygon(50% 0,100% 25%,87% 92%,50% 100%,13% 92%,0 25%)}
    .head:after{inset:43%;border-radius:50%;background:radial-gradient(ellipse at 35% 23%,#fff 0 5%,transparent 25%),
      radial-gradient(ellipse at 47% 78%,var(--jewel,#9de4c0),var(--enamel,#145544) 55%,#070905 79%);
      box-shadow:0 0 0 1px #190c05,0 0 0 2px #ffdc8b,1px 2px 4px #210d09}
    .tag{min-height:1.3em;text-align:center}
    .well{width:100%;min-width:0;max-width:91px;text-align:center;padding:4px 1px;min-height:33px;font-size:16px}
    input.well{appearance:textfield}
    .well::-webkit-inner-spin-button,.well::-webkit-outer-spin-button{-webkit-appearance:none}
    select.well{max-width:none;padding:4px 6px;cursor:pointer;font:17px Georgia,serif;min-height:37px;text-align:start;text-overflow:ellipsis}
    select.well option{background:#231911;color:#ffe4a9}
    .dial:has(select) .tag{justify-self:start}
    .dial:has(select) .head input{--dial-travel:96}
    .well:focus{outline:2px solid #ffdf89}
    :host([compact]) .dial{grid-template-columns:min(45%,80px) minmax(0,1fr);gap:3px 7px;align-items:center}
    :host([compact]) .head{grid-row:1 / span 2}
    :host([compact]) .tag{align-self:end}
    :host([compact]) .well{align-self:start}
    @container(max-width:130px){:host([compact]) .dial{grid-template-columns:minmax(0,1fr)}:host([compact]) .head{grid-row:auto}}
    @container(max-width:88px){.limits{display:none}}
    @media(pointer:coarse){.dial .well{min-height:40px}}
    @media(forced-colors:active){.head input{opacity:1}.index,.head:after,canvas,svg{display:none}}
  `,
  ]
  protected override firstUpdated() {
    const canvas = this.renderRoot.querySelector('canvas')!,
      ctx = canvas.getContext('2d')
    if (!ctx) return
    const { size, data } = brassFace()
    canvas.width = canvas.height = size
    ctx.putImageData(new ImageData(data, size, size), 0, 0)
  }
  override disconnectedCallback() {
    this.finish()
    super.disconnectedCallback()
  }
  private finish(event?: PointerEvent) {
    if (event && event.pointerId !== this.pointer) return
    if (event?.type === 'pointerup') this.rotary.move(event)
    this.rotary.end()
    this.pointer = undefined
    this.gesture = undefined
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
    event.stopPropagation()
    this.publish(sizes[event.key]!)
  }
  protected override render() {
    const fraction = position(this.value, this.min, this.max)
    const span = this.max - this.min
    // Preserve individual integers even at the compressed end of a 9999-point health dial.
    const scaled = span > 300
    const trackMax = scaled ? 100000 : this.max
    const track = (n: number) => (scaled ? position(n, this.min, this.max) * trackMax : n)
    const title =
      'Drag up or right to increase. Shift slows a drag. On touch, drag sideways. Use arrows for one step, Shift and arrows for ten.'
    return html`<div class="dial"><div class="head" style=${'--turn:' + turn(fraction) + 'deg'} title=${title}>
    <svg viewBox="0 0 100 100" aria-hidden="true">
    <path d="M18.82 87.15A48.5 48.5 0 1 1 81.18 87.15" stroke="#9e7340" stroke-width=".85" fill="none"/>
    ${Number.isInteger(span) && span > 0 && span <= 32 ? graduations(span) : steps}
    <path d="M25.57 79.11A38 38 0 1 1 74.43 79.11" stroke="#714d2a" stroke-width="2" fill="none"/>
    <path d="M25.57 79.11A38 38 0 1 1 74.43 79.11" pathLength="1" stroke="var(--jewel,#9de4c0)" stroke-width="2.7" stroke-dasharray=${fraction + ' 1'} fill="none"/>
    <path d="M34 89L44 91L50 87L56 91L66 89L56 93L50 97L44 93Z" fill="#a37439"/>
    <path d="M50 88l3 4-3 4-3-4z" fill="var(--jewel,#e1b464)" />
    ${
      this.stops || this.compact
        ? nothing
        : svg`<g class="limits" fill="#e6c697" font-size="10" font-family="Georgia,serif">
    <text x="1" y="98">${this.min}</text><text x="99" y="98" text-anchor="end">${this.max}</text></g>`
    }
    </svg>
    <canvas aria-hidden="true"></canvas><div class="index"></div>
    <input type="range" aria-label=${this.label + ' dial'} min=${scaled ? 0 : this.min} max=${trackMax} step="1"
     .value=${live(String(Math.round(track(this.value))))} aria-valuetext=${this.stops?.[this.value] ?? (this.value + ' ' + this.unit).trim()}
     aria-description=${scaled ? `Range ${this.min} to ${this.max}. ${title}` : title}
     @keydown=${this.keyboard}
     @pointerdown=${(e: PointerEvent) => {
       if (e.button !== 0 || e.ctrlKey || this.pointer !== undefined) return e.preventDefault()
       this.pointer = e.pointerId
       this.gesture = 'rotary-' + ++gestureId
       this.rotary.start(e, track(this.value), () => {
         // The range takes focus only once a touch has become a turn, not a scroll.
         const draft = this.renderRoot.querySelector<HTMLInputElement>('input.well:focus')
         return draft?.validity.valid ? track(draft.valueAsNumber) : undefined
       })
     }}
     @pointermove=${(e: PointerEvent) => this.rotary.move(e)}
     @pointerup=${this.finish} @pointercancel=${this.finish} @lostpointercapture=${this.finish}
     @wheel=${(e: WheelEvent) => this.rotary.wheel(e)}
     @input=${(e: Event) => {
       const value = (e.currentTarget as HTMLInputElement).valueAsNumber
       this.publish(scaled ? setting(value / trackMax, this.min, this.max) : value)
     }}>
    </div>
    <label class="tag" for="amount">${this.label}${this.unit ? ' ' + this.unit : ''}</label>
    ${
      this.stops
        ? html`<select id="amount" class="well" title=${this.stops[this.value] ?? nothing} @change=${(e: Event) => this.publish((e.target as HTMLSelectElement).selectedIndex)}>
      ${this.stops.map((label, i) => html`<option .selected=${live(i === this.value)}>${label}</option>`)}
    </select>`
        : html`<input class="well" id="amount" type="number" required min=${this.min} max=${this.max} step="1"
     inputmode=${this.min >= 0 ? 'numeric' : nothing} .value=${String(this.value)}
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
       if (input.reportValidity()) this.publish(input.valueAsNumber)
       input.value = String(this.value)
     }}>`
    }
    </div>`
  }
}

const bearing = (fraction: number) => fraction * 108 - 54
function meterTicks(max: number) {
  // Small capacities get a mark for every unit. The pointer and ticks share one pivot.
  const count = Number.isInteger(max) && max >= 4 && max <= 32 && max % 2 === 0 ? max : 20
  return Array.from({ length: count + 1 }, (_, i) => {
    const fraction = i / count
    const major = Number.isInteger(fraction * 4)
    return svg`<path transform="rotate(${bearing(fraction)} 90 79)"
      d=${major ? 'M90 21V33' : 'M90 21V27'} stroke=${fraction >= 0.8 ? '#8c2616' : '#40230f'}
      stroke-width=${major ? 2.2 : 1.25}/>`
  })
}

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
    :host{display:grid;grid-template-columns:minmax(0,1fr);text-align:center;gap:6px;align-content:start}
    .body{position:relative;container-type:inline-size;background:linear-gradient(145deg,#603617,#ffdc87 17%,#77502d 31%,#46200d 62%,#d9a55a 85%,#53351c);padding:4px;border-radius:10px 10px 5px 5px;box-shadow:0 3px 5px #080502b3,inset 0 1px #fae2a366}
    .face{position:relative;overflow:hidden;border-radius:6px 6px 3px 3px;background:radial-gradient(ellipse at 50% 100%,#fff3c0,#ebca88 65%,#bc8542);box-shadow:inset 0 2px 9px #3e1704,inset 0 0 0 2px #2d160a}
    svg{width:100%;display:block;user-select:none}
    .face:after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(137deg,#fff1 9%,#fff2 26%,transparent 26.6%,transparent 31%,#fff2 32%,transparent 52%)}
    .needle{transform-origin:90px 79px;transform:rotate(var(--bearing));transition:transform .3s cubic-bezier(.21,1.26,.48,1)}
    .tag{font-size:12px}
    .read{display:flex;gap:5px;flex-wrap:wrap;justify-content:center;align-items:center}
    .well{font-size:13px;line-height:1.4;padding:1px 6px;overflow-wrap:anywhere;min-width:0}
    @container(max-width:145px){.quarters{display:none}.scale{font-size:16px}}
    @media(forced-colors:active){.body{display:none}.well{border-color:CanvasText}}
    @media(prefers-reduced-motion:reduce){.needle{transition:none}}
  `,
  ]
  protected override render() {
    const amount = this.max > 0 ? Math.min(1, Math.max(0, this.value / this.max)) : 0
    const reading = `${this.value} / ${this.max}${this.unit ? ' ' + this.unit : ''}`
    return html`<div class="body" aria-hidden="true"><div class="face">
    <svg viewBox="0 0 180 82">
    <g class="scale" fill="#43250f" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="14">
      <text x="32" y="42">0</text><text x="90" y="17">${this.max / 2}</text><text x="148" y="42" fill="#7c2012">${this.max}</text>
      ${
        this.max > 0 && this.max <= 100 && this.max % 4 === 0
          ? svg`<g class="quarters" font-size="12">
        <text x="59" y="23">${this.max / 4}</text><text x="121" y="23">${(3 * this.max) / 4}</text>
      </g>`
          : nothing
      }
    </g>
    <path d="M43.08 44.91A58 58 0 0 1 136.92 44.91" stroke="#553016" stroke-width="1.4" fill="none"/>
    <path d="M121.08 30.03A58 58 0 0 1 136.92 44.91" stroke="#a02a12" stroke-width="3.4" fill="none"/>
    ${meterTicks(this.max)}
    <path d="M54.4 53.14A44 44 0 0 1 125.6 53.14M12 64h31l6-4 6 4h10m50 0h10l6-4 6 4h31" fill="none" stroke="#95622b"/>
    <path d="M49 60l4 4-4 4-4-4zM131 60l4 4-4 4-4-4z" fill="#935329"/>
    <g class="needle" style=${'--bearing:' + bearing(amount) + 'deg'}>
      <path d="M89 80L92 22L95 80Z" fill="#492511" opacity=".35"/>
      <path d="M87.5 80L89.4 20H90.6L92.5 80Z" fill="#9e2814" stroke="#53150c" stroke-width=".65"/>
    </g>
    <circle cx="90" cy="79" r="11" fill="#321b0d" stroke="#ab803d" stroke-width="2"/>
    <circle cx="90" cy="79" r="7" fill="#895320" stroke="#f5d38e"/>
    <path d="M86 81L94 77" stroke="#2d1909" stroke-width="2"/>
    </svg></div></div>
    <div class="read" role="meter" aria-label=${this.label} aria-valuemin="0" aria-valuemax=${Math.max(0, this.max)}
      aria-valuenow=${Math.max(0, Math.min(this.max, this.value))} aria-valuetext=${reading}>
      <span class="tag">${this.label}</span><span class="well">${reading}</span>
    </div>`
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
