import { LitElement, html, svg } from 'lit'
import { manualSky, orreryAt } from '../sim/orrery'
import type { Settings } from '../sim/settings'
import { foundation } from './foundation'
import { marks } from './orrery-plate'
import { VisibleMeter } from './visible-meter'
import styles from './styles/orrery-discs.css'

const scale = marks(72, 88, i => i % 6 ? 3 : 6)
const stops = [.25, .5, 1, 2, 5, 10, 20, 40, 90]

// Place the three apparent discs on a common axis for comparing eclipse
// sizes. Their actual positions and the occulted fraction stay on the compass.
class OrreryDiscs extends LitElement {
  static override properties = {
    settings: { attribute: false }, readTime: { attribute: false }, running: { type: Boolean },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare readTime?: () => number
  declare running?: boolean

  constructor() {
    super()
    new VisibleMeter(this, 100, () => !!this.running && this.settings.orreryEnabled && !!this.settings.orreryRate)
  }

  protected override render() {
    const s = this.settings
    const { star, moon, planet } = s.orreryEnabled ? orreryAt(s, this.readTime?.() ?? 0) : manualSky(s, 0)
    const discs = [['Sun', star.radius, '#ffcb6a'], ['Moon', moon.radius, '#ecf0fa'], ['Planet', planet.radius, '#7df1d7']] as const
    const largest = Math.max(star.radius, moon.radius, planet.radius)
    // A relative scale alone makes a lone sun look the same at every size.
    const extent = stops.find(n => n >= largest) ?? largest
    const factor = 80 / extent
    return html`<svg viewBox="-105 -96 210 192" aria-hidden="true">
      <defs>
        <pattern id="hatching" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(40)">
          <path d="M0 0V5" stroke="#ffcb6a" opacity=".45" stroke-width="1.5"/>
        </pattern>
      </defs>
      <circle r="91" stroke="#9a8055" fill="#071516"/>
      <path d=${scale} stroke="#eac48a"/>
      <circle r=${star.radius * factor} fill="url(#hatching)"/>
      <g stroke="#9b8e71" stroke-dasharray="2 4" fill="none">
        <path d="M-80 0H80M0-80V80"/>
        <circle r="20"/><circle r="40"/><circle r="60"/><circle r="80"/>
      </g>
      ${discs.map(([, radius, color], i) => radius ? svg`<circle r=${radius * factor} fill=${color} fill-opacity=".08"
        stroke=${color} stroke-width="2" stroke-dasharray=${i === 0 ? 'none' : i === 1 ? '7 4' : '2 3'}/>` : '')}
      <path d="M0 0H80M0 -4V4M20 -2V2M40 -4V4M60 -2V2M80 -4V4" stroke="#ffedc9"/>
      <circle r="2" fill="#ffe1ab"/>
      <g text-anchor="middle" font-family="system-ui, sans-serif" fill="#fff0cc" font-size="11" stroke="#071516"
        stroke-width="3" paint-order="stroke">
        <text x="40" y="-8">${extent / 2}°</text><text x="80" y="15">${extent}°</text>
      </g>
    </svg>
    <dl data-tip="Apparent radii on one scale. A larger disc can hide the Sun when their directions line up.">
      ${discs.map(([name, radius, color]) => html`<dt style=${'color:' + color}>${name}</dt>
        <dd>${radius ? radius.toFixed(3) + '°' : 'Off'}</dd>`)}
    </dl>`
  }
}
customElements.define('orrery-discs', OrreryDiscs)
