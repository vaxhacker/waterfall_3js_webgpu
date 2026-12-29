import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, nothing } from 'lit'
import { defaults } from '@waterfallsim/studio/scene/settings'
import { skipDefaults, skipPatterns } from '@waterfallsim/studio/scene/skipping'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import type { SettingsDetails } from '@waterfallsim/studio/ui/settings-details'
import '@waterfallsim/studio/ui/settings-details'
import '@waterfallsim/studio/ui/skip-stone'
import { ToolControls } from '@waterfallsim/studio/ui/tool-face'
import controlStack from './styles/control-stack.css'
import skipStyles from './styles/skipping.css'

const patterns = appBanks.skip.recipes
const directions = [
  ['Left', -75],
  ['Straight', 0],
  ['Right', 75],
] as const

export class SkipControls extends ToolControls {
  static override styles = [...super.styles, controlStack, skipStyles]

  /** In a window wide enough for a column to each group, all of them are open. */
  private wide = false
  private stacked = false
  /** The groups that the visitor opened or closed, which stay that way. */
  private readonly chosen = new Map<string, boolean>()
  private readonly size = new ResizeObserver(() => {
    // A folded or hidden window has no width and changes nothing.
    const width = this.clientWidth, wide = width >= 860, stacked = width < 594
    if (!width || this.inline || (wide === this.wide && stacked === this.stacked)) return
    this.wide = wide
    this.stacked = stacked
    this.requestUpdate()
  })

  override connectedCallback() {
    super.connectedCallback()
    this.size.observe(this)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.size.disconnect()
  }

  private fold(heading: string, ...content: unknown[]) {
    const front = heading === 'Release & spray' || heading === 'Timing'
    const open = () => this.chosen.get(heading) ?? (this.wide || (this.stacked && front))
    return html`<settings-details heading=${heading} ?open=${open()}
      @toggle=${({ currentTarget }: Event) => {
        const now = (currentTarget as SettingsDetails).open
        if (now !== open()) this.chosen.set(heading, now)
      }}>${content}</settings-details>`
  }

  private reset() {
    const { spin, wake, skipMist } = defaults
    this.tune({ ...skipDefaults, spin, wake, skipMist })
  }

  protected override render() {
    const s = this.settings
    const active = patterns.find(({ patch }) => matchesRecipe(s, patch))
    return html`<tool-face instrument="Skip" heading="Skip stones" .inline=${this.inline}>
      ${this.trace('skip')}
      <div class="launch" slot=${this.stacked && !this.inline ? 'primary' : nothing}>
        <button
          type="button"
          class="throw"
          data-tip="Throw once from the middle of the pool at manual speed."
          @click=${() => emit(this, 'test-skip', null)}
        >
          ${icon('Skip', 19)}Throw one
        </button>
        <small>Height ${s.skipHeight.toFixed(2)} m<br>Interval ${s.skipInterval.toFixed(2)} s</small>
      </div>
      ${this.inline ? nothing : this.toolDials('skipRadius', 'spin', 'skipEnglish')}
      <skip-stone-picker slot=${this.inline ? nothing : 'primary'} .shape=${s.skipShape} .color=${s.skipColor}>
        <span slot="shape">${this.pin('skipShape', 'Rock shape')}</span>
        <span slot="color">${this.pin('skipColor', 'Rock color')}</span>
      </skip-stone-picker>
      ${this.inline ? this.sliders('skipRadius', 'skipEnglish', 'spin') : nothing}
      <div class="group">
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
        ${this.fold('Release & spray',
          html`<small>Throw speed also affects balls and splashes. Gravity applies across the scene.</small>`,
          this.sliders('force', 'skipHeight', 'wake', 'skipMist', 'gravity'))}
      </div>
      <div class="group">
        ${this.toggle('Auto-skip stones', 'autoSkip', { icon: 'Skip', text: true })}
        <small>Choose a recipe to start throwing. Pause freezes the timer and the stones.</small>
        <preset-picker ?instant=${!this.inline} subject="Rock skipping" .bank=${appBanks.skip} .settings=${s}>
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
        ${this.fold('Timing', this.sliders('skipInterval', 'skipJitter', 'skipBurst', 'skipGap'))}
      </div>
      <div class="group">
        ${this.fold('Automatic throws', this.sliders('skipSpeed', 'skipVariation', 'skipWidth', 'skipReach', 'skipAim', 'skipSpread'))}
        ${this.fold('Ripple light show',
          html`<small>Raise the glow to light up impacts, even when throwing by hand.</small>`,
          this.sliders('skipGlow', 'skipHue', 'skipCycle', 'skipBands'))}
      </div>
    </tool-face>`
  }
}
customElements.define('skip-controls', SkipControls)
