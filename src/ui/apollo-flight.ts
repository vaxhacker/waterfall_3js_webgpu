import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, svg, type PropertyValues } from 'lit'
import { apollo, apolloReels, apolloTapes, genesisReel } from '@waterfallsim/studio/scene/apollo-design'
import { emit } from '@waterfallsim/studio/ui/events'
import { craft } from '@waterfallsim/studio/ui/apollo-craft'
import { paintMoon } from '@waterfallsim/studio/ui/apollo-moon'
import { two } from '@waterfallsim/studio/ui/apollo-display'
import { requiredElements } from '@waterfallsim/sdk/dom'
import style from './styles/apollo-flight.css'

const phases: Record<number, string> = {
  2: 'Outbound', 3: 'Lunar approach', 4: 'Lunar orbit', 5: 'Lunar orbit', 7: 'Earth return',
}
function markers(length: number) {
  return Array.from({ length }, (_, i) => {
    const angle = Math.PI - .29 + (Math.PI + .58) * i / (length - 1)
    return { x: 150 + 130 * Math.cos(angle), y: 113 + 92 * Math.sin(angle) }
  })
}
const reels = markers(apolloReels.length)
const calls = markers(apollo.controls.audioApolloCall[2] + 1)

/** The arc indexes recordings, not spacecraft positions. Moving across it
 * never fetches a reel until release. The waveform keeps following audio. */
class ApolloFlight extends LitElement {
  static override properties = { reel: { type: Number }, call: { type: Number }, preview: { state: true } }
  static override styles = style
  declare reel: number
  declare call: number
  declare private preview: number | undefined
  private pointer: number | undefined
  private get genesis() { return this.reel === genesisReel }
  private get active() { return this.genesis ? this.call : this.reel }
  private get marks() { return this.genesis ? calls : reels }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('reel') && (changed.get('reel') === genesisReel) !== this.genesis) this.cancel()
  }
  protected override firstUpdated() {
    paintMoon(requiredElements(this.renderRoot)('canvas'))
  }
  private choose(index: number) {
    if (this.active !== index) emit(this, this.genesis ? 'choose-call' : 'choose-reel', index)
  }
  private locate(event: PointerEvent) {
    const r = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const x = 300 * (event.clientX - r.left) / r.width
    const y = 200 * (event.clientY - r.top) / r.height
    let distance = Infinity, next = 0
    for (const [i, mark] of this.marks.entries()) {
      const d = Math.hypot(x - mark.x, y - mark.y)
      if (d < distance) { distance = d; next = i }
    }
    this.preview = distance <= 47 ? next : undefined
  }
  private start(event: PointerEvent) {
    if (event.button || !event.isPrimary || this.pointer !== undefined) return
    event.preventDefault()
    const pad = event.currentTarget as HTMLElement
    pad.focus({ preventScroll: true })
    pad.setPointerCapture(event.pointerId)
    this.pointer = event.pointerId
    this.locate(event)
  }
  private move(event: PointerEvent) {
    if (this.pointer === event.pointerId) this.locate(event)
  }
  private stop(event: PointerEvent) {
    if (this.pointer !== event.pointerId) return
    if (event.type === 'pointerup') this.locate(event)
    const next = this.preview
    this.cancel()
    if (event.type === 'pointerup' && next !== undefined) this.choose(next)
  }
  private cancel() {
    this.pointer = undefined
    this.preview = undefined
  }
  private key(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === 'Escape' && this.pointer !== undefined) this.cancel()
    else {
      const last = this.marks.length - 1
      const delta: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? last :
        Object.hasOwn(delta, event.key) ? this.active + (delta[event.key] ?? 0) : undefined
      if (next === undefined) return
      this.cancel()
      this.choose(Math.min(last, Math.max(0, next)))
    }
    event.stopPropagation()
    event.preventDefault()
  }
  override disconnectedCallback() {
    this.cancel()
    super.disconnectedCallback()
  }
  protected override render() {
    const index = this.preview ?? this.active
    const tape = apolloTapes[this.genesis ? genesisReel : index]
    if (!tape) return
    const day = tape.day
    const name = this.genesis ? tape.calls[index]?.name : tape.title
    const title = this.preview === undefined ? phases[day] : name
    const kind = this.genesis ? 'call' : 'reel'
    const guide = `Choose a start ${kind} on the arc. Drag to preview, release to tune, Escape to cancel. Arrow keys step between ${kind}s.`
    return html`<div tabindex="0" role="slider" aria-label=${`Mission ${kind}`} aria-valuemin="1"
      aria-valuemax=${this.marks.length} aria-valuenow=${index + 1}
      aria-valuetext=${`${this.genesis ? 'Call' : 'Reel'} ${index + 1}, ${name}, day ${day}`}
      data-tip=${guide} aria-description=${guide}
      @pointerdown=${this.start} @pointermove=${this.move} @pointerup=${this.stop}
      @pointercancel=${this.stop} @lostpointercapture=${this.stop} @blur=${this.cancel} @keydown=${inputDispatcher.focused(this.key)}>
      <canvas width="900" height="600" aria-hidden="true"></canvas>
      <svg viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true">
        <path d="M25.4 139.3A130 92 0 1 1 274.6 139.3" fill="none" stroke="#ffce83" stroke-width=".8"/>
        <g stroke="#ceeaff" fill="none" opacity=".65" stroke-width=".7">
          <path d="M7 10h9M11 6v9m273-5h9m-4-4v9M106 115h6m-3-3v6"/>
          <circle cx="109" cy="115" r="81" stroke-dasharray="1 4"/>
          <path d="M44 158Q230 1 248 101T99 169" stroke-dasharray="4 3"/>
        </g>
        ${craft(day)}
        ${this.marks.map(({ x, y }, i) => svg`<g class=${i === index ? 'active' : ''}
          transform=${`translate(${x} ${y})`}>
          <circle r="11"/><text y=".36em" text-anchor="middle">${two(i + 1)}</text>
        </g>`)}
      </svg>
      <footer><span>Day ${two(day)}</span><b>${title}</b><em>Tune ${kind}</em></footer>
    </div>`
  }
}
customElements.define('apollo-flight', ApolloFlight)
