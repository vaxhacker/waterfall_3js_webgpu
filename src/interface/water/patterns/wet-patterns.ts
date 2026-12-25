import { html, nothing } from 'lit'
import { sceneMask, sensorIndex } from '../../../simulation/modulation/scene-signals'
import type { Settings } from '../../../simulation/settings/settings'
import type { Sidechain } from '../../../simulation/modulation/sidechain/sidechain'
import { WetAudition, wetStudies } from '../../../simulation/water/patterns/wet-studies'
import { emit, SettingsPanel } from '../../settings/fields'
import type { ParameterBankSpec } from '../../settings/parameter-bank'
import '../../effects/compressors/chain-lane'
import '../../settings/parameter-bank'
import '../../settings/preset-picker'
import '../../settings/settings-details'
import styles from './wet-patterns.css'

const bank: ParameterBankSpec = {
  title: 'Wet patterns',
  fields: ['patternMix', 'patternSeed', 'patternRate', 'patternScale'],
  groups: [
    {
      title: 'Reaction & diffusion',
      fields: ['patternFeed', 'patternKill', 'patternDiffuse', 'patternSpread', 'patternPulse'],
      open: true,
    },
    {
      title: 'Wet surface mask',
      fields: ['patternWet', 'patternHeight', 'patternStone', 'patternMasonry'],
    },
    {
      title: 'Pigment & edges',
      fields: ['patternHue', 'patternRim', 'patternContour', 'patternRelief', 'patternGlow'],
    },
  ],
}
const pictures = [
  ...wetStudies.map(({ look, picture }) => ({ name: look, patch: picture })),
  { name: 'Off', patch: { patternMix: 0 }, description: 'Turn off wet patterns and release their field. Keep the other settings.' },
]
const patternBit = 1 << sensorIndex(24)
const auditions = new WetAudition()
const performances = wetStudies.map(study=>({
  name:study.name,
  description:study.description,
  patch:study.patch,
  matches:(base:Settings)=>auditions.active(base)===study.name,
  resolve:(base:Settings)=>auditions.apply(base,study)
}))

class WetControls extends SettingsPanel {
  static override properties = { base: { attribute: false } }
  static override styles=[...super.styles,styles]
  declare base?: Settings
  private chain?: Sidechain

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-chain', (chain: Sidechain) => { this.chain = chain })
  }

  private reset() {
    emit(this, 'reset-patterns', null)
  }

  protected override render() {
    const s = this.settings
    const base = this.base ?? s
    const active = auditions.active(base)
    const listening = sceneMask(base) & patternBit
    return html`
      <small>Grow spots and veins on wet stone. Add rain in Local Forecast to carry them up the cliff.</small>
      <preset-picker subject="Wet patterns · picture only"
        .recipes=${pictures} .settings=${base} @recipe-applied=${this.reset}></preset-picker>
      <div class="pair">
        <button type="button" ?disabled=${!s.patternMix} @click=${this.reset}
          data-tip="Regrow the current seed without restarting water, camera or music.">Reset pattern</button>
        <button type="button" @click=${() => this.tune({ patternSeed: Math.round(base.patternSeed) % 999 + 1 })}
          data-tip="Move to the next starting layout. All other controls stay put.">Next seed</button>
      </div>
      ${s.patternMix && !s.wetness
        ? html`<small>The stone is dry. Raise Wetness in Local Forecast to reveal growth.</small>` : nothing}
      <settings-details heading="Pattern music">
        <small>Apply a picture, instruments and links together. Keep your existing pink routes and the Master audio switch.</small>
        <preset-picker subject="Pattern music" .recipes=${performances} .settings=${base}
          @recipe-applied=${this.reset}></preset-picker>
        <div class="pair">
          ${active ? html`<button type="button"
            data-tip="Restore the picture, instruments and links from before this audition. Keep hand-edited values."
            @click=${() => {
              const patch = auditions.restore(base)
              if (patch) this.tune(patch)
            }}>Undo study</button>` : nothing}
        </div>
        <small>Hold a slider’s pink dot or press ↓ on it to choose Pattern level or Pattern trigger.
          Map your selected input to Seed pulse for live accents.</small>
      </settings-details>
      ${listening && this.chain
        ? html`<scene-meters .chain=${this.chain} .mask=${listening}></scene-meters>`
        : nothing}
      <parameter-bank .bank=${bank} .settings=${s} .pins=${this.pins}></parameter-bank>
    `
  }
}
customElements.define('wet-pattern-controls', WetControls)
