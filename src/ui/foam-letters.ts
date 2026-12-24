import { LitElement, svg, html } from 'lit'
import styles from './styles/foam-letters.css'

const strokes = ['M38 104V30q24-8 52-5M40 66q18-4 38-2', 'M214 104q14-46 30-80 18 34 32 80M225 78q20-5 38-1', 'M312 104q0-42 6-78 16 24 32 50 14-26 32-50 6 36 6 78']

/** FOAM, drawn as fat bubbles of lettering. Its O is a bubble. */
export class FoamLetters extends LitElement {
  static override styles = styles
  protected override render() {
    const word = (kind: string) => svg`<g class=${kind}>${strokes.map(d => svg`<path d=${d}/>`)}<circle cx="151" cy="66" r="37"/></g>`
    return html`<svg viewBox="8 -4 414 142" aria-hidden="true">${word('drop')}${word('edge')}${word('face')}
      <circle class="film" cx="151" cy="66" r="25"/><path class="shine" d="M134 63q2-13 14-16M188 21h.1M200 32h.1M198 10h.1"/></svg>`
  }
}
customElements.define('foam-letters', FoamLetters)
