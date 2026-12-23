import { html, LitElement, type PropertyValues } from 'lit'
import type { Settings } from '../sim/settings'
import { SuspendedField } from '../sim/suspended'
import { SleevePainter } from './sleeve-painter'
import { type Frame, frameOf, type Sleeve, type SphereFeed, type Spot, spotOf } from './spheres-layout'
import styles from './styles/record-sleeve.css'
import { VisibleMeter } from './visible-meter'

const beat = 33

/** The picture of Spheres: the scene's own cluster over a printed sleeve. It
 * looks thirty times a second while it can be seen, and paints when an orb,
 * the liquid or the sleeve is different from the picture on show. */
export class RecordSleeve extends LitElement {
  static override styles = styles
  static override properties = {
    layout: { attribute: false },
    settings: { attribute: false },
    preview: { type: Boolean },
  }
  declare layout: Sleeve
  /** The frame follows the authored values, so automation never moves it. */
  declare settings: Settings
  declare preview: boolean
  /** The moving values. Read on every look, so no update has to pass through. */
  live?: Settings
  readSpheres: SphereFeed | undefined
  /** Told where the orbs are, the middle one first, for the stops among them. */
  place?: (spots: readonly Spot[]) => void
  /** The middle orb on the picture now. */
  spot: Spot | undefined
  readonly field = new SuspendedField()
  painter: SleevePainter | undefined
  private frame: Frame = { x: 0, y: 0, scale: 1 }
  private failed = false
  private held: number | undefined
  private readonly still = window.matchMedia('(prefers-reduced-motion: reduce)')
  private readonly meter: VisibleMeter

  constructor() {
    super()
    this.meter = new VisibleMeter(this, beat, () => !this.preview && !!this.layout, () => this.look())
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.painter?.close()
    this.painter = undefined
    this.renderRoot.querySelector('canvas')?.remove()
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) this.requestUpdate()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (this.layout && this.settings && (changed.has('layout') || changed.has('settings'))) this.frame = frameOf(this.settings, this.layout)
  }
  protected override updated() {
    if (this.preview || this.meter.shown) this.look()
  }
  private open() {
    if (this.painter || this.failed) return this.painter
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false })
    if (!gl) {
      this.failed = true
      return
    }
    canvas.setAttribute('aria-hidden', 'true')
    canvas.addEventListener('webglcontextlost', event => {
      if (this.painter?.owns(canvas)) {
        event.preventDefault()
        this.painter = undefined
        canvas.remove()
      }
    })
    this.renderRoot.append(canvas)
    try {
      this.painter = new SleevePainter(gl)
      return this.painter
    } catch (error) {
      // The sheet, the index and every control still work on plain paper.
      console.warn('Spheres shows plain paper', error)
      canvas.remove()
      this.failed = true
      return
    }
  }
  private look() {
    const { layout, field, frame } = this, s = this.live ?? this.settings
    if (!layout || !s) return
    const sim = this.readSpheres?.(), calm = this.still.matches
    if (calm) this.held ??= sim?.time ?? 0
    else this.held = undefined
    const time = this.held ?? sim?.time ?? 0, travel = sim?.riverTravel ?? 0
    field.update(s, time, false, calm ? undefined : sim?.spheres.responses, travel)
    const flying = field.appendBeads(s, calm ? 0 : sim?.spheres.dripPhase ?? 0, calm ? [] : sim?.bodies ?? [], 0)
    const density = this.preview ? 1 : Math.min(2, Math.max(1.5, devicePixelRatio))
    this.open()?.paint(field, flying, s, time, travel, frame, layout, density, getComputedStyle(this).fontFamily)
    const spots: Spot[] = []
    for (let i = 0, n = s.orbCount < .5 ? 0 : Math.round(s.orbCount) + Math.round(s.orbSatellites); i < n; i++) {
      const spot = spotOf(field, i, s, travel, frame)
      if (spot && (!i || spot.r > 5)) spots.push(spot)
    }
    this.spot = spots[0]
    this.place?.(spots)
  }
  protected override render() {
    return html``
  }
}
customElements.define('record-sleeve', RecordSleeve)
