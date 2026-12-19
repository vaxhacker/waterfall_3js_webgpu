import { html } from 'lit'
import { fraction, liquidState, mixtureDefaults, mixtureRecipes } from '../sim/liquid-mix'
import type { ParameterBankSpec } from './parameter-bank'
import { SettingsPanel } from './fields'
import './parameter-bank'
import stack from './styles/control-stack.css'
import styles from './styles/liquid-mixer.css'

const bank: ParameterBankSpec = {
  title: 'liquid blend',
  recipes: mixtureRecipes,
  base: mixtureDefaults,
  groups: [
    {
      title: 'Marbling & foam',
      fields: ['mixPattern', 'mixScale', 'mixSwirl', 'mixStretch', 'mixSpeed', 'mixBoundary', 'mixFoam'],
    },
    { title: 'Flow interaction', fields: ['mixBias', 'mixDrag', 'mixSurface'] },
    { title: 'Ingredient A', fields: ['viscosity', 'density', 'ior', 'tension', 'absorption'] },
  ],
}
export class LiquidMixer extends SettingsPanel {
  static override styles = [...super.styles, stack, styles]
  protected override render() {
    const s = this.settings,
      v = liquidState(s),
      b = fraction(s) * 100
    return html` <small
        >Mix the main liquid with a second ingredient. Both share gravity and flow. Ratio bias changes the
        final proportions.</small
      >
      ${this.control('liquidB')} ${this.slider('liquidMix')}
      <div class="blend">
        <div class="line">
          <b>${s.liquid} ${(100 - b).toFixed(1)}%</b><b>${s.liquidB} ${b.toFixed(1)}%</b>
        </div>
        <div class="bar"><i style=${`width:${b}%`}></i></div>
        <output aria-live="off">
          <span>ρ ${v.density.toFixed(1)} kg/m³</span><span>μ ${v.viscosity.toFixed(2)} mPa·s</span>
          <span>σ ${v.tension.toFixed(1)} mN/m</span><span>IOR ${v.ior.toFixed(4)}</span>
        </output>
      </div>
      <parameter-bank .bank=${bank} .settings=${s} .pins=${this.pins}></parameter-bank>
      <button class="replay" type="button" @click=${() => this.tune({ ...mixtureDefaults })}>
        Use A only
      </button>`
  }
}
customElements.define('liquid-mixer', LiquidMixer)
