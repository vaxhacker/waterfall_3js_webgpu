import { css, html, LitElement, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { createRef, ref } from 'lit/directives/ref.js'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { emit } from '@waterfallsim/studio/ui/events'
import { faderStyles } from '@waterfallsim/studio/ui/fader-styles'
import { clamp, Fast } from '@waterfallmusic/sdk/fast-draw'

/** Steps a hand counts in: every one, every second, every fourth. */
const strides = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512]
/** The least room for one step under a hand, in pixels. */
const hold = 8
/** A hand is never quite still when it clicks. In pixels. */
const slack = 3

// A fixed reference above the song's own bar and beat marks.
const dialScale = html`<div class="scale">${Array.from(
  { length: 11 },
  (_, i) => html`<span style=${'left:' + i * 10 + '%'}>${i * 10}${i === 10 ? '%' : ''}</span>`,
)}</div>`

/** A part of the slider, in beats. */
export interface BeatRange {
  readonly start: number
  readonly length: number
}
/** What the hand holds of the loop: one of its marks, or the line between them. */
type Edge = 'start' | 'end' | 'both'

/** The A/B fader with bars and beats on its slot. Every place is a beat,
 * counted from the start. `position` may be set on every frame. It moves the
 * cap and the played part with transforms alone. Under the slot two marks show
 * the part that repeats. Drag one of them, or the line between them. A
 * double-click repeats everything again. The dial version adds a percentage
 * scale above the beats and puts a tuning needle on the same carrier.
 * @fires scrub The beat under the hand, or no detail when a mark drag is cancelled.
 * @fires seek The beat to go to, once the hand lets go or a key is pressed.
 * @fires loop-change The part that shall repeat, once for each edit.
 * @cssprop --slider-live The played part.
 * @cssprop --slider-loop, --slider-loop-focus The loop, and a mark with the keyboard on it.
 * @cssprop --slider-hit-top Top of the 44 px seek target relative to the cap.
 * @cssprop --slider-slot, --slider-tick, --slider-bar, --slider-ink The slot, the beats, the bars and their numbers.
 * @cssprop --slider-font, --slider-text The typeface and the size of the numbers.
 */
export class SongSlider extends LitElement {
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = {
    label: {},
    dial: { type: Boolean, reflect: true },
    bars: { type: Number },
    beats: { type: Number },
    steps: { type: Number },
    loop: {
      attribute: false,
      hasChanged: (a?: BeatRange, b?: BeatRange) => a?.start !== b?.start || a?.length !== b?.length,
    },
    width: { state: true },
    draft: { state: true },
  }
  declare label: string
  declare dial: boolean
  /** The length. The last bar may be cut short. */
  declare bars: number
  /** Beats in one bar. The last beat of a bar may be cut short, as in 3.5. */
  declare beats: number
  /** The smallest steps in one beat. A mark always rests on one. */
  declare steps: number
  /** The part that repeats. Leave it out while nothing does. */
  declare loop: BeatRange | undefined
  declare private width: number
  /** What the hand has made of the loop. The owner may still refuse it. */
  declare private draft: BeatRange | undefined
  private pull: { edge: Edge; id: number; x: number; from: BeatRange } | undefined
  private at = 0
  /** The hand is on the cap, and has it moved. */
  private held = false
  private moved = false
  private discarded = false
  private asked = false
  private whole = -1
  private readonly range = createRef<HTMLInputElement>()
  private readonly carrier = createRef<HTMLElement>()
  private readonly played = createRef<HTMLElement>()
  private drawn = -1
  private readonly fast = new Fast(this, () => this.draw())
  private readonly size = new ResizeObserver(() => {
    this.width = this.clientWidth - 20
  })

