import { css, html, LitElement } from 'lit'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { emit } from '@waterfallsim/studio/ui/events'

const strides = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512]

/** A song, a pattern or a take from end to end, with a tick for every bar and
 * a playhead that can be moved. The owner calls `show` while it runs. Only the
 * playhead moves then, on its own layer and without a new layout.
 * @fires ruler-move The hand moved, or let go where it began. Read `dragged`.
 * @fires ruler-seek The time to go to.
 * @cssprop --ruler-height, --ruler-row, --ruler-text The size of the ruler, the row of numbers and the numbers.
 * @cssprop --ruler-font, --ruler-head The typeface of the numbers and the width of the playhead.
 * @cssprop --ruler-fine The height of the small ticks, as a share of the tall ones.
 * @cssprop --ruler-ink, --ruler-paper The ticks and numbers, and what lies behind them.
 * @cssprop --ruler-past The part that has been played.
 */
export class MusicRuler extends LitElement {
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = {
    label: {},
    duration: { type: Number },
    bar: { type: Number },
    beats: { type: Number },
    steps: { type: Number },
  }
  declare label: string
  /** All in seconds. */
  declare duration: number
  declare bar: number
  /** How many beats and steps fill one bar. A last beat may be cut short. */
  declare beats: number
  declare steps: number
  private at = 0
  private step = -1
  private held = false
  private text = ''

