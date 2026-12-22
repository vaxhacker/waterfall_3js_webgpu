import { html, LitElement } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { Settings } from '../sim/settings'
import type { Body } from '../sim/sky-edit'
import type { SkyCamera } from '../sim/sky-state'
import { emit } from './events'
import { foundation } from './foundation'
import { readSky, signed, type BodyState, type SkyMark } from './orrery-positions'
import { VisibleMeter } from './visible-meter'
import styles from './styles/sky-table.css'

const short: Partial<Record<BodyState, string>> = { 'Light off': 'Off', 'Radius off': 'Off', 'Below horizon': 'Below', 'At observer': 'Here' }

/** Exact places of all six bodies, and the list to pick one from. */
export class SkyTable extends LitElement {
  static override properties = {
    settings: { attribute: false }, selected: {}, running: { type: Boolean }, readTime: { attribute: false }, camera: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare selected: Body
  declare running?: boolean
  declare readTime?: () => number
  declare camera?: SkyCamera | undefined
  private frames = ''
  constructor() {
    super()
    this.selected = 'sun'
    new VisibleMeter(this, 125, () => !!this.running || !!this.camera, () => {
      const s = this.settings
      const moving = this.running && (s.orreryEnabled ? s.orreryRate : s.orbitSpeed && s.planet || s.moonSpeed && s.moon)
      if (moving || this.states(this.read()) !== this.frames) this.requestUpdate()
    })
  }
  private read() { return readSky(this.settings, this.readTime?.() ?? 0, this.camera).marks }
  private states(marks: readonly SkyMark[]) { return marks.map(({ state }) => state).join() }

  protected override render() {
    const marks = this.read()
    this.frames = this.states(marks)
    return html`<table aria-label="Sky positions">
      <thead><tr><th scope="col">Body</th><th scope="col">Bearing</th><th scope="col">Altitude</th><th scope="col">Lit</th><th scope="col">Where</th></tr></thead>
      <tbody>${repeat(marks, ({ id }) => id, mark => {
        const active = mark.id === this.selected
        return html`<tr style=${`--body:${mark.color}`} ?data-active=${active} ?data-off=${!mark.on} ?data-low=${mark.state === 'Below horizon'}>
          <th scope="row"><button type="button" data-body=${mark.id} aria-pressed=${active} aria-label=${`Select ${mark.label}`}
            data-tip=${`${mark.label} · ${mark.state}`} @click=${() => { if (!active) emit(this, 'select-body', mark.id) }}><i></i>${mark.name}</button></th>
          <td>${signed(mark.azimuth)}°</td><td>${signed(mark.altitude)}°</td>
          <td>${mark.on ? (mark.light * 100).toFixed(0) + '%' : '—'}</td><td>${short[mark.state] ?? mark.state}</td>
        </tr>`
      })}</tbody>
    </table>`
  }
}
customElements.define('sky-table', SkyTable)
