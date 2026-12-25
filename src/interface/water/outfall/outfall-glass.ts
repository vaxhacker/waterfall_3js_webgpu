import { html, nothing } from 'lit'
import { type OutfallLiquid, OutfallMonitor, type OutfallShot } from '../../../renderer/water/outfall/outfall-monitor'
import { type OutfallView, outfallView, pipe, PulseCount, shownAt, waterAt } from '../../../renderer/water/outfall/outfall-view'
import { controls } from '../../../simulation/settings/settings'
import { DrawingDrag } from '../../picture/drawing-drag'
import { emit } from '../../controls/events'
import { snap } from '../../controls/press-drag'
import { SceneGlass } from '../../scenes/pictures/scene-glass'
import styles from './outfall-glass.css'

type Pair = readonly [number, number]
const [, lowest, highest, clumpStep] = controls.flocSize, [, back, onward, travelStep] = controls.flocTravel
const clamp = (share: number) => Math.min(1, Math.max(0, share))
/** The part of the water that the float can reach, in shares of the picture. */
const left = 0.07, right = 0.93, foot = 0.93
/** Small clumps get more of the width than large ones. */
const clumpShare = (clump: number) => Math.sqrt((clump - lowest) / (highest - lowest))
const travelShare = (travel: number) => (travel - back) / (onward - back)

export interface OutfallMark { readonly at: number; readonly label: string }
/** Marks along the foot of the picture for Clump scale, and along its side for Scum travel, as shares of the picture. */
export const clumpMarks: readonly OutfallMark[] = [0.1, 0.5, 1, 2, 4, 6].map((clump) => ({ at: left + (right - left) * clumpShare(clump), label: String(clump) }))
export function travelMarks(view: OutfallView): readonly OutfallMark[] {
  const far = farEdge(view)
  return [-2, -1, 0, 1, 2].map((travel) => ({ at: far + (foot - far) * travelShare(travel), label: `${travel > 0 ? '+' : travel < 0 ? '−' : ''}${Math.abs(travel)}` }))
}
const farEdge = (view: OutfallView) => shownAt(view, [0, 0, 0.32])[1]
/** Where the float lies, right and down, each from 0 to 1. */
export function floatAt(view: OutfallView, clump: number, travel: number): Pair {
  const far = farEdge(view)
  return [left + (right - left) * clamp(clumpShare(clump)), far + (foot - far) * clamp(travelShare(travel))]
}
/** Clump scale and Scum travel for a place of the float. */
export function floatSets(view: OutfallView, x: number, y: number): { flocSize: number; flocTravel: number } {
  const far = farEdge(view)
  return {
    flocSize: snap(lowest + (highest - lowest) * clamp((x - left) / (right - left)) ** 2, lowest, highest, clumpStep),
    flocTravel: snap(back + (onward - back) * clamp((y - far) / (foot - far)), back, onward, travelStep),
  }
}

/** Two pipes that pour sewage and toxic waste into a basin, live. It is an
 * example that stands apart from the scene.
 *
 * A hand on the water takes the scum along. Away from the wall it goes on
 * drifting faster, back toward the wall slower and then the other way, and to
 * the right the clumps grow. The float shows both values and can be drawn too.
 *
 * It takes the pointer only. Give Clump scale and Scum travel their own
 * sliders beside it.
 *
 * @fires tune with `flocSize` and `flocTravel`
 * @cssprop --float size of the float. Raise it while a slider beside it has the keyboard.
 * @fires outfall-view with the view, whenever the picture has another shape
 */
export class OutfallGlass extends SceneGlass {
  static override styles = [super.styles, styles]
  static override properties = {
    liquid: { attribute: false }, pulses: { attribute: false }, clump: { type: Number }, travel: { type: Number }, idle: {}, sees: { state: true },
  }
  /** What the picture shows, with automation. */
  declare liquid: OutfallLiquid
  /** Counts the pulses, for the picture and for whatever stands beside it. */
  declare pulses: PulseCount
  /** The values that a drag starts from. */
  declare clump: number
  declare travel: number
  /** Why the scum cannot be moved now. */
  declare idle: string | undefined
  declare private sees: OutfallView
  declare protected readonly view: OutfallShot
  private readonly pull = new DrawingDrag()

