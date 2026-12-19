import { css, html } from 'lit'
import { skipDefaults, skipPatterns, skipRecipes } from '../sim/skipping'
import { SettingsPanel } from './fields'
import { icon } from './icons'

const keys = Object.keys(skipDefaults) as (keyof typeof skipDefaults)[]

export class SkipControls extends SettingsPanel {
  static override styles = [
    ...super.styles,
    css`
      :host,
      .controls {
        display: grid;
        gap: 12px;
        font-size: 13px;
      }
      .recipes {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 6px;
      }
      button {
        min-height: 36px;
        padding: 6px;
        border: 1px solid #ffffff2b;
      }
      button[aria-pressed='true'] {
        border-color: var(--aqua);
      }
      .toggle {
        padding: 8px 12px;
      }
      .toggle span {
        margin-left: auto;
      }
      details {
        border-top: 1px solid #ffffff1c;
      }
      summary {
        color: var(--aqua);
        cursor: pointer;
        padding: 11px 0 2px;
      }
      .controls {
        padding-top: 12px;
      }
    `,
  ]

  protected override render() {
    const s = this.settings
    const active = skipRecipes.find(({ options }) => keys.every((key) => s[key] === options[key]))
    return html`
      ${this.toggle('Auto-skip stones', 'autoSkip', { icon: 'Skip', text: true })}
      <small>Choose a recipe to start throwing. Pause stops the timer and the stones.</small>
      <div class="recipes">
        ${skipRecipes.map(
          (recipe) =>
            html`<button
              aria-pressed=${recipe === active}
              data-tip=${recipe.description}
              aria-description=${recipe.description}
              @click=${() => this.tune(recipe.options)}
            >
              ${recipe.name}
            </button>`,
        )}
        <button
          aria-label="Reset rock skipping"
          @click=${() => this.tune(skipDefaults)}
          data-tip="Stop automatic throws and restore the original launch and glow settings."
        >
          ${icon('reset', 14)} Reset
        </button>
      </div>
      <small
        >${
          active?.description ??
          (s.autoSkip
            ? 'Adjust the timing and aim below. Select Skip to throw alongside the pattern.'
            : 'For manual throws, select Skip and drag across the pool.')
        }</small
      >
      ${this.select('Throw pattern', 'skipPattern', skipPatterns)}
      <details open>
        <summary>Timing</summary>
        <div class="controls">${this.sliders('skipInterval', 'skipJitter', 'skipBurst', 'skipGap')}</div>
      </details>
      <details>
        <summary>Automatic throws</summary>
        <div class="controls">
          ${this.sliders('skipSpeed', 'skipVariation', 'skipWidth', 'skipReach', 'skipAim', 'skipSpread')}
        </div>
      </details>
      <details>
        <summary>Stone &amp; spray</summary>
        <div class="controls">
          <small>These settings also affect manual throws. Gravity applies across the scene.</small>
          ${this.sliders('skipHeight', 'skipRadius', 'spin', 'wake', 'skipMist', 'gravity')}
        </div>
      </details>
      <details>
        <summary>Ripple light show</summary>
        <div class="controls">
          <small>Raise the glow to light up impacts, even when throwing by hand.</small>
          ${this.sliders('skipGlow', 'skipHue', 'skipCycle', 'skipBands')}
        </div>
      </details>
    `
  }
}
customElements.define('skip-controls', SkipControls)
