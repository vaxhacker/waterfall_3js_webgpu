import { ownerIcon } from '@waterfallsim/studio/ui/app-activity'
import { LitElement, html, nothing } from 'lit'
import { controls } from '@waterfallsim/studio/scene/settings'
import { macroScales, type MacroScale, type MacroTarget } from '@waterfallsim/studio/scene/macro-dials'
import { sliderLabel } from '@waterfallsim/studio/ui/catalog'
import { spotlight } from '@waterfallsim/studio/ui/setting-spotlight'
import { icon } from '@waterfallsim/studio/ui/icons'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { pathFor } from '@waterfallsim/studio/ui/paths'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/macro-target.css'

export class MacroAssignment extends LitElement {
  static override properties = {
    target: { attribute: false },
    value: { type: Number },
    written: { type: Number },
  }
  static override styles = [...foundation, styles]
  declare target: MacroTarget
  declare value: number
  declare written?: number

  /** Jump to the same range editor from a patch diagram or a bank. */
  reveal(fromExplorer = false) {
    const details = this.renderRoot.querySelector('details')
    if (!details) return
    details.open = true
    const summary = details.querySelector('summary')
    summary?.focus({ preventScroll: true })
    details.scrollIntoView({ block: 'nearest' })
    if (fromExplorer && summary) spotlight(summary)
  }

  private edit(change: Partial<MacroTarget> | null) {
    if (!this.isConnected) return
    const next = change && { ...this.target, ...change }
    if (next?.at === 0) next.home = next.low
    if (next?.at === 100) next.home = next.high
    this.dispatchEvent(new CustomEvent('edit-assignment', { detail: next }))
  }
  protected override render() {
    const { key, low, high, curve, home, at } = this.target
    const [, min, max, step, unit] = controls[key]
    const label = sliderLabel(key)
    const digits = String(step).split('.')[1]?.length ?? 0
    const number = (n: number) => +n.toFixed(digits)
    const live = number(this.value)
    const saved = number(this.written ?? this.value)
    const description = live === saved ? nothing : `Written ${saved} ${unit}, live ${live} ${unit}`
    return html`<details>
      <summary aria-description=${pathFor(key)}>
        <span>${ownerIcon(key, pathFor(key))}${label}</span>
        <output aria-live="off" aria-label=${description}>${live === saved ? nothing
          : html`<span>${saved} → </span>`}${live} ${unit}</output>
      </summary>
      <small>${pathFor(key)} · ${number(home)} ${unit} at ${+at.toFixed(1)}%</small>
      <div class="values">
        ${numberField('At 0%', low, min, max, 'Destination at the left end of the input.', (n) => this.edit({ low: n }), step === 1)}
        ${numberField('At 100%', high, min, max, 'Destination at the right end. It can be lower than the left.', (n) => this.edit({ high: n }), step === 1)}
        ${numberField('Curve', curve, 0.1, 5, 'Below 1 responds sooner. Above 1 responds more strongly near the ends.', (n) => this.edit({ curve: n }))}
      </div>
      <div class="scale">
        <label>Scale
          <select aria-label="Scale" aria-description="Auto uses ratios for viscosity. Log also handles signed ranges. S curve eases in and out. Stairs quantizes each side of the saved center."
            @change=${(e: Event) => this.edit({ scale: (e.target as HTMLSelectElement).value as MacroScale })}>
            ${macroScales.map((scale) => html`<option .selected=${scale === (this.target.scale ?? 'Auto')}>${scale}</option>`)}
          </select>
        </label>
        ${this.target.scale === 'Stairs' ? numberField('Steps', this.target.steps ?? 8, 2, 64, 'Number of equal jumps on either side of the home position.', (steps) => this.edit({ steps }), true) : null}
      </div>
      <footer>
        <button
          @click=${() => this.edit({ low: high, high: low })}
          aria-description="Swap the two endpoints."
        >
          ${icon('swap', 14)}Reverse
        </button>
        <button
          @click=${() => this.edit(null)}
          aria-label=${'Remove ' + label}
          aria-description="Keep its current value and unlink this slider."
        >
          Remove
        </button>
      </footer>
    </details>`
  }
}
customElements.define('macro-assignment', MacroAssignment)
