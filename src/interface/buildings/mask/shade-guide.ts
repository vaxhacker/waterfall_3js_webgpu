import { html, LitElement, svg } from 'lit'
import { emit } from '../../controls/events'
import { PressDrag, snap } from '../../controls/press-drag'
import styles from './shade-guide.css'
import { tintOf } from './tint-of'

/** A color of the stone: a hue in degrees and a saturation from 0 to 1. */
export interface Shade { hue: number, saturation: number }

const tabs = 19, spread = 62, inner = 52, outer = 101
const radians = Math.PI / 180
/** Where a shade lies on the fan, right and down from its rivet. */
export function shadePoint({ hue, saturation }: Shade) {
  const way = (hue / 360 * 2 - 1) * spread * radians, far = inner + 9 + saturation * (outer - inner - 16)
  return { x: far * Math.sin(way), y: -far * Math.cos(way) }
}
/** The shade at a point of the fan, or the nearest one. */
export function shadeAt(x: number, y: number): Shade {
  const way = Math.atan2(x, Math.max(1, -y)) / radians / spread, far = Math.hypot(x, y)
  return { hue: snap((way + 1) * 180, 0, 360, 1), saturation: snap((far - inner - 9) / (outer - inner - 16), 0, 1, .01) }
}

/** The fan of porcelain samples that a dentist holds beside a tooth. Along the
 * fan lie the hues, and each sample runs from pale at its neck to full color.
 *
 * It takes the pointer only. Give both values their own sliders for the keyboard.
 * @fires shade the hue and the saturation */
export class ShadeGuide extends LitElement {
  static override styles = styles
  static override properties = { hue: { type: Number }, saturation: { type: Number }, resting: { type: Boolean, reflect: true } }
  declare hue: number
  declare saturation: number
  /** Nothing can be chosen. */
  declare resting: boolean
  private readonly pull = new PressDrag()

  constructor() {
    super()
    this.hue = this.saturation = 0
    this.resting = false
  }
  /** Lets go of a drag and puts nothing back. For a scene that is no longer the same. */
  drop() { this.pull.drop() }
  private set({ hue, saturation }: Shade) {
    if (hue !== this.hue || saturation !== this.saturation) emit<Shade>(this, 'shade', { hue, saturation })
  }
  private readonly grab = (event: PointerEvent) => {
    if (this.resting) return
    const { hue, saturation } = this, before = { hue, saturation }, from = shadePoint(before), { clientX, clientY } = event
    const inverse = (event.currentTarget as SVGSVGElement).getScreenCTM()?.inverse()
    if (!inverse) return
    this.pull.start(event, {
      press: () => {
        const { x, y } = new DOMPoint(clientX, clientY).matrixTransform(inverse)
        this.set(shadeAt(x, y))
      },
      move: (across, down) => this.set(shadeAt(from.x + across * inverse.a, from.y + down * inverse.a)),
      undo: () => this.set(before),
    })
  }
  protected override render() {
    const { pull } = this, chosen = Math.round(this.hue / 360 * (tabs - 1)), point = shadePoint(this)
    return html`<svg viewBox="-93 -109 186 105" aria-hidden="true" data-tip="Drag along the fan for the hue and outward for more color."
      @pointerdown=${this.grab} @pointermove=${pull.move} @pointerup=${pull.end} @pointercancel=${pull.cancel}>
      <defs>${Array.from({ length: tabs }, (_, i) => svg`<linearGradient id=${`shade${i}`} x1="0" y1="1" x2="0" y2="0">
        <stop stop-color=${tintOf(i * 360 / (tabs - 1), 0, .9)}/><stop offset=".5" stop-color=${tintOf(i * 360 / (tabs - 1), .55, .9)}/>
        <stop offset="1" stop-color=${tintOf(i * 360 / (tabs - 1), 1, .9)}/></linearGradient>`)}</defs>
      ${Array.from({ length: tabs }, (_, i) => svg`<g transform=${`rotate(${((i / (tabs - 1) * 2 - 1) * spread).toFixed(2)}) translate(0 ${i === chosen ? -6 : 0})`} ?data-chosen=${i === chosen}>
        <path class="stem" d="M-1.800 -30H1.800V-54H-1.800Z"/>
        <path class="tab" fill=${`url(#shade${i})`} d="M-4.300 -53Q-6 -74 -5 -92 -4.600 -100 0 -100.500 4.600 -100 5 -92 6 -74 4.300 -53 0 -49.500 -4.300 -53Z"/></g>`)}
      <path class="hub" d="M-46 -4A46 46 0 0 1 46 -4Z"/><circle class="rivet" cy="-17" r="5"/>
      <circle class="point" cx=${point.x.toFixed(1)} cy=${point.y.toFixed(1)} r="4.200"/>
    </svg>`
  }
}
customElements.define('shade-guide', ShadeGuide)
