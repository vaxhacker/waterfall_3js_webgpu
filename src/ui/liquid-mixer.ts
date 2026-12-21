import { html, svg } from 'lit'
import { mixtureDefaults } from '../sim/liquid-mix'
import { liquids } from '../sim/liquids'
import { blends } from './liquid-programs'
import { recipeSwatches } from './liquid-swatches'
import { PourPanel } from './pour-panel'

const materials = Object.keys(liquids)
const label = html`<svg aria-hidden="true" viewBox="0 0 80 72" fill="none" stroke-width="4">
  ${['#fff1bf', '#f6b549', '#ef643b', '#a62727'].map((color, i) => svg`<path stroke=${color}
    transform=${'translate(40 35)scale(' + (1 - i * .198) + ')'}
    d="M0 32C-9 24-36 10-36-10A18 18 0 0 1 0-14A18 18 0 0 1 36-10C36 10 9 24 0 32Z"/>`)}
  <path d="M40 28Q36 34 36 37A4 4 0 0 0 44 37Q44 34 40 28" fill="#fff1bf"/>
</svg>`

const samples = recipeSwatches(blends)

export class LiquidMixer extends PourPanel {
  protected override render() {
    const s = this.settings
    const live = this.live ?? s
    const single = !live.liquidMix || live.liquidMix === 100
    const note = single ? (live.liquidMix ? 'B only' : 'A only')
      : live.liquid === live.liquidB ? 'Same liquid'
      : live.mixPattern ? 'Marbled blend' : 'Even blend'
    return html`<article class="device love" aria-label="Liquid Love">
      <header>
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
          <div>${this.slider('mixBias')}${this.reading('mixBias')}</div>
          <div class="status">
            <span data-tip="Marbling separates a blend of two different liquids into ribbons.">${note}</span>
            <button type="button" aria-description="Reset the blend, second ingredient and marbling. Keep the properties of A."
              @click=${() => this.tune({ ...mixtureDefaults })}>Use A only</button>
          </div>
        </section>
      </div>
      <div class="physical">
        ${this.bank('Liquid A', ['viscosity', 'density', 'tension', 'ior', 'absorption'])}
        ${this.bank('Flow & blend', ['fluidity', 'mixDrag', 'mixSurface'])}
      </div>
      ${this.bank('Marbling & foam', ['mixPattern', 'mixScale', 'mixSwirl', 'mixStretch', 'mixSpeed', 'mixBoundary', 'mixFoam'])}
    </article>`
  }
}
customElements.define('liquid-mixer', LiquidMixer)
