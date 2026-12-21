import { html, LitElement, nothing } from 'lit'
import { bandID, bands, hasGain, type EQLane, type TonePoint } from '../sim/equalizer'
import { controls, defaults } from '../sim/settings'
import type { equalizerAddress } from './eq-address'
import { emit } from './events'
import styles from './styles/eq-faders.css'

type Address = ReturnType<typeof equalizerAddress>['at']
type Drag = { id: number; field: string; y: number; position: number; travel: number }

const frequency = (hz: number) =>
  hz < 1000 ? String(Math.round(hz)) : `${Number((hz / 1000).toFixed(hz < 10000 ? 2 : 1))}k`
const signed = (db: number) => (db > 0 ? '+' : '') + db.toFixed(1)

// The centre mark is unity for either scale. Q spans two logarithmic
// ranges with 1 at the centre and both ends reachable with the same travel.
function scale(value: number, min: number, max: number) {
  if (min < 0) return value / max
  return Math.log(value) / Math.abs(Math.log(value < 1 ? min : max))
}
function unscale(position: number, min: number, max: number) {
  if (min < 0) return position * max
  return (position < 0 ? min : max) ** Math.abs(position)
}

/** Native range semantics, with one shared precise entry and modulation
 * row in the editor. Selecting a cap does not edit or enable the filter. */
class EqFaders extends LitElement {
  static override properties = {
    points: { attribute: false },
    at: { attribute: false },
    lane: { type: Number },
    selected: { type: Number },
  }
  static override styles = styles
  declare points: readonly TonePoint[]
  declare at: Address
  declare lane: EQLane
  declare selected: number

  private drag?: Drag

  override disconnectedCallback() {
    delete this.drag
    super.disconnectedCallback()
  }

  private set(input: HTMLInputElement, position: number) {
    const before = input.valueAsNumber
    input.valueAsNumber = unscale(position, Number(input.min), Number(input.max))
    if (input.valueAsNumber !== before) input.dispatchEvent(new Event('input'))
  }

  private grab(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary || this.drag) return
    event.preventDefault()
    const input = event.currentTarget as HTMLInputElement
    const field = input.dataset.setting
    const rect = input.parentElement?.getBoundingClientRect()
    if (!field || !rect?.height) return
    input.focus({ preventScroll: true })
    input.setPointerCapture(event.pointerId)
    const travel = rect.height / 2
    const distance = rect.top + travel - event.clientY
    const current = scale(input.valueAsNumber, Number(input.min), Number(input.max))
    const near = Math.abs(distance - current * travel) < (event.pointerType === 'touch' ? 19 : 13)
    const position = near || event.shiftKey ? current : Math.min(1, Math.max(-1, distance / travel))
    this.drag = { id: event.pointerId, field, y: event.clientY, position, travel }
    if (current !== position) this.set(input, position)
  }

  private move(event: PointerEvent) {
    const drag = this.drag
    const input = event.currentTarget as HTMLInputElement
    if (!drag || drag.id !== event.pointerId || drag.field !== input.dataset.setting) return
    const delta = ((drag.y - event.clientY) / drag.travel) * (event.shiftKey ? 0.12 : 1)
    drag.y = event.clientY
    drag.position = Math.min(1, Math.max(-1, drag.position + delta))
    this.set(input, drag.position)
  }

  protected override render() {
    return html`<div class="scale" aria-hidden="true">
      <span>Hz</span><div><span>+18</span><span>0</span><span>−18</span></div><span>dB</span>
    </div>
    ${bands.map((band, i) => {
      const point = this.points[i]
      if (!point) return nothing
      const id = bandID(this.lane, band.id)
      const gain = hasGain(point.type)
      const name = gain ? 'Gain' : 'Q'
      const field = this.at(`${id}${name}`)
      const on = this.at(`${id}On`)
      const [, min, max, step] = controls[field]
      const value = gain ? point.gain : point.q
      const position = 50 - 50 * scale(value, min, max)
      const selected = i === this.selected
      const edit = (next: number) => {
        emit(this, 'tune', { [field]: next, ...(point.active ? {} : { [on]: 1 }) })
      }
      const text = gain ? `${signed(value)} dB` : `Q ${value.toFixed(2)}`
      return html`<label ?data-selected=${selected} ?data-off=${!point.active} ?data-q=${!gain}>
        <span class="frequency">${frequency(point.hz)}</span>
        <span class="slot">
          <span class="cap" aria-hidden="true" style=${`top:${position}%`}>${i + 1}</span>
          <input type="range" min=${min} max=${max} step=${step} .value=${String(value)} data-setting=${field}
            aria-label=${selected ? name : `Band ${i+1} ${name}`}
            aria-orientation="vertical"
            aria-valuetext=${`Band ${i+1} · ${point.hz} Hz · ${text}${point.active ? '' : ' · Off'}`}
            aria-description=${(gain ? 'Adjust boost or cut.' : 'Adjust Q for this filter.') +
              ' Moving the fader enables the band. Hold Shift for fine control. Double-click to reset.'}
            @focus=${() => emit(this, 'select-point', i)}
            @input=${(event: Event) => edit((event.currentTarget as HTMLInputElement).valueAsNumber)}
            @pointerdown=${this.grab} @pointermove=${this.move}
            @lostpointercapture=${() => { delete this.drag }}
            @dblclick=${() => edit(defaults[field])}/>
        </span>
        <span class="value">${!point.active ? 'Off' : gain ? signed(value) : html`<span>Q</span>${Number(value.toFixed(2))}`}</span>
      </label>`
    })}`
  }
}
customElements.define('eq-faders', EqFaders)
