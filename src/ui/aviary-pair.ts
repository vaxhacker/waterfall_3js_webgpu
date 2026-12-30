import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, svg } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { songPerches } from '@waterfallsim/studio/scene/aviary'
import { emit } from '@waterfallsim/studio/ui/events'
import { paintForest } from '@waterfallsim/studio/ui/aviary-forest'
import styles from './styles/aviary-pair.css'
import focus from './styles/focus.css'

const gesture = 'Drag left or right for Pan. Drag up to widen Spread and down to narrow it. Tap to pan. Arrow keys adjust each axis, Shift takes larger steps. Escape cancels a drag.'

// The two birds face each other at any width, including a single perch
// at either end of the stereo field. The feet meet the calibrated rail.
function songbird(left: boolean) {
  const side = left ? 'left' : 'right'
  const plumage = left ? ['#a5fffc', '#04dccc', '#0976af', '#2c1558'] : ['#fffa9b', '#ffce1d', '#f25b14', '#ac1453']
  return svg`<svg class=${side} viewBox="0 0 80 68" aria-hidden="true">
    <defs>
      <linearGradient id=${side} x1=".25" y1=".05" x2=".7" y2=".95">
        ${plumage.map((color, i) => svg`<stop offset=${i / 3} stop-color=${color} />`)}
      </linearGradient>
    </defs>
    <path stroke="#cc8c43" stroke-width="2" fill="none" d="M41 51l-4 15h7M47 52l3 14h6" />
    <g fill=${`url(#${side})`} stroke="#102236" stroke-width="1.3">
      <path d="M38 34L4 60L33 49L7 65L51 47Z"/>
      <path d="M17 49L34 24C41 6 53 4 60 8Q71 12 69 25C59 55 50 59 17 49Z"/>
    </g>
    <path fill="#091b33" d="M40 28Q45 17 57 17L67 17L78 21L65 23Q58 26 54 25Z" />
    <path fill="#f5fbb2" d="M56 26L67 23Q57 47 45 48L53 33Z" />
    <circle cx="59" cy="19" r="4.4" fill="#ffe395"/>
    <circle cx="59" cy="19" r="3.5" fill="#101322"/>
    <circle cx="60" cy="18" r="1.2" fill="white"/>
    <path fill="#122340" d="M15 52C32 29 37 26 52 31Q51 48 15 52Z" />
    <path fill=${`url(#${side})`} d="M29 36Q39 21 52 30Q52 38 33 39L47 34Z" />
    <path fill="none" stroke="#b5eee2" stroke-width="1.3" d="M23 46L37 40M21 50L40 44M46 15Q50 9 60 12"/>
  </svg>`
}
const pair = [songbird(true), songbird(false)]

type Drag = { id: number; x: number; y: number; pan: GestureAxis; spread: GestureAxis; rail: DOMRect; moved: boolean }
const clamp = (value: number, min = 0) => Math.max(min, Math.min(100, Math.round(value)))

export class AviaryPair extends ScenePart {
  static override styles = [focus, styles]
  static override properties = { base: { attribute: false }, pan: { type: Number }, spread: { type: Number } }
  declare pan: number
  declare spread: number
  declare base?: Settings
  private get writtenPan() { return this.base?.audioSongPan ?? this.pan }
  private get writtenSpread() { return this.base?.audioSongWidth ?? this.spread }
  private drag?: Drag
  private readonly size = new ResizeObserver(() => {
    const canvas = this.renderRoot.querySelector('canvas')
    if (canvas) paintForest(canvas)
  })
  override connectedCallback() {
    super.connectedCallback()
    this.size.observe(this)
  }
  override disconnectedCallback() {
    this.size.disconnect()
    this.finish()
    super.disconnectedCallback()
  }
  private setPair(pan: number, spread: number, event?: PointerEvent | KeyboardEvent) {
    if (pan === this.writtenPan && spread === this.writtenSpread) return
    if (event && event.type !== 'pointerup') {
      if (pan !== this.writtenPan && !this.hands.begin(event, 'audioSongPan', this.writtenPan)) return
      if (spread !== this.writtenSpread && !this.hands.begin(event, 'audioSongWidth', this.writtenSpread)) return
    }
    this.hands.move('audioSongPan', pan)
    this.hands.move('audioSongWidth', spread)
    emit(this, 'tune', {
      ...(pan !== this.writtenPan ? { audioSongPan: pan } : {}),
      ...(spread !== this.writtenSpread ? { audioSongWidth: spread } : {}),
    })
  }
  private start(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || this.drag) return
    const target = e.currentTarget as HTMLElement
    const rail = target.querySelector('.rail')
    if (!rail?.clientWidth) return
    e.preventDefault()
    target.focus({ preventScroll: true })
    this.gestures.capture(e, () => this.finish(), this.cancel)
    this.drag = {
      id: e.pointerId, x: e.clientX, y: e.clientY, pan: new GestureAxis(this.writtenPan), spread: new GestureAxis(this.writtenSpread),
      rail: rail.getBoundingClientRect(), moved: false,
    }
  }
  private move(e: PointerEvent) {
    const d = this.drag
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x, dy = d.y - e.clientY
    if (!d.moved && Math.hypot(dx, dy) < 3) return
    d.moved = true
    this.setPair(
      d.pan.move(clamp(d.pan.start + dx * 200 / d.rail.width, -100), this.writtenPan),
      d.spread.move(clamp(d.spread.start + dy), this.writtenSpread), e,
    )
  }
  private end(e: PointerEvent) {
    const d = this.drag
    if (!d || d.id !== e.pointerId) return
    this.move(e)
    if (!d.moved) {
      this.setPair(clamp((e.clientX - d.rail.left) * 200 / d.rail.width - 100, -100), this.writtenSpread)
    }
    this.finish()
  }
  private finish() {
    if (this.drag) {
      this.hands.end('audioSongPan')
      this.hands.end('audioSongWidth')
    }
    delete this.drag
  }
  private readonly cancel = (event?: Event) => {
    if (event instanceof PointerEvent && event.pointerId !== this.drag?.id) return
    if (this.drag) this.setPair(this.drag.pan.cancel(this.writtenPan), this.drag.spread.cancel(this.writtenSpread))
    this.finish()
  }
  private key(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const n = e.shiftKey ? 10 : 1
    switch (e.key) {
      case 'ArrowLeft': this.setPair(clamp(this.writtenPan - n, -100), this.writtenSpread, e); break
      case 'ArrowRight': this.setPair(clamp(this.writtenPan + n, -100), this.writtenSpread, e); break
      case 'ArrowUp': this.setPair(this.writtenPan, clamp(this.writtenSpread + n), e); break
      case 'ArrowDown': this.setPair(this.writtenPan, clamp(this.writtenSpread - n), e); break
      case 'Escape':
        if (!this.drag) return
        this.cancel()
        break
      default: return
    }
    e.stopPropagation()
    e.preventDefault()
  }
  protected override render() {
    const { left, right } = songPerches(this.pan, this.spread)
    const position = (x: number) => `${(x + 100) / 2}%`
    const tip = `${gesture} Pan ${this.pan}%, Spread ${this.spread}%.`
    return html`<div class="scene">
      <canvas aria-hidden="true"></canvas>
      <div class="stage" tabindex="0" role="group" aria-label="Songbird stereo field"
        aria-description=${tip} data-tip=${tip}
        @pointerdown=${this.start} @pointermove=${this.move} @pointerup=${this.end}
        @pointercancel=${this.cancel} @lostpointercapture=${this.cancel} @blur=${this.cancel} @keydown=${inputDispatcher.focused(this.key)}>
        <div class="rail" aria-hidden="true"
          style=${`--left:${position(left)};--right:${position(right)};--pan:${position(this.pan)}`}>
          ${pair}
          <span class="edge">L</span><span class="edge">R</span>
          <i class="span"></i><i class="center"></i>
        </div>
        <div class="keys" aria-hidden="true">
          <span class="hint">Drag</span><span>↔ Pan ${Math.round(this.pan)}%</span><span>↕ Spread ${Math.round(this.spread)}%</span>
        </div>
      </div>
    </div>`
  }
}
customElements.define('aviary-pair', AviaryPair)
