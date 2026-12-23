import { LitElement, html } from 'lit'
import type { PanFordDesign } from '../sim/pan-ford-design'
import type { PanFordReading } from '../sim/pan-ford'
import { fordPhrase, lowString } from '../sim/pan-ford-score'
import { lowestHz } from '../sim/pan-ford-takes'
import { pitchName } from '../sim/note'
import { drawGlass } from './pan-ford-trace'
import { foundation } from './foundation'
import { VisibleMeter } from './visible-meter'
import falls from './pan-ford-falls.webp'
import styles from './styles/ford-glass.css'

let shared: Promise<HTMLImageElement> | undefined
const picture = () => shared ??= new Promise((resolve, reject) => {
  const image = new Image()
  image.onload = () => resolve(image)
  image.onerror = reject
  image.src = falls
})

/** The display of PAN•FORD. It reads the voice while it can be seen, and
 * draws the phrase alone when nothing plays. */
export class FordGlass extends LitElement {
  static override properties = {
    settings: { attribute: false }, running: { type: Boolean }, readVoice: { attribute: false }, status: {},
  }
  static override styles = [...foundation, styles]
  declare settings: PanFordDesign & { audioRoot: number }
  declare running: boolean
  declare readVoice?: () => PanFordReading | undefined
  /** Why there is no sound, or nothing while there is. */
  declare status?: string
  private image: HTMLImageElement | undefined
  private canvas: HTMLCanvasElement | undefined
  private size = 0
  private lastPaint = 0
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly resize = new ResizeObserver(() => this.fit())
  private readonly meter = new VisibleMeter(this, 40, () => this.running, () => {
    const now = performance.now()
    if (this.reduced.matches && now - this.lastPaint < 500) return
    this.lastPaint = now
    this.paint(this.readVoice?.())
  }, () => this.paint())

  override connectedCallback() {
    super.connectedCallback()
    picture().then(image => {
      this.image = image
      if (this.isConnected && !this.meter.shown) this.paint()
      else this.requestUpdate()
    }, () => { /* The traces need no picture. */ })
    if (this.canvas) this.resize.observe(this.canvas)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    this.canvas = this.renderRoot.querySelector('canvas')!
    this.resize.observe(this.canvas)
  }
  protected override updated() {
    this.paint(this.running ? this.readVoice?.() : undefined)
  }
  private fit() {
    if (!this.canvas) return
    this.size = this.canvas.clientWidth
    const pixels = Math.round(this.size * Math.min(2, devicePixelRatio))
    if (this.canvas.width !== pixels) this.canvas.width = this.canvas.height = pixels
    this.paint(this.running ? this.readVoice?.() : undefined)
  }

  private paint(reading?: PanFordReading) {
    const pen = this.canvas?.getContext('2d')
    if (!pen || !this.canvas || !this.size) return
    const scale = this.canvas.width / this.size
    pen.setTransform(scale, 0, 0, scale, 0, 0)
    const phrase = fordPhrase(this.settings)
    const still = this.reduced.matches ? { time: 0 } : {}
    drawGlass(pen, this.size, this.image, { ...phrase, ...reading, ...still })
    const put = (id: string, text: string) => {
      const field = this.renderRoot.querySelector(`#${id}`)
      if (field && field.textContent !== text) field.textContent = text
    }
    const bars = phrase.steps / 16
    const bar = reading?.phase === undefined ? undefined : Math.floor(reading.phase * bars) + 1
    put('bar', `${bar ?? '–'} / ${bars}`)
    put('cycle', reading?.cycle === undefined ? '–' : String(reading.cycle + 1))
    const latest = reading?.points?.[0]?.[0] ?? lowString(this.settings.audioRoot, this.settings.audioPanFordRoot)
    const hz = lowestHz * 2 ** (latest / 12)
    put('note', pitchName(hz))
    put('hz', `${hz.toFixed(1)} Hz`)
  }

  protected override render() {
    const { steps, notes } = fordPhrase(this.settings)
    const count = notes.length === 1 ? 'One note' : `${notes.length} notes`
    return html`<div class="bezel">
        <canvas role="img" aria-label="${count} in a phrase of ${steps / 16} bars, with waves of the harmonics, the fundamental and the tail"></canvas>
        <div class="names" aria-hidden="true"><span>Harmonics</span><span>Fundamental</span><span>Tail</span></div>
        <p role="status">${this.status}</p>
      </div>
      <dl>
        <div><dt>Bar</dt><dd id="bar"></dd></div>
        <div><dt>Cycle</dt><dd id="cycle"></dd></div>
        <div><dt>Note</dt><dd id="note"></dd></div>
        <div><dt>Pitch</dt><dd id="hz"></dd></div>
      </dl>`
  }
}
customElements.define('ford-glass', FordGlass)
