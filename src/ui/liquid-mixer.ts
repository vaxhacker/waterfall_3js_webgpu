import { accentTitle } from '@waterfallsim/studio/ui/accent-title'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks, extraBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, nothing } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { blendFractions, blendVolume, ingredient, mixtureDefaults } from '@waterfallsim/studio/scene/liquid-mix'
import { liquids } from '@waterfallsim/studio/scene/liquids'
import { oilRecipes } from '@waterfallsim/studio/scene/oil'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { blends, filmKeys, liquidGate, oilFlowing, oilSelected, ribbons } from '@waterfallsim/studio/ui/liquid-programs'
import { recipeSwatches } from '@waterfallsim/studio/ui/liquid-swatches'
import { filmColor } from '@waterfallsim/studio/ui/oil-film'
import { color } from '@waterfallsim/studio/ui/pour-light'
import { pigment } from '@waterfallsim/studio/ui/pour-model'
import { PourPanel } from '@waterfallsim/studio/ui/pour-panel'
import styles from './styles/liquid-love.css'

const panelTitle = accentTitle(appTitles.liquid, /(\S+)$/, part => html`<span>${part}</span>`)

const materials = Object.keys(liquids)
const inlets = [
  ['A', 'liquid', 'mixBias'], ['B', 'liquidB', 'liquidMix'],
  ['C', 'liquidC', 'mixDoseC'], ['D', 'liquidD', 'mixDoseD'],
] as const
const logo = html`<svg aria-hidden="true" viewBox="0 0 42 46" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path stroke="#acfff6" stroke-width="3" d="M13 4H29M16 4V16L4 35Q2 41 9 41H33Q40 41 38 35L26 16V4"/>
  <path fill="#ff7796" d="M21 26C15 19 6 28 14 34L21 39L28 34C36 28 27 19 21 26"/>
  <path d="M22 10H26M22 15H26" stroke="#acfff6" stroke-width="2"/>
</svg>`

const samples = recipeSwatches(blends)
let finishes: Record<string, string> | undefined
function filmSwatches() {
  finishes ??= Object.fromEntries(Object.entries(oilRecipes).map(([name, recipe]) =>
    [name, `--pour-a:${filmColor(recipe, .13, liquids.Oil.ior)};--pour-b:${filmColor(recipe, .79, liquids.Oil.ior)};--pour-stop:53%`]))
  return finishes
}

const mixKeys = Object.keys(mixtureDefaults) as (keyof typeof mixtureDefaults)[]

export class LiquidMixer extends PourPanel {
  static override styles = [...super.styles, styles]
  private film(s: Settings) {
    const live = this.live ?? s
    const index = s.liquid === 'Oil' && (s.liquidB !== 'Oil' || s.liquidMix < 100) ? live.ior : liquids.Oil.ior
    const colors = Array.from({length: 15}, (_, i) => filmColor(live, i / 14, index))
    return html`<div class="finish">
      <span class="foil" data-tip=${liquidGate('filmNm', s)?.hint ?? 'Oil film across the inlet'} aria-hidden="true"
        style=${`background:linear-gradient(117deg,${colors.join(',')})`}></span>
      <preset-picker instant compact .swatches=${filmSwatches()} .bank=${extraBanks.liquid[0]} .settings=${s}
        subject="Oil finish"></preset-picker>
    </div>`
  }
  private feed([letter, key, field]: typeof inlets[number], share: number, volume: number) {
    const live = this.live ?? this.settings
    const name = live[key]
    const tint = color(pigment(name, live.syrupTransmission), 1.5)
    const ml = share * volume
    const portion = share > 0 && share < .001 ? '<0.1' : share > .999 && share < 1 ? '>99.9' : (share * 100).toFixed(1)
    const viscosity = key === 'liquid' ? live.viscosity : ingredient(live, name).viscosity
    const description = share ? 'Volume and fraction after ratio bias and both added doses.'
      : 'No volume in this sample. Viscosity is shown for the inlet alone.'
    const hint = liquidGate(field, this.settings)?.hint
    return html`<div class="inlet" style=${`--tint-fluid:${tint};--portion:${100 * share}%`}>
      ${guard([key, this.settings[key], this.pins], () => this.select('Liquid ' + letter, key, materials, true))}
      <div class="amount" data-tip=${`${name} · ${description}`}>
        ${share ? html`<b>${ml < .1 ? '<0.1' : ml.toFixed(1)} mL</b><span></span><b>${portion}%</b>`
          : html`<b>Closed</b><b>${+viscosity.toFixed(1)} mPa·s</b>`}
      </div>
      <div class="control" ?data-resting=${!!hint} data-tip=${hint ?? nothing}>
        ${this.guardControls([field, hint], () => this.slider(field, undefined, undefined, false, hint))}
        ${this.reading(field)}
      </div>
    </div>`
  }

  protected override render() {
    const s = this.settings
    const live = this.live ?? s
    const shares = blendFractions(live)
    const volume = blendVolume(live)
    // A and B always make the first 100 mL. The individual meters below
    // show each ingredient's share of the entire sample, including C and D.
    const baseB = Math.round(shares[1] * volume * 10) / 10
    const mixed = mixKeys.some(key => s[key] !== mixtureDefaults[key])
    return html`<article class="device love" aria-label=${appTitles.liquid}>
      <header>
        <h2>${logo}${panelTitle}</h2>
        <preset-picker instant compact .swatches=${samples} subject="Blend" .bank=${appBanks.liquid} .settings=${s}></preset-picker>
        <button type="button" ?disabled=${!mixed}
          aria-description="Keep A, its properties and the oil finish. Reset B, C, D and the blend controls."
          @click=${() => this.tune({ ...mixtureDefaults })}>Reset blend</button>
      </header>
      <div class="main">
        ${this.scope(false)}
        <section class="feeds" aria-label="Liquid ingredients">
          <h3>100 mL base</h3>
          <div class="balance" aria-label="Base volumes" role="group">
            <b>A · ${(100 - baseB).toFixed(1)} mL</b><b>B · ${baseB.toFixed(1)} mL</b>
            <span aria-hidden="true" style=${`--b:${baseB}%`}></span>
          </div>
          ${inlets.map((inlet, i) => html`
            ${i === 2 ? html`<h3>Additional doses</h3>` : nothing}
            ${this.feed(inlet, shares[i] ?? 0, volume)}`)}
        </section>
      </div>
      <div class="physical">
        ${this.bank('Liquid A', ['viscosity', 'density', 'tension', 'ior', 'absorption'])}
        ${this.bank('Flow & blend', ['fluidity', 'mixDrag', 'mixSurface'])}
      </div>
      ${this.bank('Marbling & foam', ribbons)}
      ${oilSelected(s) ? this.film(s) : nothing}
      ${oilFlowing(s) ? this.bank('Rainbow film', filmKeys) : nothing}
    </article>`
  }
}
customElements.define('liquid-mixer', LiquidMixer)
