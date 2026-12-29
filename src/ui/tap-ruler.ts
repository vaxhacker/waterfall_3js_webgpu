import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { css, html, nothing, svg, type PropertyValues } from 'lit'
import {
  echoRoll, tappedSpacing, tappedTempo, gridSeconds, multitap, tapFields, tapKey, tapNumbers, tapTiming,
  type TapField, type TapFrame, type TapKey, type TapNumber,
} from '@waterfallsim/studio/scene/multitap-design'
import { levelUndo } from '@waterfallsim/studio/scene/arrival'
import { EditLinks, reconcileStroke } from '@waterfallsim/studio/scene/edit-links'
import type { MixerUndo } from '@waterfallsim/studio/ui/mixer-undo'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { emit } from '@waterfallsim/studio/ui/events'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { pingLine, showPing, tapWarning } from '@waterfallsim/studio/ui/tap-meter'
import focus from './styles/focus.css'
import styles from './styles/tap-ruler.css'

type Stroke = Partial<Record<TapKey, number>>
type Drag = {
  id: number
  target: HTMLElement
  scene: object | undefined
  lane: TapField
  x: number
  y: number
  column: number
  row: number
  count: number
  left: number
  bounds: DOMRect
  lastX: number
  lastY: number
  taps: Map<TapKey, GestureAxis>
  superseded: Set<TapKey>
  after: Stroke
  links: EditLinks
  levels: MixerUndo['levels']
}

const ms = (seconds: number) => `${Math.round(1000 * seconds)} ms`
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
function valueText(key: TapKey, value: number) {
  const [, , , step, unit] = multitap.controls[key]
  return value.toFixed(step < 1 ? 1 : 0) + (unit === 'Hz' ? ' Hz' : unit)
}

/** The numbered stems always represent the authored lane. A separate
 * marker follows modulation, and the narrow coral rail reads actual audio. */
export class TapRuler extends ScenePart {
  static override properties = {
    settings: { attribute: false }, live: { attribute: false }, read: { attribute: false },
    selected: { type: Number }, lane: {}, zoom:{state:true}, expanded:{state:true}, pulse:{state:true},
  }
  static override styles = [focus, styles, css`
    .track[data-manual-hold] {
      --bar: var(--hold-color, #f5b64b);
      box-shadow: inset 0 -3px var(--bar);
    }
  `]
  declare settings: TapFrame
  declare live: TapFrame
  declare read?: FallsAudio['tapMeter']
  declare selected: TapNumber
  declare lane: TapField
  declare private zoom?: number
  declare private expanded?: boolean
  declare private pulse: string | undefined
  private readonly taps: number[] = []
  private firstStrike: number | undefined
  private drag: Drag | undefined
  private bars: HTMLElement[] = []
  private line: Element | null = null
  private warning: HTMLElement | null = null

