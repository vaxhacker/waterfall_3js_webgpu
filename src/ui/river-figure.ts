import { html, LitElement, svg, type TemplateResult } from 'lit'
import { riverSurface } from '../sim/environment'
import type { Parameter, Settings } from '../sim/settings'
import './figure-grip'
import styles from './styles/river-figure.css'

/** Shared by the three views of the channel. The water is drawn from the live
 * scene. The grips hold the authored values, as the sliders do. */
export abstract class RiverFigure extends LitElement {
  static override properties = { settings: { attribute: false }, live: { attribute: false } }
  static override styles = styles
  declare settings: Settings
  declare live?: Settings
  protected abstract readonly width: number
  protected abstract readonly height: number
  protected get water() { return this.live ?? this.settings }

  /** Clear water to a silty brown. */
  protected get tint() {
    return `color-mix(in oklab, #a07c43 ${Math.round(this.water.riverSilt * 78)}%, #2b8bab)`
  }
  /** White water needs foam as well as rapids. */
  protected get white() {
    const s = this.water
    return Math.min(1, riverSurface(s)[2] * 1.4) * (.3 + .7 * s.rapids)
  }
  /** x and y in drawing units. `per` is the setting's change per unit. */
  protected grip(param: Parameter, label: string, hint: string, axis: 'x' | 'y', x: number, y: number, per: number,
    side = 'right') {
    return html`<figure-grip .param=${param} .label=${label} .hint=${hint} axis=${axis} data-side=${side}
      .value=${this.settings[param]} .live=${this.water[param]} .span=${per * (axis === 'x' ? this.width : this.height)}
      style=${`left:${x / this.width * 100}%;top:${y / this.height * 100}%`}></figure-grip>`
  }
  protected note(text: string, x: number, y: number) {
    return html`<span class="note" style=${`left:${x / this.width * 100}%;top:${y / this.height * 100}%`}>${text}</span>`
  }
  protected frame(name: string, drawing: TemplateResult, over: unknown) {
    return html`<div class="figure" ?data-dry=${!this.water.riverEnabled}>
      <svg viewBox=${`0 0 ${this.width} ${this.height}`} role="img" aria-label=${name}>${drawing}</svg>${over}</div>`
  }
}

export const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')

/** A bed of loose stones, laid along a line as a wide stroke. */
const stones = Array.from({ length: 26 }, (_, i) => {
  const a = Math.sin(i * 91.7) * 4375.85, b = Math.sin(i * 47.3) * 2463.46, r = 1.1 + i * 7 % 5 * .3
  return svg`<ellipse cx=${2 + (a - Math.floor(a)) * 40} cy=${1.5 + (b - Math.floor(b)) * 11} rx=${r} ry=${r * .66}
    fill=${['#cdb88f', '#8b7759', '#b29b73'][i % 3]}/>`
})
export const gravel = svg`<pattern id="gravel" width="44" height="14" patternUnits="userSpaceOnUse">
  <rect width="44" height="14" fill="#6e5a41"/>${stones}</pattern>`
/** Layers of rock below the bed, thinning toward the bottom of the sheet. */
export const strata = (from: number, to: number, depth: number, foot: number) => svg`<path fill="none" stroke="#3f3223"
  stroke-width=".7" opacity=".45" d=${[.3, .5, .68, .84].map((part, i) => {
    const y = depth + (foot - depth) * part, third = (to - from) / 3
    return `M${from} ${y}c${third} ${3 - i * 2} ${2 * third} ${i * 2 - 4} ${3 * third} ${i % 2 ? 2 : -1}`
  }).join('')}/>`

/** Stations about every `step` metres from the lip to the source. */
export const stationsTo = (length: number, step: number) => {
  const count = Math.ceil(length / step)
  return Array.from({ length: count + 1 }, (_, i) => length * i / count)
}
