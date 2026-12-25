import { html, nothing } from 'lit'
import { channels } from '../sim/modulation'
import { ParameterRoutes, sourceBits } from './parameter-routes'
import styles from './styles/setting-sources.css'

/** What can move a setting, with buttons for a finger. It is a
 * parameter-routes with the same properties and events. The amount and the
 * range of a source open below its button. */
export class SettingSources extends ParameterRoutes {
  static override styles = [...ParameterRoutes.styles, styles]
  protected override get docked() { return true }

  protected override render() {
    const label = this.label ?? ''
    return html`<h3>Moved by</h3>
      <div class="sources" role="group" aria-label=${'Modulation · ' + label}>
        ${channels.map((letter, i) => this.routeButton(label, 1 << i, letter))}
        ${this.routeButton(label, 16, undefined, true)}
      </div>
      ${sourceBits.filter(bit => this.mask & bit && bit !== this.editing).map(bit => html`<button type="button" class="depth"
        @click=${() => this.openAmount(bit)}><span>${bit === 16 ? 'Sidechain' : `LFO ${channels[Math.log2(bit)]}`}</span>
        <b>${Math.round((this.amounts?.[bit] ?? 1) * 100)}%</b> Amount and range</button>`)}
      ${this.editing ? this.amountEditor(label) : nothing}`
  }
}
customElements.define('setting-sources', SettingSources)
