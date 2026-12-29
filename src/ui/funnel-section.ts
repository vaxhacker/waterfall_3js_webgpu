import { html, LitElement, svg } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { controls } from '@waterfallsim/studio/scene/settings'
import { whirlField } from '@waterfallsim/studio/scene/whirlpool'
import '@waterfallsim/studio/ui/drag-target'
import type { Pull } from '@waterfallsim/studio/ui/drag-target'
import { emit } from '@waterfallsim/studio/ui/events'
import { snap } from '@waterfallsim/studio/ui/press-drag'
import styles from './styles/funnel-section.css'

const wide = 300, tall = 84, level = 15, bed = 74
/** Core radii from the middle to each side. */
const sides = 3.1
/** Depths that the chart draws a line at, see flow-shaders.ts. */
const lines = [.05, .1, .2, .4, .8, 1.6, 3.2] as const
const [, low, high, step] = controls.whirlDepth

/** Metres of hollow for each unit of Funnel depth, as whirlField has it. */
export const hollow = (s: Settings) => Math.E * whirlField(s).speed ** 2 / (2 * s.gravity)

/** A cut through the whirlpool: how far its middle hangs below the water, down
 * to the bed of the pool. Pull the lowest point. The window has a slider with
 * the same value.
 * @fires tune with the new funnel depth */
export class FunnelSection extends LitElement {
  static override styles = styles
  static override properties = { settings: { attribute: false }, live: { attribute: false }, still: { type: Boolean } }
  /** What was set, and what automation makes of it now. */
  declare settings: Settings
  declare live?: Settings | undefined
  /** There is no whirlpool. */
  declare still: boolean
  private from: { depth: number, pixels: number } | undefined

  private get unit() { return (bed - level) / (this.live ?? this.settings).depth }
  /** Another scene ends a pull. */
  drop() { this.from = undefined }
  private readonly begin = () => {
    // The SVG scales independently along each axis. Freeze its vertical
    // sensitivity for this gesture, even when speed is being modulated.
    const pixels = Math.max(9, hollow(this.live ?? this.settings) * this.unit) * (this.clientHeight || tall) / tall
    this.from = { depth: this.settings.whirlDepth, pixels }
  }
  private readonly pull = ({ detail: { up } }: CustomEvent<Pull>) => {
    if (this.from === undefined) return
    const whirlDepth = snap(this.from.depth - up / this.from.pixels, low, high, step)
    if (whirlDepth !== this.settings.whirlDepth) emit(this, 'tune', { whirlDepth })
  }
  protected override render() {
    const s = this.live ?? this.settings, { unit } = this, depth = this.still ? 0 : whirlField(s).depth
    const y = (q: number) => level + unit * depth * Math.exp(-q * q)
    const surface = Array.from({ length: 63 }, (_, i) => `${(i / 62 * wide).toFixed(1)} ${y((i / 31 - 1) * sides).toFixed(1)}`).join('L')
    const foot = y(0), place = `top:${(100 * foot / tall).toFixed(2)}%`
    return html`<svg viewBox="0 0 ${wide} ${tall}" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="section" x2="0" y2="1"><stop stop-color="#b9eaf0"/><stop offset="1" stop-color="#54a9c3"/></linearGradient></defs>
        <path class="water" d="M${surface}V${tall}H0Z"/>
        ${lines.filter((metres) => metres < s.depth).map((metres) => svg`<path class="depth" d=${`M0 ${(level + unit * metres).toFixed(1)}H${wide}`}/>`)}
        <path class="air" d="M${surface}V0H0Z"/><path class="surface" d="M${surface}"/>
        <path class="bed" d="M0 ${bed}q18 -3 40 0t52 -1 61 2 50 -2 47 1 50 0V${tall}H0Z"/>
      </svg>
      ${this.still ? '' : html`<div style=${place} ?data-deep=${foot > tall / 2}><span>${depth.toFixed(2)} m</span></div><i style=${place}></i>
        <drag-target quiet style=${place} @pull-start=${this.begin} @pull-end=${this.drop} @pull=${this.pull}></drag-target>`}`
  }
}
customElements.define('funnel-section', FunnelSection)
