import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { sceneIndex, type TourPlayer } from '@waterfallsim/studio/scene/tours'
import { atTime, hundredths, limit, liveOffset, trimHold, type Interval, type TourTiming } from '@waterfallsim/studio/scene/tour-timing'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import sequence from './styles/tour-sequence.css'
import '@waterfallsim/studio/ui/thumbnail'

const pad = (n: number) => String(n).padStart(2, '0')
export function timecode(seconds: number, fractions = true) {
  const ticks = Math.round(seconds * 100)
  return `${pad(Math.floor(ticks / 6000))}:${pad(Math.floor(ticks / 100) % 60)}${fractions ? '.' + pad(ticks % 100) : ''}`
}
const seconds = (duration: number) => `${hundredths(duration)} s`
const percent = (n: number) => `${n * 100}%`
function scale(width: number, total: number) {
  const desired = Math.max(.1, total * 74 / width)
  const mag = 10 ** Math.floor(Math.log10(desired))
  return ([1, 2, 5].find(n => n * mag >= desired) ?? 10) * mag
}

type Grab = {
  action: 'move' | 'trim' | 'seek'
  pointer: number
  item: Interval
  x: number
  scale: number
  scroll: number
  target: HTMLElement
  moved: boolean
}

export type SelectCue = { index: number, offset: number }
export type MoveCue = { from: number, to: number }

/** Exits belong to the scene on their left. A pointer drag previews
 * the draft while the transport stays intact until release. */
export class TourSequence extends LitElement {
  static override properties = {
    previewAt: { attribute: false },
    recorded: { attribute: false }, timing: { attribute: false }, active: { type: Number }, offset: { type: Number },
    player: { attribute: false }, playing: { type: Boolean }, preview: { type: Boolean },
    inspecting: { type: Boolean },
    width: { state: true }, zoom: { state: true }, insertion: { state: true },
  }
  static override styles = [...foundation, sequence]
  declare recorded?: ReadonlySet<string>
  declare timing: TourTiming
  declare active: number
  declare offset: number
  declare previewAt?: (marker?: SelectCue) => void
  declare player?: TourPlayer
  declare playing?: boolean
  declare preview?: boolean
  declare inspecting?: boolean
  declare private width: number
  declare private zoom: number
  declare private insertion: number | undefined
  private grab?: Grab
  private frame!: HTMLElement
  private channel!: HTMLElement
  private follow!: HTMLElement
  private cursor!: HTMLElement
  private ruler!: HTMLInputElement
  private readout!: HTMLElement
  private stage!: HTMLElement
  private marker: SelectCue = { index: 0, offset: 0 }
  private readonly size = new ResizeObserver(entries => {
    const width = entries[0]?.contentRect.width
    if (width) this.width = width
  })

