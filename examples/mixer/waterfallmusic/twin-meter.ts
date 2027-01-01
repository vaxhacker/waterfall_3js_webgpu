import { css, html, LitElement } from 'lit'
import { clamp, Fast } from '@waterfallmusic/sdk/fast-draw'

/** Two streams for left and right. `levels` may be set on every frame.
 * @cssprop --meter-size, --meter-gap The height of one stream and the gap between them.
 * @cssprop --meter-light, --meter-bed, --meter-open The stream, its bed and the part the limit leaves open.
 */
export class TwinMeter extends LitElement {
  static override properties = { limit: { type: Number } }
  /** How far the streams can run, 0 to 1. A fader sets this. */
  declare limit: number
  private sides: readonly [number, number] = [0, 0]
  private streams?: { bar: HTMLElement; scale: string }[]
  private readonly fast = new Fast(this, () => this.draw())

  constructor() {
    super()
    this.limit = 1
  }
  /** Left and right, 0 to 1. */
  get levels() {
    return this.sides
  }
  set levels(value: readonly [number, number]) {
    this.sides = value
    this.fast.mark()
  }
  private draw() {
    this.streams ??= Array.from(this.renderRoot.querySelectorAll<HTMLElement>('.stream'), bar => ({
      bar,
      scale: '',
    }))
    this.streams.forEach((stream, i) => {
      const scale = clamp(this.sides[i as 0 | 1]).toFixed(3)
      if (stream.scale === scale) return
      stream.bar.style.transform = `scaleX(${scale})`
      stream.scale = scale
    })
  }
  protected override render() {
    const open = `transform:scaleX(${clamp(this.limit)})`
    return html`${[0, 1].map(() => html`<div class="bed"><i class="open" style=${open}></i><i class="stream"></i></div>`)}`
  }
  static override styles = css`
    :host {
      display: grid;
      align-content: center;
      gap: var(--meter-gap, 3px);
    }
    .bed {
      position: relative;
      overflow: hidden;
      height: var(--meter-size, 6px);
      border-radius: 9px;
      background: var(--meter-bed, #00000066);
      box-shadow:
        inset 0 1px 2px #0009,
        0 1px #ffffff1f;
    }
    i {
      position: absolute;
      inset: 0;
      transform-origin: 0 0;
    }
    .open {
      background: var(--meter-open, #ffffff29);
    }
    .stream {
      background: var(--meter-light, #7df3cf);
      transform: scaleX(0);
      will-change: transform;
    }
    @media (forced-colors: active) {
      .bed {
        border: 1px solid CanvasText;
      }
      .stream {
        forced-color-adjust: none;
        background: Highlight;
      }
    }
  `
}

if (!customElements.get('twin-meter')) customElements.define('twin-meter', TwinMeter)
