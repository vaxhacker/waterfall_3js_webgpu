import { css, html, LitElement } from 'lit'
import { live } from 'lit/directives/live.js'
import { lcdDigits, routeDisplay } from '@waterfallsim/studio/ui/route-digits'

/** A native fader and its calibrated display share one value. The scale may
 * use different units from the number, e.g. feedback shown as decay time. */
export class MusicLcdRange extends LitElement {
  static override properties = {
    label: {},
    unit: {},
    caption: {},
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
    format: { attribute: false },
  }
  declare label: string
  declare unit: string
  declare caption: string
  declare value: number
  declare min: number
  declare max: number
  declare step: number
  declare format?: (v: number) => string

  constructor() {
    super()
    this.value = this.min = 0
    this.max = 100
    this.step = 1
    this.unit = '%'
    this.caption = ''
  }

  static override styles = [
    routeDisplay,
    css`
      :host { display:block; min-width:0; color-scheme:light }
      .lcd { display:grid; min-width:0; padding:3px 5px 0; gap:0; border-radius:3px }
      header { display:flex; align-items:center; justify-content:center; gap:3px; min-width:0 }
      span { font:800 9px/1 Arial,sans-serif; letter-spacing:.3px; margin-right:auto; text-transform:uppercase }
      svg { height:14px; min-width:0; max-width:100%; display:block }
      small { font:bold 10px/1 Arial,sans-serif; letter-spacing:0 }
      .lcd input[type=range] { height:27px; cursor:ew-resize; touch-action:pan-y }
      .lcd:focus-within { outline:2px solid #ffd078; outline-offset:1px }
      @media(pointer:coarse) { .lcd input[type=range] { height:34px } }
      @media(forced-colors: active) { .lcd { background:Canvas; color:CanvasText } }
    `,
  ]

  private adjust(event: Event) {
    this.value = (event.currentTarget as HTMLInputElement).valueAsNumber
    this.dispatchEvent(new CustomEvent('lcd-input', { detail: this.value, bubbles: true, composed: true }))
  }

  protected override render() {
    const text = this.format ? this.format(this.value) : String(this.value)
    const fraction = (this.value - this.min) / (this.max - this.min)
    return html`<div class="lcd">
      <header aria-hidden="true">${this.caption ? html`<span>${this.caption}</span>` : null}
        ${lcdDigits(text)}<small>${this.unit}</small></header>
      <input type="range" aria-label=${this.label} aria-valuetext=${text + (this.unit === '%' ? '' : ' ') + this.unit}
        min=${this.min} max=${this.max} step=${this.step} .value=${live(String(this.value))}
        style="--lo:0%;--hi:${100 * fraction}%" @input=${this.adjust}>
    </div>`
  }
}
customElements.define('music-lcd-range', MusicLcdRange)
