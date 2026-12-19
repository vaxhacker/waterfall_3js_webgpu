import { html, nothing } from 'lit'
import { Color } from 'three'
import { fireDynamics } from '../sim/environment'
import { coalKelvin, fireBend, fireChroma, fireRecipes } from '../sim/fire'
import { defaults, shelters, type Parameter } from '../sim/settings'
import { quenchEnergy } from '../sim/thermal'
import { emit, SettingsPanel } from './fields'
import { icon } from './icons'
import './recipes'
import './settings-details'
import controlStack from './styles/control-stack.css'
import fireStyles from './styles/fire.css'

const controls = {
  bed: ['flame', 'flameRadius', 'fuelLoad', 'flameSplit', 'flameTaper', 'flameEdge'],
  flow: [
    'fireDraft',
    'flameSpeed',
    'flameTwist',
    'fireCurl',
    'fireEddy',
    'flameBreakup',
    'flicker',
    'flickerRate',
  ],
  heat: ['warmth', 'coreBoost', 'tipCooling', 'coalHeat', 'blueBase', 'fireDensity', 'flameGlow', 'coalGlow'],
  light: ['firePower', 'bedLight', 'fireSoftness'],
  sparks: ['embers', 'sparkSpeed', 'sparkDrag', 'sparkSize', 'sparkTrail', 'sparkCooling'],
  smoke: ['smoke', 'smokeLift', 'smokeAngle'],
} as const satisfies Record<string, readonly Parameter[]>

// Start each recipe from the same fire, regardless of which was tried last.
// Keep scene wind, shelter, Color studio and water settings independent.
const initial = Object.fromEntries(
  Object.values(controls)
    .flat()
    .map((key) => [key, defaults[key]]),
)

function sample(label: string, kelvin: number) {
  const hex = new Color(...fireChroma(kelvin)).getHexString()
  return html`<div style="--sample:#${hex}">
    <dt>${label}</dt>
    <dd>${Math.round(kelvin)} K</dd>
  </div>`
}

export class FireControls extends SettingsPanel {
  static override styles = [...super.styles, controlStack, fireStyles]

  protected override render() {
    const s = this.settings
    const { fuel, enthalpy } = quenchEnergy(s)
    const { speed } = fireDynamics(s)
    return html`
      ${this.toggle('Campfire', 'fire')}
      ${
        s.fire
          ? html`
              <div class="actions">
                <button type="button" class="replay" @click=${() => emit(this, 'hearth-action', 'douse')}>
                  Douse fire
                </button>
                <button type="button" class="replay" @click=${() => emit(this, 'hearth-action', 'relight')}>
                  Relight
                </button>
              </div>
            `
          : nothing
      }
      <small>Recipes light the fire. The estimates below assume dry logs.</small>
      <recipe-buttons grid subject="Campfire recipes" .recipes=${fireRecipes} .base=${initial} .settings=${s}>
        <button
          type="button"
          aria-label="Reset fire sliders"
          @click=${() => this.tune({ ...initial })}
          data-tip="Restore the fire sliders without changing the switch, shelter, tint or water."
        >
          ${icon('reset', 14)} Reset
        </button>
      </recipe-buttons>
      <dl
        aria-label="Full burn estimates"
        data-tip="At full burn. Open Live equations and choose Combustion for details."
      >
        <div>
          <dt>Updraft</dt>
          <dd>${speed.toFixed(2)} m/s</dd>
        </div>
        <div>
          <dt>Tip bend</dt>
          <dd>${fireBend(s).toFixed(2)} m</dd>
        </div>
        <div>
          <dt>To quench</dt>
          <dd>${(fuel / enthalpy).toFixed(2)} kg</dd>
        </div>
      </dl>
      <settings-details heading="Fuel &amp; shape" open>
        ${this.sliders(...controls.bed)} ${this.select('Fire setting', 'shelter', shelters)}
      </settings-details>
      <settings-details heading="Draft &amp; turbulence">
        <small>Local draft adds to the scene wind of ${s.wind.toFixed(2)} m/s.</small>
        ${this.sliders(...controls.flow)}
      </settings-details>
      <settings-details heading="Heat &amp; glow">
        <dl class="temperatures" aria-label="Thermal colors before tint">
          ${sample('Coals', coalKelvin(s))}${sample('Flame', s.warmth)}
          ${sample('Core', s.warmth * (1 + s.coreBoost / 100))}
        </dl>
        ${this.sliders(...controls.heat)}
      </settings-details>
      <settings-details heading="Firelight &amp; tint">
        ${this.sliders(...controls.light)}
        <small>Color studio shares these settings. Set Fire tint to zero for natural flame colors.</small>
        ${this.sliders('tintFireAmount', 'tintFireHue', 'tintFireSaturation', 'tintFireLightness')}
      </settings-details>
      <settings-details heading="Sparks &amp; smoke">
        ${this.sliders(...controls.sparks, ...controls.smoke)}
        <small>For drifting embers and ash, open Particles &amp; fog.</small>
      </settings-details>
      <settings-details heading="Water &amp; steam">
        <small
          >Pour water on the logs to put the fire out. With Stick, heat the tip, pull it out and quench it in
          the pool.</small
        >
        ${this.sliders('fireCooling', 'fireDrying', 'steam', 'steamFade')}
      </settings-details>
    `
  }
}
customElements.define('fire-controls', FireControls)
