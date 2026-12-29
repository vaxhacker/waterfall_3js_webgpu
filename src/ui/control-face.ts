import { html, LitElement, nothing, svg } from 'lit'
import type { ControlStyle, Wallpaper } from '@waterfallsim/studio/scene/macro-look'
import { Density } from '@waterfallsim/studio/ui/hardware/density'
import { knobs, partFor, side, type Knob, type KnobName, type Scale } from '@waterfallsim/studio/ui/hardware/knobs'
import { turned, type Picture } from '@waterfallsim/studio/ui/hardware/lathe'
import styles from './styles/control-face.css'

export const isKnob = (kind: ControlStyle): kind is KnobName => Object.hasOwn(knobs, kind)

const sweep = 270
const lamps = 31
const angle = (at: number) => (at - 0.5) * sweep
const place = (turn: number, radius: number) => {
  const a = turn * Math.PI / 180
  return `${(radius * Math.sin(a)).toFixed(2)} ${(-radius * Math.cos(a)).toFixed(2)}`
}
/** Short lines that point at the middle, spread evenly over the sweep. */
const rays = (count: number, inner: number, outer: number) => Array.from({ length: count }, (_, i) => {
  const turn = angle(i / (count - 1))
  return `M${place(turn, inner)}L${place(turn, outer)}`
})
const windows = rays(lamps, 27.9, 32.5), filaments = rays(lamps, 29, 31.4)
const minor = rays(21, 28.5, 31.6).filter((_, i) => i % 2).join('')
const major = rays(11, 28.5, 33.6).filter((_, i) => i !== 5).join('')
const arc = (to: number, radius: number) =>
  `M${place(angle(0), radius)}A${radius} ${radius} 0 ${to * sweep > 180 ? 1 : 0} 1 ${place(angle(to), radius)}`

/** Where half way is. A macro rests there, with the scene as it was made. */
const home = (inner: number, outer: number) => svg`<path class="home" d="M0 ${-inner}V${-outer}"/>`

const scales: Record<Scale, (at: number) => unknown> = {
  // The first lamp is lit at zero. The last one lit is dimmer when the value
  // lies between two, so a slow change is never a jump.
  lights(at) {
    const reach = at * (lamps - 1) + 1, whole = Math.floor(reach + 1e-6), rest = reach - whole
    const lit = (from: number, to: number) => svg`<path class="glow" d=${windows.slice(from, to).join('')}/>
      <path class="lit" d=${windows.slice(from, to).join('')}/><path class="core" d=${filaments.slice(from, to).join('')}/>`
    return svg`${home(35.5, 38)}<path class="off" d=${windows.join('')}/>${lit(0, whole)}
      ${rest > 0.02 ? svg`<g opacity=${rest.toFixed(2)}>${lit(whole, whole + 1)}</g>` : nothing}`
  },
  ticks: () => svg`<g class="cut"><path d=${minor}/><path class="long" d=${major}/>${home(28, 35)}</g>
    <path class="tick" d=${minor}/><path class="tick long" d=${major}/>${home(28, 35)}`,
  groove: at => svg`${home(34, 37)}<path class="lip" d=${arc(1, 30.4)}/><path class="groove" d=${arc(1, 30.4)}/>
    ${at > 0.002 ? svg`<path class="arc" d=${arc(at, 30.4)}/>` : nothing}`,
}

/** A part looks the same wherever it is used, so shade each one once. */
const pictures = new Map<string, Picture>()
function picture(kind: KnobName, wall: Wallpaper | undefined, density: number, turn: number) {
  const key = `${kind}/${wall}/${density}/${turn.toFixed(3)}`
  const found = pictures.get(key)
  if (found) return found
  const frame = turned(partFor(kind, wall), side, density, turn)
  pictures.set(key, frame)
  return frame
}

/** A knob, drawn as a real part under the panel's own light. Put a native
 * range inside: it keeps the keyboard, the name and the value. */
export class ControlFace extends LitElement {
  static override styles = styles
  static override properties = { kind: { reflect: true }, wall: {}, at: { type: Number } }
  declare kind: ControlStyle
  /** The wallpaper it stands on, which may have knobs of its own colour. */
  declare wall?: Wallpaper | undefined
  /** The value from 0 to 1. */
  declare at: number
  private readonly density = new Density(this)
  private drawn: Picture | undefined

  // A restored canvas is empty even when the knob hasn't moved.
  private restored() {
    this.drawn = undefined
    this.requestUpdate()
  }

  protected override updated() {
    const canvas = this.renderRoot.querySelector('canvas')
    if (!canvas || !isKnob(this.kind)) {
      this.drawn = undefined
      return
    }
    const { rings } = knobs[this.kind].part as Knob['part']
    const ribs = rings.find(ring => ring.ribs)?.ribs?.[0]
    // Ribs look the same after each one, so a few frames cover a whole turn.
    const pitch = ribs ? 2 * Math.PI / ribs : 0, frames = 4
    const turn = pitch ? Math.floor(angle(this.at) * Math.PI / 180 % pitch / pitch * frames + frames) % frames / frames * pitch : 0
    const frame = picture(this.kind, this.wall, this.density.now, turn)
    if (frame === this.drawn) return
    const { size, data } = frame
    if (canvas.width !== size) canvas.width = canvas.height = size
    const context = canvas.getContext('2d')
    if (!context || context.isContextLost?.()) return
    context.putImageData(new ImageData(data, size, size), 0, 0)
    this.drawn = frame
  }
  protected override render() {
    if (!isKnob(this.kind)) return html`<slot></slot>`
    const { scale, pointer: [from, to, wide] } = knobs[this.kind] as Knob
    const turn = `transform:rotate(${angle(this.at).toFixed(2)}deg)`
    const line = `M0 ${-from}V${-to}`
    return html`<canvas aria-hidden="true" @contextrestored=${this.restored}></canvas>
      <svg viewBox="-38 -38 76 76" aria-hidden="true">${scales[scale](this.at)}
        <g class="cut inlay"><path style=${turn} stroke-width=${wide} d=${line}/></g><path class="pointer" style=${turn} stroke-width=${wide} d=${line}/></svg>
      <slot></slot>`
  }
}
customElements.define('control-face', ControlFace)
