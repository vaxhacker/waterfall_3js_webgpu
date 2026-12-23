import { html, LitElement, type PropertyValues, svg } from 'lit'
import type { Settings } from '../sim/settings'
import { cycling, type FloodKey, floodShape } from './flood-cycle'
import { VisibleMeter } from './visible-meter'
import styles from './styles/flood-strip.css'

const drawn: FloodKey[] = ['floodPulse', 'floodPeriod', 'floodHold', 'floodSoak', 'floodDry']
const changed = (a?: Settings, b?: Settings) => a !== b && (!a || !b || cycling(a) !== cycling(b) || drawn.some(key => a[key] !== b[key]))
const width = 600, height = 60

/** One flood as time from left to right: the water rises, holds and falls,
 * and the wet rock it leaves fades as it dries. A dot marks now. */
export class FloodStrip extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false, hasChanged: changed }, running: { type: Boolean }, readTime: { attribute: false }, lit: { reflect: true },
  }
  declare settings: Settings
  declare running: boolean
  declare readTime?: (() => number) | undefined
  /** The control in use, to show off its part. */
  declare lit: FloodKey | ''
  private shape: ReturnType<typeof floodShape> | undefined

  constructor() {
    super()
    this.lit = ''
    new VisibleMeter(this, 50, () => this.running && cycling(this.settings), this.mark)
  }
  private readonly mark = () => {
    const dot = this.renderRoot.querySelector<HTMLElement>('i'), { shape, settings: s } = this
    if (!dot || !shape) return
    const time = this.readTime?.() ?? 0, at = time - Math.floor(time / s.floodPeriod) * s.floodPeriod
    dot.style.left = `${100 * shape.x(at) / width}%`
    dot.style.top = `${100 * shape.y(shape.level(at)) / height}%`
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('settings') || !this.shape) this.shape = floodShape(this.settings, width, height)
  }
  protected override updated() { this.mark() }

  protected override render() {
    const { shape, settings: s } = this
    if (!shape) return
    const { line, damp, top, x, share } = shape, hold = s.floodHold / 100, moving = 1 - hold, period = s.floodPeriod, crest = x(.32 * moving * period)
    const fill = `M0,${height} L${line.join(' ')} L${width},${height}Z`
    const middle = 100 * share * (.32 * moving + hold / 2), dry = 100 * share * Math.min(.82, .32 * moving + hold + .48 * moving + .02)
    return html`<svg viewBox=${`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img"
        aria-label=${`One flood every ${period} seconds. Rock is half dry ${s.floodDry} seconds after the water leaves it.`}>
        <defs>
          <linearGradient id="damp">${damp.map((wet, i) => i % 4 ? '' : svg`<stop offset=${i / (damp.length - 1)} stop-color="#ff7fab" stop-opacity=${(i / (damp.length - 1) * width > crest ? .72 * wet : 0).toFixed(3)}/>`)}</linearGradient>
          <linearGradient id="later"><stop offset=${share} stop-color="#fff"/><stop offset=${Math.min(1, share + .001)} stop-color="#fff" stop-opacity="0"/></linearGradient>
          <mask id="one"><rect width=${width} height=${height} fill="url(#later)"/></mask>
        </defs>
        <g mask="url(#one)"><rect class="damp" y=${top} width=${width} height=${Math.max(0, height - top)} fill="url(#damp)"/><path class="water" d=${fill}/><polyline points=${line.join(' ')}/></g>
        <path class="crest" d=${`M${crest},${top}H${x((.32 * moving + hold) * period)}`}/>
        <path class="period" d=${`M0,${height - 1.5}H${x(period)}`}/>
      </svg>
      ${s.floodPulse ? html`<span class="flood" style=${`left:${middle}%`}>flood</span>` : ''}
      ${s.floodPulse ? html`<span class="drying" style=${`left:${dry}%`}>drying</span>` : ''}
      <i ?hidden=${!cycling(s)}></i>`
  }
}
customElements.define('flood-strip', FloodStrip)
