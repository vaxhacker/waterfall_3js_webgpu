import { css, html, LitElement, nothing } from 'lit'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { emit } from '@waterfallsim/studio/ui/events'
import { faderStyles } from '@waterfallsim/studio/ui/fader-styles'
import { clamp, Fast } from '@waterfallmusic/sdk/fast-draw'

/** Steps a hand counts in: every one, every second, every fourth. */
const strides = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512]

/** The A/B fader with bars and beats on its slot. Every place is a beat,
 * counted from the start. `position` may be set on every frame. It moves the
 * cap and the played part with transforms alone.
 * @fires scrub The beat under the hand, while it moves.
 * @fires seek The beat to go to, once the hand lets go or a key is pressed.
 * @cssprop --slider-live The played part.
 * @cssprop --slider-slot, --slider-tick, --slider-bar, --slider-ink The slot, the beats, the bars and their numbers.
 * @cssprop --slider-font, --slider-text The typeface and the size of the numbers.
 */
export class SongSlider extends LitElement {
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = {
    label: {},
    bars: { type: Number },
    beats: { type: Number },
    width: { state: true },
  }
  declare label: string
  /** The length. The last bar may be cut short. */
  declare bars: number
  /** Beats in one bar. The last beat of a bar may be cut short, as in 3.5. */
  declare beats: number
  declare private width: number
  private at = 0
  /** The hand is on the cap, and has it moved. */
  private held = false
  private moved = false
  private asked = false
  private whole = -1
  private readonly fast = new Fast(this, () => this.draw())
  private readonly size = new ResizeObserver(() => {
    this.width = this.clientWidth - 20
  })

