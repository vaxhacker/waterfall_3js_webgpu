import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { html, LitElement } from 'lit'
import type { stereoStats } from '@waterfallsim/sdk/audio/stereo-stats'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { sampleTogether, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/stereo-image-meter.css'

type Reading = ReturnType<typeof stereoStats>

/** Any stereo tap can drive this view. Read the two ears together and
 * refresh just the display, leaving the editor and its focus alone. */
export class StereoImageMeter extends LitElement {
  static override properties = { read: { attribute: false } }
  static override styles = [...foundation, styles]
  declare read?: () => Reading | undefined
  private readonly visibility = new VisibleMeter(this, 33, () => !!this.read,
    () => this.requestUpdate(), undefined, sampleTogether)

  private rail(name: string, label: string, value?: number) {
    const available = value !== undefined && Number.isFinite(value)
    const db = available && value > 0 ? amplitudeDb(value) : -Infinity
    const text = !available ? '—' : Number.isFinite(db) ? db.toFixed(1) : '−∞'
    return html`<div class="rail" ?data-high=${db > 0}>
      <span>${label}</span>
      <meter aria-label=${name} aria-valuetext=${!available ? 'Unavailable' : `${text} dBFS`} min="-60" max="12"
        .value=${Math.min(12, Math.max(-60, db))}></meter>
      <span>${text}</span>
    </div>`
  }

  protected override render() {
    const levels = this.visibility.shown ? this.read?.() : undefined
    const phase = levels?.correlation
    // Silence in either ear has no angle. A zero would mean two
    // uncorrelated signals and would put a misleading dot at the center.
    return html`
      <header>Peak / RMS <span>dBFS</span></header>
      ${this.rail('Left peak', 'L', levels?.peakL)}
      ${this.rail('Right peak', 'R', levels?.peakR)}
      ${this.rail('Mid RMS', 'Mid', levels?.midRms)}
      ${this.rail('Side RMS', 'Side', levels?.sideRms)}
      <footer>Correlation <span>${phase === undefined ? '—' : phase.toFixed(2)}</span></footer>
      <div class="axis" aria-hidden="true">
        <i ?hidden=${phase === undefined} style=${`left:${50 + 50 * (phase ?? 0)}%`}></i>
      </div>
      <div class="scale" aria-hidden="true"><span>−1</span><span>0</span><span>+1</span></div>
    `
  }
}
customElements.define('stereo-image-meter', StereoImageMeter)
