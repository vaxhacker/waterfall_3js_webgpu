import { css, html, LitElement, nothing } from 'lit'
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
  private get meter() {
    return this.renderRoot.querySelector<TwinMeter>('twin-meter')
  }
  /** Left and right, 0 to 1. May be set on every frame. */
  get levels() {
    return this.sides
  }
  set levels(value: readonly [number, number]) {
    this.sides = value
    if (this.meter) this.meter.levels = value
  }
  protected override render() {
    const { label, unit, value, min, max, step } = this
    const share = max > min ? (value - min) / (max - min) : 0
    const tell = (name: string) => (e: Event) =>
      emit(this, name, (e.currentTarget as HTMLInputElement).valueAsNumber)
    return html`<div class="groove" style=${`--share:${share}`}>
      <twin-meter .limit=${share} .levels=${this.sides} aria-hidden="true"></twin-meter>
      <input type="range" aria-label=${label} aria-valuetext=${unit ? value + ' ' + unit : nothing} min=${min} max=${max} step=${step}
        .value=${String(value)} @input=${tell('fader-input')} @change=${tell('fader-change')}>
      <i class="handle"></i>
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
    }
    twin-meter {
      position: absolute;
      inset: 0 var(--half);
    }
    .handle {
      position: absolute;
      top: 50%;
      left: calc(var(--half) + (100% - 2 * var(--half)) * var(--share));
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
    input:focus-visible + .handle {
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
      input:focus-visible + .handle {
        outline: 2px solid Highlight;
        outline-offset: 2px;
        background: Highlight;
      }
    }
  `
}

if (!customElements.get('stream-fader')) customElements.define('stream-fader', StreamFader)
