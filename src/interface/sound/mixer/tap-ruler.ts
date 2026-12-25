import { html, LitElement, nothing, svg, type PropertyValues } from 'lit'
import {
  gridSeconds, multitap, tapFields, tapKey, tapNumbers, tapTiming,
  type TapField, type TapFrame, type TapKey, type TapNumber,
} from '../../../simulation/effects/echo/multitap-design'
import type { FallsAudio } from '../../../simulation/sound/sound'
import { emit } from '../../controls/events'
import { VisibleMeter } from '../../controls/visible-meter'
import focus from '../../controls/focus.css'
import styles from './tap-ruler.css'

type Stroke = Partial<Record<TapKey, number>>
type Drag = {
  id: number
  lane: TapField
  x: number
  y: number
  column: number
  row: number
  count: number
  left: number
  bounds: DOMRect
  previous: number
  before: Stroke
  after: Stroke
}

const ms = (seconds: number) => `${Math.round(1000 * seconds)} ms`
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
function valueText(key: TapKey, value: number) {
  const [, , , step, unit] = multitap.controls[key]
  return value.toFixed(step < 1 ? 1 : 0) + (unit === 'Hz' ? ' Hz' : unit)
}

/** The numbered stems always represent the authored lane. A separate
 * marker follows modulation, and the narrow coral rail reads actual audio. */
export class TapRuler extends LitElement {
  static override properties = {
    settings: { attribute: false }, live: { attribute: false }, read: { attribute: false },
    selected: { type: Number }, lane: {},
  }
  static override styles = [focus, styles]
  declare settings: TapFrame
  declare live: TapFrame
  declare read?: FallsAudio['tapMeter']
  declare selected: TapNumber
  declare lane: TapField
  private drag: Drag | undefined
  private bars: HTMLElement[] = []
  private warning: HTMLElement | null = null

  constructor() {
    super()
    new VisibleMeter(this, 42, () => !!this.read, () => this.meter())
  }

  protected override updated(changes: PropertyValues<this>) {
    if (!this.bars.length) {
      this.bars = Array.from(this.renderRoot.querySelectorAll<HTMLElement>('.peak'))
      this.warning = this.renderRoot.querySelector('.warning')
    }
    if (!this.read && changes.has('read')) this.meter()
  }
  private meter() {
    const reading = this.read?.()
    const peaks = reading?.peaks
    for (let i = 0; i < this.bars.length; i++) {
      const level = 20 * Math.log10(peaks?.[i] ?? 0)
      const bar = this.bars[i]
      if (bar) bar.style.transform = `scaleY(${clamp(1 + level / 60, 0, 1)})`
    }
    const message = reading?.state === 'unavailable' ? 'AudioWorklet unavailable'
      : reading?.state === 'loading' ? 'Loading taps…'
      : (peaks?.[16] ?? 0) > 1 ? 'Over 0 dB · Lower tap levels' : ''
    if (this.warning && this.warning.textContent !== message) this.warning.textContent = message
  }