  constructor() {
    super()
    this.liquid = { sewage: 1, toxic: 1, scum: 0, clump: 1, sludge: 0, glow: 0, flecks: 0, pulse: 0, rate: 1, travel: 0 }
    this.pulses = new PulseCount()
    this.clump = 1
    this.travel = 0
    this.sees = outfallView(1.8)
    this.label = 'An example outfall with your scum, sludge and glow, live'
  }
  protected override look(): OutfallShot {
    const shot: OutfallShot = {
      outfall: 'example',
      size: () => this.size,
      liquid: () => this.liquid,
      pulses: () => this.pulses,
      drift: { x: 0, z: 0 },
      failed: () => { this.failed = true },
      open: (canvas) => new OutfallMonitor(canvas, shot),
    }
    return shot
  }
  private readonly shape = new ResizeObserver((entries) => {
    const box = entries.at(-1)?.contentRect
    if (!box?.width || !box.height) return
    this.sees = outfallView(box.width / box.height)
    emit(this, 'outfall-view', this.sees)
  })
  override connectedCallback() {
    super.connectedCallback()
    this.shape.observe(this)
  }
  override disconnectedCallback() {
    this.shape.disconnect()
    super.disconnectedCallback()
  }

  /** Lets go of a drag and puts nothing back. For a scene that is no longer the same. */
  drop() { this.pull.drop() }
  private set(next: { flocSize: number; flocTravel: number }) {
    const patch = { ...(next.flocSize !== this.clump && { flocSize: next.flocSize }), ...(next.flocTravel !== this.travel && { flocTravel: next.flocTravel }) }
    if (Object.keys(patch).length) emit(this, 'tune', patch)
  }
  private readonly grab = (event: PointerEvent) => {
    const { sees, clump, travel, view: { drift } } = this, box = this.getBoundingClientRect()
    const x = (event.clientX - box.x) / box.width, y = (event.clientY - box.y) / box.height, float = floatAt(sees, clump, travel)
    let hand = waterAt(sees, x, y)
    if (this.idle || !hand) return
    this.pull.start(event, {
      begin: () => { drift.hand = hand },
      move: (across, down) => {
        const dx = across / box.width, dy = down / box.height, spot = waterAt(sees, x + dx, y + dy)
        if (spot && hand) {
          drift.x += spot[0] - hand[0]
          drift.z += spot[1] - hand[1]
          drift.hand = hand = spot
        }
        this.set(floatSets(sees, float[0] + dx, float[1] + dy))
        this.again()
      },
      undo: () => this.set({ flocSize: clump, flocTravel: travel }),
      end: () => {
        drift.hand = undefined
        this.again()
      },
    })
  }
  protected override updated(changed: Map<PropertyKey, unknown>) {
    super.updated(changed)
    if (changed.has('liquid')) this.again()
  }
  protected override render() {
    const { pull, sees, idle } = this, [x, y] = floatAt(sees, this.clump, this.travel), shore = shownAt(sees, [0, 0, 0])[1]
    const percent = (share: number) => `${(100 * share).toFixed(2)}%`
    return html`${super.render()}
      <div class="water" aria-hidden="true" ?data-idle=${!!idle} data-tip=${idle ?? nothing} style=${`top:${percent(shore)}`}
        @pointerdown=${this.grab} @pointermove=${pull.move} @pointerup=${pull.end} @pointercancel=${pull.cancel}></div>
      <svg class="float" aria-hidden="true" viewBox="-20 -26 40 52" ?data-idle=${!!idle}
        style=${`left:${percent(x)};top:${percent(y)};--size:${(0.62 + 0.5 * (y - shore) / (1 - shore)).toFixed(3)}`}>
        <path class="wake" d="M-17 6Q0 15 17 6Q10 21 0 21T-17 6Z"/>
        <path class="ball" d="M-13 5A13 13 0 1 1 13 5Q0 12 -13 5Z"/><path class="band" d="M-13 -1.500Q0 5.500 13 -1.500L13 3.500Q0 10.500 -13 3.500Z"/>
        <path class="shine" d="M-8 -5Q-5 -11 1 -10.500"/><path class="stem" d="M0 -13V-20"/>
        <path class="ways" d="M-25 -3l-6 5 6 5M25 -3l6 5-6 5M-5 -26l5 -6 5 6M-5 27l5 6 5 -6"/>
      </svg>`
  }
}
customElements.define('outfall-glass', OutfallGlass)
/** Where a pipe leaves the picture upward, as a share of its width. */
export const pipeShown = (view: OutfallView, side: -1 | 1) => shownAt(view, [side * pipe.aside, pipe.height, pipe.reach])[0]
