import { html, LitElement } from 'lit'
import { assignable, channels } from '../sim/modulation'
import type { Parameter } from '../sim/settings'
import { emit } from './events'
import './key-rack'
import type { RackKey } from './key-rack'
import styles from './styles/route-rack.css'

export const routeName = (bit: number) => bit === 16 ? 'Sidechain' : 'LFO ' + (channels[Math.log2(bit)] ?? '')

/** What moves one setting: the four LFOs and the sidechain, as a row of keys
 * inside the instrument instead of a floating editor. Press a key to connect
 * it, and again to disconnect it. Drag a key for its amount. The events are
 * the ones the scene already handles from every slider.
 *
 * @fires map-lfo
 * @fires route-amount
 * @fires route-chosen with the bit whose amount is on show, or 0 */
export class RouteRack extends LitElement {
  static override styles = styles
  static override properties = {
    param: {}, label: {}, mask: { type: Number }, amounts: { attribute: false }, chosen: { type: Number },
  }
  declare param: Parameter
  declare label: string
  declare mask: number
  declare amounts?: Partial<Record<number, number>> | undefined
  /** The connected source whose amount is on show. */
  declare chosen: number

  constructor() {
    super()
    this.mask = this.chosen = 0
    this.label = ''
  }
  private readonly pick = (event: CustomEvent<string>) => {
    event.stopPropagation()
    const bit = Number(event.detail), on = !!(this.mask & bit)
    // The first press on a connected source only shows its amount.
    if (!on || this.chosen === bit) emit(this, 'map-lfo', { key: this.param, bit })
    emit(this, 'route-chosen', on && this.chosen === bit ? 0 : bit)
  }
  private readonly adjust = (event: CustomEvent<{ id: string, value: number }>) => {
    event.stopPropagation()
    const bit = Number(event.detail.id)
    if (this.chosen !== bit) emit(this, 'route-chosen', bit)
    emit(this, 'route-amount', { key: this.param, bit, amount: event.detail.value / 100 })
  }
  private key(bit: number): RackKey {
    const on = !!(this.mask & bit), amount = Math.round((this.amounts?.[bit] ?? 1) * 100)
    return {
      id: String(bit), label: bit === 16 ? 'SC' : channels[Math.log2(bit)] ?? '', name: `${routeName(bit)} · ${this.label}`, on,
      icon: html`<i class="led"></i>`, text: on ? `connected, ${amount}%` : 'not connected',
      hint: on ? `Amount ${amount}%. Drag to change it. Press ${this.chosen === bit ? 'to disconnect' : 'to show it'}.`
        : `Press to let ${routeName(bit)} move ${this.label}.`,
      ...(on ? { range: { value: amount, min: -100, max: 100, step: 1 } } : {}),
    }
  }
  protected override render() {
    if (!assignable(this.param)) return html`<p>This setting cannot be mapped.</p>`
    return html`<key-rack class="routes" .label=${'Modulation · ' + this.label} .keys=${[1, 2, 4, 8, 16].map(bit => this.key(bit))}
      .chosen=${''} @pick=${this.pick} @adjust=${this.adjust}></key-rack>`
  }
}
customElements.define('route-rack', RouteRack)
