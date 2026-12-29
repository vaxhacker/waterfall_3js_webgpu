import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'
import { radioPlace } from '@waterfallsim/studio/ui/radio-keys'
import styles from './styles/color-swatches.css'

const colors = [
  ['Guava', '#ff3263'],
  ['Ember', '#fa3826'],
  ['Mango', '#ff8518'],
  ['Sun', '#ffd529'],
  ['Lime', '#a6df24'],
  ['Fern', '#24b849'],
  ['Jade', '#00c790'],
  ['Lagoon', '#00d9d6'],
  ['Surf', '#20baff'],
  ['Azure', '#2468ff'],
  ['Iris', '#7046ef'],
  ['Plum', '#a338e3'],
  ['Berry', '#ed26ad'],
  ['Clay', '#a75635'],
  ['Soot', '#232234'],
  ['Chalk', '#fcf7ec'],
] as const

/** A single tab stop. Arrow keys and taps use the same live edit as a
 * click. The current color always comes back from the destination. */
export class ColorSwatches extends LitElement {
  static override properties = { subject: {}, color: {} }
  static override styles = [styles]
  declare subject: string
  declare color: string
  private move(e: KeyboardEvent, i: number) {
    const next = radioPlace(e, i, colors.length)
    if (next === undefined) return
    e.preventDefault()
    e.stopPropagation()
    const button = this.renderRoot.querySelectorAll('button')[next]!
    button.focus({ preventScroll: true })
    button.click()
  }
  protected override render() {
    const current = colors.findIndex(([, hex]) => hex === this.color?.toLowerCase())
    return html`<div class="box" role="radiogroup" aria-label=${this.subject + ' swatches'}>
      ${colors.map(
        ([name, hex], i) => html`<button type="button" role="radio"
        aria-label=${name + ' swatch'} aria-checked=${i === current}
        tabindex=${i === Math.max(current, 0) ? 0 : -1}
        aria-description=${'Color ' + this.subject + ' with ' + hex.toUpperCase() + '.'}
        data-tip=${name + ' · ' + hex.toUpperCase() + ' · ' + this.subject}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.move(e, i))}
        @click=${() => {
          if (i !== current) emit(this, 'choose-color', hex)
        }}>
        <span aria-hidden="true" style=${'--swatch:' + hex}>
          ${i === current ? icon('check', 16) : ''}
        </span>
      </button>`,
      )}
    </div>`
  }
}
customElements.define('color-swatches', ColorSwatches)
