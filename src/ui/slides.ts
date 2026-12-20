import './cue-rhythm'
import slidesStyles from './styles/slides.css'
import { foundation } from './foundation'
import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { cache } from 'lit/directives/cache.js'
import {
  defaultSlides,
  isBlend,
  minHold,
  transitions,
  type TransitionShape,
  type SlideOptions,
  type Transition,
} from '../sim/slides'
import type { Tour } from '../sim/tours'
import './morph'
import './tours'
import { presets, type Settings } from '../sim/settings'
import { action } from './shared'
import { emit } from './fields'
import { icon } from './icons'
import type { Preview } from './browser'

export { present } from './present'

export class SlideSettings extends LitElement {
  static override properties = {
    preview: { attribute: false },
    settings: { attribute: false },
    editor: { state: true },
    activeTour: { attribute: false },
    playing: { type: Boolean },
    options: { attribute: false },
    index: { type: Number },
    audition: { state: true },
  }
  declare settings?: Settings
  declare editor: boolean
  declare activeTour?: Tour
  declare playing: boolean
  declare options: SlideOptions
  declare index: number
  declare audition: Transition | null
  declare preview?: Preview
  private demo = defaultSlides
  private stop: (() => void) | undefined
  private pending = 0
  constructor() {
    super()
    this.editor = false
    this.playing = false
    this.options = defaultSlides
    this.audition = null
    this.index = 0
  }
  static override styles = [...foundation, slidesStyles]
  private release() {
    clearTimeout(this.pending)
    this.stop?.()
    this.stop = undefined
    const canvas = this.renderRoot.querySelector('canvas')
    if (canvas) delete canvas.dataset.time
  }
  override disconnectedCallback() {
    this.release()
    super.disconnectedCallback()
  }
  protected override updated(changes: PropertyValues<this>) {
    const mode = this.audition ?? this.options.mode
    const speed = Math.max(1, (this.options.in + this.options.out) / 3)
    const incoming = this.options.in / speed
    const outgoing = this.options.out / speed
    if (
      changes.has('options') ||
      this.demo.mode !== mode ||
      this.demo.hold !== 0.9 ||
      this.demo.in !== incoming ||
      this.demo.out !== outgoing
    ) {
      this.demo = { ...this.options, mode, hold: 0.9, out: outgoing, in: incoming }
    }
    if (!changes.has('index') && !changes.has('preview') && !changes.has('editor')) return
    this.release()
    if (changes.has('editor')) this.renderRoot.querySelector('section')?.scrollTo(0, 0)
    if (this.editor) return
    this.pending = window.setTimeout(() => {
      this.stop = this.preview?.(this.renderRoot.querySelector('canvas')!, this.index, () => this.demo)
    }, 145)
  }
  private setView(tours: boolean) {
    this.editor = tours
    emit(this, 'playback-view', tours)
  }
  private change(options: Partial<SlideOptions>) {
    const next = options === defaultSlides ? { ...defaultSlides } : { ...this.options, ...options }
    next.hold = Math.max(minHold(next), next.hold)
    emit(this, 'configure', next)
  }
  private range(label: string, key: 'hold' | 'out' | 'in') {
    const seconds = this.options[key]
    const hold = key === 'hold'
    return html`<label
      >${label}<output
        >${hold && seconds === 0 ? 'Continuous' : seconds.toFixed(hold && Number.isInteger(seconds) ? 0 : 1) + ' s'}</output
      >
      <input
        type="range"
        aria-label=${label}
        min=${hold ? minHold(this.options) : 0}
        max=${hold ? 180 : 10}
        step="0.1"
        .value=${String(seconds)}
        @input=${(e: Event) => this.change({ [key]: (e.target as HTMLInputElement).valueAsNumber })}
      />
    </label>`
  }
  protected override render() {
    const mode = this.audition ?? this.options.mode
    const blending = isBlend(this.options.mode)
    const dismiss = () => emit(this, 'dismiss', null)
    return html`<div class="backdrop" @click=${dismiss}></div>
      <section class="glass" aria-label="Tour and slideshow settings">
        <header>
          <div class="views" role="group" aria-label="Playback">
            <button
              class="showreel"
              aria-label="Showcase"
              aria-keyshortcuts="F"
              data-tip="Watch the one-minute Showcase without controls. Use the arrows to move through scenes. Click or press Escape to return."
              @click=${() => emit(this, 'showcase', null)}
            >
              ${icon('showcase', 14)} Showcase <small>1 min</small>
            </button>
            <button aria-pressed=${this.editor} @click=${() => this.setView(true)}>
              ${icon('play', 13)}Tours
            </button>
            <button aria-pressed=${!this.editor} @click=${() => this.setView(false)}>
              ${icon('slideshow', 16)}Slideshow
            </button>
          </div>
          ${this.editor ? nothing : html`<button class="reset" @click=${() => this.change(defaultSlides)}>Reset</button>`}
          ${action('close', 'Close playback settings', dismiss)}
        </header>
        ${cache(
          this.editor
            ? html`<tour-editor
                .index=${this.index}
                .settings=${this.settings}
                .activeTour=${this.activeTour}
              ></tour-editor>`
            : html`<button class="start" @click=${() => emit(this, 'toggle-slides', null)}>
                  ${this.playing ? 'Stop slideshow' : html`${icon('play', 14)}Start slideshow`}
                </button>
                ${this.range('Time per scene', 'hold')}
                <div class="modes">
                  <button
                    aria-pressed=${!this.options.shuffle}
                    @click=${() => this.change({ shuffle: false })}
                    title="Follow the numbered scene sequence"
                  >
                    In order
                  </button>
                  <button
                    aria-pressed=${!!this.options.shuffle}
                    @click=${() => this.change({ shuffle: true })}
                    title="Shuffle the remaining scenes without repeating one"
                  >
                    Random
                  </button>
                </div>
                <cue-rhythm .options=${this.options} @edit-window=${(e: CustomEvent<number>) =>
                  this.change({ accentWindow: e.detail })}></cue-rhythm>
                <h3>Transition</h3>
                <div
                  class="modes"
                  @pointerleave=${() => (this.audition = null)}
                  @focusout=${() => (this.audition = null)}
                >
                  ${(Object.keys(transitions) as Transition[]).map(
                    (key) =>
                      html`<button
                        aria-pressed=${this.options.mode === key}
                        aria-describedby="demo"
                        @pointerenter=${() => (this.audition = key)}
                        @focus=${() => (this.audition = key)}
                        @click=${() => this.change({ mode: key })}
                      >
                        ${key}${key === this.options.mode ? icon('check', 14) : nothing}
                      </button>`,
                  )}
                </div>
                <div role="tooltip" id="demo">
                  <p>${transitions[mode]}</p>
                  <div class="frame">
                    <canvas width="384" height="216" aria-label="Live transition preview"></canvas>
                    <span>${mode} · Preview</span>
                  </div>
                  <div class="route">
                    ${presets[this.index]!.name} → ${presets[(this.index + 1) % presets.length]!.name}
                  </div>
                </div>
                ${this.options.mode === 'Cut' ? nothing : html`<div class="lineup">${this.range(blending ? 'First half' : 'Fade out', 'out')}${this.range(blending ? 'Second half' : 'Fade in', 'in')}</div>`}
                ${
                  blending
                    ? html`<div class="modes holds">
                        ${[0, 0.5, 1].map((hold) => html`<button ?disabled=${hold < minHold(this.options)} aria-pressed=${hold === this.options.hold} @click=${() => this.change({ hold })}>${hold === 0 ? 'Continuous' : hold + ' s'}</button>`)}
                      </div>`
                    : nothing
                }
                <morph-controls
                  .options=${this.options}
                  @shape-change=${(event: CustomEvent<Partial<TransitionShape>>) => this.change(event.detail)}
                ></morph-controls>`,
        )}
      </section>`
  }
}
customElements.define('slide-settings', SlideSettings)
