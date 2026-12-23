import { html, nothing, type PropertyValues } from 'lit'
import { assignable, channels } from '../sim/modulation'
import { emit } from './events'
import { glyph } from './console-glyphs'
import { ParameterRoutes } from './parameter-routes'
import part from './styles/console-part.css'
import styles from './styles/mapping-row.css'

/** The sources of one setting as a row of round sockets: LFO A to D, the
 * sidechain, the amounts and the pin. It is a parameter-routes with the same
 * properties and events, drawn for a console. Amount and range open in the
 * row's own place. Fires `amount-open` so the owner can clear that space.
 * Buttons of a surrounding view go in the slot. */
export class MappingRow extends ParameterRoutes {
  static override properties = { heading: {}, amountLabel: {}, pinned: { attribute: false }, wide: { type: Boolean, reflect: true }, open: { type: Boolean, reflect: true } }
  static override styles = [...ParameterRoutes.styles, part, styles]
  /** What the row maps, in plain words above it. */
  declare heading?: string | undefined
  /** A word on the key for the amounts, which then waits for a connected
   * source. Without one it is a round key that reads LFO. */
  declare amountLabel?: string | undefined
  /** Whether the setting is pinned. Leave it out where there are no pins. */
  declare pinned?: boolean | undefined
  /** All seven sockets in one line. */
  declare wide?: boolean
  declare open: boolean
  protected override get docked() { return true }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    this.open = !!this.editing
  }
  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('open') && (this.open || changed.get('open'))) emit(this, 'amount-open', this.open)
  }
  /** What stands on the key for the amounts. */
  protected get amountFace(): unknown { return this.amountLabel ?? 'LFO' }
  /** Show the amount of the connected source, or of the first one. */
  private amount() {
    if (this.editing) return this.closeAmount()
    const bit = [1, 2, 4, 8, 16].find(b => this.mask & b) ?? 1
    void this.openAmount(bit)
  }
  protected override closeAmount() {
    this.editing = 0
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>('.depth')?.focus({ preventScroll: true }))
  }
  protected override render() {
    const label = this.label ?? ''
    const pin = `${this.pinned ? 'Unpin' : 'Pin'} ${label}`
    return html`<p>${this.heading ?? label}</p>
      <div class="sockets channels" role="group" aria-label=${'Modulation · ' + label}>
        ${assignable(this.param) ? html`<div>${channels.map((letter, i) => this.routeButton(label, 1 << i, letter))}</div>` : nothing}
        <div>${assignable(this.param) ? html`${this.routeButton(label, 16, undefined, true)}
          <button type="button" class="depth" ?data-word=${!!this.amountLabel} ?disabled=${!!this.amountLabel && !this.mask && !this.editing} aria-label=${'Amount and range · ' + label} aria-expanded=${!!this.editing}
            data-tip="Set how far the connected source moves this value." @click=${this.amount}>${this.amountFace}</button>` : nothing}
          ${this.pinned === undefined ? nothing : html`<button type="button" class="keep" aria-label=${pin} aria-pressed=${this.pinned}
            data-tip="Keep this control in Favorites across scenes." @click=${() => emit(this, 'pin-setting', this.param)}>${glyph('pin', 1.5)}</button>`}<slot></slot></div>
      </div>
      ${this.editing ? this.amountEditor(label) : nothing}`
  }
}
customElements.define('mapping-row', MappingRow)
