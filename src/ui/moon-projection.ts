import { html, LitElement, type PropertyValues } from 'lit'
import type { MoonfallLight } from '@waterfallsim/studio/graphics/moonfall-monitor'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { moonBlocked, warmMoon, type MoonState } from '@waterfallsim/studio/scene/moonlight'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { Brushwork } from '@waterfallsim/studio/ui/brushwork'
import { emit } from '@waterfallsim/studio/ui/events'
import { paintDisc } from '@waterfallsim/studio/ui/lunar-disc'
import { exampleCrop, glassPlan, lookFor, paintOptics, paintSky, type GlassPlan, type Look } from '@waterfallsim/studio/ui/moon-optics'
import '@waterfallsim/studio/ui/moonfall-glass'
import styles from './styles/moon-projection.css'

/** The picture behind the glass: an example waterfall, the same over every
 * scene, under the enlarged moon of the shared Orrery. The trims light it as
 * they light the scene. Without a moon in the sky the disc is gray and the
 * falls lie in the dark. It only shows.
 *
 * @fires printable once the falls are there for the prints, and once the moon is */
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
  /** What the moon on its way will show. */
  private asked = ''
  private readonly brush = new Brushwork(() => this.shine(), () => !this.drawn.moon, 11)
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
  /** Draw this picture with other trims and the moon they give, for a print. */
  readonly print = (canvas: HTMLCanvasElement, patch: Partial<Settings>, state: MoonState) => {
    const { plan } = this, c = canvas.getContext('2d')
    if (!c) return
    const s = { ...this.settings, ...patch }, view = Math.min(plan.width, plan.height * canvas.width / canvas.height)
    const w = Math.round(canvas.width * plan.width / view), h = Math.round(w * plan.height / plan.width), scale = w / plan.width
    const sheet = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const optics = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const d = sheet.getContext('2d'), o = optics.getContext('2d'), look = lookFor(s, state)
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
  /** The disc is the one costly drawing. It is spread over several frames,
   * and follows a fast Orrery clock at most twice a second. */
  private disc() {
    if (this.face.key === this.asked) return
    const wait = this.painted + 500 - performance.now()
    if (wait > 0) {
      this.pending ||= window.setTimeout(() => {
        this.pending = 0
        this.painted = -Infinity
        this.requestUpdate()
      }, wait)
      return
    }
    this.asked = this.face.key
    this.painted = performance.now()
    this.brush.request()
  }
  /** A sky without a moon keeps its place with a plain full disc, grayed out. */
  private get face() {
    const { moonType } = this.settings, face = this.risen ? this.state : { sun: [0, 0, 1] as const, shadow: 0, star: 0, radius: 0 }
    return { ...face, moonType, key: [...face.sun, face.shadow, face.star, face.radius].map(v => v.toFixed(3)).join() + moonType }
  }
  /** Resolves once the moon that was asked for is there. */
  get settled() { return this.brush.settled }
  private *shine() {
    const canvas = this.renderRoot.querySelector<HTMLCanvasElement>('.moon'), { face } = this, first = !this.drawn.moon
    if (!canvas) return
    yield* paintDisc(canvas, face, warmMoon(face.moonType) ? [1, .86, .7] : [1, 1, 1])
    this.drawn.moon = face.key
    if (first) emit(this, 'printable', undefined)
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) this.requestUpdate()
  }
  override disconnectedCallback() {
    clearTimeout(this.pending)
    this.pending = 0
    this.brush.stop()
    // A picture left unfinished is asked for again.
    this.asked = this.drawn.moon ?? ''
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
