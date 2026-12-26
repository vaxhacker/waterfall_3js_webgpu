import { html, nothing } from 'lit'
import type { Crossfader } from '../sim/crossfader'
import type { Settings } from '../sim/settings'
import { settingLabel } from './catalog'
import { emit, focusWindow } from './events'
import type { Field } from './fields'
import { icon } from './icons'
import { overtaken } from './jump-line'
import { lift } from './lift'
import { blends, type MixBlend } from './mix-blend'
import type { MixFader } from './mix-fader'
import './mix-loop'
import { MixPart } from './mix-part'
import './mix-scene'
import './mix-transport'
import { revealSetting, type Landing } from './reveal'
import { spotlight } from './setting-spotlight'
import { revealFields } from './zone-sends'
import crossfader from './styles/crossfader.css'
import actions from './styles/mix-actions.css'
import button from './styles/mix-button.css'
import layout from './styles/mix-layout.css'

export type MixAction = 'cancel' | 'keep' | 'apply'

export class SceneCrossfader extends MixPart {
  static override styles = [...super.styles, layout, button, actions, crossfader]
  static override properties = {
    expanded: { state: true },
    live: { attribute: false },
    notice: {},
  }
  declare live?: Settings
  declare private expanded: boolean
  declare notice?: string

  // The direct loop controls wrap on a narrow screen. Reserve the actual
  // height of this transport before positioning the neighbouring readouts.
  private readonly heightObserver = new ResizeObserver(entries => {
    const height = entries[0]?.borderBoxSize[0]?.blockSize
    if(height && this.isConnected) emit(this, 'mix-height', Math.ceil(height))
  })
  override connectedCallback() {
    super.connectedCallback()
    this.heightObserver.observe(this)
  }
  override disconnectedCallback() {
    this.heightObserver.disconnect()
    super.disconnectedCallback()
  }

  private get blend() {
    return this.renderRoot.querySelector<MixBlend>('mix-blend') ?? undefined
  }
  async focusSlider() {
    await this.renderRoot.querySelector<MixFader>('mix-fader')?.focusSlider()
  }
  /** Show a control of the second scene. Each blend has its own. For one
   * that this blend leaves out, that is the choice of blend. */
  async reveal(field: Field): Promise<Landing> {
    lift(this)
    this.expanded = true
    await this.updateComplete
    if (await revealSetting(this, field)) return true
    const blend = this.blend?.choice
    if (!blend || overtaken(this)) return false
    focusWindow(blend)
    spotlight(blend.closest('.blend')!)
    const names = (['through', 'zones'] as const).filter((mode) => revealFields(mode).includes(field)).map((mode) => blends[mode])
    return `Choose ${names.join(' or ')} to set ${settingLabel(field)}.`
  }
  closeOptions() {
    if (!this.expanded) return false
    this.expanded = false
    this.renderRoot.querySelector<HTMLButtonElement>('.options')?.focus({ preventScroll: true })
    return true
  }
  private async toggleOptions(event: MouseEvent) {
    if (this.closeOptions()) return
    lift(this)
    this.expanded = true
    if (event.detail === 0) {
      await this.updateComplete
      await this.blend?.updateComplete
      this.blend?.choice?.focus({ preventScroll: true })
    }
  }
  protected reads(mix: Crossfader) {
    return [mix.coverage, mix.coverage && mix.active.settings, mix.switcher, mix.side, mix.slot(mix.side)]
  }
  private optionsKey(event: KeyboardEvent) {
    if (!this.expanded || event.key !== 'Escape' || event.defaultPrevented) return
    const control = event.composedPath()[0]
    if (control instanceof HTMLSelectElement && control.matches(':open')) return
    // Escape belongs to the focused mix controls before the window behind them.
    if (control instanceof HTMLInputElement && !['range', 'checkbox'].includes(control.type)) return
    event.stopPropagation()
    this.closeOptions()
  }
  private choosing() {
    this.expanded = false
  }
  private options() {
    const mix = this.mix
    return html`<aside class="glass" aria-label="Mix settings" @keydown=${this.optionsKey}>
      <header>
        <h2>${icon('sliders', 17)}Mix settings</h2>
        <button class="square" aria-label="Close mix settings" @click=${this.closeOptions}>
          ${icon('close', 16)}
        </button>
      </header>
      <mix-blend .mix=${mix} @capture-side=${this.closeOptions}></mix-blend>
      ${mix.coverage
        ? html`<zone-sends .settings=${this.live ?? mix.active.settings} .mode=${mix.coverage}></zone-sends>`
        : html`<button
        class="apply"
        @click=${() => emit(this, 'finish-mix', 'apply')}
        title=${mix.switcher ? 'End the mix and keep this scene alone.' : 'Use the blended settings on the nearer landscape and close the crossfader.'}
      >
        ${mix.switcher ? `End on ${mix.side} · ${this.name(mix.side)}` : 'Apply as one scene'}
      </button>`}
    </aside>`
  }
  protected override render() {
    const mix = this.mix
    if (!mix) return nothing
    return html`<section class="glass" aria-label="A/B mix">
      <mix-scene side="A" .mix=${mix} @choose-endpoint=${this.choosing}></mix-scene>
      <mix-fader .mix=${mix}></mix-fader>
      <mix-scene side="B" .mix=${mix} @choose-endpoint=${this.choosing}></mix-scene>
      <footer>
        <mix-transport .mix=${mix}></mix-transport>
        <button
          class="options"
          aria-expanded=${!!this.expanded}
          title="Shape the morph, adjust timing or capture the current settings."
          @click=${this.toggleOptions}
          @keydown=${this.optionsKey}
        >
          Settings${icon(this.expanded ? 'down' : 'up', 13)}
        </button>
        <button
          class="cancel"
          @click=${() => emit(this, 'finish-mix', 'cancel')}
          title="Return to the scene you started with (Esc)."
        >
          ${mix.switcher ? 'Restore start' : 'Cancel'}
        </button>
        <button
          class="keep"
          @click=${() => emit(this, 'finish-mix', 'keep')}
          title="Stop the fader, keep both scenes and bring back the tools. Reopen with A/B."
        >
          Keep mix
        </button>
      </footer>
      <mix-loop .mix=${mix}></mix-loop>
      ${this.expanded ? this.options() : this.notice ? html`<div class="notice" role="status">${this.notice}</div>` : nothing}
    </section>`
  }
}
customElements.define('scene-crossfader', SceneCrossfader)
