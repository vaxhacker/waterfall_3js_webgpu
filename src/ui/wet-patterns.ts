import { css, html, nothing } from 'lit'
import { sceneMask, sensorIndex } from '../sim/scene-signals'
import type { Settings } from '../sim/settings'
import type { Sidechain } from '../sim/sidechain'
import { WetAudition, wetStudies } from '../sim/wet-studies'
import { emit, SettingsPanel } from './fields'
import type { ParameterBankSpec } from './parameter-bank'
import './chain-lane'
import './parameter-bank'
import './recipes'
import './settings-details'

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

class WetControls extends SettingsPanel {
  static override properties = { base: { attribute: false } }
  static override styles = [
    ...super.styles,
    css`
      :host { display: grid; min-width: 0; gap: 10px; }
      .pair { display: flex; gap: 5px; flex-wrap: wrap; }
      button {
        flex: 1 1 auto;
        min-height: 34px;
        padding: 6px;
        font-size: var(--ui-detail);
        border: var(--ui-stroke);
      }
      button:is(:hover, :focus-visible, [aria-pressed=true]) { color: var(--aqua); border-color: var(--aqua); }
      .study { text-align: left; display: grid; gap: 3px; }
      .study strong { display: flex; gap: 6px; align-items: center; }
      .study i {
        width: 13px;
        height: 13px;
        border-radius: 50%;
        border: 2px solid hsl(var(--rim) 74% 65%);
        background: hsl(var(--core) 78% 48%);
      }
    `,
  ]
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
      <small>Grow spots and veins on wet stone. Add rain in Weather &amp; storms to carry them up the cliff.</small>
      <recipe-buttons grid subject="Wet patterns · picture only"
        .recipes=${pictures} .settings=${base} @recipe-applied=${this.reset}></recipe-buttons>
      <div class="pair">
        <button type="button" ?disabled=${!s.patternMix} @click=${this.reset}
          data-tip="Regrow the current seed without restarting water, camera or music.">Reset pattern</button>
        <button type="button" @click=${() => this.tune({ patternSeed: Math.round(base.patternSeed) % 999 + 1 })}
          data-tip="Move to the next starting layout. All other controls stay put.">Next seed</button>
      </div>
      ${s.patternMix && !s.wetness
        ? html`<small>The stone is dry. Raise Wetness in Weather &amp; storms to reveal growth.</small>` : nothing}
      <settings-details heading="Pattern music">
        <small>Load a picture, instruments and links together. Existing pink routes stay put.
          Choose Enable audio in Mixer to listen.</small>
        ${wetStudies.map(study => html`
          <button type="button" class="study" aria-label=${study.name} aria-pressed=${active === study.name}
            aria-description=${study.description} data-tip=${study.description}
            @click=${() => {
              this.tune(auditions.apply(base, study))
              this.reset()
            }}>
            <strong>
              <i aria-hidden="true" style="--core:${study.picture.patternHue};--rim:${study.picture.patternRim}"></i>
              ${study.name}
            </strong>
            <small>${study.description}</small>
          </button>
        `)}
        <div class="pair">
          <button type="button" data-tip="Open Mixer to listen and adjust the instruments."
            @click=${() => emit(this, 'open-mixer', null)}>Open Mixer</button>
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
