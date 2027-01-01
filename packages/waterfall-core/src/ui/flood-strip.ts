import { html, LitElement, type PropertyValues, svg } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { cycling, type FloodKey, floodShape, floodTimes } from '@waterfallsim/studio/ui/flood-cycle'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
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
    const { line, damp, top, x, leaves, dried } = shape, { crest, turn } = floodTimes(s), last = damp.length - 1
    const fill = `M0,${height} L${line.join(' ')} L${width},${height}Z`, across = (time: number) => `${(100 * x(time) / width).toFixed(2)}%`
    return html`<svg viewBox=${`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img"
        aria-label=${`One flood every ${s.floodPeriod} seconds. Rock is half dry ${s.floodDry} seconds after the water leaves it.`}>
        <defs><linearGradient id="damp">${damp.map((wet, i) => i % 2 ? '' : svg`<stop offset=${i / last} stop-color="#ff7fab" stop-opacity=${(.72 * wet).toFixed(3)}/>`)}</linearGradient></defs>
        <rect class="damp" y=${top} width=${width} height=${height - top} fill="url(#damp)"/>
        <path class="water" d=${fill}/><polyline points=${line.join(' ')}/>
        <path class="crest" d=${`M${x(crest)},${top}H${x(turn)}`}/>
        <path class="period" d=${`M0,${height - 1.5}H${width}`}/>
      </svg>
      ${s.floodPulse ? html`<span class="flood" style=${`left:${across((crest + turn) / 2)}`}>flood</span>
        <div class="drying" style=${`left:${across(leaves)};width:${across(dried - leaves)}`}><span>drying</span></div>` : ''}
      <i ?hidden=${!cycling(s)}></i>`
  }
}
customElements.define('flood-strip', FloodStrip)
