import { html, LitElement, nothing } from 'lit'
import { macroScales, type MacroScale, type MacroTarget } from '@waterfallsim/studio/scene/macro-dials'
import { settingScale } from '@waterfallsim/studio/scene/value-scale'
import { display } from '@waterfallsim/studio/ui/input-routing'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { labelWords } from '@waterfallsim/studio/ui/screen-words'
import shared from './styles/signal-controls.css'
import terminal from './styles/signal-terminal.css'
import styles from './styles/modulation-destination.css'

/** A range editor with an optional socket for a destination's own driver.
 * The host supplies the final live value including overrides and holds. */
export class ModulationDestination extends LitElement {
  static override styles = [shared, styles, terminal]
  static override properties = {
    target: { attribute: false }, label: {}, value: { type: Number }, driver: {}, notice: {},
    expanded: { type: Boolean },
  }
  declare target: MacroTarget
  declare label: string
  declare value: number
  declare driver?: string
  declare notice?: string
  declare expanded: boolean
  private inspectingCurve = false

  /** The compact view shows only a scale choice until the actual curve
   * amount is requested. This changes the view without making an edit. */
  async showCurve() {
    this.inspectingCurve = true
    this.requestUpdate()
    await this.updateComplete
  }

  override focus() { this.renderRoot.querySelector('input')?.focus() }
  focusDriver() { this.renderRoot.querySelector<HTMLButtonElement>('.name button')?.focus() }
  private change(patch: Partial<MacroTarget> | null) {
    this.dispatchEvent(new CustomEvent('target-edit', { detail: patch ? { ...this.target, ...patch } : null }))
  }
  private readonly words = labelWords(this)
  protected override render() {
    const { target: t, value, label } = this
    const { min, max, to } = settingScale(t.key)
    const endpoint = (key: 'low' | 'high', at: number) => numberField(this.words('At ' + at + '%', at ? 'To' : 'From'), t[key], min, max,
      label + ' when the signal is at ' + at + '%', n => this.change({ [key]: n }), false, undefined, true)
    return html`<div class="row" role="group" aria-label=${label}>
      <div class="name">
        <strong>${label}</strong>
        ${this.driver === undefined ? nothing : html`<button aria-label="Sidechain for ${label}" aria-expanded=${this.expanded}
          @click=${() => this.dispatchEvent(new Event('toggle-driver'))}>${this.driver || this.words('+ SC', 'Sidechain')}</button>`}
      </div>
      <div class="ends">${endpoint('low', 0)}
        <button class="reverse" aria-label="Reverse ${label}" @click=${() => this.change({ low: t.high, high: t.low })}>⇄</button>
        ${endpoint('high', 100)}
      </div>
      <label>Curve<select aria-label="${label} curve" @change=${(e: Event) =>
        this.change({ scale: (e.target as HTMLSelectElement).value as MacroScale })}>
        ${macroScales.map(name => html`<option ?selected=${name === (t.scale ?? 'Auto')}>${name}</option>`)}
      </select></label>
      <div class="live"><div><i style="--at:${to(value) * 100}%"></i></div>
        <output aria-label="${label} live" aria-live="off">${display(t.key, value)}</output>
      </div>
      <button class="remove" aria-label="Remove ${label}" @click=${() => this.change(null)}>×</button>
      ${this.inspectingCurve ? html`<div class="steps amount">${numberField('Amount', t.curve, 0.1, 5,
        'Curve amount', curve => this.change({ curve }), false, undefined, true)}</div>` : nothing}
      ${t.scale === 'Stairs' ? html`<div class="steps">${numberField('Steps', t.steps ?? 8, 2, 64,
        'Number of equal intervals', steps => this.change({ steps }), true, undefined, true)}</div>` : nothing}
      ${this.notice ? html`<small>${this.notice}</small>` : nothing}
    </div>
    <slot></slot>`
  }
}
customElements.define('modulation-destination', ModulationDestination)
