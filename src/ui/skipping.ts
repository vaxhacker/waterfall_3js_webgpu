import { html, nothing } from 'lit'
import { defaults } from '../sim/settings'
import { skipDefaults, skipPatterns, skipRecipes } from '../sim/skipping'
import { emit } from './fields'
import { icon } from './icons'
import { matchesRecipe } from './preset-picker'
import './settings-details'
import './skip-stone'
import { ToolControls } from './tool-popover'
import controlStack from './styles/control-stack.css'
import skipStyles from './styles/skipping.css'

const patterns = skipRecipes.map(({ name, description, options }) => ({ name, description, patch: options }))
const directions = [
  ['Left', -75],
  ['Straight', 0],
  ['Right', 75],
] as const

export class SkipControls extends ToolControls {
  static override styles = [...super.styles, controlStack, skipStyles]

  private reset() {
    const { spin, wake, skipMist } = defaults
    this.tune({ ...skipDefaults, spin, wake, skipMist })
  }

  protected override render() {
    const s = this.settings
    const active = patterns.find(({ patch }) => matchesRecipe(s, patch))
    return html`<tool-popover instrument="Skip" heading="Skip stones" close-label="Close skip settings" .inline=${this.inline}>
      ${this.trace('skip')}
      ${this.inline ? nothing : this.toolDials('skipRadius', 'spin', 'skipEnglish')}
      <skip-stone-picker .shape=${s.skipShape} .color=${s.skipColor}>
        <span slot="shape">${this.pin('skipShape', 'Rock shape')}</span>
        <span slot="color">${this.pin('skipColor', 'Rock color')}</span>
      </skip-stone-picker>
      ${this.inline ? this.sliders('skipRadius', 'skipEnglish', 'spin') : nothing}
      <div class="english">
        <div role="group" aria-label="English direction">
          ${directions.map(
            ([label, value]) =>
              html` <button
                type="button"
                aria-pressed=${Math.sign(value) === Math.sign(s.skipEnglish)}
                data-tip=${value ? `Set English to ${value}%.` : 'Remove side spin and keep the stone spinning flat.'}
                @click=${() => this.tune({ skipEnglish: value })}
              >
                ${value < 0 ? icon('left', 14) : nothing} ${label} ${value > 0 ? icon('right', 14) : nothing}
              </button>`,
          )}
        </div>
      </div>
      <small
        >${s.spin ? 'Spin steadies the stone. English turns it left or right at each skip.' : 'Add spin to make English curve the throw.'}</small
      >
      <div class="launch">
        <button
          type="button"
          class="throw"
          data-tip="Throw once from the middle of the pool at manual speed."
          @click=${() => emit(this, 'test-skip', null)}
        >
          ${icon('Skip', 19)}Throw one
        </button>
        <small>Or drag across the water to aim.</small>
      </div>
      <settings-details heading="Release &amp; spray">
        <small>Throw speed also affects balls and splashes. Gravity applies across the scene.</small>
        ${this.sliders('force', 'skipHeight', 'wake', 'skipMist', 'gravity')}
      </settings-details>
      ${this.toggle('Auto-skip stones', 'autoSkip', { icon: 'Skip', text: true })}
      <small>Choose a recipe to start throwing. Pause freezes the timer and the stones.</small>
      <preset-picker ?instant=${!this.inline} subject="Rock skipping" .recipes=${patterns} .settings=${s}>
        <button
          type="button"
          aria-label="Reset rock skipping"
          @click=${this.reset}
          data-tip="Stop automatic throws and restore the stone, launch and glow settings."
        >
          ${icon('reset', 14)} Reset
        </button>
      </preset-picker>
      ${active ? html`<small>${active.description}</small>` : nothing}
      ${this.select('Throw pattern', 'skipPattern', skipPatterns)}
      <settings-details heading="Timing">
        ${this.sliders('skipInterval', 'skipJitter', 'skipBurst', 'skipGap')}
      </settings-details>
      <settings-details heading="Automatic throws">
        ${this.sliders('skipSpeed', 'skipVariation', 'skipWidth', 'skipReach', 'skipAim', 'skipSpread')}
      </settings-details>
      <settings-details heading="Ripple light show">
        <small>Raise the glow to light up impacts, even when throwing by hand.</small>
        ${this.sliders('skipGlow', 'skipHue', 'skipCycle', 'skipBands')}
      </settings-details>
    </tool-popover>`
  }
}
customElements.define('skip-controls', SkipControls)
