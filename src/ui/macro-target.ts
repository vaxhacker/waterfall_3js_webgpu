import { LitElement, html } from 'lit'
import { controls } from '../sim/settings'
import type { MacroTarget } from '../sim/macro-dials'
import { sliderLabel } from './catalog'
import { icon } from './icons'
import { numberField } from './number-field'
import { pathFor } from './paths'
import { foundation } from './foundation'
import styles from './styles/macro-target.css'

export class MacroAssignment extends LitElement {
  static override properties = {
    target: { attribute: false },
    value: { type: Number },
  }
  static override styles = [...foundation, styles]
  declare target: MacroTarget
  declare value: number

  private edit(change: Partial<MacroTarget> | null) {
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
    return html`<details>
      <summary aria-description=${pathFor(key)}>
        <span>${label}</span>
        <output>${number(this.value)} ${unit}</output>
      </summary>
      <small>${pathFor(key)} · ${number(home)} ${unit} at ${+at.toFixed(1)}%</small>
      <div class="values">
        ${numberField('At 0%', low, min, max, 'Destination at the left end of this macro.', (n) => this.edit({ low: n }), step === 1)}
        ${numberField('At 100%', high, min, max, 'Destination at the right end. It can be lower than the left.', (n) => this.edit({ high: n }), step === 1)}
        ${numberField('Curve', curve, 0.1, 5, 'Below 1 responds sooner. Above 1 responds more strongly near the ends.', (n) => this.edit({ curve: n }))}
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
