import { html, LitElement } from 'lit'
import { controls, defaults, type Parameter, type Settings } from '../sim/settings'
import { emit } from './events'
import { displayValue } from './parameter-help'
import './precise-value'
import styles from './styles/cliff-sliders.css'

/** The cliffs' own names for the settings of World › Rock formations. */
export const cliffNames = {
  rockHeight: 'Cliff height', rockWidth: 'Cliff width', rockTilt: 'Slope', strata: 'Layers',
  efflorescence: 'White streaks', crystalScale: 'Crystal size', mineralHeight: 'Crystals reach', mineralGlint: 'Crystal glint',
} as const satisfies Partial<Record<Parameter, string>>
export type CliffKey = keyof typeof cliffNames
const keys = Object.keys(cliffNames) as CliffKey[]

/** Sliders with river stones for handles, each with a value to type.
 * @fires tune with the new value
 * @fires cliff-touch with the setting that was used last */
export class CliffSliders extends LitElement {
  static override styles = styles
  static override properties = { settings: { attribute: false }, touched: {} }
  declare settings: Settings
  declare touched?: CliffKey | undefined

  private row(key: CliffKey) {
    const [, min, max, step] = controls[key], value = this.settings[key], name = cliffNames[key], touch = () => emit(this, 'cliff-touch', key)
    const text = displayValue(key, Number(value.toFixed(2))).replace('-', '−')
    return html`<div class="row" ?data-last=${key === this.touched} @focusin=${touch} @tune=${touch}>
      <span aria-hidden="true">${name}</span>
      <input type="range" data-setting=${key} aria-label=${name} aria-valuetext=${text} min=${min} max=${max} step=${step} .value=${String(value)}
        style="--at:${(value - min) / (max - min) * 100}%"
        @input=${(e: Event) => {
          touch()
          emit(this, 'tune', { [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })
        }}
        @dblclick=${() => emit(this, 'tune', { [key]: defaults[key] })}>
      <precise-value .param=${key} .label=${name} .value=${value} .text=${text}></precise-value>
    </div>`
  }
  protected override render() {
    return this.settings ? keys.map(key => this.row(key)) : undefined
  }
}
customElements.define('cliff-sliders', CliffSliders)
