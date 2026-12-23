import { html, LitElement, type PropertyValues } from 'lit'
import { riverFlow } from '../sim/discharge'
import type { Parameter, Settings } from '../sim/settings'
import { IceBlades } from './ice-blades'
import { iceChanged } from './ice-forms'
import type { IceLayout } from './ice-layout'
import { paintFrame, paintGrips } from './ice-shelf'
import { paintFalls, paintRunning } from './ice-water'
import styles from './styles/ice-face.css'
import { VisibleMeter } from './visible-meter'

const layers = ['falls', 'running', 'blades', 'frame', 'grips'] as const
type Layer = (typeof layers)[number]
const beat = 40

/** The picture of Icicle. Each layer is painted again only when something in
 * it changed. The water alone moves, and only while the face can be seen. */
export class IceFace extends LitElement {
  static override styles = styles
  static override properties = {
    layout: { attribute: false },
    settings: { attribute: false },
    live: { attribute: false, hasChanged: iceChanged },
    keys: { attribute: false },
    running: { type: Boolean },
    preview: { type: Boolean },
  }
  declare layout: IceLayout
  /** The grips stand at these values and the ice at the live ones. */
  declare settings: Settings
  declare live: Settings
  declare keys: readonly Parameter[]
  declare running: boolean
  declare preview: boolean
  private readonly blades = new IceBlades()
  private readonly painted = new Map<Layer, string>()
  private readonly still = window.matchMedia('(prefers-reduced-motion: reduce)')
  private cutting = false
  private moved = 0
  private clock = 0
  private drip = 0

  constructor() {
    super()
    new VisibleMeter(this, beat, () => !this.preview && !!this.layout && (this.cutting || this.flows), () => this.tick())
  }
  private get flows() { return this.running && !this.still.matches && this.live.freeze < 99.5 }

  private tick() {
    if (this.flows) {
      this.clock += beat
      this.drip += beat * this.live.iceDrip
      this.stream()
    }
    if (!this.cutting) return
    const settled = performance.now() - this.moved > 260
    this.cutting = this.blades.work(this.layout, this.live, settled, 7) || !settled
    this.layer('blades', ctx => this.blades.paint(ctx, this.layout, this.live))
    if (!this.cutting) this.requestUpdate()
  }

  /** Paint a layer, or only when its key is new. */
  private layer(name: Layer, paint: (ctx: CanvasRenderingContext2D) => void, key?: string) {
    if (key !== undefined && this.painted.get(name) === key) return
    this.painted.set(name, key ?? '')
    const canvas = this.renderRoot.querySelector<HTMLCanvasElement>(`#${name}`), ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const { width, height } = this.layout, scale = this.preview ? 1 : 2
    if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.clearRect(0, 0, width, height)
    paint(ctx)
  }
  private stream() {
    const flow = Math.min(1, riverFlow(this.live) / 6)
    this.layer('running', ctx => paintRunning(ctx, this.layout, this.live, flow, this.blades.tips, this.clock, this.drip))
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('live') && !changed.has('layout')) return
    this.moved = performance.now()
    this.cutting = !this.preview
  }
  protected override updated(changed: PropertyValues<this>) {
    const { layout, live, settings } = this
    if (!layout) return
    const size = `${layout.width} ${layout.height}`
    this.layer('falls', ctx => paintFalls(ctx, layout), size)
    if (changed.has('live') || changed.has('layout')) {
      // The first picture is rough and complete. The fine cut follows.
      if (!this.painted.has('blades')) while (this.blades.work(layout, live, false, 1000));
      this.layer('blades', ctx => this.blades.paint(ctx, layout, live))
      this.layer('frame', ctx => paintFrame(ctx, layout, live), [size, Math.round(live.frost / 4), live.iceGlaze, Math.round(live.freeze / 5)].join())
      this.stream()
    }
    this.layer('grips', ctx => paintGrips(ctx, layout, settings, live, this.keys),
      [size, live.freeze.toFixed(1), settings.freeze, settings.icicles, settings.iceRidge, ...this.keys.map(key => settings[key]), ...this.keys].join())
  }
  protected override render() {
    return html`${layers.map(name => html`<canvas id=${name} aria-hidden="true"></canvas>`)}`
  }
}
customElements.define('ice-face', IceFace)
