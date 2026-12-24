import { LitElement, html } from 'lit'
import { endings, type Ending } from '../sim/tours'
import { foundation } from './foundation'
import { icon } from './icons'
import styles from './styles/tour-ending.css'

const about: Record<Ending, readonly [sign: Parameters<typeof icon>[0], tip: string]> = {
  Stop: ['end', 'Stops after the last scene.'],
  Loop: ['repeat', 'Starts again after the last scene.'],
  Random: ['die', 'Goes on with something random after the last scene.'],
}

/** What a tour does when it ends: Stop, Loop or Random. Fires `change` with
 * the choice. The place it stands in gives it its size and its surface. */
export class TourEnding extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { value: {} }
  declare value: Ending

  private choose = (e: Event) => {
    // The list closes over the live scene, which has keys of its own.
    const select = e.currentTarget as HTMLSelectElement
    const detail = select.value as Ending
    select.blur()
    this.dispatchEvent(new CustomEvent<Ending>('change', { detail }))
  }
  protected override render() {
    const [sign, tip] = about[this.value]
    return html`<label data-tip=${tip}>
      ${icon(sign, 16)}<span>${this.value}</span>${icon('down', 12)}
      <select aria-label="When the tour ends" @change=${this.choose}>
        ${endings.map((ending) => html`<option .selected=${ending === this.value}>${ending}</option>`)}
      </select>
    </label>`
  }
}
customElements.define('tour-ending', TourEnding)