  constructor() {
    super()
    this.label = ''
    this.bars = 1
    this.beats = this.steps = 4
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
  /** A native range can still send input until the old pointer is released. */
  discard() {
    if (this.held) this.discarded = true
    this.held = this.moved = false
    this.pull = this.draft = undefined
    this.asked = true
    this.whole = -1
    this.fast.mark()
  }
  private draw() {
    const share = clamp(this.at / this.length)
    // Dragging a loop mark can render the slider without moving the cap.
    if (share !== this.drawn) {
      this.drawn = share
      this.carrier.value!.style.transform = `translateX(${(share * 100).toFixed(3)}%)`
      this.played.value!.style.transform = `scaleX(${share.toFixed(5)})`
    }
    // The native slider only follows from beat to beat, as its thumb needs
    // layout. With the focus on it a screen reader would read out every beat.
    const whole = Math.floor(this.at + 1e-6)
    if (this.held || whole === this.whole) return
    if (!this.asked && this.shadowRoot?.activeElement?.localName === 'input') return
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
    const input = this.range.value!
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
    this.discarded = false
    this.sync()
    this.held = true
  }
  private readonly input = (event: Event) => {
    if (this.discarded) return this.sync()
    this.held = this.moved = true
    this.at = (event.currentTarget as HTMLInputElement).valueAsNumber
    this.fast.mark()
    emit(this, 'scrub', this.at)
  }
  private readonly release = (event: Event) => {
    this.discarded = false
    // A paused clock may never tick again after focus leaves the range.
    if (event.type === 'blur' && !this.held && this.whole !== Math.floor(this.at + 1e-6)) this.fast.mark()
    if (!this.held) return
    const { moved } = this
    this.held = this.moved = false
    if (moved) this.go(this.at)
  }

  /** A hand moves a mark of the loop and not the cap. */
  get marking() {
    return !!this.pull
  }
  /** The finest step that a hand can hit: a sixteenth, a beat, or some bars. */
  private get grain() {
    const sizes = [1 / this.steps, 1, ...strides.map(n => n * this.beats)]
    return sizes.find(size => (size / this.length) * this.width >= hold) ?? sizes.at(-1)!
  }
  /** Move a part of the loop by some beats. No mark passes the other one or
   * leaves the song, and the line keeps its length. */
  private reach(edge: Edge, { start, length }: BeatRange, by: number, grain: number): BeatRange {
    const end = start + length
    const least = 1 / this.steps
    const snap = (beat: number) => Math.round(beat / grain) * grain
    if (edge === 'both') return { start: clamp(snap(start + by), 0, this.length - length), length }
    const from = edge === 'start' ? clamp(snap(start + by), 0, end - least) : start
    const to = edge === 'end' ? clamp(snap(end + by), start + least, this.length) : end
    return { start: from, length: to - from }
  }
  private readonly take = (event: PointerEvent, held: Edge) => {
    const { loop: from } = this
    if (event.button || this.pull || !from) return
    event.preventDefault()
    // Two marks can lie under one finger. Its side of the middle decides.
    const middle =
      this.getBoundingClientRect().left + 10 + ((from.start + from.length / 2) / this.length) * this.width
    const edge = held === 'both' ? held : event.clientX < middle ? 'start' : 'end'
    this.pull = { edge, id: event.pointerId, x: event.clientX, from }
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    // The arrow keys go on with what the hand took.
    this.renderRoot.querySelector<HTMLElement>(edge === 'both' ? '.line' : '.' + edge)!.focus()
  }
  private readonly drag = (event: PointerEvent) => {
    const { pull, width, length } = this
    if (pull?.id !== event.pointerId || !width) return
    const way = event.clientX - pull.x
    if (!this.draft && Math.abs(way) <= slack) return
    const next = this.reach(pull.edge, pull.from, (way / width) * length, this.grain)
    const now = this.draft ?? pull.from
    if (next.start === now.start && next.length === now.length) return
    this.draft = next
    emit(this, 'scrub', pull.edge === 'end' ? next.start + next.length : next.start)
  }
  private readonly drop = (event?: PointerEvent) => {
    if (!this.pull || (event && this.pull.id !== event.pointerId)) return
    if (this.loop && event?.type === 'pointerup') this.drag(event)
    const { draft } = this
    this.pull = this.draft = undefined
    if (!draft) return
    if (this.loop && event?.type === 'pointerup') return emit(this, 'loop-change', draft)
    // A plain event clears the preview without seeking or writing the old loop.
    this.dispatchEvent(new Event('scrub', { bubbles: true, composed: true }))
  }
  private readonly nudge = (event: KeyboardEvent, edge: Edge) => {
    const { loop, beats, steps, length } = this
    if (!loop || event.altKey) return
    const one = 1 / steps
    const { key } = event
    // The keys of Live. With Ctrl or Cmd the end moves by a sixteenth, or the
    // loop gets half or twice as long. Up and down move the line by its length.
    const resize = event.ctrlKey || event.metaKey
    const by = resize
      ? { ArrowRight: one, ArrowLeft: -one, ArrowUp: loop.length, ArrowDown: -loop.length / 2 }[key]
      : edge === 'both'
        ? { ArrowUp: loop.length, ArrowDown: -loop.length }[key]
        : undefined
    if (by !== undefined) {
      event.preventDefault()
      event.stopPropagation()
      return emit(this, 'loop-change', this.reach(resize ? 'end' : edge, loop, by, one))
    }
    if (resize) return
    const step = event.shiftKey ? 1 : one
    const moves: Record<string, number> = {
      ArrowRight: step,
      ArrowUp: step,
      ArrowLeft: -step,
      ArrowDown: -step,
      PageUp: beats,
      PageDown: -beats,
      Home: -length,
      End: length,
    }
    const way = moves[key]
    if (way === undefined) return
    event.preventDefault()
    event.stopPropagation()
    emit(this, 'loop-change', this.reach(edge, loop, way, one))
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    // Turning Loop off removes the captured mark before it can see pointerup.
    if (!this.loop) this.drop()
    // A moving loop mark changes neither the native range nor its beat label.
    if (changed.has('bars') || changed.has('beats')) this.whole = -1
  }

  private marks() {
    const loop = this.draft ?? this.loop
    if (!loop) return nothing
    const { length, steps } = this
    const end = loop.start + loop.length
    const share = (beat: number) => (beat / length) * 100 + '%'
    const said = (at: number) => {
      const [bar, beat] = this.place(at)
      return `Bar ${bar + 1}, beat ${beat + 1}, sixteenth ${Math.round((at % 1) * steps) + 1}`
    }
    const mark = (
      edge: 'start' | 'end',
      at: number,
    ) => html`<div class=${'mark ' + edge} style=${'left:' + share(at)} role="slider" tabindex="0"
        aria-label=${'Loop ' + edge} aria-valuemin="0" aria-valuemax=${length} aria-valuenow=${at}
        aria-valuetext=${said(at)}
        @keydown=${inputDispatcher.focused((event: KeyboardEvent) => this.nudge(event, edge))}
        @pointerdown=${(event: PointerEvent) => this.take(event, edge)}></div>`
    // Two marks are enough while everything repeats.
    const line = html`<div class="line" style=${`left:${share(loop.start)};width:${share(loop.length)}`} role="slider" tabindex="0"
      aria-label="Loop" aria-valuemin="0" aria-valuemax=${length - loop.length} aria-valuenow=${loop.start}
      aria-valuetext=${said(loop.start)} @keydown=${inputDispatcher.focused((event: KeyboardEvent) => this.nudge(event, 'both'))}
      @pointerdown=${(event: PointerEvent) => this.take(event, 'both')}></div>`
    return html`<div class="loop" @pointermove=${this.drag} @pointerup=${this.drop} @pointercancel=${this.drop}
      @lostpointercapture=${this.drop} @dblclick=${() => emit(this, 'loop-change', { start: 0, length })}>
      ${loop.length < length ? line : nothing}${mark('start', loop.start)}${mark('end', end)}
    </div>`
  }

  /** Beats, and longer ticks with numbers for bars. What would run together is
   * left out: first the beats, then every second number, and so on. */
  private ticks() {
    const { bars, beats, length } = this
    const bar = this.width / bars
    // One bar has no other bars to count, so its beats carry the numbers.
    const single = bars === 1
    const every = single ? 1 : (strides.find(n => bar * n >= 40) ?? Math.ceil(bars))
    const labelBeat = single ? (strides.find(n => (bar * n) / beats >= 40) ?? Math.ceil(beats)) : 0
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
                  ? tick(
                      start + j + 1,
                      single ? ' bar' : '',
                      labelBeat && (j + 1) % labelBeat === 0 ? `1.${j + 2}` : '',
                    )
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
      <div class="view" aria-hidden="true">
        ${this.dial ? dialScale : nothing}
        ${guard([this.width, this.bars, this.beats], () => (this.width > 0 ? this.ticks() : nothing))}
        <div class="slot"><i class="played" ${ref(this.played)}></i></div>
      </div>
      <input ${ref(this.range)} type="range" min="0" max=${this.length} step="0.01" aria-label=${this.label}
        @keydown=${inputDispatcher.focused(this.key)} @pointerdown=${this.grab} @input=${this.input} @change=${this.release}
        @pointerup=${this.release} @pointercancel=${this.release} @blur=${this.release}>
      <div class="carrier" ${ref(this.carrier)} aria-hidden="true"><i class="cap"></i></div>
      ${this.marks()}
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
      /* The carrier reaches far past the end. Only the cap, a mark and their shadows may show there,
         in the 8 px that a phone has beside it. */
      .fader {
        position: relative;
        height: 52px;
        overflow: clip;
        overflow-clip-margin: 8px;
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
        top: 38px;
        translate: -50%;
        font: 600 var(--slider-text, 11.5px) / 14px var(--slider-font, inherit);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        color: var(--slider-ink, #d2ece7);
      }
      /* Higher than the cap, so that a finger finds it. */
      input {
        position: absolute;
        inset: var(--slider-hit-top, -6px) 0 auto;
        width: 100%;
        height: 44px;
        margin: 0;
        appearance: none;
        opacity: 0;
        cursor: ew-resize;
        touch-action: none;
      }
      /* The unseen handle can still stand where the song was before. A click
         there would only take hold of it, and the song would not move. */
      input::-webkit-slider-thumb {
        pointer-events: none;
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
      /* The marks hang between the cap and the numbers. Their corners stand on
         the first and after the last beat that repeats. */
      .loop {
        --mark: var(--slider-loop, #7df3cf);
        position: absolute;
        inset: 0 calc(var(--thumb) / 2) auto;
        height: 0;
      }
      .mark,
      .line {
        position: absolute;
        touch-action: none;
      }
      .mark {
        top: 30px;
        width: 24px;
        height: 22px;
        translate: -50%;
        cursor: ew-resize;
        outline: none;
      }
      .mark::before {
        content: '';
        position: absolute;
        left: 50%;
        bottom: 12px;
        width: 9px;
        height: 7px;
        background: var(--mark);
        clip-path: polygon(0 0, 100% 0, 0 100%);
      }
      .mark.end::before {
        translate: -100%;
        clip-path: polygon(0 0, 100% 0, 100% 100%);
      }
      .mark:focus-visible {
        --mark: var(--slider-loop-focus, #ffd676);
      }
      .mark:is(:hover, :focus-visible)::before {
        scale: 1.4;
        transform-origin: 0 0;
      }
      .mark.end:is(:hover, :focus-visible)::before {
        transform-origin: 100% 0;
      }
      .line {
        top: 29px;
        height: 10px;
        cursor: grab;
        outline: none;
      }
      .line:focus-visible {
        --mark: var(--slider-loop-focus, #ffd676);
      }
      .line::before {
        content: '';
        position: absolute;
        inset: 4px 0 auto;
        height: 2px;
        background: var(--mark);
      }
      /* A finger needs 32 px. The upper half of the cap stays free. */
      @media (pointer: coarse) {
        .mark {
          top: 19px;
          width: 36px;
          height: 33px;
        }
        .line {
          top: 26px;
          height: 14px;
        }
        .line::before {
          top: 7px;
        }
      }
      /* The needle travels with the existing cap. Its shoe and the loop
         flags stay on opposite sides of the bar marks. */
      :host([dial]) {
        container-type: inline-size;
        --slider-bar: #ffe7a6;
        --slider-tick: #d6ae6b;
        --slider-live: #ffae42;
        --slider-loop: #9bffe5;
        --slider-loop-focus: white;
        --slider-font: ui-monospace, monospace;
        --slider-ink: #ffe7ac;
        --slider-text: 11px;
      }
      :host([dial]) .fader {
        height: 44px;
        border-radius: 4px;
        background:
          linear-gradient(175deg, #fff2, transparent 38%),
          linear-gradient(#292820, #3d311f 41%, #201d16 42%, #1a1915);
        box-shadow:
          inset 0 3px 6px #100800,
          0 0 0 1px #190d02,
          0 -1px 0 2px #947855,
          0 1px 0 2px #e2c58a;
      }
      @container style(--wux-deck: steel) {
        :host([dial]) .fader {
          border-radius: 2px;
          background: linear-gradient(#1c262f, #121a22 48%, #0b1117 49%, #171f27);
          box-shadow: inset 0 2px 4px #080e16, 0 0 0 1px #080f14, 0 1px 0 1px #7e8b98;
        }
        :host([dial]) b:first-of-type {
          margin-left: 4px;
        }
        :host([dial]) :is(.scale, b) {
          text-shadow: none;
        }
      }
      .scale {
        inset: 0;
        background:
          repeating-linear-gradient(90deg, #ffde97 0 1px, transparent 1px 5%) left 13px / 100% 8px no-repeat,
          repeating-linear-gradient(90deg, #f4c576af 0 1px, transparent 1px 1%) left 17px / 100% 4px no-repeat;
        font: bold 11px/14px var(--slider-font);
        color: #ffc66a;
        text-shadow: 0 0 5px #ffac4d80;
      }
      .scale span {
        translate: -50%;
      }
      .scale span:last-child {
        translate: -78%;
      }
      @container (245px <= width < 430px) {
        .scale span:nth-child(even) {
          display: none;
        }
      }
      @container (width < 245px) {
        .scale {
          background-size: 200% 8px, 200% 4px;
        }
        .scale span:not(:first-child, :nth-child(6), :last-child) {
          display: none;
        }
      }
      :host([dial]) .slot {
        top: 21px;
        height: 2px;
        --slot-face: #927445;
        box-shadow: 0 1px 1px #000;
      }
      :host([dial]) .tick {
        top: 23px;
        height: 3px;
      }
      :host([dial]) .mid { height: 4px; }
      :host([dial]) .bar { height: 6px; }
      :host([dial]) b {
        top: 30px;
        text-shadow: 0 0 5px #ffc95566;
      }
      :host([dial]) .cap {
        top: 13px;
        left: -1px;
        width: 2px;
        height: 17px;
        background: #ff5838;
        border-radius: 0;
        box-shadow: 0 0 1px #480400, 0 0 5px #ff5312;
      }
      :host([dial]) .cap::before {
        content: '';
        position: absolute;
        left: -8px;
        width: 18px;
        height: 6px;
        background: linear-gradient(#ffb497, #ff5727 45%, #aa2106);
        clip-path: polygon(0 0, 100% 0, 76% 75%, 50% 100%, 24% 75%);
      }
      :host([dial]) input:focus-visible ~ .carrier .cap {
        outline: 2px solid #fff5a1;
      }
      :host([dial]) .mark {
        top: 22px;
      }
      :host([dial]) .line {
        top: 23px;
      }
      @media (pointer: coarse) {
        :host([dial]) .mark { top: 20px; height: 24px; }
        :host([dial]) .line { top: 21px; }
      }
      @media (forced-colors: active) {
        :host([dial]) .cap,
        :host([dial]) input:focus-visible ~ .carrier .cap {
          background: Highlight;
          border: 0;
          outline-color: Highlight;
        }
        :host([dial]) .loop { --slider-loop: ButtonText; }
        :host([dial]) .slot { background: ButtonText; }
        .slot {
          outline: 1px solid ButtonText;
        }
        .tick,
        .tick.mid,
        .tick.bar {
          forced-color-adjust: none;
          background: ButtonText;
        }
        .played,
        .cap {
          forced-color-adjust: none;
          background: Highlight;
        }
        .loop {
          forced-color-adjust: none;
          --mark: ButtonText;
        }
        :is(.mark, .line):focus-visible {
          --mark: Highlight;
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
