import { logarithmicDial } from '../../simulation/settings/dials'
import { fittingScale } from '../../simulation/modulation/modulation'
import { numberField } from '../controls/number-field'
import { LitElement, html, nothing } from 'lit'
import { controls, type Parameter, type RouteRange } from '../../simulation/settings/settings'
import focus from '../controls/focus.css'
import styles from './route-range.css'

const rangeHelp = 'Connect the source to a chosen span. At full amount, this mapping sets the value. Reduce amount to blend with the original.'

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
    return fittingScale(this.depth)
  }
  private field(key: keyof RouteRange, label: string, min: number, max: number, tip: string) {
    const range = this.range!
    const integer = (key === 'min' || key === 'max') && controls[this.param][3] === 1
    // A fitted reciprocal often repeats. Keep its exact value when editing
    // the endpoints and show the full input for a manually chosen scale.
    const display = key === 'scale' && range.scale === this.fit()
      ? Number(range.scale.toPrecision(6))
      : range[key]
    return numberField(
      label,
      display,
      min,
      max,
      tip,
      (value) => this.commit({ ...range, [key]: value }),
      integer,
    )
  }
  protected override render() {
    const [, min, max, , unit] = controls[this.param]
    const range = this.range
    const fitHelp = !this.depth ? 'Set Scale to 1. Raise source depth above zero to see movement.'
      : Math.abs(this.depth) < 1 ? 'Set Scale to its limit of 100. Raise source depth to at least 1% to reach both ends.'
      : 'Set Scale to reach both endpoints at the current source depth.'
    return html`<div class="bar">
        <label class="toggle" data-tip=${rangeHelp}>
          <input
            type="checkbox"
            .checked=${!!range}
            @change=${() => this.commit(range ? null : { min, max, curve: 1, scale: this.fit() })}
            aria-description=${rangeHelp}
          />
          Map range ${unit ? `· ${unit}` : ''}
        </label>
        ${range ? html`<button type="button" aria-description=${fitHelp} @click=${() => this.commit({ ...range, scale: this.fit() })}>Fit depth</button>` : nothing}
      </div>
      ${
        range
          ? html`<div class="fields">
                ${this.field('min', 'Min', min, range.max, 'Lower destination value, in the slider’s own units.')}
                ${this.field('max', 'Max', range.min, max, 'Upper destination value. Negative amount reverses the direction.')}
                ${this.field('scale', 'Scale ×', 0, 100, 'Multiply source depth before clipping to the range. Fit depth calculates the scale and shows a rounded value.')}
                ${this.field('curve', 'Curve', 0.1, 5, 'Use 1 for a straight response, below 1 to open early, or above 1 to wait for peaks.')}
              </div>
              <small
                >${this.mic ? 'Silence to peak' : 'Trough to crest'} ·
                ${logarithmicDial(this.param) ? 'logarithmic' : 'negative amount reverses'}</small
              >`
          : nothing
      }`
  }
}
customElements.define('route-range', RouteRangeEditor)