  constructor() {
    super()
    this.width = 880
    this.zoom = 1
    this.offset = 0
    this.active = 0
    new VisibleMeter(this, 80, () => !!this.playing && !!this.player, () => this.syncLive())
  }
  override connectedCallback() {
    super.connectedCallback()
    if (!this.hasUpdated) return
    this.size.observe(this.frame)
    // Out of the page it lost its scroll. Bring the marker back into view.
    this.requestUpdate('zoom')
  }
  override disconnectedCallback() {
    this.cancel()
    this.size.disconnect()
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    const element = requiredElements(this.renderRoot)
    this.frame = element('nav')
    this.channel = element('.channel')
    this.follow = element('.live')
    this.cursor = element('.cursor')
    this.ruler = element<HTMLInputElement>('input')
    this.readout = element('output b')
    this.stage = element('.stage')
    this.size.observe(this.frame)
  }
  private get item() {
    const item = this.timing.intervals[this.active]
    if (!item) throw Error('Select a scene on the timeline.')
    return item
  }
  private get time() { return this.ruler?.valueAsNumber ?? 0 }
  private get length() { return this.timing.total || 1 }
  private get pixels() {
    return this.grab?.action === 'trim' ? this.grab.scale * this.length : this.width * this.zoom
  }
  // Keep time changes on these few nodes. Neither the filmstrip nor the
  // shot inspector needs rebuilding for each pointer or transport tick.
  private display(item: Interval, offset: number, live = false) {
    this.marker = { index: item.index, offset }
    const time = item.start + offset
    const text = timecode(time)
    const exit = item.duration > 0 && offset >= item.cue.hold
    const name = exit ? item.cue.video?.name ?? item.cue.mode : item.cue.scene
    const previous = this.time
    if (previous !== time) this.ruler.valueAsNumber = time
    const description = `${text} · ${item.cue.scene}${exit ? ' · ' + name : ''}`
    if (this.ruler.getAttribute('aria-valuetext') !== description) this.ruler.setAttribute('aria-valuetext', description)
    if (this.readout.textContent !== text) this.readout.textContent = text
    if (this.stage.textContent !== name) this.stage.textContent = name
    this.cursor.hidden = live
    if (!live) this.cursor.style.left = percent(time / this.length)
    // Page with a running marker, but never fight a manual scroll to
    // another scene. The user can still work ahead of playback.
    if (live && this.zoom > 1 && !this.grab) {
      const left = this.frame.scrollLeft
      const scale = this.pixels / this.length
      const prior = previous * scale - left
      const now = time * scale - left
      if (prior >= 0 && prior <= this.width && (now < 0 || now > this.width))
        this.frame.scrollLeft = time * scale - this.width / 5
    }
  }
  private syncLive() {
    if (this.grab?.action === 'seek') return
    const p = this.player
    const item = p && this.timing.intervals[p.position]
    if (p && item) {
      const offset = liveOffset(p, item)
      this.follow.style.left = percent((item.start + offset) / this.length)
      if (!this.inspecting) return this.display(item, offset, true)
    }
    this.display(this.item, this.offset)
  }
  protected override updated(changes: PropertyValues) {
    this.syncLive()
    if (this.grab) return
    if (changes.has('zoom') || changes.has('active') || changes.has('width') || changes.has('offset')) {
      const x = this.time * this.pixels / this.length
      if (x < this.frame.scrollLeft || x >= this.frame.scrollLeft + this.width - 1)
        this.frame.scrollLeft = x - this.width / 3
    }
  }

