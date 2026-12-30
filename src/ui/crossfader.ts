import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing } from 'lit'
import type { Crossfader } from '@waterfallsim/studio/scene/crossfader'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import { emit, focusWindow } from '@waterfallsim/studio/ui/events'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { icon } from '@waterfallsim/studio/ui/icons'
import { overtaken } from '@waterfallsim/studio/ui/jump-line'
import { lift } from '@waterfallsim/studio/ui/lift'
import { blends } from '@waterfallsim/studio/ui/transition-tools'
import type { MixBlend } from '@waterfallsim/studio/ui/mix-blend'
import '@waterfallsim/studio/ui/mix-blend'
import type { MixFader } from '@waterfallsim/studio/ui/mix-fader'
import '@waterfallsim/studio/ui/mix-loop'
import '@waterfallsim/studio/ui/video-transition'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { copyVideoTransition, switcherFor, type VideoTransition } from '@waterfallsim/studio/scene/switcher'
import { MixPart } from '@waterfallsim/studio/ui/mix-part'
import '@waterfallsim/studio/ui/mix-scene'
import '@waterfallsim/studio/ui/mix-transport'
import { revealSetting, type Landing } from '@waterfallsim/studio/ui/reveal'
import { spotlight } from '@waterfallsim/studio/ui/setting-spotlight'
import { revealFields } from '@waterfallsim/studio/ui/zone-sends'
import crossfader from './styles/crossfader.css'
import actions from './styles/mix-actions.css'
import button from './styles/mix-button.css'
import keys from './styles/key-focus.css'
import layout from './styles/mix-layout.css'

export type MixAction = 'cancel' | 'keep' | 'apply'

export class SceneCrossfader extends MixPart {
  static override styles = [...super.styles, layout, button, keys, actions, crossfader]
  static override properties = {
    expanded: { type: Boolean, reflect: true }, desk: { reflect: true },
    watchVideo: { attribute: false }, black: { type: Boolean },
    live: { attribute: false },
    notice: {},
  }
  declare live?: Settings
  declare watchVideo?: VideoFeed
  declare black?: boolean
  declare private desk: 'preview' | 'live' | undefined
  private staged?: { a: object, b: object, look: unknown }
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
    this.desk = undefined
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
  showToaster(preview = false) {
    lift(this)
    this.expanded = false
    const { mix } = this
    this.staged = { a: mix.slot('A'), b: mix.slot('B'), look: mix.switcher }
    this.desk = preview ? 'preview' : 'live'
  }
  private closeToaster() {
    const settings = this.desk === 'preview'
    this.desk = undefined
    this.expanded = settings
    void this.updateComplete.then(() => {
      const handle = settings ? this.blend?.choice : this.renderRoot.querySelector<HTMLButtonElement>('.toaster')
      if (handle) focusWindow(handle)
    })
  }
  private toaster() {
    const { mix, staged } = this
    const live = this.desk === 'live'
    return html`<aside class="glass switcher" aria-label="A/B TOASTER">
      <video-transition .mix=${live ? mix : undefined} .watchVideo=${live ? this.watchVideo : undefined}
        .black=${this.black} .recipe=${mix.switcher && copyVideoTransition(mix.switcher)}
        .label=${`${this.name('A')} → ${this.name('B')}`} action="Use in A/B" @close-toaster=${this.closeToaster}
        @video-change=${({detail}: CustomEvent<VideoTransition>) => {
          if (staged?.a !== mix.slot('A') || staged.b !== mix.slot('B') || staged.look !== mix.switcher) {
            this.closeToaster()
            return
          }
          mix.switchTo({ ...switcherFor(detail), beats: mix.switcher?.beats ?? 0 })
          this.desk = 'live'
          this.changed()
        }}>
        ${!live && mix.running ? html`<button type="button" slot="transport" @click=${() => { mix.stop(); this.changed() }}>Stop</button>` : nothing}
      </video-transition>
    </aside>`
  }
  closeOptions() {
    if (this.desk) {
      this.closeToaster()
      return true
    }
    if (!this.expanded) return false
    this.expanded = false
    this.renderRoot.querySelector<HTMLButtonElement>('.options')?.focus({ preventScroll: true })
    return true
  }
  private async toggleOptions(event: MouseEvent) {
    if (this.expanded && this.closeOptions()) return
    lift(this)
    this.desk = undefined
    this.expanded = true
    if (event.detail === 0) {
      await this.updateComplete
      await this.blend?.updateComplete
      this.blend?.choice?.focus({ preventScroll: true })
    }
  }
  protected reads(mix: Crossfader) {
    return [mix.coverage, mix.coverage && mix.active.settings, mix.switcher, mix.side, mix.slot('A'), mix.slot('B')]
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
    this.desk = undefined
    this.expanded = false
  }
  private options() {
    const mix = this.mix
    return html`<aside class="glass" aria-label="Mix settings" @keydown=${inputDispatcher.focused(this.optionsKey)}>
      <header>
        <h2>${icon('sliders', 17)}Mix settings</h2>
        <button class="square" aria-label="Close mix settings" @click=${this.closeOptions}>
          ${icon('close', 16)}
        </button>
      </header>
      <mix-blend .mix=${mix} @show-toaster=${(e: CustomEvent<boolean>) => this.showToaster(e.detail)} @capture-side=${this.closeOptions}></mix-blend>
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
        <button class="toaster" aria-expanded=${!!this.desk} title="Choose a wipe, move or layer for the A/B fader"
          @click=${() => this.desk ? this.closeToaster() : this.showToaster()}>TOASTER</button>
        <button
          class="options"
          aria-expanded=${!!this.expanded}
          title="Shape the morph, adjust timing or capture the current settings."
          @click=${this.toggleOptions}
          @keydown=${inputDispatcher.focused(this.optionsKey)}
        >
          Settings${icon(this.expanded ? 'down' : 'up', 13)}
        </button>
        <div class="finish">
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
        </div>
      </footer>
      <mix-loop .mix=${mix}></mix-loop>
      ${this.desk ? this.toaster() : this.expanded ? this.options() : this.notice ? html`<div class="notice" role="status">${this.notice}</div>` : nothing}
    </section>`
  }
}
customElements.define('scene-crossfader', SceneCrossfader)
