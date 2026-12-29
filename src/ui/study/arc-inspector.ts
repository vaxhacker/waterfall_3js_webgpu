import styles from '../styles/arc-inspector.css'
import { html, LitElement, nothing } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { type Guide, measure } from '@waterfallsim/studio/ui/study/measure'

const length = (n: number) => `${(n / 10).toFixed(2)}%`

/** Read angles and relative lengths from any list of named three-point guides.
 * @fires guide-change Index into guides. The parent owns the selection.
 */
export class ArcInspector extends LitElement {
  static override properties = { guides: { attribute: false }, selected: { type: Number } }
  static override styles = styles
  declare guides?: readonly Guide[]
  declare selected?: number

  protected override updated() {
    // Native selects retain a dirty selection across changes to their options.
    const list = this.renderRoot.querySelector('select')
    if (list) list.selectedIndex = this.selected ?? 0
  }

  protected override render() {
    const guide = this.guides?.[this.selected ?? 0]
    if (!guide) return nothing
    const { degrees, arc, chord } = measure(guide.points)
    return html`<div>
      <select aria-label="Measurement" @change=${(e: Event) => emit(this, 'guide-change', (e.target as HTMLSelectElement).selectedIndex)}>
        ${this.guides!.map((s, i) => html`<option value=${i}>${s.name}</option>`)}
      </select>
      <span>${guide.labels.map((s, i) => html`<b>${'ABC'[i]}</b> ${s} `)}</span>
      <output>∠B ${degrees.toFixed(1)}° · AC ${length(chord)}
        ${arc ? html` · Arc ${length(arc.length)} · R ${length(arc.r)}` : nothing}</output>
      <small>Lengths as % of full frame width</small>
    </div>`
  }
}
customElements.define('arc-inspector', ArcInspector)
