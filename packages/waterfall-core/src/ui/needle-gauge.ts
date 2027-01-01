import { html, LitElement, nothing, svg } from 'lit'
import styles from './styles/needle-gauge.css'

interface Dial {
  /** Physical dimensions in SVG units. The pivot can be below the glass. */
  width: number
  height: number
  pivot: number
  radius: number
  radiusY?: number
  /** Printed values in left-to-right order, including both end stops. */
  marks: readonly [number, number, ...number[]]
  /** Radians clockwise from vertical. Defaults to a linear sweep. */
  angle?: (value: number) => number
  warning?: readonly [number, number]
  signed?: boolean
}

/** Build the stationary artwork once per calibration. Both the printed
 * divisions and the moving tip use this exact mapping, even on an ellipse. */
export function needleScale({
  width, height, pivot, radius, radiusY = radius, marks, warning, signed, angle,
}: Dial) {
  const start = marks[0], end = marks[marks.length - 1]!
  const point = (value: number, offset = 0) => {
    const a = angle ? angle(value) : 1.8 * ((value - start) / (end - start) - .5)
    return [width / 2 + (radius + offset) * Math.sin(a), pivot - (radiusY + offset) * Math.cos(a)] as const
  }
  const arc = (a: number, b: number) => `M${point(a)}A${radius} ${radiusY} 0 0 1 ${point(b)}`
  const print = svg`<g part="scale">
    <path class="arc" d=${arc(start, end)}/>
    ${warning ? svg`<path class="zone" d=${arc(...warning)}/>` : nothing}
    ${marks.map((n, i) => {
      const [x, y] = point(n, 12)
      const next = marks[i + 1] ?? n
      const hot = (v: number) => warning && (v - warning[0]) * (v - warning[1]) <= 0
      const steps = Math.min(5, Math.max(2, Math.round(Math.abs(next - n))))
      let minor = ''
      for (let j = 1; n !== next && j < steps; j++) {
        const value = n + (next - n) * j / steps
        minor += `M${point(value)}L${point(value, -3.5)}`
      }
      return svg`<g class=${hot(n) ? 'hot' : ''}>
        <path d=${`M${point(n, 1)}L${point(n, -7)}`}/>
        <text x=${x} y=${y + 3.5}>${signed && n > 0 ? '+' + n : n}</text>
      </g>${minor ? svg`<path class=${hot(next) && hot(n) ? 'minor hot' : 'minor'} d=${minor}/>` : nothing}`
    })}
  </g>`
  return { width, height, pivot, point, print, min: Math.min(start, end), max: Math.max(start, end) }
}

const linear = needleScale({ width: 220, height: 105, pivot: 127, radius: 96, marks: [0, 20, 40, 60, 80, 100] })

/** A passive moving-coil instrument. Supply a value and optional custom
 * scale. Omit lamp for an unperforated face, or pass a peak indicator.
 * The owner retains its sampling interval, ballistics and visibility rules. */
export class NeedleGauge extends LitElement {
  static override properties = {
    value: { type: Number }, scale: { attribute: false }, label: {}, text: {},
    caption: {}, detail: {}, readout: { type: Boolean }, lamp: { type: Boolean },
  }
  static override styles = styles
  declare value: number
  declare scale: ReturnType<typeof needleScale>
  declare label: string
  declare text?: string
  declare caption?: string
  declare detail?: string
  declare readout?: boolean
  declare lamp?: boolean

  constructor() {
    super()
    this.value = 0
    this.scale = linear
    this.label = 'Level'
  }

  protected override render() {
    const { width, height, pivot, point, min, max, print } = this.scale
    const now = Number.isFinite(this.value) ? Math.min(max, Math.max(min, this.value)) : min
    const cx = width / 2
    const [x, y] = point(now, 2)
    // Widen perpendicular to the needle so it stays legible at both stops.
    const length = Math.hypot(x - cx, pivot - y)
    const dx = (pivot - y) / length, dy = (x - cx) / length
    const pointer = `M${cx - 1.3 * dx} ${pivot - 1.3 * dy}L${x - .55 * dx} ${y - .55 * dy}`
      + `L${x + .55 * dx} ${y + .55 * dy}L${cx + 1.3 * dx} ${pivot + 1.3 * dy}Z`
    const recessed = pivot > height
    return html`<svg role="meter" aria-label=${this.label}
      aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${now.toFixed(1)}
      aria-valuetext=${this.text ?? nothing} viewBox=${`0 0 ${width} ${height}`}>
      <defs>
        <linearGradient id="steel" x2=".25" y2="1">
          <stop stop-color="#f7f0d9"/><stop offset=".45" stop-color="#8f8676"/>
          <stop offset=".52" stop-color="#47443f"/><stop offset="1" stop-color="#b8b6aa"/>
        </linearGradient>
      </defs>
      ${print}
      <path part="needle" class="needle" d=${pointer}/>
      ${pivot <= height + 26 ? svg`<g part="pivot" transform=${`translate(${cx} ${pivot})`}>
        <circle r=${recessed ? 30 : 7} fill="#191918" stroke="#080d10"/>
        <circle r=${recessed ? 27 : 5} fill="url(#steel)"/>
        <circle r=${recessed ? 26 : 2.5} fill="#292a27"/>
      </g>` : nothing}
      <text class="caption" part="caption" x=${cx} y=${height * (this.readout ? .57 : .61)}>${this.caption}</text>
      ${this.readout ? svg`<g part="display">
        <rect class="display" x=${cx - 40} y=${height - 29} width="80" height="24" rx="3"/>
        <text class="digits" x=${cx} y=${height - 12}>${this.detail}</text>
      </g>` : svg`<text class="detail" x=${cx} y=${height * .77}>${this.detail}</text>`}
      ${this.lamp === undefined ? nothing : svg`<g part="lamp" transform=${`translate(${width - 17} ${height - 16})`}>
        <circle r="7" fill="url(#steel)"/>
        <circle class=${this.lamp ? 'lit' : 'off'} r="5.2"/>
        <circle cx="-1.6" cy="-2" r="1.5" fill="#ffffff8c"/>
      </g>`}
    </svg>`
  }
}
customElements.define('needle-gauge', NeedleGauge)
