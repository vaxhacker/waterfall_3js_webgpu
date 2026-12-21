import { html, nothing, svg } from 'lit'
import { mixtureDefaults } from '../sim/liquid-mix'
import { liquids } from '../sim/liquids'
import { oilRecipes } from '../sim/oil'
import type { Settings } from '../sim/settings'
import { blends, filmKeys, liquidGate, oilFlowing, oilSelected, ribbons } from './liquid-programs'
import { recipeSwatches } from './liquid-swatches'
import { filmColor } from './oil-film'
import { PourPanel } from './pour-panel'
import styles from './styles/liquid-love.css'

const materials = Object.keys(liquids)
const label = html`<svg aria-hidden="true" viewBox="0 0 80 72" fill="none" stroke-width="4">
  ${['#fff1bf', '#f6b549', '#ef643b', '#a62727'].map((color, i) => svg`<path stroke=${color}
    transform=${'translate(40 35)scale(' + (1 - i * .198) + ')'}
    d="M0 32C-9 24-36 10-36-10A18 18 0 0 1 0-14A18 18 0 0 1 36-10C36 10 9 24 0 32Z"/>`)}
  <path d="M40 28Q36 34 36 37A4 4 0 0 0 44 37Q44 34 40 28" fill="#fff1bf"/>
</svg>`

const samples = recipeSwatches(blends)
let finishes: Record<string, string> | undefined
function filmSwatches() {
  finishes ??= Object.fromEntries(Object.entries(oilRecipes).map(([name, recipe]) =>
    [name, `--pour-a:${filmColor(recipe, .13, liquids.Oil.ior)};--pour-b:${filmColor(recipe, .79, liquids.Oil.ior)};--pour-stop:53%`]))
  return finishes
}

const mixKeys = Object.keys(mixtureDefaults) as (keyof typeof mixtureDefaults)[]

const sleeve = html`<svg class="sleeve" viewBox="0 0 330 90" aria-hidden="true" fill="none">
  ${['#652540', '#b5294b', '#ef4d2f', '#f9942a', '#ffc54b', '#ffdc9c'].map((color, i) =>
    svg`<path d="M-12 86H52C132 86 102-14 179-14H344" stroke=${color} stroke-width="8.5"
      transform=${`translate(${-i * 9} ${-i * 8})`}/>`)}
  ${['#ffda81', '#fea433', '#ee5f2c', '#b72c49', '#713256'].map((color, i) =>
    svg`<path d="M118 111C165 111 157 2 241 2H366" stroke=${color} stroke-width="9"
      transform=${`translate(${i * 10} ${i * 8})`}/>`)}
</svg>`

export class LiquidMixer extends PourPanel {
  static override styles = [...super.styles, styles]
  private film(s: Settings) {
    const live = this.live ?? s
    const index = s.liquid === 'Oil' && (s.liquidB !== 'Oil' || s.liquidMix < 100) ? live.ior : liquids.Oil.ior
    const colors = Array.from({length: 15}, (_, i) => filmColor(live, i / 14, index))
    return html`<div class="finish">
      <span class="foil" data-tip=${liquidGate('filmNm', s)?.hint ?? 'Oil film across the inlet'} aria-hidden="true"
        style=${`background:linear-gradient(117deg,${colors.join(',')})`}></span>
      <preset-picker instant compact .swatches=${filmSwatches()} .recipes=${oilRecipes} .settings=${s}
        subject="Oil finish"></preset-picker>
    </div>`
  }
  protected override render() {
    const s = this.settings
    const live = this.live ?? s
    const single = !live.liquidMix || live.liquidMix === 100
    const oil = oilSelected(s)
    const bias = liquidGate('mixBias', s)?.hint
    const mixed = mixKeys.some(key => s[key] !== mixtureDefaults[key])
    const note = single ? (live.liquidMix ? 'B only' : 'A only')
      : live.liquid === live.liquidB ? 'Same liquid'
      : live.mixPattern ? 'Marbled blend' : 'Even blend'
    return html`<article class="device love" aria-label="Liquid Love">
      <header>
        ${sleeve}
        <h2>${label}Liquid Love</h2>
        <preset-picker instant compact .swatches=${samples} subject="Blend" .recipes=${blends} .settings=${s}></preset-picker>
      </header>
      <div class="main">
        ${this.scope(false)}
        <section class="feeds" aria-label="Liquid ingredients">
          <div class="materials">
            ${this.select('Liquid A', 'liquid', materials)}
            ${this.select('Liquid B', 'liquidB', materials)}
          </div>
          <div>${this.slider('liquidMix')}${this.reading('liquidMix')}</div>
          <div ?data-resting=${!!bias} data-tip=${bias ?? nothing}>${this.slider('mixBias', undefined, undefined, false, bias)}${this.reading('mixBias')}</div>
          ${oil ? this.film(s) : nothing}
          <div class="status">
            <span data-tip="Marbling separates a blend of two different liquids into ribbons.">${note}</span>
            ${mixed ? html`<button type="button" aria-description="Use A only. Reset the second ingredient and marbling. Keep the properties of A and the oil film."
              @click=${() => this.tune({ ...mixtureDefaults })}>Reset blend</button>` : nothing}
          </div>
        </section>
      </div>
      <div class="physical">
        ${this.bank('Liquid A', ['viscosity', 'density', 'tension', 'ior', 'absorption'])}
        ${this.bank('Flow & blend', ['fluidity', 'mixDrag', 'mixSurface'])}
      </div>
      ${this.bank('Marbling & foam', ribbons)}
      ${oilFlowing(s) ? this.bank('Rainbow film', filmKeys) : nothing}
    </article>`
  }
}
customElements.define('liquid-mixer', LiquidMixer)
