import { html, LitElement, type PropertyValues } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { SuspendedField } from '@waterfallsim/studio/scene/suspended'
import { SleevePainter } from '@waterfallsim/studio/ui/sleeve-painter'
import { ease, type Frame, frameOf, type Sleeve, type SphereFeed, type Spot, spotOf } from '@waterfallsim/studio/ui/spheres-layout'
import styles from './styles/record-sleeve.css'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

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
  /** The frame follows the authored values, not their automation. */
  declare settings: Settings
  declare preview: boolean
  /** The moving values. Read on every look, so no update has to pass through. */
  live?: Settings
  readSpheres: SphereFeed | undefined
  /** Told where the orbs are, the middle one first, for the stops among them. */
  place?: (spots: readonly Spot[]) => void
  /** Sample the field just painted on the same visible clock. */
  inspect: ((field: SuspendedField, time: number) => void) | undefined
  /** True while a stop is in hand. The frame waits for it to be let go. */
  busy: (() => boolean) | undefined
  /** The middle orb on the picture now. */
  spot: Spot | undefined
  readonly field = new SuspendedField()
  painter: SleevePainter | undefined
  private frame: Frame | undefined
  private seen = 0
  private failed = false
  /** A preview needs one picture. After it, only a new setting draws. */
  private get drawn() { return this.failed || !!this.painter?.frames }
  private held: number | undefined
  private readonly still = window.matchMedia('(prefers-reduced-motion: reduce)')
  private readonly meter: VisibleMeter

  constructor() {
    super()
    this.meter = new VisibleMeter(this, beat, () => !!this.layout && !(this.preview && this.drawn), () => this.look())
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.painter?.close()
    this.painter = undefined
    this.renderRoot.querySelector('canvas')?.remove()
    this.removeAttribute('painted')
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) this.requestUpdate()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('layout') || (changed.has('settings') && (changed.get('settings')?.orbCount ?? 0) < .5)) this.frame = undefined
  }
  /** Fit the group to the sleeve after a change, in about a second. */
  private follow(time: number, travel: number, calm: boolean) {
    const now = performance.now(), gap = Math.min(.1, (now - this.seen) / 1000)
    this.seen = now
    if (this.frame && this.busy?.()) return this.frame
    // A route can turn an empty authored scene into a full cluster.
    const scene = this.settings.orbCount < .5 && this.live ? this.live : this.settings
    const target = frameOf(scene, this.layout, time, travel)
    this.frame = this.frame && !calm ? ease(this.frame, target, -Math.expm1(-gap / .28)) : target
    return this.frame
  }
  protected override updated() {
    if (this.meter.shown) this.look()
  }
  /** The painter, once its programs are built. The plain sheet shows until
   * then, and in place of a picture that cannot be drawn. */
  private open() {
    if (this.failed) return
    try {
      if (this.painter) return this.painter.ready() ? this.painter : undefined
      const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false })
      if (!gl) {
        this.failed = true
        return
      }
      canvas.setAttribute('aria-hidden', 'true')
      canvas.hidden = true
      canvas.addEventListener('webglcontextlost', event => {
        if (this.painter?.owns(canvas)) {
          event.preventDefault()
          this.painter = undefined
          canvas.remove()
          this.removeAttribute('painted')
        }
      })
      this.renderRoot.append(canvas)
      this.painter = new SleevePainter(gl)
    } catch (error) {
      // The sheet, the index and every control still work on plain paper.
      console.warn('Spheres shows plain paper', error)
      this.painter?.close()
      this.painter = undefined
      this.renderRoot.querySelector('canvas')?.remove()
      this.failed = true
    }
    return
  }
  private look() {
    const { layout, field } = this, s = this.live ?? this.settings
    if (!layout || !s) return
    const sim = this.readSpheres?.(), calm = this.still.matches || this.preview
    if (calm) this.held ??= sim?.time ?? 0
    else this.held = undefined
    const time = this.held ?? sim?.time ?? 0, travel = sim?.riverTravel ?? 0, frame = this.follow(time, travel, calm)
    field.update(s, time, false, calm ? undefined : sim?.spheres.responses, travel)
    field.appendBeads(s, calm ? 0 : sim?.spheres.dripPhase ?? 0, calm ? [] : sim?.bodies ?? [], 0)
    const density = this.preview ? 1 : Math.min(2, Math.max(1.5, devicePixelRatio))
    const painter = this.open()
    if (painter?.paint(field, s, time, travel, frame, layout, density, getComputedStyle(this).fontFamily) && painter.frames === 1) {
      this.renderRoot.querySelector('canvas')?.removeAttribute('hidden')
      this.toggleAttribute('painted', true)
      // A preview can stop looking now.
      if (this.preview) this.requestUpdate()
    }
    const spots: Spot[] = []
    for (let i = 0, n = s.orbCount < .5 ? 0 : Math.round(s.orbCount) + Math.round(s.orbSatellites); i < n; i++) {
      const spot = spotOf(field, i, s, travel, frame)
      if (spot && (!i || spot.r > 5)) spots.push(spot)
    }
    this.spot = spots[0]
    this.place?.(spots)
    this.inspect?.(field, time)
  }
  protected override render() {
    return html``
  }
}
customElements.define('record-sleeve', RecordSleeve)
