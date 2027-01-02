import { css, html, LitElement, nothing } from 'lit'
import { live } from 'lit/directives/live.js'
import { emit } from '@waterfallsim/studio/ui/events'
import type { TwinMeter } from '@waterfallmusic/sdk/twin-meter'
import '@waterfallmusic/sdk/twin-meter'

/** A fader with its meter in the groove. Give it the levels after the fader,
 * on the same scale. Full scale then reaches exactly to the handle, and
 * anything past it is over.
 * @fires fader-input Each new value while it moves.
 * @fires fader-change The value it came to rest on.
 * @cssprop --fader-handle, --fader-handle-width, --fader-handle-height The handle.
 * @cssprop --fader-focus The handle with the keyboard on it.
 * It also passes on every property of twin-meter.
 */
export class StreamFader extends LitElement {
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = {
    label: {},
    unit: {},
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
  }
  declare label: string
  declare unit: string
  declare value: number
  declare min: number
  declare max: number
  declare step: number
  private sides: readonly [number, number] = [0, 0]

  constructor() {
    super()
    this.label = this.unit = ''
    this.value = this.min = 0
    this.max = 100
    this.step = 1
  }
  private meter?: TwinMeter
  private carrier?: HTMLElement
  protected override firstUpdated() {
    this.meter = this.renderRoot.querySelector<TwinMeter>('twin-meter')!
    this.carrier = this.renderRoot.querySelector<HTMLElement>('.carrier')!
  }
  /** Left and right, 0 to 1. May be set on every frame. */
  get levels() {
    return this.sides
  }
  set levels(value: readonly [number, number]) {
    this.sides = value
    if (this.meter) this.meter.levels = value
  }
  private share(value: number) {
    return this.max > this.min ? (value - this.min) / (this.max - this.min) : 0
  }
  private position(share: number) {
    return `transform:translateX(${100 * share}%)`
  }
  private readonly move = (e: Event) => {
    // The native thumb is transparent. Move its visible twin and meter
    // limit before sending the edit, without reading layout or waiting
    // for the rest of the desk. The owner still supplies the saved value.
    const input = e.currentTarget as HTMLInputElement
    const value = input.valueAsNumber
    const share = this.share(value)
    this.carrier!.setAttribute('style', this.position(share))
    this.meter!.limit = share
    if (this.unit) input.setAttribute('aria-valuetext', value + ' ' + this.unit)
    emit(this, 'fader-input', value)
  }
  private readonly finish = (e: Event) => {
    const value = (e.currentTarget as HTMLInputElement).valueAsNumber
    if (e.type === 'change') emit(this, 'fader-change', value)
    // A host may decline a movement. Compare with the DOM on the next
    // render even when the accepted value equals the previous one.
    if (value !== this.value || e.type === 'pointercancel') this.requestUpdate()
  }
  protected override render() {
    const { label, unit, value, min, max, step } = this
    const share = this.share(value)
    return html`<div class="groove">
      <twin-meter .limit=${live(share)} .levels=${this.sides} aria-hidden="true"></twin-meter>
      <input type="range" data-response="fader" aria-label=${label} aria-valuetext=${live(unit ? value + ' ' + unit : nothing)} min=${min} max=${max} step=${step}
        .value=${live(String(value))} @input=${this.move} @change=${this.finish} @pointercancel=${this.finish} @blur=${this.finish}>
      <span class="carrier" data-cap-run style=${live(this.position(share))}><i class="handle" part="handle"></i></span>
    </div>`
  }
  static override styles = css`
    :host {
      --half: calc(var(--fader-handle-width, 10px) / 2 + 2px);
      display: block;
      min-width: 0;
      height: 44px;
    }
    .groove {
      position: relative;
      height: 100%;
      overflow: clip;
      overflow-clip-margin: 12px;
    }
    twin-meter,
    .carrier {
      position: absolute;
      inset: 0 var(--half);
    }
    .carrier {
      pointer-events: none;
    }
    .handle {
      position: absolute;
      top: 50%;
      left: 0;
      width: var(--fader-handle-width, 10px);
      height: var(--fader-handle-height, 26px);
      transform: translate(-50%, -50%);
      border-radius: 9px;
      background: var(--fader-handle, linear-gradient(#fff, #bfe9df));
      box-shadow:
        0 0 0 1px #00000059,
        0 2px 5px #0008;
      pointer-events: none;
    }
    input {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      margin: 0;
      opacity: 0;
      cursor: ew-resize;
      touch-action: none;
    }
    /* A wide cap needs the same travel in the invisible native range. */
    :host([wide]) input {
      appearance: none;
    }
    :host([wide]) input::-webkit-slider-thumb {
      appearance: none;
      width: calc(2 * var(--half));
      height: 44px;
    }
    :host([wide]) input::-moz-range-thumb {
      width: calc(2 * var(--half));
      height: 44px;
      border: 0;
    }
    input:focus-visible + .carrier .handle {
      background: var(--fader-focus, linear-gradient(#fff3be, #ffcf68));
      box-shadow:
        0 0 0 1px #00000059,
        0 0 10px #ffcf68a6;
    }
    @media (forced-colors: active) {
      .handle {
        forced-color-adjust: none;
        background: ButtonText;
      }
      input:focus-visible + .carrier .handle {
        outline: 2px solid Highlight;
        outline-offset: 2px;
        background: Highlight;
      }
    }
  `
}

if (!customElements.get('stream-fader')) customElements.define('stream-fader', StreamFader)
