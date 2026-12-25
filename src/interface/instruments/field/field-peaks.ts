import { html, LitElement, svg } from 'lit'
import type { MeterReader } from '../../../simulation/sound/mixer/mixer'
import { VisibleMeter } from '../../controls/visible-meter'
import { requiredElements } from '../../controls/required-element'
import styles from './field-peaks.css'

const ears = ['left', 'right'] as const
const marks = [-60, -40, -30, -20, -10, 0, 6]
const sweep = (db: number) => -53 + 106 * ((db + 60) / 66) ** 1.4
const tip = 'Recording dry peaks after inserts, pan and Dry gain. Includes APOLLO and SCRIPTURE on the same strip. Sends and Master are separate.'
function point(db: number, radius: number) {
  const angle = sweep(db) * Math.PI / 180
  return `${100 + radius * Math.sin(angle)} ${112 - radius * Math.cos(angle)}`
}
const scale = svg`<g>
  <path d=${`M${point(-60,86)}A86 86 0 0 1 ${point(6,86)}`} fill="none" stroke="#292721" stroke-width="2"/>
  <path d=${`M${point(-6,83)}A83 83 0 0 1 ${point(6,83)}`} fill="none" stroke="#b1230e" stroke-width="6"/>
  ${Array.from({ length: 34 }, (_, i) => -60 + 2 * i).map(db => svg`
    <path stroke=${db >= 0 ? '#ac220d' : '#2d2923'}
      stroke-width=${marks.includes(db) ? 2.6 : 1.2}
      d=${`M${point(db,86)}L${point(db, marks.includes(db) ? 74 : 81)}`}/>
  `)}
  ${marks.map(db => svg`<text transform=${`translate(${point(db,97)})`}
      fill=${db >= 0 ? '#a9220c' : '#292723'}>${db === 6 ? '+6' : db}</text>`)}
</g>`

/** A damped moving pointer on a peak scale. Both the printed ticks and
 * the pointer use the same dBFS calibration as the Recording dry tap. */
class FieldPeaks extends LitElement {
  static override styles = styles
  static override properties = { reader: { attribute: false } }
  declare reader?: MeterReader
  private readonly meter = new VisibleMeter(this, 50, () => !!this.reader, () => this.sample())
  private pointers: { frame: HTMLElement; needle: SVGPathElement; value: HTMLElement }[] = []

  protected override firstUpdated() {
    const get = requiredElements(this.renderRoot)
    this.pointers = ears.map(side => {
      const frame = get(`.${side}`)
      return { frame, needle: get<SVGPathElement>('.needle', frame), value: get('.db', frame) }
    })
  }
  protected override updated() {
    this.sample()
  }
  private sample() {
    const signal = this.meter.shown ? this.reader?.('Field') : undefined
    for (const [ear, { frame, needle, value }] of this.pointers.entries()) {
      const level = Math.min(6, Math.max(-60, 20 * Math.log10(signal?.[ear] ?? 0)))
      const text = level.toFixed(1)
      if (frame.ariaValueNow === text) continue
      frame.ariaValueNow = text
      frame.ariaValueText = level <= -60 ? 'Silent' : `${text} dBFS`
      needle.style.transform = `rotate(${sweep(level)}deg)`
      value.textContent = `${level <= -60 ? '−∞' : text} dBFS`
      value.toggleAttribute('data-hot', level >= 0)
    }
  }
  protected override render() {
    return html`<div class="meters" role="group" aria-label="Recording dry peaks"
        aria-description=${tip} data-tip=${tip}>
      <div class="legend">Recording · Dry peaks</div>
      ${ears.map((side, i) => html`<div class=${side} role="meter" aria-label=${`Recording dry ${side} peak`}
          aria-valuemin="-60" aria-valuemax="6">
        <div class="glass">
          <svg viewBox="0 0 200 110" aria-hidden="true">
            ${scale}
            <text x="100" y="56" fill="#332f21" font-size="17" letter-spacing="2">dB</text>
            <text x="100" y="77" fill="#665538" font-size="13" letter-spacing="2">PEAK</text>
            <path class="needle" d="M98.5 112L99.4 14H100.6L101.5 112Z"/>
            <path d="M43 110Q100 77 157 110" fill="#2a2825" stroke="#181815" stroke-width="2"/>
            <circle cx="100" cy="110" r="13" fill="#161516" stroke="#494945" stroke-width="2"/>
          </svg>
        </div>
        <div class="value"><b>${i ? 'R' : 'L'}</b><span class="db"></span></div>
      </div>`)}
    </div>`
  }
}
customElements.define('field-peaks', FieldPeaks)
