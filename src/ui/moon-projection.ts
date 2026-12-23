import { html, LitElement, type PropertyValues } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import { moonBlocked, warmMoon, type MoonState } from '../sim/moonlight'
import type { CameraRig } from '../sim/camera'
import { framedFalls } from '../sim/framed-falls'
import { wholeScene, type SceneCrop } from '../sim/scene-crop'
import type { Settings } from '../sim/settings'
import { discSurveyed, paintDisc, surveyDisc } from './lunar-disc'
import { glassPlan, lookFor, paintOptics, paintSky, type GlassPlan } from './moon-optics'
import './scene-glass'
import styles from './styles/moon-projection.css'

/** The picture behind the glass: the running scene, with the moon of the
 * shared Orrery enlarged above the falls and its light projected over them.
 * The water, spray, bow and glint are the scene's own. It only shows. */
export class MoonProjection extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, state: { attribute: false }, plan: { attribute: false }, rig: { attribute: false },
    watchVideo: { attribute: false }, label: {},
  }
  /** The moving scene, with modulation. */
  declare settings: Settings
  declare state: MoonState
  declare plan: GlassPlan
  declare rig?: CameraRig | undefined
  declare watchVideo?: VideoFeed | undefined
  declare label: string
  private readonly drawn: Record<string, string> = {}
  private still?: HTMLCanvasElement
  private taken = -Infinity
  private pending = 0
  private painted = -Infinity

  constructor() {
    super()
    this.plan = glassPlan(1052, 586, false)
    this.label = 'The moon over the waterfall, live'
  }
  private readonly cut = (shape: number): SceneCrop => {
    const { scene, height } = this.plan, box = height - scene.top
    return this.rig ? framedFalls(this.rig.camera, shape, (scene.lip - scene.top) / box, (scene.foot - scene.top) / box) : wholeScene
  }
  /** Keep a small copy of the scene for the preset prints. The canvas of the
   * live picture can only be read while its frame is being shown. */
  private readonly keep = (event: Event) => {
    event.stopPropagation()
    const now = performance.now(), live = this.renderRoot.querySelector('scene-glass')?.shadowRoot?.querySelector('canvas')
    if (!live || now - this.taken < 2500) return
    this.taken = now
    this.still ??= Object.assign(document.createElement('canvas'), { width: 320, height: 160 })
    this.still.getContext('2d')?.drawImage(live, 0, 0, 320, 160)
  }
  /** Draw this picture with other trims, for a print. */
  readonly print = (canvas: HTMLCanvasElement, patch: Partial<Settings>) => {
    const { plan, state } = this, c = canvas.getContext('2d')
    if (!c) return
    const s = { ...this.settings, ...patch }, view = Math.min(plan.width, plan.height * canvas.width / canvas.height)
    const w = Math.round(canvas.width * plan.width / view), h = Math.round(w * plan.height / plan.width), scale = w / plan.width
    const sheet = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const optics = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const d = sheet.getContext('2d'), o = optics.getContext('2d'), look = lookFor(s, { ...state, gain: state.gain * s.moonLight / (this.settings.moonLight || 1) })
    if (!d || !o) return
    d.setTransform(scale, 0, 0, scale, 0, 0)
    paintSky(d, plan, look.light)
    if (this.still) {
      d.save()
      d.beginPath()
      d.rect(0, plan.scene.lip, plan.width, plan.height)
      d.clip()
      d.drawImage(this.still, 0, plan.scene.top, plan.width, plan.height - plan.scene.top)
      d.restore()
    }
    paintOptics(o, plan, s, look)
    d.globalCompositeOperation = 'screen'
    d.drawImage(optics, 0, 0, plan.width, plan.height)
    d.globalCompositeOperation = 'source-over'
    const disc = this.renderRoot.querySelector<HTMLCanvasElement>('.moon'), { x, y, radius } = plan.moon
    if (disc && !disc.hidden) d.drawImage(disc, x - radius, y - radius, radius * 2, radius * 2)
    c.drawImage(sheet, (canvas.width - w) / 2, 0)
  }
  /** Repaint a layer only when something it shows has changed. */
  private layer(name: string, values: readonly unknown[], paint: (c: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => void) {
    const key = values.map(v => typeof v === 'number' ? v.toFixed(3) : v).join()
    if (this.drawn[name] === key) return
    const canvas = this.renderRoot.querySelector<HTMLCanvasElement>('.' + name), c = canvas?.getContext('2d')
    if (!canvas || !c) return
    this.drawn[name] = key
    paint(c, canvas)
  }
  protected override updated(_changed: PropertyValues<this>) {
    const { settings: s, state, plan } = this, { width, height, moon } = plan
    const look = lookFor(s, state), size = [width, height, moon.y, moon.radius]
    this.layer('sky', [...size, look.light], (c, canvas) => {
      canvas.width = width
      canvas.height = height
      paintSky(c, plan, look.light)
    })
    // The fan is soft. Half the resolution looks the same and stays quick
    // while an LFO moves it.
    this.layer('optics', [...size, look.light, look.beams, look.corona, look.ring, s.moonBeamWidth, s.moonBeamSoftness, s.moonBeamReach, s.moonBeamShade, s.moonWarmth], (c, canvas) => {
      canvas.width = Math.round(width / 2)
      canvas.height = Math.round(height / 2)
      paintOptics(c, plan, s, look)
    })
    if (this.risen) this.disc()
  }
  /** The disc is the one costly drawing. It waits for the window to open the
   * first time, and follows a fast Orrery clock at most twice a second. */
  private disc() {
    const wait = discSurveyed() ? this.painted + 500 - performance.now() : 60, { settings: s, state } = this
    if (wait > 0 && this.isConnected) {
      this.pending ||= window.setTimeout(() => {
        this.pending = 0
        surveyDisc()
        this.painted = -Infinity
        this.requestUpdate()
      }, wait)
      return
    }
    this.layer('moon', [...state.sun, state.shadow, state.star, state.radius, s.moonType], (_c, canvas) => {
      paintDisc(canvas, state, warmMoon(s.moonType) ? [1, .86, .7] : [1, 1, 1])
      this.painted = performance.now()
    })
  }
  override disconnectedCallback() {
    clearTimeout(this.pending)
    this.pending = 0
    super.disconnectedCallback()
  }
  private get risen() {
    const reason = moonBlocked(this.settings, this.state)
    return reason !== 'No moon' && reason !== 'Below horizon'
  }
  protected override render() {
    const { width, height, moon, scene } = this.plan, share = (n: number, of: number) => n / of * 100 + '%'
    return html`<canvas class="sky" aria-hidden="true"></canvas>
      <scene-glass .watchVideo=${this.watchVideo} .cut=${this.cut} .label=${this.label} @scene-frame=${this.keep}
        style=${`top:${share(scene.top, height)};--lip:${share(scene.lip - scene.top, height - scene.top)}`}></scene-glass>
      <canvas class="optics" aria-hidden="true"></canvas>
      <canvas class="moon" aria-hidden="true" ?hidden=${!this.risen} style=${`left:${share(moon.x - moon.radius, width)};top:${share(moon.y - moon.radius, height)};width:${share(moon.radius * 2, width)};--cut:${share(scene.lip + 8 - moon.y + moon.radius, moon.radius * 2)}`}></canvas>
      <div class="shade" aria-hidden="true"></div>`
  }
}
customElements.define('moon-projection', MoonProjection)