  constructor() {
    super()
    new VisibleMeter(this, 42, () => !!this.read, () => this.meter())
  }

  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('selected') || changes.has('scene')) {
      this.firstStrike = undefined
      this.pulse = undefined
    }
    if (changes.has('scene')) {
      this.taps.length = 0
    }
    if (changes.has('lane')) {
      this.gestures.retire()
      this.hands.endAll()
    } else if (this.drag && changes.has('settings')) this.reconcile(this.drag)
  }
  private reconcile(d: Drag) {
    d.links = reconcileStroke([...d.taps.keys()], this.settings, d.after, d.links, key => {
      this.hands.end(key)
      d.taps.delete(key)
      d.superseded.add(key)
    })
  }
  protected override updated(changes: PropertyValues<this>) {
    if (!this.bars.length) {
      this.line = this.renderRoot.querySelector('.ping-line')
      this.bars = Array.from(this.renderRoot.querySelectorAll<HTMLElement>('.peak'))
      this.warning = this.renderRoot.querySelector('.warning')
    }
    if (!this.read && changes.has('read')) this.meter()
  }
  private meter() {
    const reading = this.read?.()
    const peaks = reading?.peaks
    for (let i = 0; i < this.bars.length; i++) {
      const level = amplitudeDb(peaks?.[i] ?? 0)
      const bar = this.bars[i]
      const scale = `scaleY(${Number(clamp(1 + level / 60, 0, 1).toFixed(3))})`
      if (bar && bar.style.transform !== scale) bar.style.transform = scale
    }
    const age = reading?.pingAge
    showPing(this.line, age === undefined ? -1 : (age / gridSeconds(this.live) - 0.5) * 32, 512)
    const message = tapWarning(reading)
    if (this.warning && this.warning.textContent !== message) this.warning.textContent = message
  }

  private focusTap(n: TapNumber) {
    if (n !== this.selected) emit(this, 'tap-select', n)
    this.renderRoot.querySelector<HTMLButtonElement>(`[data-tap="${n}"]`)?.focus({ preventScroll: true })
  }
  private holding(key: TapKey) { return Number.isFinite(this.hands.value(key, NaN)) }
  private keyboard(e: KeyboardEvent, n: TapNumber) {
    const key = tapKey(n, this.lane)
    if (e.key === 'Escape' && this.drag) this.finish('cancel')
    else if (this.drag) return
    else if (e.key === 'Escape' && this.holding(key)) this.hands.end(key)
    else if (e.key === 'ArrowLeft') this.focusTap(tapNumbers[n - 2] ?? 1)
    else if (e.key === 'ArrowRight') this.focusTap(tapNumbers.at(n) ?? 16)
    else if (e.key === 'Home' || e.key === 'End') this.focusTap(e.key === 'Home' ? 1 : 16)
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const [, min, max, step] = multitap.controls[key]
      const previous = this.settings[key]
      const change = step < 1 && !e.shiftKey ? 1 : step
      const next = Number(clamp(previous + (e.key === 'ArrowUp' ? change : -change), min, max).toFixed(4))
      if (next !== previous && this.hands.begin(e, key, previous)) {
        this.hands.move(key, next)
        emit(this, 'tune', { [key]: next })
      }
    } else return
    e.preventDefault()
    e.stopPropagation()
  }

  private start(e: PointerEvent, n: TapNumber) {
    if (!e.isPrimary || e.button !== 0 || e.ctrlKey || this.drag) return
    const cell = e.currentTarget as HTMLElement
    const bounds = cell.querySelector('.track')?.getBoundingClientRect()
    const board = cell.parentElement?.getBoundingClientRect()
    if (!bounds?.width || !bounds.height || !board?.width) return
    const count = Math.round(board.width / bounds.width)
    this.hands.endAll()
    this.focusTap(n)
    const drag: Drag = {
      id: e.pointerId, target: cell, scene: this.scene, x: e.clientX, y: e.clientY, lane: this.lane,
      column: n - 1, row: Math.floor((n - 1) / count) * count, count, bounds, left: board.left,
      lastX: e.clientX, lastY: e.clientY, taps: new Map(),
      superseded: new Set(), after: {}, links: new EditLinks(), levels: levelUndo(this.scene),
    }
    this.drag = drag
    // A window blur cancels this stroke. A cut or a folded rack only
    // retires it and cannot write the old taps into the next visit.
    this.gestures.capture(e, () => {
      if (this.drag === drag) this.finish('retire')
    }, this.cancel)
  }
  private draw(e: PointerEvent) {
    const d = this.drag
    if (!d || d.id !== e.pointerId || d.scene !== this.scene || d.lane !== this.lane) return
    if (!d.taps.size && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return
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
      if (d.superseded.has(key)) continue
      const [, min, max, step] = multitap.controls[key]
      // A pointer can cross several taps between events. Interpolating by
      // i/distance puts each skipped tap on the stroke before its own value snaps
      // to the dial step.
      const y = distance ? d.lastY + (e.clientY - d.lastY) * i / distance : e.clientY
      const value = clamp((bottom - y) / height, 0, 1)
      const next = Number((min + step * Math.round(value * (max - min) / step)).toFixed(3))
      const now = this.settings[key]
      let tap = d.taps.get(key)
      if (!tap) {
        if (next === now) continue
        tap = new GestureAxis(now)
        d.taps.set(key, tap)
      }
      if (tap.move(next, now) === now || !this.hands.begin(e, key, now)) continue
      this.hands.move(key, next)
      changes[key] = next
    }
    d.column = column
    d.lastX = e.clientX
    d.lastY = e.clientY
    const current = tapNumbers[column]
    if (e.type !== 'pointerup' && current && this.selected !== current) emit(this, 'tap-select', current)
    if (Object.keys(changes).length) {
      d.links.record(this.settings, changes)
      Object.assign(d.after, changes)
      emit(this, 'tune', changes)
    }
    return changes
  }
  private readonly cancel = () => this.finish('cancel')
  private finish(action: 'commit' | 'cancel' | 'retire', e?: PointerEvent) {
    const d = this.drag
    if (!d || (e && d.id !== e.pointerId)) return
    // The final point may arrive with pointerup, before Lit has echoed
    // the last tune back into settings.
    const last = action === 'commit' && e && (e.clientX !== d.lastX || e.clientY !== d.lastY) ? this.draw(e) : undefined
    this.drag = undefined
    if (d.target.hasPointerCapture(d.id)) d.target.releasePointerCapture(d.id)
    this.hands.endAll()
    if (action === 'retire' || !this.isConnected || d.scene !== this.scene || d.lane !== this.lane) return
    if (!last || !Object.keys(last).length) this.reconcile(d)
    const before: Stroke = {}, after: Stroke = {}
    for (const [key, tap] of d.taps) {
      const now = last?.[key] ?? this.settings[key]
      const restore = tap.cancel(now)
      if (restore !== now) {
        before[key] = restore
        after[key] = now
      }
    }
    const { links, levels } = d
    if (Object.keys(before).length || links.changed) {
      if (action === 'cancel') emit(this, 'tune', levels(links.include(before)))
      // A final pointerup edit may still be in flight. The desk accepts
      // its effects when the owner returns the authored settings.
      else emit(this, 'echo-stroke', { before, after, links, levels } satisfies MixerUndo)
    }
    if (action === 'commit') this.focusTap(tapNumbers[d.column] ?? this.selected)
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
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.keyboard(e, n))}
      @click=${(e: MouseEvent) => { if (!e.detail) this.focusTap(n) }}
      @pointerdown=${(e: PointerEvent) => this.start(e, n)}
      @pointermove=${this.draw} @pointerup=${(e: PointerEvent) => this.finish('commit', e)}
      @lostpointercapture=${(e: PointerEvent) => this.finish('cancel', e)}
      @pointercancel=${(e: PointerEvent) => this.finish('cancel', e)}>
      <span class="track" ?data-manual-hold=${this.holding(key)}>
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
        // At one grid interval the strike sits at x = 16, halfway across the first
        // 32-unit cell. Each stem uses √level. A centred tap at 25% reaches half
        // height on each side. With feedback .25 each repeat halves the displayed
        // height.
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
        ${pingLine}
      </svg>
    </div>`
  }

  private schedule() {
    const beats = this.zoom ?? 8
    const rows = this.expanded ? echoRoll(this.live,beats) : []
    return html`<div class="roll">
      <div class="actions"><button aria-expanded=${!!this.expanded} @click=${()=>{this.expanded=!this.expanded}}>
        ${this.expanded?'Hide repeats':'All repeats'}</button>
        <button aria-label="Tap scene tempo" title="Tap at least three quarter notes to set the whole scene tempo"
          @click=${(e:MouseEvent)=>{
            this.firstStrike=undefined
            const tempo=tappedTempo(this.taps,e.timeStamp)
            this.pulse=tempo ? tempo+' BPM' : this.taps.length<3 ? this.taps.length+' / 3' : '40–200 BPM'
            if (tempo && tempo!==this.settings.audioTempo) emit(this,'tune',{audioTempo:tempo})
          }}>Tap scene BPM</button>
        <button title="Tap twice to set this tap’s repeat interval in grid steps. Keeps the first hit and scene tempo."
          @click=${(e:MouseEvent)=>{
            this.taps.length=0
            const at=e.timeStamp
            const prior=this.firstStrike
            if (prior===undefined || at-prior>8500*gridSeconds(this.settings)) {
              this.firstStrike=at
              this.pulse='Tap again'
              return
            }
            this.firstStrike=undefined
            const steps=tappedSpacing(this.settings,at-prior)
            this.pulse=steps ? steps+' × grid' : 'Too fast'
            const key=tapKey(this.selected,'Spacing')
            if (steps && steps!==this.settings[key]) emit(this,'tune',{[key]:steps})
          }}>Tap ${this.selected} spacing</button>
        <span role="status">${this.pulse??''}</span>
        <button title="Set Return A multitap feedback to zero" ?disabled=${!this.settings.audioReturnEchoRegen}
          @click=${()=>emit(this,'tune',{audioReturnEchoRegen:0})}>Stop feedback</button></div>
      ${this.expanded ? html`<div class="actions"><span>Quarter notes</span>
        ${[2,4,8,16].map(z=>html`<button aria-pressed=${z===beats} @click=${()=>{this.zoom=z}}>${z}</button>`)}
        <span>${ms(beats*60/this.live.audioTempo)}</span></div>
        <div class="rows" style=${'--beats:'+beats}>
        ${rows.length?rows.map(({n,marks})=>html`<button class="row" aria-pressed=${this.selected===n}
          @click=${()=>emit(this,'tap-select',n)}
          aria-label=${'Select tap '+n+', '+marks.length+' arrivals in '+beats+' beats'}>
          <b>${n}</b><span>${marks.map(({at,level,pan},i)=>html`<i class=${i?'back':'first'}
            style=${'left:'+100*at/beats+'%;height:'+(4+16*Math.sqrt(level))+'px;top:'+(50+pan*26)+'%'}
            title=${at.toFixed(2)+' beats · '+ms(at*60/this.live.audioTempo)}></i>`)}
          ${marks.length?nothing:html`<small>Later →</small>`}</span></button>`):'Draw levels to add taps'}
        </div><span>Beats → · first hit in amber · L above, R below · before tone</span>` : nothing}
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
      ${this.schedule()}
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
