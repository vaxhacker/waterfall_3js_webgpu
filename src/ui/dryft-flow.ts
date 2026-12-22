import { html, LitElement, svg } from 'lit'
import { moteLayers } from '../sim/mote-layers'
import type { Readings } from './dryft-air'
import styles from './styles/dryft-flow.css'

const gap = 6
const trunk = 38
const tap = 13
const last = moteLayers.length - 1
const fires = moteLayers.flatMap(({ source }, i) => (source === 'Fire' ? [i] : []))
const falls = moteLayers.findIndex(({ source }) => source === 'Falls')

/** The pipework between the rows and the chamber. Every row has a branch at
 * its own height. The falls and the fire each hold a cock that shuts when
 * they cannot feed their layers. A lit core means particles are aloft. */
export class DryftFlow extends LitElement {
  static override properties = {
    readings: { attribute: false }, falls: { type: Boolean }, fire: { type: Boolean }, tall: { state: true },
  }
  static override styles = styles
  declare readings: Readings
  declare falls: boolean
  declare fire: boolean
  declare private tall: number
  private readonly size = new ResizeObserver(([entry]) => {
    const tall = Math.round(entry?.contentRect.height ?? 0)
    if (tall && tall !== this.tall) this.tall = tall
  })

  constructor() {
    super()
    this.tall = 480
  }
  override connectedCallback() {
    super.connectedCallback()
    this.size.observe(this)
  }
  override disconnectedCallback() {
    this.size.disconnect()
    super.disconnectedCallback()
  }
  private pipe(d: string, lit: number) {
    return svg`<path class="shell" d=${d}/><path class="brass" d=${d}/>
      <path class="core" d=${d} style=${`stroke-width:${lit ? (1 + 0.55 * Math.log10(1 + lit)).toFixed(2) : 1.2}`} ?data-lit=${lit > 0}/>`
  }
  private cock(x: number, y: number, open: boolean, name: string, shift = 0) {
    return svg`<g class="cock" ?data-open=${open} transform=${`translate(${x} ${y})`}>
      <circle r="8.5"/><path d="M-10 0H10" transform=${open ? 'rotate(0)' : 'rotate(90)'}/><circle class="pin" r="2.2"/>
      <text x=${shift} y="20">${name}</text></g>`
  }
  protected override render() {
    const pitch = (this.tall + gap) / moteLayers.length
    const at = (i: number) => pitch * (i + 0.5) - gap / 2
    const live = (i: number) => this.readings[i]?.live ?? 0
    const total = this.readings.reduce((sum, { live }) => sum + live, 0)
    const [first = 0] = fires, low = at(last), join = (at(first) + low) / 2
    const heat = fires.reduce((sum, i) => sum + live(i), 0)
    const label = `Flow into the chamber. Falls ${this.falls ? 'open' : 'shut'}, fire ${this.fire ? 'open' : 'shut'}. ` +
      this.readings.filter(({ live }) => live).map(({ id, live }) => `${moteLayers.find((item) => item.id === id)?.name} ${live}`).join(', ')
    return html`<svg role="img" aria-label=${label} viewBox=${`0 0 56 ${this.tall}`} width="56" height=${this.tall}>
      ${this.pipe(`M${trunk} ${at(falls)}V${join}`, total)}
      <g class="side">${this.pipe(`M${trunk} ${this.tall / 2}H58`, total)}<path class="flange" d=${`M51 ${this.tall / 2 - 9}h5v18h-5Z`}/></g>
      <g class="top">${this.pipe(`M${trunk} ${at(falls)}V-14`, total)}</g>
      ${moteLayers.map(({ source }, i) => (source === 'Fire' ? null : this.pipe(`M0 ${at(i)}H${trunk}`, live(i))))}
      ${this.pipe(`M0 ${at(first)}H${tap}V${join}`, live(first))}
      ${this.pipe(`M0 ${low}H${tap}V${join}`, live(last))}
      ${this.pipe(`M${tap} ${join}H${trunk}`, heat)}
      ${this.cock(19, at(falls), this.falls, 'FALLS')}
      ${this.cock(26, join, this.fire, 'FIRE', 9)}
    </svg>`
  }
}
customElements.define('dryft-flow', DryftFlow)
