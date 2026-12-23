import { html, LitElement, nothing, svg } from 'lit'
import { riverFlow } from '../sim/discharge'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { emit } from './events'
import { iceChanged, icicleRow } from './ice-forms'
import { at, bank, broadness, channels, fixed, high, iceScene, left, lip, pool, sharp, taper, top, unit, width } from './ice-scene'
import './reference/drag-handle'
import styles from './styles/ice-curtain.css'

const hanging = icicleRow({ freeze: 45, icicles: 1, iceRidge: 1 }).slice(2, 14)
  .reduce((best, ice, i, all) => Math.abs(ice.length - 1.4) < Math.abs((all[best]?.length ?? 9) - 1.4) ? i : best, 0) + 2

/** The front of the falls with its ice. It draws the ice that results and
 * marks the ice that was asked for. Each grip sits on the ice and moves the
 * whole row: the frozen edge, the hanging tips and an icicle's side.
 *
 * @fires tune the changed setting */
export class IceCurtain extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false },
    live: { attribute: false, hasChanged: iceChanged },
    running: { type: Boolean, reflect: true },
    preview: { type: Boolean },
  }
  declare settings: Settings
  declare live?: Settings
  declare running: boolean
  declare preview: boolean

  private grip(key: Parameter, name: string, at: readonly [number, number], along: readonly [number, number], hint: string) {
    const [, min, max, step, sign] = controls[key]
    const value = this.settings[key]
    return html`<drag-handle data-grip=${key} .label=${name} .hint=${hint} .text=${`${value}${sign}`}
      .value=${value} .min=${min} .max=${max} .step=${step} .at=${at} .along=${along} .width=${640} .height=${high}
      @adjust=${(e: CustomEvent<number>) => {
        e.stopPropagation()
        emit(this, 'tune', { [key]: Number(e.detail.toFixed(2)) })
      }}></drag-handle>`
  }

  protected override render() {
    const set = this.settings, s = this.live ?? set
    const broad = broadness(s)
    // Length and radius each ride on one icicle by a bank and move them all.
    // The length grip sits beside its tip, over the bank, clear of the edge
    // grips. It takes a middling one. The longest reach the pool early
    // and would stop under the pointer.
    const shape = icicleRow({ freeze: Math.max(20, s.freeze), icicles: 1, iceRidge: 1 })
    const thick = shape.slice(-9).reduce((a, b) => a.radius > b.radius ? a : b), hang = shape[hanging] ?? thick
    const slope = Math.max(14, hang.length * unit), tip = Math.min(pool, lip + slope * set.icicles)
    const down = Math.min(.8, (130 - lip) / Math.max(52, thick.length * set.icicles * unit))
    const spread = Math.max(14, thick.radius * broad * (1 - down) ** sharp(thick.mass))
    const side = at(thick.across) + spread * set.iceRidge
    const row = icicleRow(s), bare = s.freeze < 1
    const held = [hang, thick].flatMap(({ across }) => row.filter(ice => ice.across === across && ice.radius > .004))
    const from = left + bank * set.freeze, to = left + width - bank * set.freeze
    const state = s.freeze < .5 ? 'No ice' : s.freeze > 99.5 ? 'Frozen solid' : channels(s) ? 'Water still running' : riverFlow(s) > 0 ? 'Channels closed' : 'No water'
    const inward = 'Drag toward the middle to freeze more of the falls.'
    return html`${iceScene(s, row, broad)}
      <svg class="marks" viewBox="0 34 640 306" aria-hidden="true">
        <path class="edge" d=${`M${fixed(from)} ${lip}V${pool}M${fixed(to)} ${lip}V${pool}`}/>
        ${held.map(ice => svg`<path class="held" d=${taper(ice, broad)}/>`)}
        <path class=${bare ? 'reach stored' : 'reach'} d=${`M104 ${fixed(tip)}H${fixed(at(hang.across) + 13)}M${fixed(side)} 112v36`}/>
      </svg>
      <span class="tag frozen" style=${`left:${fixed(from / 6.4)}%`}>↔ Freeze inward ${Math.round(set.freeze)}%</span>
      <span class="tag length" style=${`top:${fixed((tip - top) / high * 100)}%`}>↕ Lengthen all ${set.icicles.toFixed(2)}×</span>
      <span class="tag radius">↔ Thicken all ${set.iceRidge.toFixed(2)}×</span>
      <span class="state">${state}</span>
      ${this.preview ? nothing : html`
        ${this.grip('icicles', 'Length of all icicles', [104, tip - top], [0, slope], 'Drag down to lengthen every icicle.')}
        ${this.grip('freeze', 'Frozen edge, left', [from, 262 - top], [bank, 0], inward)}
        ${this.grip('freeze', 'Frozen edge, right', [to, 262 - top], [-bank, 0], inward)}
        ${this.grip('iceRidge', 'Radius of all icicles', [side, 130 - top], [spread, 0], 'Drag outward to thicken every icicle.')}`}`
  }
}
customElements.define('ice-curtain', IceCurtain)
