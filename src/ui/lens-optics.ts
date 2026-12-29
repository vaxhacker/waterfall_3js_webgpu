import { html, LitElement, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { apertureFace } from '@waterfallsim/studio/ui/lens-aperture'
import { opticalSection } from '@waterfallsim/studio/ui/lens-section'
import styles from './styles/lens-optics.css'

export const distanceText = (m: number) => m < 1 ? `${(m * 1000).toFixed(1)} mm` : `${m.toFixed(2)} m`

/** Two views of one diaphragm. Animate its travel only while it moves.
 * A focus sweep can update the ray trace without rebuilding the front ring. */
export class LensOptics extends LitElement {
  static override styles = styles
  static override properties = {
    mm: {}, sensor: {}, focusPlane: {}, stop: {}, count: {}, round: {}, angle: {}, view: {},
  }
  declare mm: number
  declare sensor: number
  declare focusPlane: number
  declare stop: number
  declare count: number
  declare round: number
  declare angle: number
  declare view: number
  private opening = 0
  private animation = 0

  override disconnectedCallback() {
    cancelAnimationFrame(this.animation)
    this.opening = 0.7 / this.stop
    super.disconnectedCallback()
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('stop')) return
    cancelAnimationFrame(this.animation)
    // The largest supported pupil is f/0.7. Its diameter varies as 1/N.
    // For a 50 mm lens the pupil goes from 25 mm at f/2 to 12.5 mm at f/4. With
    // blade shape fixed, halving the diameter leaves a quarter of the area.
    const to = 0.7 / this.stop
    const from = this.opening
    if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches || !this.isConnected) {
      this.opening = to
      return
    }
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 145))
      // Halfway through the 145 ms move only (1 − 1/2)³ = 1/8 of the distance
      // remains. The speed reaches zero at the new stop.
      this.opening = to + (from - to) * (1 - t) ** 3
      this.requestUpdate()
      if (t < 1 && this.isConnected) this.animation = requestAnimationFrame(tick)
    }
    this.animation = requestAnimationFrame(tick)
  }

  protected override render() {
    const { mm, stop, sensor, round, angle, opening, focusPlane } = this
    const count = Math.round(this.count)
    return html`<div class="optics">
      <div class="front" data-tip="The opening is proportional to 1 divided by the f-number. Blade count, rounding and rotation shape the highlights.">
        ${guard([mm, stop, count, round, angle, opening], () => apertureFace(mm, stop, count, round, angle, opening))}
      </div>
      <figure data-tip="Double-Gauss reference section. Amber rays converge at the sensor. Teal rays cross at the stop. The outer air gaps are compressed.">
        <figcaption><b>Optical section</b><span>7 elements · 6 groups</span></figcaption>
        ${opticalSection(mm, sensor, focusPlane, opening)}
        <div class="readings">
          <output aria-live="off">Vertical view <b>${this.view.toFixed(1)}°</b></output>
          <output aria-live="off">Pupil <b>${(mm / stop).toFixed(1)} mm</b></output>
          <output aria-live="off">Focus <b>${distanceText(focusPlane)}</b></output>
        </div>
      </figure>
    </div>`
  }
}
customElements.define('lens-optics', LensOptics)
