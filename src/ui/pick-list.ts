import { html, LitElement, nothing } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/pick-list.css'

export interface PickItem {
  id: string
  label: string
  detail?: string
}

/** A list of plain check boxes. The parent owns what is picked. */
export class PickList extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { items: { attribute: false }, picked: { attribute: false }, label: {} }
  declare items: readonly PickItem[]
  declare picked: ReadonlySet<string>
  declare label: string

  private toggle(id: string) {
    const next = new Set(this.picked)
    if (!next.delete(id)) next.add(id)
    emit(this, 'pick', next)
  }
  protected override render() {
    return html`<fieldset>
      <legend>${this.label}</legend>
      ${this.items.map(({ id, label, detail }) => html`<label>
        <input type="checkbox" .checked=${this.picked.has(id)} @change=${() => this.toggle(id)} />
        <span><b>${label}</b>${detail ? html`<small>${detail}</small>` : nothing}</span>
      </label>`)}
    </fieldset>`
  }
}
customElements.define('pick-list', PickList)
