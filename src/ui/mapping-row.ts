import { html, nothing, type PropertyValues } from 'lit'
import { lfoBits } from '@waterfallsim/studio/scene/lfo-sources'
import { assignable } from '@waterfallsim/studio/scene/modulation'
import { emit } from '@waterfallsim/studio/ui/events'
import { glyph } from '@waterfallsim/studio/ui/console-glyphs'
import { ParameterRoutes } from '@waterfallsim/studio/ui/parameter-routes'
import part from './styles/console-part.css'
import styles from './styles/mapping-row.css'

/** The sources of one setting as a row of round sockets: four of the LFOs, the
 * key that turns to the other four, the sidechain, the amounts and the pin. It
 * is a parameter-routes with the same properties and events, drawn for a
 * console. Amount and range open in the row's own place. Fires `amount-open`
 * so the owner can clear that space.
 * Buttons of a surrounding view go in the slot. */
export class MappingRow extends ParameterRoutes {
  static override properties = { heading: {}, pinned: { attribute: false }, wide: { type: Boolean, reflect: true }, open: { type: Boolean, reflect: true } }
  static override styles = [...ParameterRoutes.styles, part, styles]
  /** What the row maps, in plain words above it. */
  declare heading?: string | undefined
  /** Whether the setting is pinned. Leave it out where there are no pins. */
  declare pinned?: boolean | undefined
  /** All sockets in one line. */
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
  /** Show the amount of the connected source, or of the first one. */
  private amount() {
    if (this.editing) return this.closeAmount()
    const bit = lfoBits.find(b => this.mask & b) ?? this.bank[0]!.bit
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
        ${assignable(this.param) ? html`<div>${this.lfoButtons(label)}</div>` : nothing}
        <div>${assignable(this.param) ? html`${this.routeButton(label, 16)}
          <button type="button" class="depth" aria-label=${'Amount and range · ' + label} aria-expanded=${!!this.editing}
            data-tip="Set how far the connected source moves this value." @click=${this.amount}>LFO</button>` : nothing}
          ${this.pinned === undefined ? nothing : html`<button type="button" class="keep" aria-label=${pin} aria-pressed=${this.pinned}
            data-tip="Keep this control in Favorites across scenes." @click=${() => emit(this, 'pin-setting', this.param)}>${glyph('pin', 1.5)}</button>`}<slot></slot></div>
      </div>
      ${this.editing ? this.amountEditor(label) : nothing}`
  }
}
customElements.define('mapping-row', MappingRow)
