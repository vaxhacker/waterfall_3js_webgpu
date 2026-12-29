import { html, LitElement, nothing } from 'lit'
import { controls } from '@waterfallsim/studio/scene/settings'
import { DrawingDrag } from '@waterfallsim/studio/ui/drawing-drag'
import { emit } from '@waterfallsim/studio/ui/events'
import { snap } from '@waterfallsim/studio/ui/press-drag'
import styles from './styles/sight-tube.css'
import '@waterfallsim/studio/ui/tube-sample'

type Layer = 'scum' | 'sludge'
/** The most of the tube that each layer can take. */
const room: Record<Layer, number> = { scum: 0.4, sludge: 0.5 }
const most: Record<Layer, number> = { scum: controls.scum[2], sludge: controls.sludge[2] }
export const layerShare = (layer: Layer, value: number) => (room[layer] * value) / most[layer]

/** A tube with a sample of the waste. Scum gathers from the top and sludge from
 * the foot, and either edge can be dragged. The lines are what is set, and the
 * sample follows automation.
 *
 * It takes the pointer only. Give both amounts their own sliders beside it.
 *
 * @fires tune with `scum` or `sludge`
 */
export class SightTube extends LitElement {
  static override styles = styles
  static override properties = {
    scum: { type: Number }, sludge: { type: Number }, live: { attribute: false }, green: { type: Number }, clump: { type: Number },
    scumIdle: {}, sludgeIdle: {},
  }
  declare scum: number
  declare sludge: number
  /** Both amounts right now. */
  declare live: Readonly<Record<Layer, number>>
  /** Share of the liquid that is toxic waste. Only sewage carries sludge. */
  declare green: number
  declare clump: number
  /** Why a layer cannot be moved now. */
  declare scumIdle: string | undefined
  declare sludgeIdle: string | undefined
  private readonly pull = new DrawingDrag()

  constructor() {
    super()
    this.scum = this.sludge = this.green = 0
    this.clump = 1
    this.live = { scum: 0, sludge: 0 }
  }
  /** Lets go of a drag and puts nothing back. For a scene that is no longer the same. */
  drop() { this.pull.drop() }
  private idle(layer: Layer) { return layer === 'scum' ? this.scumIdle : this.sludgeIdle }
  private grab(event: PointerEvent, layer: Layer) {
    if (this.idle(layer)) return
    const { height } = this.getBoundingClientRect(), start = this[layer], [, low, high, step] = controls[layer]
    const set = (value: number) => {
      const next = snap(value, low, high, step)
      if (next !== this[layer]) emit(this, 'tune', { [layer]: next })
    }
    this.pull.start(event, {
      axis: 'y',
      move: (_, down) => set(start + ((layer === 'scum' ? down : -down) / height / room[layer]) * most[layer]),
      undo: () => set(start),
    })
  }
  private layer(layer: Layer) {
    const { pull } = this, idle = this.idle(layer)
    return html`<div class=${layer} aria-hidden="true" ?data-idle=${!!idle} data-tip=${idle ?? nothing}
        @pointerdown=${(event: PointerEvent) => this.grab(event, layer)} @pointermove=${pull.move} @pointerup=${pull.end} @pointercancel=${pull.cancel}></div>
      <i class=${layer} aria-hidden="true" ?data-idle=${!!idle} style=${`--at:${(100 * layerShare(layer, this[layer])).toFixed(2)}%`}></i>`
  }
  protected override render() {
    const { live } = this
    return html`<tube-sample aria-hidden="true" .scum=${layerShare('scum', live.scum)} .sludge=${this.sludgeIdle ? 0 : layerShare('sludge', live.sludge)}
        .murk=${this.sludgeIdle ? 0 : live.sludge} .clump=${this.clump} .green=${this.green}></tube-sample>
      <div class="glass" aria-hidden="true"></div>${this.layer('scum')}${this.layer('sludge')}`
  }
}
customElements.define('sight-tube', SightTube)