  constructor() {
    super()
    this.label = ''
    this.bars = 1
    this.beats = 4
    this.width = 0
  }
  /** A pattern can be shorter than one beat. */
  private get length() {
    return Math.max(0.01, this.bars * this.beats)
  }
  get position() {
    return this.at
  }
  /** In beats. The hand wins over a running song until it lets go. */
  set position(value: number) {
    if (this.held) return
    this.at = value
    this.fast.mark()
  }
  override connectedCallback() {
    super.connectedCallback()
    this.size.observe(this)
  }
  override disconnectedCallback() {
    this.size.disconnect()
    super.disconnectedCallback()
  }
  private draw() {
    const share = clamp(this.at / this.length)
    const part = (name: string) => this.renderRoot.querySelector<HTMLElement>(name)!
    part('.carrier').style.transform = `translateX(${(share * 100).toFixed(3)}%)`
    part('.played').style.transform = `scaleX(${share.toFixed(5)})`
    // The native slider only follows from beat to beat, as its thumb needs
    // layout. With the focus on it a screen reader would read out every beat.
    const whole = Math.floor(this.at + 1e-6)
    if (this.held || whole === this.whole || (this.shadowRoot?.activeElement && !this.asked)) return
    this.whole = whole
    this.asked = false
    this.sync()
  }
  /** The bar and the beat in it, both counted from 0. */
  private place(at = this.at) {
    const bar = Math.floor(at / this.beats + 1e-6)
    return [bar, Math.floor(at - bar * this.beats + 1e-6)] as const
  }
  private sync() {
    const input = this.renderRoot.querySelector('input')!
    const [bar, beat] = this.place()
    input.value = String(this.at)
    input.setAttribute('aria-valuetext', `Bar ${bar + 1}, beat ${beat + 1}`)
  }
  private go(beat: number) {
    this.asked = true
    this.whole = -1
    emit(this, 'seek', clamp(beat, 0, this.length))
  }
  private readonly key = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return
    const { beats, length } = this
    const [bar, beat] = this.place()
    const now = bar * beats + beat
    const next = Math.min(now + 1, (bar + 1) * beats)
    const before = beat ? now - 1 : (bar - 1) * beats + Math.ceil(beats) - 1
    const [on, back] = event.shiftKey ? [now + beats, now - beats] : [next, before]
    const moves: Record<string, number> = {
      ArrowRight: on,
      ArrowUp: on,
      ArrowLeft: back,
      ArrowDown: back,
      PageUp: now + beats,
      PageDown: now - beats,
      Home: 0,
      End: (Math.ceil(this.bars) - 1) * beats,
    }
    const to = moves[event.key]
    if (to === undefined) return
    event.preventDefault()
    event.stopPropagation()
    // Past the end it stays where it is.
    if (to < length) this.go(to)
  }
  private readonly grab = (event: PointerEvent) => {
    if (event.button) return
    this.sync()
    this.held = true
  }
  private readonly input = (event: Event) => {
    this.held = this.moved = true
    this.at = (event.currentTarget as HTMLInputElement).valueAsNumber
    this.fast.mark()
    emit(this, 'scrub', this.at)
  }
  private readonly release = () => {
    if (!this.held) return
    const { moved } = this
    this.held = this.moved = false
    if (moved) this.go(this.at)
  }

  protected override willUpdate() {
    this.whole = -1
  }

  /** Beats, and longer ticks with numbers for bars. What would run together is
   * left out: first the beats, then every second number, and so on. */
  private ticks() {
    const { bars, beats, length } = this
    const bar = this.width / bars
    // One bar has no other bars to count, so its beats carry the numbers.
    const single = bars === 1
    const every = single ? 1 : (strides.find(n => bar * n >= 40) ?? Math.ceil(bars))
    const fine = bar / beats >= 8
    const some = fine ? 1 : (strides.find(n => bar * n >= 8) ?? Math.ceil(bars))
    const tick = (at: number, size: string, text = '') => {
      const left = `left:${(at / length) * 100}%`
      return html`<i class=${'tick' + size} style=${left}></i>${text ? html`<b style=${left}>${text}</b>` : nothing}`
    }
    return [
      ...Array.from({ length: Math.ceil(bars / some) }, (_, i) => {
        const n = i * some
        const start = n * beats
        const named = n % every === 0
        return html`${tick(start, named ? ' bar' : fine ? ' mid' : '', single ? '1.1' : named ? String(n + 1) : '')}${
          fine
            ? Array.from({ length: Math.ceil(beats) - 1 }, (_, j) =>
                start + j + 1 < length
                  ? tick(start + j + 1, single ? ' bar' : '', single ? `1.${j + 2}` : '')
                  : nothing,
              )
            : nothing
        }`
      }),
      tick(length, ' bar'),
    ]
  }
  protected override render() {
    return html`<div class="fader">
      <div class="view" aria-hidden="true">${this.width > 0 ? this.ticks() : nothing}
        <div class="slot"><i class="played"></i></div>
      </div>
      <input type="range" min="0" max=${this.length} step="0.01" aria-label=${this.label}
        @keydown=${inputDispatcher.focused(this.key)} @pointerdown=${this.grab} @input=${this.input} @change=${this.release}
        @pointerup=${this.release} @pointercancel=${this.release} @blur=${this.release}>
      <div class="carrier" aria-hidden="true"><i class="cap"></i></div>
    </div>`
  }
  static override styles = [
    faderStyles,
    css`
      :host {
        --thumb: 20px;
        --live: var(--slider-live, #7df3cf);
        display: block;
      }
      .fader {
        position: relative;
        height: 48px;
      }
      .view,
      .view * {
        position: absolute;
        pointer-events: none;
      }
      .view {
        inset: 0 calc(var(--thumb) / 2) auto;
        height: 32px;
      }
      .slot {
        --slot-face: var(--slider-slot, linear-gradient(#48605f, #5b7675));
        inset: 13px 0 auto;
        height: 6px;
        overflow: hidden;
      }
      .played {
        inset: 0;
        background: linear-gradient(color-mix(in srgb, var(--live) 82%, #fff), var(--live) 60%);
        transform-origin: 0 0;
        transform: scaleX(0);
        will-change: transform;
      }
      .tick {
        top: 7px;
        width: 1px;
        height: 18px;
        translate: -50%;
        background: var(--slider-tick, #ffffff85);
      }
      .tick.mid {
        top: 5px;
        height: 22px;
        background: var(--slider-tick, #ffffffb0);
      }
      .tick.bar {
        top: 4px;
        width: 2px;
        height: 24px;
        background: var(--slider-bar, #ffffffe6);
      }
      b {
        top: 34px;
        translate: -50%;
        font: 600 var(--slider-text, 11.5px) / 14px var(--slider-font, inherit);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        color: var(--slider-ink, #d2ece7);
      }
      /* Higher than the cap, so that a finger finds it. */
      input {
        position: absolute;
        inset: -6px 0 auto;
        width: 100%;
        height: 44px;
        margin: 0;
        appearance: none;
        opacity: 0;
        cursor: ew-resize;
        touch-action: none;
      }
      /* It carries the cap across the whole travel. A percentage of its own
         width is a place on the slot, so nothing has to be measured. */
      .carrier {
        position: absolute;
        inset: 0 calc(var(--thumb) / 2) auto;
        height: 32px;
        pointer-events: none;
        will-change: transform;
      }
      .cap {
        position: absolute;
        left: calc(var(--thumb) / -2);
        top: 0;
      }
      @media (forced-colors: active) {
        .slot {
          outline: 1px solid ButtonText;
        }
        .tick {
          forced-color-adjust: none;
          background: ButtonText;
        }
        .played,
        .cap {
          forced-color-adjust: none;
          background: Highlight;
        }
        .cap {
          border: 2px solid ButtonText;
          box-sizing: border-box;
        }
        input:focus-visible ~ .carrier .cap {
          outline: 2px solid Highlight;
          outline-offset: 2px;
          background: Highlight;
          box-shadow: none;
        }
      }
    `,
  ]
}
if (!customElements.get('song-slider')) customElements.define('song-slider', SongSlider)