  private focusTap(n: TapNumber) {
    if (n !== this.selected) emit(this, 'tap-select', n)
    this.renderRoot.querySelector<HTMLButtonElement>(`[data-tap="${n}"]`)?.focus({ preventScroll: true })
  }
  private keyboard(e: KeyboardEvent, n: TapNumber) {
    if (e.key === 'Escape' && this.drag) this.finish(true)
    else if (this.drag) return
    else if (e.key === 'ArrowLeft') this.focusTap(tapNumbers[n - 2] ?? 1)
    else if (e.key === 'ArrowRight') this.focusTap(tapNumbers.at(n) ?? 16)
    else if (e.key === 'Home' || e.key === 'End') this.focusTap(e.key === 'Home' ? 1 : 16)
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const key = tapKey(n, this.lane)
      const [, min, max, step] = multitap.controls[key]
      const previous = this.settings[key]
      const change = step < 1 && !e.shiftKey ? 1 : step
      const next = clamp(previous + (e.key === 'ArrowUp' ? change : -change), min, max)
      if (next !== previous) emit(this, 'tune', { [key]: Number(next.toFixed(4)) })
    } else return
    e.preventDefault()
    e.stopPropagation()
  }

  private start(e: PointerEvent, n: TapNumber) {
    if (!e.isPrimary || e.button !== 0 || this.drag) return
    const cell = e.currentTarget as HTMLElement
    const bounds = cell.querySelector('.track')?.getBoundingClientRect()
    const board = cell.parentElement?.getBoundingClientRect()
    if (!bounds?.width || !board) return
    const count = Math.round(board.width / bounds.width)
    this.focusTap(n)
    cell.setPointerCapture(e.pointerId)
    this.drag = {
      id: e.pointerId, x: e.clientX, y: e.clientY, lane: this.lane,
      column: n - 1, row: Math.floor((n - 1) / count) * count, count, bounds, left: board.left,
      previous: e.clientY, before: {}, after: {},
    }
    window.addEventListener('blur', this.cancel)
  }
  private draw(e: PointerEvent) {
    const d = this.drag
    if (!d || d.id !== e.pointerId) return
    if (!Object.keys(d.before).length && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return
    const { width, bottom, height } = d.bounds
    const column = d.row + clamp(Math.floor((e.clientX - d.left) / width), 0, d.count - 1)
    const changes: Stroke = {}
    // Interpolate skipped cells even if a fast stroke arrives in a single
    // event. Keep vertical edits on the same row on compact two-row grids.
    const distance = Math.abs(column - d.column)
    for (let i = 0; i <= distance; i++) {
      const n = tapNumbers[d.column + Math.sign(column - d.column) * i]
      if (!n) continue
      const key = tapKey(n, d.lane)
      const [, min, max, step] = multitap.controls[key]
      const y = distance ? d.previous + (e.clientY - d.previous) * i / distance : e.clientY
      const value = clamp((bottom - y) / height, 0, 1)
      const next = Number((min + step * Math.round(value * (max - min) / step)).toFixed(3))
      if ((d.after[key] ?? this.settings[key]) === next) continue
      d.before[key] ??= this.settings[key]
      changes[key] = d.after[key] = next
    }
    d.column = column
    d.previous = e.clientY
    const current = tapNumbers[column]
    if (current && this.selected !== current) emit(this, 'tap-select', current)
    if (Object.keys(changes).length) emit(this, 'tune', changes)
  }
  private readonly cancel = () => this.finish(true)
  private finish(cancel: boolean, e?: PointerEvent) {
    const d = this.drag
    if (!d || (e && d.id !== e.pointerId)) return
    this.drag = undefined
    window.removeEventListener('blur', this.cancel)
    for (const key of Object.keys(d.before) as TapKey[]) {
      if (d.before[key] === d.after[key]) delete d.before[key]
    }
    if (Object.keys(d.before).length) emit(this, cancel ? 'tune' : 'echo-stroke', d.before)
    if (!cancel) this.focusTap(tapNumbers[d.column] ?? this.selected)
  }

  override disconnectedCallback() {
    this.drag = undefined
    window.removeEventListener('blur', this.cancel)
    super.disconnectedCallback()
  }

  private stem(n: TapNumber) {
    const key = tapKey(n, this.lane)
    const [, min, max] = multitap.controls[key]
    const base = this.settings[key], live = this.live[key]
    const normalize = (x: number) => 100 * (x - min) / (max - min)
    const selected = this.selected === n
    const zero = min < 0 ? normalize(0) : 0
    const mark = normalize(base)
    const details = `${this.lane} ${valueText(key, base)}. Select for exact values or drag to draw. ← → select, ↑ ↓ edit. Escape cancels a stroke.`
    return html`<button type="button" class="stem" data-tap=${n} tabindex=${selected ? 0 : -1}
      aria-label=${`Tap ${n}`} aria-pressed=${selected} aria-description=${details}
      @keydown=${(e: KeyboardEvent) => this.keyboard(e, n)}
      @click=${(e: MouseEvent) => { if (!e.detail) this.focusTap(n) }}
      @pointerdown=${(e: PointerEvent) => this.start(e, n)}
      @pointermove=${this.draw} @pointerup=${(e: PointerEvent) => this.finish(false, e)}
      @lostpointercapture=${(e: PointerEvent) => this.finish(true, e)}
      @pointercancel=${(e: PointerEvent) => this.finish(true, e)}>
      <span class="track">
        <i class="fill" style=${`bottom:${Math.min(zero, mark)}%;height:${Math.abs(mark - zero)}%`}></i>
        <i class="mark" style=${`bottom:${mark}%`}></i>
        ${base === live ? nothing : html`<i class="live" style=${`bottom:${normalize(live)}%`}></i>`}
        <i class="peak"></i>
      </span>
      <span class="number">${String(n).padStart(2, '0')}</span>
    </button>`
  }

  /** A mono strike predicted from the same timing as the processor.
   * Show all first arrivals and just the selected line's repeats. */
  private pattern() {
    const s = this.live
    const grid = gridSeconds(s)
    const stems = tapNumbers.map(n => {
      const { first, period, feedback } = tapTiming(s, n)
      const chosen = n === this.selected
      let level = s[tapKey(n, 'Level')] / 100
      let pan = s[tapKey(n, 'Pan')] / 100
      const path = []
      let previous: { x: number; l: number; r: number } | undefined
      for (let t = first; t < grid * 16.5 && level > 0.001; t += period) {
        const x = (t / grid - 0.5) * 32
        const l = 15 - 12 * Math.sqrt(level * (1 - Math.max(0, pan)))
        const r = 19 + 12 * Math.sqrt(level * (1 + Math.min(0, pan)))
        if (previous) {
          const p = previous, bend = p.x + (x - p.x) * 0.33
          path.push(svg`<path class="tail" d=${`M${p.x} ${p.l} Q${bend} ${l} ${x} ${l}
            V${r} Q${bend} ${r} ${p.x} ${p.r}Z`} />`)
        }
        path.push(svg`<path class=${chosen ? t === first ? 'strike' : 'repeat' : 'arrival'}
          d=${`M${x} 15V${l} M${x} 19V${r}`} />`)
        if (!chosen) break
        previous = { x, l, r }
        level *= feedback
        if (s.audioReturnEchoPingPong >= 0.5) pan = -pan
      }
      return path
    })
    return html`<div class="stereo" data-tip="Predicted stereo echoes from one center strike, before tone and tape. Amber marks the selected tap and its repeats.">
      <span>L<br>R</span>
      <svg role="img" aria-label="Stereo echo preview" viewBox="0 0 512 34" preserveAspectRatio="none">
        <path class="tick" d="M0 17H512 M112 0V34 M240 0V34 M368 0V34 M496 0V34"/>
        ${stems.filter((_, i) => i !== this.selected - 1)}
        ${stems[this.selected - 1]}
      </svg>
    </div>`
  }

  protected override render() {
    const s = this.live, n = this.selected
    const key = tapKey(n, this.lane)
    const { first, period, feedback, limited } = tapTiming(s, n)
    const silent = !s[tapKey(n, 'Level')]
    const response = silent ? 'Level 0' : !feedback ? 'One echo'
      : `+${ms(period)} · ${(feedback * 100).toFixed(1)}%${limited ? ' cap' : ''}`
    return html`
      <div class="heading">
        <label>Draw <select aria-label="Draw lane" aria-description="Choose which setting the stems edit. Click a tap to select, drag across taps to draw."
          @change=${(e: Event) => emit(this, 'lane-select', (e.currentTarget as HTMLSelectElement).value)}>
          ${tapFields.map(field => html`<option .selected=${field === this.lane}>${field}</option>`)}
        </select></label>
        <strong>${ms(gridSeconds(s))} <span>× 16</span></strong>
        <span>${Math.round(s.audioTempo)} BPM</span>
      </div>
      <div role="group" aria-label="Draw echo taps" class="cells">${tapNumbers.map(n => this.stem(n))}</div>
      ${this.pattern()}
      <div class="readout">
        <strong>Tap ${String(n).padStart(2, '0')}</strong>
        <span><small>First </small>${ms(first)}</span>
        <output aria-label="Repeat interval and gain"><small>${!silent && feedback ? 'Repeat ' : ''}</small>${response}</output>
      </div>
      <div class="footer">
        <span>Drag to draw</span>
        <span class="warning" role="status"></span>
        <span class="meter-label">Peaks</span>
        <span class="value">${this.lane} ${valueText(key, s[key])}</span>
      </div>
    `
  }
}
customElements.define('tap-ruler', TapRuler)
