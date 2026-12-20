import dialogStyles from './styles/dialog.css'
import quickMorphStyles from './styles/quick-morph.css'
import { foundation } from './foundation'
import { morphRecipes, transitionDefaults, transitionDuration } from '../sim/transition'
import { html, LitElement, nothing } from 'lit'
import { presets } from '../sim/settings'
import {
  defaultSlides,
  transitions,
  type Transition,
  type TransitionShape,
  type SlideOptions,
} from '../sim/slides'
import { action } from './shared'
import { emit } from './fields'
import type { Preview } from './browser'
import { morphBase } from './morph'
import './preset-picker'

export interface MorphRequest {
  index: number
  options: SlideOptions
}
const timed = (name: keyof typeof morphRecipes, mode: 'Soft morph' | 'Cascade morph', out: number, entrance: number) => ({
  ...morphBase, ...morphRecipes[name], mode, out, in: entrance,
})
const recipes = {
  Glass: timed('Glass', 'Soft morph', 1.25, 1.25),
  Surge: timed('Surge', 'Cascade morph', 0.25, 0.55),
  Whirlpool: timed('Whirlpool', 'Cascade morph', 1.1, 1.6),
  Drift: timed('Drift', 'Soft morph', 2.5, 4),
  'Liquid light': timed('Liquid light', 'Cascade morph', 1.35, 1.8),
  'Foam cut': timed('Foam cut', 'Soft morph', 0.45, 0.65),
  'Tidal glass': timed('Tidal glass', 'Soft morph', 2.1, 2.6),
  'Prism rush': timed('Prism rush', 'Cascade morph', 0.7, 1.15),
}

export class QuickMorph extends LitElement {
  static override properties = { draft: { state: true } }
  declare private draft: SlideOptions
  private demo = defaultSlides
  private target = 0
  private stop: (() => void) | undefined
  private live = false
  private get dialog() {
    return this.renderRoot.querySelector('dialog')!
  }
  private setOptions(patch: Partial<SlideOptions>) {
    this.draft = { ...this.draft, ...patch, hold: 0 }
    const speed = Math.min(1, 3 / (this.draft.in + this.draft.out))
    this.demo = {
      ...this.draft,
      hold: this.draft.mode === 'Cut' ? 1.2 : 0.25,
      out: this.draft.out * speed,
      in: this.draft.in * speed,
    }
  }
  async open(start: number, target: number, options: SlideOptions = defaultSlides, preview?: Preview) {
    this.target = target
    this.live = !!preview
    const instant = options.out + options.in === 0
    this.draft = defaultSlides
    this.setOptions({
      ...options,
      mode: options.mode === 'Soft morph' || options.mode === 'Match' ? options.mode : 'Cascade morph',
      out: instant ? 0.75 : options.out,
      in: instant ? 0.75 : options.in,
    })
    await this.updateComplete
    if (!this.isConnected || this.dialog.open) return
    this.dialog.showModal()
    const canvas = this.renderRoot.querySelector('canvas')
    if (preview && canvas) this.stop = preview(canvas, start, () => this.demo, target)
  }
  private release() {
    this.stop?.()
    this.stop = undefined
  }
  override disconnectedCallback() {
    this.release()
    super.disconnectedCallback()
  }
  private close() {
    this.release()
    this.dialog.close()
  }
  private run() {
    if (this.draft.mode !== 'Cut' && this.draft.in + this.draft.out === 0) return
    this.close()
    emit<MorphRequest>(this, 'quick-morph', { index: this.target, options: this.draft })
  }
  static override styles = [...foundation, dialogStyles, quickMorphStyles]
  protected override render() {
    const draft = this.draft ?? defaultSlides
    const duration = transitionDuration(draft)
    const cut = draft.mode === 'Cut'
    return html`<dialog
      class="glass"
      aria-label="Quick morph"
      @keydown=${(e: KeyboardEvent) => e.stopPropagation()}
      @close=${this.release}
      @click=${(e: MouseEvent) => {
        if (e.target !== this.dialog) return
        const box = this.dialog.getBoundingClientRect()
        if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
          this.close()
      }}
    >
      <header>
        <div><small>Quick morph</small><strong>${presets[this.target]?.name}</strong></div>
        ${action('close', 'Close quick morph', () => this.close())}
      </header>
      ${this.live ? html`<canvas width="320" height="180" aria-label="Morph preview"></canvas>` : nothing}
      <preset-picker subject="Quick morph" compact instant
        hint="Set the transition, timing and shape for this preview. Start morph takes it live."
        .recipes=${recipes}
        .settings=${{ ...transitionDefaults, ...draft }}
        @tune=${(e: CustomEvent<Partial<SlideOptions>>) => {
          e.stopPropagation()
          this.setOptions(e.detail)
        }}
      ></preset-picker>
      <select
        aria-label="Quick transition"
        @change=${(e: Event) => this.setOptions({ mode: (e.target as HTMLSelectElement).value as Transition })}
      >
        ${Object.keys(transitions).map((mode) => html`<option .selected=${mode === draft.mode}>${mode}</option>`)}
      </select>
      ${
        cut
          ? nothing
          : (['out', 'in'] as const).map(
              (k) =>
                html`<label
                  >${k === 'out' ? 'Out' : 'In'}<input
                    type="range"
                    min="0"
                    max="10"
                    step=".05"
                    .value=${String(draft[k])}
                    @input=${(e: Event) => this.setOptions({ [k]: (e.target as HTMLInputElement).valueAsNumber })}
                  /><output>${draft[k].toFixed(2)}s</output></label
                >`,
            )
      }
      <morph-controls
        quick expanded
        .options=${draft}
        @shape-change=${(e: CustomEvent<Partial<TransitionShape>>) => this.setOptions(e.detail)}
      ></morph-controls>
      <footer>
        <button @click=${() => this.close()}>Cancel</button
        ><button class="go" ?disabled=${!duration && !cut} @click=${this.run}>
          ${cut ? 'Cut now' : duration ? `Start ${draft.mode.endsWith('morph') ? 'morph' : draft.mode} · ${duration.toFixed(2)}s` : 'Set a duration'}
        </button>
      </footer>
    </dialog>`
  }
}
customElements.define('quick-morph', QuickMorph)
