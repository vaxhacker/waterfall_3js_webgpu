import { css, html, nothing } from 'lit'
import { nozzles, pourDefaults, pourRecipes } from '../sim/pour'
import { SettingsPanel, emit } from './fields'
import { action } from './shared'

export class PourControls extends SettingsPanel {
  static override properties = { inline: { type: Boolean } }
  declare inline: boolean
  static override styles = [
    ...super.styles,
    css`
      :host {
        display: block;
        min-width: 0;
      }
      :host(:not([inline])) {
        position: absolute;
        width: min(335px, 94vw);
        bottom: calc(100% + 13px);
        left: 50%;
        transform: translateX(-50%);
        z-index: 3;
      }
      section {
        display: grid;
        gap: 14px;
      }
      .glass {
        max-height: min(65dvh, 640px);
        overflow: auto;
        overscroll-behavior: contain;
        padding: 16px;
        scrollbar-width: thin;
      }
      header,
      .choices {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      h2 {
        margin-right: auto;
      }
      .choices button {
        border: 1px solid #ffffff29;
        padding: 7px 9px;
        font-size: 12px;
        flex: auto;
      }
      .choices button[aria-pressed='true'] {
        color: var(--aqua);
        border-color: var(--aqua);
      }
    `,
  ]
  protected override render() {
    return html`<section aria-label="Pour nozzle" class=${this.inline ? '' : 'glass'}>
      ${
        this.inline
          ? nothing
          : html`<header>
              <h2>Pour nozzle</h2>
              ${action('close', 'Close pour settings', () => emit(this, 'dismiss', null))}
            </header>`
      }
      ${this.toggle('Continuous pour', 'pourLocked')}
      <small
        >Drag with Pour to place the nozzle. Turn on continuous flow to leave it running while you
        orbit.</small
      >
      <div class="choices">
        ${Object.entries(pourRecipes).map(([name, recipe]) => html`<button @click=${() => this.tune({ ...pourDefaults, ...recipe, pourLocked: this.settings.pourLocked, pourX: this.settings.pourX, pourZ: this.settings.pourZ })}>${name}</button>`)}
      </div>
      ${this.select('Nozzle shape', 'nozzle', nozzles)}
      ${this.sliders('discharge', 'pourHeight', 'pourSpeed', 'pourWidth', 'pourSize', 'pourSpread', 'pourTilt', 'pourHeading', 'pourWobble', 'pourJets', 'pourSpin', 'pourPulse', 'pourRate', 'pourX', 'pourZ')}
      <button class="replay" @click=${() => this.tune({ ...pourDefaults, discharge: 1 })}>
        Reset nozzle
      </button>
    </section>`
  }
}
customElements.define('pour-controls', PourControls)
