import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { emit } from './events'
import focus from './styles/focus.css'
import style from './styles/zone-ring.css'
import { levelKey, type ZoneBank, type MaterialSettings } from '../sim/zone-bank'
import { zones, type Zone } from '../sim/zones'

export const indicators: Record<Zone, readonly [string, string]> = {
  Sky: ['Sky', '#a6bcff'],
  Stone: ['Stone', '#f5bd82'],
  Plants: ['Plants', '#a4e293'],
  Pool: ['Pool', '#55d9c9'],
  Sheet: ['Falls', '#65bdff'],
  Spray: ['Spray', '#c5eaff'],
  Props: ['Props', '#e3abfc'],
}

/** Seven arcs in the same order as the faders. A dim arc still responds to
 * a click and the tool tip reports exact stored percentages in text. */
export class ZoneRing extends LitElement {
  static override properties = { bank: {}, label: {}, source: { attribute: false } }
  static override styles = [focus, style]
  declare source: MaterialSettings
  declare bank: ZoneBank
  declare label: string

  protected override shouldUpdate(changed: PropertyValues<this>) {
    const old = changed.get('source')
    if (!old || !this.source || !changed.has('source') || changed.has('label') || changed.has('bank'))
      return true
    return zones.some((z) => {
      const key = levelKey(this.bank, z)
      return old[key] !== this.source[key]
    })
  }

  protected override render() {
    if (!this.bank || !this.source) return nothing
    const { bank, label, source: s } = this
    const active: string[] = []
    const count = zones.length
    const stops = zones.map((z, i) => {
      const [name, color] = indicators[z]
      const level = s[levelKey(bank, z)]
      if (level !== 100) active.push(name + ' ' + Number(level.toFixed(1)) + '%')
      const angle = (i + 1) / count
      const ink =
        color +
        Math.round(33 + 2.22 * level)
          .toString(16)
          .padStart(2, '0')
      return `${ink} ${i / count}turn ${angle - 0.019}turn, transparent 0 ${angle}turn`
    })
    const hint = active.length
      ? 'Material levels · ' + active.join(' · ') + (active.length === count ? '' : '. Others at 100%.')
      : 'Adjust this control for each material. All seven zones receive the full amount.'
    return html`<button type="button" class=${active.length ? 'active' : ''} aria-label=${'Material zones · ' + label}
    aria-description=${hint} data-tip=${hint} @click=${() => emit(this, 'edit-zones', levelKey(bank, 'Sheet'))}>
    <i class="level-ring" aria-hidden="true" style=${'background:conic-gradient(' + stops.join(',') + ')'}></i>
  </button>`
  }
}
customElements.define('zone-ring', ZoneRing)