  private setZoom(value: number) {
    const fraction = this.time / this.length
    const anchor = limit(fraction * this.pixels - this.frame.scrollLeft, 0, this.width)
    this.zoom = limit(value, 1, 32)
    void this.updateComplete.then(() => { this.frame.scrollLeft = fraction * this.pixels - anchor })
  }
  private focusClip(index: number) {
    this.frame.querySelectorAll<HTMLButtonElement>('.clip')[index]?.focus({ preventScroll: true })
  }
  private select(index: number, offset = 0) {
    emit<SelectCue>(this, 'edit-cue', { index, offset })
  }
  private seek(value: number) {
    // Touch range controls can fire input even after pointer capture.
    // Do not push a preview into the inspector or lose the cancel point.
    if (this.grab?.action === 'seek') return
    const t = limit(value, 0, this.timing.total)
    const item = atTime(this.timing, t)
    this.select(item.index, t - item.start)
  }
  private key(e: KeyboardEvent) {
    if (e.key === 'Escape' && this.grab) this.cancel()
    else if (this.grab || e.altKey || e.ctrlKey || e.metaKey) return
    else if ((e.target as HTMLElement).matches('input')) {
      const by = e.shiftKey ? 1 : .1
      if (e.key === 'Home') this.seek(0)
      else if (e.key === 'End') this.seek(this.timing.total)
      else if (e.key === 'Enter') {
        if (!e.repeat) emit<SelectCue>(this, 'play-cue', this.marker)
      }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') this.seek(hundredths(this.time - by))
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') this.seek(hundredths(this.time + by))
      else return
    } else {
      const last = this.timing.intervals.length - 1
      const index = e.key === 'ArrowRight' ? this.active + 1 : e.key === 'ArrowLeft' ? this.active - 1
        : e.key === 'Home' ? 0 : e.key === 'End' ? last : undefined
      if (index === undefined) return
      const to = limit(index, 0, last)
      this.select(to)
      this.focusClip(to)
    }
    e.preventDefault()
    e.stopPropagation()
  }
  private start(e: PointerEvent, item: Interval, action: Grab['action']) {
    if (!e.isPrimary || e.button !== 0 || this.grab) return
    const target = this.frame
    e.preventDefault()
    const handle = e.currentTarget as HTMLElement
    if (action === 'seek') this.ruler.focus({ preventScroll: true })
    else handle.closest('button')?.focus({ preventScroll: true })
    target.setPointerCapture(e.pointerId)
    this.grab = { action, item, pointer: e.pointerId, x: e.clientX, scale: this.pixels / this.length,
      scroll: this.frame.scrollLeft, target, moved: false }
    window.addEventListener('blur', this.cancel)
    if (action === 'seek') this.scrub(e.clientX)
  }
  private scrub(x: number) {
    const box = this.channel.getBoundingClientRect()
    const value = hundredths((x - box.left) * this.length / box.width)
    const time = limit(value, 0, this.timing.total)
    const item = atTime(this.timing, time)
    this.display(item, time - item.start)
  }
  private drag(e: PointerEvent) {
    const g = this.grab
    if (!g || g.pointer !== e.pointerId) return
    if (!g.moved && Math.abs(e.clientX - g.x) < 3) return
    if (!g.moved) {
      g.moved = true
      if (g.action === 'trim') emit(this, 'begin-trim', g.item.index)
    }
    const r = this.frame.getBoundingClientRect()
    if (e.clientX > r.right) this.frame.scrollLeft += e.clientX - r.right
    else if (e.clientX < r.left) this.frame.scrollLeft -= r.left - e.clientX
    if (g.action === 'seek') {
      this.scrub(e.clientX)
      this.previewAt?.(this.marker)
    } else if (g.action === 'trim') {
      const delta = e.clientX - g.x + this.frame.scrollLeft - g.scroll
      emit(this, 'trim-cue', trimHold(g.item.cue, g.item.cue.hold + delta / g.scale))
    } else {
      const t = (e.clientX - this.channel.getBoundingClientRect().left) / g.scale
      const { intervals } = this.timing
      this.insertion = intervals.find(item => t < (item.start + item.end) / 2)?.index ?? intervals.length
    }
  }
  private end(e?: PointerEvent, cancel = false) {
    const g = this.grab
    if (!g || (e && e.pointerId !== g.pointer)) return
    delete this.grab
    window.removeEventListener('blur', this.cancel)
    if (g.target.hasPointerCapture(g.pointer)) g.target.releasePointerCapture(g.pointer)
    if (g.action === 'seek') {
      if (g.moved) this.previewAt?.()
      if (!cancel && e) {
        this.scrub(e.clientX)
        emit(this, 'play-cue', { ...this.marker, dragged: g.moved })
      } else {
        this.frame.scrollLeft = g.scroll
        this.syncLive()
      }
      return
    }
    if (!g.moved) {
      if (!cancel) this.select(g.item.index)
      return
    }
    if (g.action === 'trim') emit(this, 'end-trim', cancel)
    else if (!cancel && this.insertion !== undefined) {
      const from = g.item.index
      const to = this.insertion - Number(this.insertion > from)
      if (to !== from) {
        emit<MoveCue>(this, 'move-cue', { from, to })
        this.focusClip(to)
      }
    }
    this.insertion = undefined
    this.requestUpdate()
  }
  private cancel = () => this.end(undefined, true)
  private cancelPointer(e: PointerEvent) {
    this.end(e, true)
  }
  /** While a trim shortens the tour, keep the scroll range. The browser would
   * otherwise pull the strip along under the pointer. */
  private get room() {
    const left = this.grab?.action === 'trim' ? this.frame.scrollLeft : 0
    // Borders and scroll ranges are cut to whole pixels, so leave one to spare.
    return left ? Math.max(0, Math.ceil(left + this.width - this.pixels) + 1) : 0
  }
  private tickMarks() {
    const spacing = scale(this.pixels, this.length)
    return Array.from({length: Math.ceil(this.length / spacing)}, (_, i) => {
      const t = i * spacing
      const remaining = this.pixels * (1 - t / this.length)
      return html`<span style=${`left:${percent(t / this.length)};width:${percent(spacing / this.length)}`}>
        ${remaining < 45 ? nothing : spacing < 1 ? hundredths(t) + ' s' : timecode(t, false)}</span>`
    })
  }
  private tile(item: Interval) {
    const { cue, index, start, duration, next, end } = item
    const { fades } = item
    const edge = fades ? [
      fades.start ? 'From black ' + seconds(fades.start) : '',
      fades.end ? 'To black ' + seconds(fades.end) : '',
    ].filter(Boolean).join(' · ') : ''
    const style = cue.video?.name ?? cue.mode
    const active = this.active === index
    const join = active && duration > 0 && this.offset >= cue.hold
    const w = cue.hold * this.pixels / this.length
    const name = `${index + 1} · ${cue.scene}`
    const x = percent(start / this.length)
    const span = `left:${x};width:${percent((end - start) / this.length)}`
    const continuous = w < 32 && duration * this.pixels / this.length > 42
    const thumbnail = !this.preview ? html`<scene-thumb .index=${sceneIndex(cue.scene)}></scene-thumb>` : nothing
    const label = html`<span class="label"><b>${pad(index + 1)}${cue.wait ? html`<span> Ⅱ</span>` : nothing}</b>
      <span class="caption"><strong>${cue.scene}</strong>
        <small>${seconds(cue.hold)}${cue.settings ? ' · Custom' : ''}</small></span></span>`
    const shot = cue.shot
    const grip = (action: 'move' | 'trim') => html`<span class=${action === 'move' ? 'grip' : 'trim'} aria-hidden="true"
      data-tip=${action === 'move' ? 'Drag to reorder this scene and its exit' : 'Drag to change the hold'}
      @pointerdown=${(e: PointerEvent) => this.start(e, item, action)}></span>`
    return html`
      <button type="button" class="clip" tabindex=${active ? 0 : -1}
        style=${`left:${x};width:${percent(cue.hold / this.length)}`}
        ?data-zero=${!cue.hold} aria-current=${active ? 'step' : 'false'}
        ?data-join=${join} aria-label=${`Edit scene ${name}`}
        aria-description=${edge || nothing}
        data-tip=${`${name} · ${seconds(cue.hold)}${cue.wait ? ' + wait' : ''}${edge && ' · ' + edge}. Drag the dots to move, the right edge to trim.`}
        @click=${() => this.select(index)}>
        ${w >= 23 ? thumbnail : nothing}
        ${fades ? html`<span class="edges" aria-hidden="true"
          style=${`background:linear-gradient(to right,black,transparent ${percent(fades.start / cue.hold)},transparent ${percent(1 - fades.end / cue.hold)},black)`}></span>` : nothing}
        ${label}${grip('move')}${grip('trim')}
        <span class="camera">${this.recorded?.has(cue.scene) ? html`<span class="recorded">${appTitles.pathfinder}</span>` : shot ? html`<span style=${`left:${shot.start}%;right:${100-shot.finish}%`}>
          ${shot.target}</span>` : nothing}</span>
      </button>
      ${next === undefined || !duration
        ? html`<span class="tail" style=${span}>${next === undefined ? fades?.end ? 'Fade to black · ' + seconds(fades.end) : 'End' : style}</span>` : html`
        <button type="button" class="join" ?data-continuous=${continuous} tabindex=${active ? 0 : -1} aria-pressed=${join}
          aria-label=${`Edit ${style} after scene ${index+1}`}
          data-tip=${`${style} · ${seconds(duration)} to ${this.timing.intervals[next]?.cue.scene}`}
          style=${span}
          @click=${() => this.select(index, cue.hold + duration / 2)}>
          <span class="exit" style=${`width:${percent(duration / (cue.hold + duration))}`}>
            ${continuous ? html`${thumbnail}${label}${grip('move')}${grip('trim')}` : nothing}
            ${cue.mode === 'Cut' ? nothing : html`<i style=${`left:${percent(cue.out / duration)}`}></i>`}
          </span>
          <strong>${style} <small>${seconds(duration)}</small></strong>
          <svg class="mini" viewBox="0 0 24 14" aria-hidden="true" preserveAspectRatio="none">
            <path d="M1 2H5L19 12H23M1 12H5L19 2H23"/>
          </svg>
        </button>`}
    `
  }
  protected override render() {
    const { intervals, total, waits } = this.timing
    const item = this.item
    const insertion = this.insertion === undefined ? undefined : intervals[this.insertion]?.start ?? total
    return html`<header>
        <output aria-live="off"><b></b> <small>/ ${timecode(total)}${waits ? ' + wait' : ''}</small></output>
        ${this.player ? html`<span class="transport" data-tip="The red marker follows playback. The gold marker selects a time to edit.">${this.playing ? 'Playing' : 'Held'}</span>` : nothing}
        <span class="stage"></span>
        <div class="zoom">
          <button aria-label="Zoom out" ?disabled=${this.zoom === 1} @click=${() => this.setZoom(this.zoom / 2)}>${icon('minus',15)}</button>
          <button aria-label="Fit tour" @click=${() => this.setZoom(1)}>${this.zoom === 1 ? 'Fit' : this.zoom + '×'}</button>
          <button aria-label="Zoom in" ?disabled=${this.zoom === 32} @click=${() => this.setZoom(this.zoom * 2)}>${icon('plus',15)}</button>
        </div>
      </header>
      <div class="arranger">
      <div class="tracks" aria-hidden="true">
        <span>${icon('clock', 15)}Time</span>
        <span>${icon('slideshow', 16)}Scene</span>
        <span>${icon('camera', 15)}Camera</span>
        <span>${icon('layers', 15)}Exit</span>
      </div>
      <nav aria-label="Tour scenes" @keydown=${inputDispatcher.focused(this.key)} @pointermove=${this.drag}
        @pointerup=${this.end} @pointercancel=${this.cancelPointer} @lostpointercapture=${this.cancelPointer}>
        <div class="channel" style=${`width:${this.pixels}px;border-right-width:${this.room}px;--tick:${scale(this.pixels, this.length) * this.pixels / this.length}px`}>
          <div class="ruler" aria-hidden="true">${this.tickMarks()}</div>
          <input aria-label="Tour playhead" aria-keyshortcuts="Enter" type="range" min="0" max=${total} step="any"
            aria-description="Click to play. Drag to scrub. Escape cancels the drag. Arrows move by a tenth of a second. Enter plays."
            data-tip="Click to play here. Drag to see the shot. Release keeps pause or playback. Esc cancels."
            @pointerdown=${(e: PointerEvent) => this.start(e, item, 'seek')}
            @touchstart=${(e: TouchEvent) => e.preventDefault()}
            @input=${(e: Event) => this.seek(hundredths((e.currentTarget as HTMLInputElement).valueAsNumber))}>
          <div class="track">
            ${intervals.map(item => this.tile(item))}
          </div>
          <i class="live" ?hidden=${!this.player}></i>
          <i class="cursor"></i>
          ${insertion === undefined ? nothing : html`<i class="drop" style=${`left:${percent(insertion / this.length)}`}></i>`}
        </div>
      </nav>
      </div>`
  }
}
customElements.define('tour-sequence', TourSequence)
