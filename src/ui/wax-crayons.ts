import { html, LitElement } from 'lit'
import { emit } from './events'
import { icon } from './icons'
import styles from './styles/wax-crayons.css'

const colors = [
  ['Guava', '#ff3263'], ['Ember', '#fa3826'], ['Mango', '#ff8518'], ['Sun', '#ffd529'],
  ['Lime', '#a6df24'], ['Fern', '#24b849'], ['Jade', '#00c790'], ['Lagoon', '#00d9d6'],
  ['Surf', '#20baff'], ['Azure', '#2468ff'], ['Iris', '#7046ef'], ['Plum', '#a338e3'],
  ['Berry', '#ed26ad'], ['Clay', '#a75635'], ['Soot', '#232234'], ['Chalk', '#fcf7ec'],
] as const

/** A single tab stop. Arrow keys and taps use the same live edit as a
 * click. The current color always comes back from the destination. */
export class WaxCrayons extends LitElement {
  static override properties = { subject: {}, color: {} }
  static override styles = [styles]
  declare subject: string
  declare color: string
  private move(e: KeyboardEvent, i: number) {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? colors.length - 1 :
      e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (i + 1) % colors.length :
      e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (i + colors.length - 1) % colors.length : -1
    if (next < 0) return
    e.preventDefault()
    e.stopPropagation()
    const button = this.renderRoot.querySelectorAll('button')[next]!
    button.focus({ preventScroll: true })
    button.click()
  }
  protected override render() {
    const current = colors.findIndex(([, hex]) => hex === this.color)
    return html`<div class="box" role="radiogroup" aria-label=${this.subject + ' crayons'}>
      ${colors.map(([name, hex], i) => html`<button type="button" role="radio"
        aria-label=${name + ' crayon'} aria-checked=${i === current}
        tabindex=${i === Math.max(current, 0) ? 0 : -1}
        aria-description=${'Color ' + this.subject + ' with ' + hex.toUpperCase() + '.'}
        data-tip=${name + ' · ' + hex.toUpperCase() + ' · ' + this.subject}
        @keydown=${(e: KeyboardEvent) => this.move(e, i)}
        @click=${() => { if (i !== current) emit(this, 'choose-crayon', hex) }}>
        <span aria-hidden="true" style=${'--wax:' + hex}>
          <i class="point"></i><i class="barrel"></i>
          <i class="paper"><b>${name}</b></i>
          <i class="mark">${icon('check', 13)}</i>
        </span>
      </button>`)}
    </div>`
  }
}
customElements.define('wax-crayons', WaxCrayons)
