import { html, LitElement, type PropertyValues } from 'lit'
import type { MoonfallLight } from '../gpu/moonfall-monitor'
import type { VideoFeed } from '../gpu/video-monitor'
import { moonBlocked, warmMoon, type MoonState } from '../sim/moonlight'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import { discSurveyed, paintDisc, surveyDisc } from './lunar-disc'
import { exampleCrop, glassPlan, lookFor, paintOptics, paintSky, type GlassPlan, type Look } from './moon-optics'
import './moonfall-glass'
import styles from './styles/moon-projection.css'

/** The picture behind the glass: an example waterfall, the same over every
 * scene, under the enlarged moon of the shared Orrery. The trims light it as
 * they light the scene. Without a moon in the sky the disc is gray and the
 * falls lie in the dark. It only shows.
 *
 * @fires printable once the falls are there for the prints */
export class MoonProjection extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, state: { attribute: false }, plan: { attribute: false },
    watchVideo: { attribute: false }, label: {},
  }
  /** The moving scene, with modulation. */
  declare settings: Settings
  declare state: MoonState
  declare plan: GlassPlan
  declare watchVideo?: VideoFeed | undefined
  declare label: string
  private readonly drawn: Record<string, string> = {}
  private still?: HTMLCanvasElement
  private taken = -Infinity
  private takenIn = ''
  private pending = 0
  private painted = -Infinity
  private lit: { key: string, light: MoonfallLight } = { key: '', light: { color: [0, 0, 0], mist: 0, bow: 0, glint: 0 } }

  constructor() {
    super()
    this.plan = glassPlan(1052, 586, false)
    this.label = 'The moon over an example waterfall'
  }
  private readonly cut = (shape: number) => exampleCrop(this.plan, shape)
  /** Keep a small copy of the falls for the preset prints. The canvas of the
   * live picture can only be read while its frame is being shown. */
  private readonly keep = (event: Event) => {
    event.stopPropagation()
    const now = performance.now(), live = this.renderRoot.querySelector('moonfall-glass')?.shadowRoot?.querySelector('canvas')
    // In a resting scene no later picture follows, so a new light counts at once.
    if (!live || now - this.taken < 2500 && this.takenIn === this.lit.key) return
    this.taken = now
    this.takenIn = this.lit.key
    const first = !this.still
    this.still ??= Object.assign(document.createElement('canvas'), { width: 320, height: 160 })
    this.still.getContext('2d')?.drawImage(live, 0, 0, 320, 160)
    if (first) emit(this, 'printable', undefined)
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
    if (disc && this.risen) d.drawImage(disc, x - radius, y - radius, radius * 2, radius * 2)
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
    this.disc()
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
    // A sky without a moon keeps its place with a plain full disc, grayed out.
    const face = this.risen ? state : { sun: [0, 0, 1] as const, shadow: 0, star: 0, radius: 0 }
    this.layer('moon', [...face.sun, face.shadow, face.star, face.radius, s.moonType], (_c, canvas) => {
      paintDisc(canvas, face, warmMoon(s.moonType) ? [1, .86, .7] : [1, 1, 1])
      this.painted = performance.now()
    })
  }
  override disconnectedCallback() {
    clearTimeout(this.pending)
    this.pending = 0
    super.disconnectedCallback()
  }
  /** The numbers the falls are lit by. The same object while none of them
   * changes, so a resting picture is not drawn again. */
  private lightOf({ light, tint, mist, bow, glint }: Look) {
    const color = [light * tint[0], light * tint[1], light * tint[2]] as const, key = [...color, mist, bow, glint].map(n => n.toFixed(3)).join()
    if (key !== this.lit.key) this.lit = { key, light: { color, mist, bow, glint } }
    return this.lit.light
  }
  private get risen() {
    const reason = moonBlocked(this.settings, this.state)
    return reason !== 'No moon' && reason !== 'Below horizon'
  }
  protected override render() {
    const { width, height, moon, scene } = this.plan, look = lookFor(this.settings, this.state), share = (n: number, of: number) => n / of * 100 + '%'
    return html`<canvas class="sky" aria-hidden="true"></canvas>
      <moonfall-glass .watchVideo=${this.watchVideo} .cut=${this.cut} .light=${this.lightOf(look)} .label=${this.label} @scene-frame=${this.keep}
        style=${`top:${share(scene.top, height)};--lip:${share(scene.lip - scene.top, height - scene.top)}`}></moonfall-glass>
      <canvas class="optics" aria-hidden="true"></canvas>
      <canvas class="moon" aria-hidden="true" ?data-off=${!this.risen} style=${`left:${share(moon.x - moon.radius, width)};top:${share(moon.y - moon.radius, height)};width:${share(moon.radius * 2, width)};--cut:${share(scene.lip + 8 - moon.y + moon.radius, moon.radius * 2)}`}></canvas>
      <div class="shade" aria-hidden="true"></div>`
  }
}
customElements.define('moon-projection', MoonProjection)
