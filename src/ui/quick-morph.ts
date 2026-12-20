import dialogStyles from './styles/dialog.css'
import quickMorphStyles from './styles/quick-morph.css'
import { foundation } from './foundation'
import { transitionDuration } from '../sim/transition'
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
import './morph'

export interface MorphRequest {
  index: number
  options: SlideOptions
}
const recipes = {
  Glass: { mode: 'Soft morph', out: 1.25, in: 1.25, warp: 0, feather: 95, swirl: 0 },
  Surge: { mode: 'Cascade morph', out: 0.25, in: 0.55, warp: 62, feather: 34, swirl: 10 },
  Whirlpool: { mode: 'Cascade morph', out: 1.1, in: 1.6, warp: 85, feather: 68, swirl: -85 },
  Drift: { mode: 'Soft morph', out: 2.5, in: 4, warp: 17, feather: 98, swirl: 24 },
} as const

export class QuickMorph extends LitElement {
  static override properties = { draft: { state: true } }
  declare private draft: SlideOptions
  private demo = defaultSlides
  private target = 0
  private stop: (() => void) | undefined
  private active = ''
  private live = false
  private get dialog() {
    return this.renderRoot.querySelector('dialog')!
  }
  private setOptions(patch: Partial<SlideOptions>, name = '') {
    this.active = name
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
      <div class="row">
        ${Object.entries(recipes).map(
          ([name, options]) =>
            html`<button
              aria-pressed=${name === this.active}
              title=${`${options.mode} · ${options.out + options.in} seconds`}
              @click=${() => this.setOptions(options, name)}
            >
              ${name}
            </button>`,
        )}
      </div>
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
        expanded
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
