import { css, html, LitElement, type PropertyValues } from 'lit'
import { live } from 'lit/directives/live.js'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import { latheKnob } from '@waterfallsim/studio/ui/lathe-knob'
import { emit } from '@waterfallsim/studio/ui/events'

const mint = latheKnob()
const amber = latheKnob({ glow:'#ffae52', lit:'#ffdc7e', scale:'#899399' })

// The Mixer has three sends per strip, usually resting at the same few
// positions. Share their pictures so a drag over the Mixer doesn't have to
// composite a separate canvas and overlapping text for every send.
const faces = new Map<string, string>()

/** A native range owns focus, limits and keyboard steps. The face is the
 * same lathed hardware as the mixer, independent of scene parameters. */
export class PadDial extends LitElement {
  static override properties = {
    caption:{}, label:{}, value:{ type:Number }, min:{ type:Number }, max:{ type:Number }, step:{ type:Number },
    initial:{ type:Number }, unit:{}, warm:{ type:Boolean }, hint:{},
    off:{ type:Boolean, reflect:true }, disabled:{ type:Boolean, reflect:true },
  }
  static override styles = css`
    :host { display:block; min-width:0; }
    label { display:grid; justify-items:center; gap:1px; font:600 11px/1.3 system-ui; color:#dce6e3; cursor:ns-resize; }
    div { width:min(100%,60px); aspect-ratio:1; position:relative; border-radius:50%; }
    canvas, img, input { width:100%; height:100%; position:absolute; inset:0; }
    input { margin:0; opacity:0; touch-action:none; cursor:ns-resize; }
    div:has(:focus-visible) { outline:2px solid #c4f4ff; }
    output { color:var(--mint); font:600 11px/1.3 ui-monospace,monospace; }
    .warm { color:var(--amber); }
    .caption { display:grid; place-items:center; text-align:center; min-height:var(--pad-label-height, 1lh); }
    :host([compact]) label { gap:0; font:bold 10px/10px Arial,sans-serif; color:inherit; }
    :host([compact]) div { width:var(--strip-touch, 26px); }
    :host([compact]) output { font:10px/10px Arial,sans-serif; }
    :host([row]) label { grid-template-columns:var(--pad-row-dial, 26px) auto 1fr; gap:4px; font:var(--pad-row-font, bold 11px Arial,sans-serif); color:inherit; }
    :host([row]) div { grid-row:1; grid-column:1; }
    :host([row]) output { font-size:10px; justify-self:end; }
    :host([compact]) output, :host([row]) output { color:inherit; }
    :host([off]) :is(canvas, img), :host([disabled]) :is(canvas, img) { opacity:.3; filter:grayscale(1); }
    :host([off]) :is(.caption, output), :host([disabled]) :is(.caption, output) { opacity:.65; }
    :host([off]) label { cursor:pointer; }
    :host([disabled]) :is(label, input) { cursor:default; }
    button { position:absolute; inset:0; padding:0; border:0; border-radius:50%; background:none; cursor:pointer; }
    div:has(button:hover) img { opacity:.6; }
    @media (pointer:coarse) { input { touch-action:pan-y; } }
  `
  declare caption?: string
  declare label: string
  declare value: number
  declare min: number
  declare max: number
  declare step: number
  declare initial: number
  declare unit: string
  declare warm: boolean
  declare hint: string
  /** Switched off as a whole. Pressing the dial asks for it with `dial-enable`. */
  declare off?: boolean
  /** Shown but out of reach. The hint says why. */
  declare disabled?: boolean
  private readonly drag = new RotaryDrag()

  override disconnectedCallback() {
    this.drag.end()
    super.disconnectedCallback()
  }
  private get share() { return (this.value - this.min) / (this.max - this.min) }
  private draw(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d')
    if (!ctx) return false
    ctx.setTransform(2,0,0,2,0,0)
    ctx.clearRect(0,0,72,72)
    const paint = this.warm ? amber : mint
    paint(ctx, { width:72, height:72, share:this.share, value:this.value })
    return true
  }
  private restingFace() {
    // Never encode arbitrary values while a knob is turning.
    if (this.value !== this.min && this.value !== this.initial) return
    const key = `${!!this.warm}/${this.share}`
    const found = faces.get(key)
    if (found) return found
    if (faces.size >= 12) return
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 144
    if (!this.draw(canvas)) return
    const picture = canvas.toDataURL()
    faces.set(key, picture)
    return picture
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    // A routing change can block a send while a finger still holds it.
    if (this.disabled || this.off) this.drag.end()
    this.entered = !!changed.get('off') && !this.off && !!this.renderRoot.querySelector('button:focus')
  }
  /** The button that switched the dial on gives way to the dial, and hands it the focus. */
  private entered = false
  protected override updated(changed: PropertyValues<this>) {
    if (this.entered) this.renderRoot.querySelector('input')?.focus()
    if (!changed.size && this.hasUpdated) return
    const canvas = this.renderRoot.querySelector('canvas')
    if (canvas) this.draw(canvas)
  }
  protected override render() {
    const db = this.unit === ' dB'
    const display = db && this.value <= this.min ? 'Off' : String(this.value) + (this.unit ?? '%')
    const reading = db && this.value > this.min ? this.value.toFixed(1).replace(/\.0$/, '') : display
    const picture = db && this.restingFace()
    return html`<label title=${`${this.hint} · ${display}`}><span class="caption">${this.caption ?? this.label}</span>
      <div>${picture ? html`<img alt="" draggable="false" src=${picture}>`
        : html`<canvas width="144" height="144" aria-hidden="true"></canvas>`}
        ${this.off ? html`<button type="button" ?disabled=${this.disabled} aria-label=${'Enable ' + this.label} @click=${() => emit(this, 'dial-enable', null)}></button>`
        : html`<input aria-label=${this.label} type="range" ?disabled=${this.disabled} min=${this.min} max=${this.max} step=${this.step ?? 1}
          aria-valuetext=${display} .value=${live(String(this.value))}
          @wheel=${(e: WheelEvent) => !this.disabled && this.drag.wheel(e)}
          @pointerdown=${(e: PointerEvent) => !this.disabled && this.drag.start(e, this.value)}
          @pointermove=${(e: PointerEvent) => this.drag.move(e)}
          @pointerup=${(e: PointerEvent) => { this.drag.move(e); this.drag.end(e) }}
          @pointercancel=${(e: PointerEvent) => this.drag.end(e)} @lostpointercapture=${(e: PointerEvent) => this.drag.end(e)}
          @dblclick=${() => !this.disabled && emit(this, 'dial-value', this.initial)}
          @input=${(e: Event) => {
            if (this.disabled) return
            emit(this, 'dial-value', (e.currentTarget as HTMLInputElement).valueAsNumber)
            // The rack can reverse this edit before the parent repaints.
            this.requestUpdate()
          }}>`}</div>
      <output part="number" class=${this.warm ? 'warm' : ''}>${reading}</output></label>`
  }
}
customElements.define('pad-dial', PadDial)