  constructor() {
    super()
    this.label = ''
    this.duration = this.bar = 1
    this.beats = 4
    this.steps = 16
  }
  private get slider() {
    return this.renderRoot.querySelector('input')
  }
  /** Move the playhead. `text` names the place for a screen reader. */
  show(seconds: number, text = '', running = false) {
    if (this.held) return
    this.at = seconds
    this.text = text
    this.draw(running)
  }
  /** The time under the hand, until it lets go. */
  get dragged() {
    return this.held ? this.at : undefined
  }
  /** A drag that ends where it began reports no change of its own. */
  private readonly release = () =>
    requestAnimationFrame(() => {
      if (!this.held) return
      this.held = false
      emit(this, 'ruler-move', this.at)
    })
  private draw(running = false) {
    const { slider } = this
    if (!slider) return
    const share = Math.min(1, Math.max(0, this.at / this.duration || 0))
    this.renderRoot.querySelector<HTMLElement>('.head')!.style.transform = `translateX(${share * 100}%)`
    this.renderRoot.querySelector<HTMLElement>('.past')!.style.transform = `scaleX(${share})`
    // The hidden slider keeps the keyboard's place. A running clock needs that
    // once for each step, not sixty times a second.
    const step = Math.floor((this.at / this.bar) * this.steps + 1e-6)
    if (running && step === this.step) return
    this.step = step
    slider.value = String(this.at)
    if (slider.getAttribute('aria-valuetext') !== this.text) slider.setAttribute('aria-valuetext', this.text)
  }
  private readonly key = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return
    const { key, shiftKey } = event
    const back = key === 'ArrowLeft' || key === 'ArrowDown' || key === 'PageUp'
    const on = key === 'ArrowRight' || key === 'ArrowUp' || key === 'PageDown'
    if (!back && !on) return
    event.preventDefault()
    event.stopPropagation()
    // From one step to the next, or from one bar to the next.
    const unit = key.startsWith('Page') || shiftKey ? this.bar : this.bar / this.steps
    const place = this.at / unit
    const next = back ? Math.ceil(place - 1e-6) - 1 : Math.floor(place + 1e-6) + 1
    emit(this, 'ruler-seek', Math.min(this.duration, Math.max(0, next * unit)))
  }
  protected override updated() {
    this.step = -1
    this.draw()
  }

  private marks() {
    const bars = Math.max(1, Math.round(this.duration / this.bar))
    // A single bar has room for its beats. A long one numbers every few bars.
    const beats = bars === 1
    const count = beats ? this.beats : bars
    const stride = strides.find(n => count / n <= 8) ?? count
    const unit = beats ? (this.bar / this.steps) * 4 : this.bar
    return Array.from({ length: Math.ceil(count / stride) }, (_, i) => ({
      at: (i * stride * unit) / this.duration,
      text: beats ? '1.' + (i + 1) : String(i * stride + 1),
    }))
  }
  protected override render() {
    const { duration, bar, steps } = this
    const bars = duration / bar
    const part = (seconds: number) => (seconds / duration) * 100 + '%'
    // Leave out ticks that would run together into a gray line.
    const fine = bars <= 1 ? bar / steps : bars <= 4 ? (bar / steps) * 4 : bar
    return html`<div class="ruler"><div class="track" style=${`--bar:${part(bars > 64 ? bar * 4 : bar)};--fine:${part(bars > 64 ? bar * 4 : fine)}`}>
      <div class="past"></div>
      <div class="ticks"></div>
      ${this.marks().map(({ at, text }) => html`<span style=${`left:${at * 100}%`} aria-hidden="true">${text}</span>`)}
      <div class="head"></div>
      <input type="range" aria-label=${this.label} title=${this.label + ' · Arrows move a step, Page Up and Page Down a bar'}
        min="0" max=${duration} step="0.001"
        @keydown=${inputDispatcher.focused(this.key)}
        @pointerup=${this.release} @pointercancel=${this.release} @blur=${this.release}
        @input=${(e: Event) => {
          this.held = true
          this.at = (e.currentTarget as HTMLInputElement).valueAsNumber
          this.draw(true)
          emit(this, 'ruler-move', this.at)
        }}
        @change=${(e: Event) => {
          this.held = false
          emit(this, 'ruler-seek', (e.currentTarget as HTMLInputElement).valueAsNumber)
        }}>
    </div></div>`
  }
  static override styles = css`
    :host {
      display: block;
      min-width: 0;
      height: var(--ruler-height, 44px);
      --ink: var(--ruler-ink, #16211c);
      --head: var(--ruler-head, 4px);
      --row: var(--ruler-row, 12px);
    }
    .ruler {
      position: relative;
      width: 100%;
      height: 100%;
      contain: strict;
      font: 700 var(--ruler-text, 10px) / var(--row) var(--ruler-font, ui-monospace, monospace);
      color: var(--ink);
    }
    /* Room for the playhead at both ends. */
    .track {
      position: absolute;
      inset: 0 5px;
    }
    .ticks {
      position: absolute;
      inset: calc(var(--row) + 2px) 0 0;
      border-bottom: 2px solid var(--ink);
      background:
        repeating-linear-gradient(to right, var(--ink) 0 2px, transparent 2px var(--bar)) bottom / 100% 100% no-repeat,
        repeating-linear-gradient(to right, var(--ink) 0 1px, transparent 1px var(--fine)) bottom / 100% var(--ruler-fine, 40%) no-repeat;
    }
    .past {
      position: absolute;
      inset: calc(var(--row) + 2px) 0 0;
      background: var(--ruler-past, color-mix(in srgb, var(--ink) 30%, transparent));
      transform: scaleX(0);
      transform-origin: 0 0;
    }
    span {
      position: absolute;
      top: 0;
      padding-left: 1px;
      pointer-events: none;
    }
    .head {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }
    .head::before {
      content: "";
      position: absolute;
      inset: var(--row) auto 0 calc(var(--head) / -2);
      width: var(--head);
      border-radius: 1px;
      background: var(--ink);
      box-shadow: 0 0 0 1px var(--ruler-paper, #b9c6b6);
    }
    input {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      margin: 0;
      appearance: none;
      opacity: 0;
      cursor: pointer;
      touch-action: none;
    }
    input::-webkit-slider-thumb {
      appearance: none;
      width: 1px;
      height: 44px;
    }
    input::-moz-range-thumb {
      width: 1px;
      height: 44px;
      border: 0;
    }
    .ruler:has(input:focus-visible) .head::before {
      --head: calc(var(--ruler-head, 4px) * 2);
    }
    @media (forced-colors: active) {
      .ruler:has(input:focus-visible) {
        outline: 2px solid Highlight;
      }
      .head::before {
        forced-color-adjust: none;
        background: Highlight;
      }
    }
  `
}
if (!customElements.get('music-ruler')) customElements.define('music-ruler', MusicRuler)
