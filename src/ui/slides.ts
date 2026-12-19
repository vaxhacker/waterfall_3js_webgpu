import { LitElement, css, html, nothing, type PropertyValues } from 'lit'
import {
  defaultSlides,
  transitions,
  type SlideFrame,
  type SlideOptions,
  type Transition,
} from '../sim/slides'
import './morph'
import { minHold, type MorphShape } from '../sim/slides'
import './tours'
import { presets, type Settings } from '../sim/settings'
import { shared, action } from './shared'
import { emit } from './fields'
import { icon } from './icons'
import type { Preview } from './browser'

// Apply the same compositor effects to the live canvas and the isolated audition.
export function present(canvas: HTMLCanvasElement, frame?: SlideFrame) {
  const style = canvas.style
  const visible = frame?.visibility ?? 1
  const darkness = 1 - visible
  style.clipPath =
    frame?.mode === 'Iris'
      ? `circle(${72 * visible}% at center)`
      : frame?.mode === 'Wipe'
        ? `inset(0 ${frame.incoming ? darkness * 100 : 0}% 0 ${frame.incoming ? 0 : darkness * 100}%)`
        : ''
  style.opacity = frame?.mode === 'Fade' ? String(visible) : ''
  if (!frame || frame.complete) {
    style.clipPath = style.opacity = ''
  }
}

export class SlideSettings extends LitElement {
  static override properties = {
    preview: { attribute: false },
    settings: { attribute: false },
    editor: { state: true },
    options: { attribute: false },
    index: { type: Number },
    audition: { state: true },
  }
  declare settings?: Settings
  declare editor: boolean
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
    this.options = defaultSlides
    this.audition = null
    this.index = 0
  }
  static override styles = [
    shared,
    css`
      :host {
        position: fixed;
        inset: 76px 0 0;
        z-index: 7;
        display: flex;
        justify-content: center;
        align-items: flex-start;
      }
      section.glass {
        width: min(375px, 94vw);
        max-height: calc(100% - 12px);
        overflow: auto;
        overscroll-behavior: contain;
        scrollbar-width: thin;
        padding: 14px 18px 18px;
        background-color: hsl(var(--tint) 5% / 0.58);
      }
      section.glass:has(tour-editor) {
        width: min(480px, 94vw);
      }
      header,
      .lineup,
      label {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      label {
        margin-top: 12px;
        font-size: 13px;
        flex-wrap: wrap;
        gap: 5px;
      }
      output {
        font: 13px monospace;
        color: var(--aqua);
      }
      input {
        accent-color: var(--aqua);
        width: 100%;
        height: 18px;
        margin: 0;
        cursor: pointer;
      }
      h3 {
        font-size: 12px;
        font-weight: 500;
        color: #c4d3d4;
        margin: 18px 0 9px;
      }
      .modes {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }
      .modes button {
        font-size: 13px;
        border: 1px solid #ffffff20;
        justify-content: start;
        padding: 9px 10px;
      }
      .modes button[aria-pressed='true'] {
        border-color: var(--aqua);
      }
      .lineup {
        gap: 16px;
      }
      .lineup label {
        flex: 1;
      }
      p {
        font-size: 12px;
        color: #d0dee0;
        line-height: 1.45;
        min-height: 35px;
        margin: 8px 0 0;
      }
      .frame {
        position: relative;
        overflow: hidden;
        aspect-ratio: 16/9;
        background: #02090b;
        border-radius: 10px;
        margin-top: 13px;
      }
      .frame span {
        position: absolute;
        top: 8px;
        left: 8px;
        background: #071019bc;
        border-radius: 5px;
        padding: 4px 8px;
        font-size: 11px;
        color: #e4fefa;
      }
      canvas {
        width: 100%;
        height: 100%;
        display: block;
      }
      .route {
        font-size: 12px;
        color: var(--aqua);
        margin: 6px 0 0;
        text-align: center;
      }
      .reset {
        color: var(--aqua);
        font-size: 12px;
        padding: 6px 8px;
      }
      .backdrop {
        position: absolute;
        inset: 0;
        z-index: -1;
      }
      @media (max-width: 810px), (max-height: 550px) {
        :host {
          inset: 62px 0 0;
        }
      }
      @media (max-height: 715px) {
        .frame {
          width: min(65%, 230px);
          margin: 8px auto 0;
        }
        .modes button {
          padding-block: 6px;
        }
        h3 {
          margin-top: 8px;
        }
      }
    `,
  ]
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
    if (this.editor) return
    this.pending = window.setTimeout(() => {
      this.stop = this.preview?.(this.renderRoot.querySelector('canvas')!, this.index, () => this.demo)
    }, 145)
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
    const blending = this.options.mode.endsWith('morph')
    const dismiss = () => emit(this, 'dismiss', null)
    return html`<div class="backdrop" @click=${dismiss}></div>
      <section class="glass" aria-label="Slideshow settings">
        <header>
          <h2>${icon('slideshow')}Slideshow</h2>
          <button class="reset" aria-pressed=${this.editor} @click=${() => (this.editor = !this.editor)}>
            ${this.editor ? 'Timing' : 'Tours'}
          </button>
          ${this.editor ? nothing : html`<button class="reset" @click=${() => this.change(defaultSlides)}>Reset</button>`}
          ${action('close', 'Close slideshow settings', dismiss)}
        </header>
        ${
          this.editor
            ? html`<tour-editor .index=${this.index} .settings=${this.settings}></tour-editor>`
            : html`${this.range('Time per scene', 'hold')}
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
                    ? html`<div class="modes">
                          ${[0, 0.5, 1].map((hold) => html`<button ?disabled=${hold < minHold(this.options)} aria-pressed=${hold === this.options.hold} @click=${() => this.change({ hold })}>${hold === 0 ? 'Continuous' : hold + ' s'}</button>`)}
                        </div>
                        <morph-controls
                          .options=${this.options}
                          @shape-change=${(event: CustomEvent<Partial<MorphShape>>) => this.change(event.detail)}
                        ></morph-controls>`
                    : nothing
                } `
        }
      </section>`
  }
}
customElements.define('slide-settings', SlideSettings)
