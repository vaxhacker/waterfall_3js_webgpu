import { html, LitElement, type PropertyValues } from 'lit'
import { iceBlocked } from '@waterfallsim/studio/scene/ice-cone'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { IceBlades } from '@waterfallsim/studio/ui/ice-blades'
import { paintChest, paintGlass, poolCover } from '@waterfallsim/studio/ui/ice-chest'
import { iceChanged } from '@waterfallsim/studio/ui/ice-forms'
import { paintGrips } from '@waterfallsim/studio/ui/ice-grips'
import { type Chest, panelKeys } from '@waterfallsim/studio/ui/ice-layout'
import { paintFalls, paintRunning } from '@waterfallsim/studio/ui/ice-water'
import styles from './styles/ice-face.css'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

/** Behind the glass of the door, from back to front. */
const inside = ['falls', 'running', 'blades', 'glass'] as const
type Layer = 'chest' | (typeof inside)[number] | 'grips'
const beat = 40

/** The picture of Icicle. Each layer is painted again only when something in
 * it changed. The water alone moves, and only while the face can be seen. */
export class IceFace extends LitElement {
  static override styles = styles
  static override properties = {
    layout: { attribute: false },
    settings: { attribute: false },
    live: { attribute: false, hasChanged: iceChanged },
    running: { type: Boolean },
    preview: { type: Boolean },
  }
  declare layout: Chest
  /** The grips stand at these values and the ice at the live ones. */
  declare settings: Settings
  declare live: Settings
  declare running: boolean
  declare preview: boolean
  private readonly blades = new IceBlades()
  private readonly painted = new Map<Layer, string>()
  private readonly still = window.matchMedia('(prefers-reduced-motion: reduce)')
  private readonly meter: VisibleMeter
  private cutting = false
  /** The scene moved on while nobody could see the face. */
  private stale = false
  private moved = 0
  private clock = 0
  private drip = 0

  constructor() {
    super()
    this.meter = new VisibleMeter(this, beat, () => !this.preview && !!this.layout && (this.stale || this.cutting || this.flows), () => this.tick())
  }
  private get flows() {
    const { live } = this
    return this.running && !this.still.matches && live.freeze < 99.5 && (live.iceDrip > 0 || riverFlow(live) > 0)
  }

  private tick() {
    if (this.stale) this.draw(true)
    if (this.flows) {
      this.clock += beat
      this.drip += beat * this.live.iceDrip
      this.stream()
    }
    if (!this.cutting) return
    const settled = performance.now() - this.moved > 260
    this.cutting = this.blades.work(this.layout.falls, this.live, settled, 7) || !settled
    this.layer('blades', ctx => this.blades.paint(ctx, this.layout.falls, this.live))
    if (!this.cutting) this.requestUpdate()
  }

  /** Paint a layer, or only when its key is new. */
  private layer(name: Layer, paint: (ctx: CanvasRenderingContext2D) => void, key?: string) {
    if (key !== undefined && this.painted.get(name) === key) return
    this.painted.set(name, key ?? '')
    const canvas = this.renderRoot.querySelector<HTMLCanvasElement>(`#${name}`), ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const { width, height } = name === 'chest' || name === 'grips' ? this.layout : this.layout.glass, scale = this.preview ? 1 : 2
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
    this.layer('running', ctx => paintRunning(ctx, this.layout.falls, this.live, flow, this.blades.tips, this.clock, this.drip))
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('live') && !changed.has('layout')) return
    this.moved = performance.now()
    this.cutting = !this.preview
  }
  protected override updated(changed: PropertyValues<this>) {
    if (!this.layout) return
    if (this.preview || this.meter.shown || !this.painted.size) this.draw(this.stale || changed.has('live') || changed.has('layout'))
    else this.stale = true
  }
  private draw(scene: boolean) {
    const { layout, live, settings } = this
    this.stale = false
    const { falls } = layout, size = `${layout.width} ${layout.height}`
    this.layer('chest', ctx => paintChest(ctx, layout), size)
    this.layer('falls', ctx => paintFalls(ctx, falls), size)
    if (scene) {
      // The first picture is rough and complete. The fine cut follows.
      if (!this.painted.has('blades')) while (this.blades.work(falls, live, false, 1000));
      this.layer('blades', ctx => this.blades.paint(ctx, falls, live))
      this.layer('glass', ctx => paintGlass(ctx, falls, live), [size, Math.round(live.frost / 2), poolCover(live).toFixed(2)].join())
      this.stream()
    }
    this.layer('grips', ctx => paintGrips(ctx, layout, settings, live),
      [size, Math.round(live.freeze * 2), settings.freeze, settings.icicles, settings.iceRidge, ...panelKeys.map(key => settings[key]), iceBlocked(settings)].join())
  }
  protected override render() {
    const { x, y, width, height } = this.layout.glass
    return html`<canvas id="chest" aria-hidden="true"></canvas>
      <div style=${`left:${x}px;top:${y}px;width:${width}px;height:${height}px`}>
        ${inside.map(name => html`<canvas id=${name} aria-hidden="true"></canvas>`)}
      </div>
      <canvas id="grips" aria-hidden="true"></canvas>`
  }
}
customElements.define('ice-face', IceFace)
