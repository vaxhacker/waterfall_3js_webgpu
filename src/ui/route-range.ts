import { LitElement, html, nothing } from 'lit'
import { controls, type Parameter, type RouteRange } from '../sim/settings'
import focus from './styles/focus.css'
import styles from './styles/route-range.css'

/** Inline mapping editor shared by the detector, A–D, clock and equation sliders. */
export class RouteRangeEditor extends LitElement {
  static override properties = {
    param: {},
    range: { attribute: false },
    depth: { type: Number },
    mic: { type: Boolean },
  }
  static override styles = [focus, styles]
  declare param: Parameter
  declare range?: RouteRange
  declare depth: number
  declare mic: boolean

  private commit(range: RouteRange | null) {
    this.dispatchEvent(new CustomEvent('edit-range', { detail: range }))
  }
  private fit() {
    return Math.min(100, 100 / (Math.abs(this.depth) || 100))
  }
  private field(key: keyof RouteRange, label: string, min: number, max: number, tip: string) {
    const range = this.range!
    const integer = (key === 'min' || key === 'max') && controls[this.param][3] === 1
    return html`<label
      >${label}
      <input
        type="number"
        required
        .value=${String(range[key])}
        step=${integer ? '1' : 'any'}
        aria-description=${tip}
        min=${min}
        max=${max}
        @input=${(e: Event) => (e.target as HTMLInputElement).setCustomValidity('')}
        @change=${(e: Event) => {
          const input = e.currentTarget as HTMLInputElement
          if (!Number.isFinite(input.valueAsNumber) || !input.checkValidity()) {
            input.reportValidity()
            input.value = String(range[key])
            return
          }
          this.commit({ ...range, [key]: input.valueAsNumber })
        }}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === 'Escape') {
            e.stopPropagation()
            e.preventDefault()
            const input = e.currentTarget as HTMLInputElement
            if (e.key === 'Escape') input.value = String(range[key])
            input.blur()
          }
        }}
      />
    </label>`
  }
  protected override render() {
    const [, min, max, , unit] = controls[this.param]
    const range = this.range
    return html`<div class="bar">
        <label class="toggle">
          <input
            type="checkbox"
            .checked=${!!range}
            @change=${() => this.commit(range ? null : { min, max, curve: 1, scale: this.fit() })}
            aria-description="Map the signal into a chosen span. At full amount, this mapping owns the value. Reduce amount to blend with the original."
          />
          Map range ${unit ? `· ${unit}` : ''}
        </label>
        ${range ? html`<button type="button" aria-description="Adjust scale to reach both endpoints at the current source depth." @click=${() => this.commit({ ...range, scale: this.fit() })}>Fit depth</button>` : nothing}
      </div>
      ${
        range
          ? html`<div class="fields">
                ${this.field('min', 'Min', min, range.max, 'Lower destination value, in the slider’s own units.')}
                ${this.field('max', 'Max', range.min, max, 'Upper destination value. Negative amount reverses the direction.')}
                ${this.field('scale', 'Scale ×', 0, 100, 'Multiply source depth before clipping to the range. Fit depth fills the range.')}
                ${this.field('curve', 'Curve', 0.1, 5, 'Use 1 for a straight response, below 1 to open early, or above 1 to wait for peaks.')}
              </div>
              <small
                >${this.mic ? 'Silence to peak' : 'Trough to crest'} ·
                ${this.param === 'viscosity' ? 'logarithmic' : 'negative amount reverses'}</small
              >`
          : nothing
      }`
  }
}
customElements.define('route-range', RouteRangeEditor)
