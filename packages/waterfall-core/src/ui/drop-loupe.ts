import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { html, svg, type PropertyValues } from 'lit'
import { beadShape, dropSample, shapeAt } from '@waterfallsim/studio/scene/drop-profile'
import { dropletKeys } from '@waterfallsim/studio/scene/drop-programs'
import { liquidState } from '@waterfallsim/studio/scene/liquid-mix'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { DropOptics, DropSurface } from '@waterfallsim/studio/ui/drop-optics'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import styles from './styles/drop-loupe.css'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

const stations = {
  dropBend: { axis: 'x', y: -1, side: 0, direction: 1, tip: 'Drag sideways to bend both tips' },
  dropTaper: { axis: 'y', y: 0, side: -1, direction: -1, tip: 'Taper the tail ↑ or nose ↓' },
  dropWaist: { axis: 'x', y: 0, side: 1, direction: -1, tip: 'Drag left to pinch the waist' },
  dropAspect: { axis: 'y', y: 1, side: 0, direction: 1, tip: 'Drag down to lengthen the drop' },
} as const
type Handle = keyof typeof stations
const labels = { dropBend: 'Bend', dropTaper: 'Taper', dropWaist: 'Waist', dropAspect: 'Length' } as const
const handles = Object.keys(stations) as Handle[]

type Grab = {
  id: number
  owner: HTMLElement
  tap: number
  x: number
  y: number
  axis: GestureAxis
  value: number
  moved: boolean
  key?: Handle
}
type Leader = {
  thread: SVGLineElement
  point: SVGCircleElement
  x: number
  y: number
}
const seeds = [.22, .81, .11, .5, .94, .67, .34]
export const opticalFields = [...dropletKeys, 'liquid', 'liquidB', 'liquidC', 'liquidD', 'mixDoseC', 'mixDoseD', 'liquidMix', 'mixBias',
  'mixSurface', 'ior', 'absorption', 'tension', 'metalTension'] as const
const names = ['Fine', '17%', '33%', 'Median', '67%', '83%', 'Coarse']
const quantile = (index: number) => index / (seeds.length - 1)
const mm = (value: number) => `${value.toFixed(value < 1 ? 3 : 2)} mm`

// Sample the two extrema through the simulation model. No camera pumping
// as the profile changes phase. A zero rate keeps the seed's fixed phase.
function bounds(s: Settings) {
  return seeds.map((seed, i) => {
    const at = (phase: number) => dropSample(s, quantile(i), s.dropHertz ? (phase - seed) / s.dropHertz : 0, 5, seed)
    return { x: at(.75).x, y: at(.25).y }
  })
}

/** One magnified reference bead and a contact strip on a common scale.
 * Pick a different member without writing a setting or reseeding playback. */
class DropLoupe extends ScenePart {
  static override properties = {
    live: { attribute: false },
    settings: { attribute: false },
    readTime: { attribute: false },
    running: { type: Boolean },
    selected: { state: true },
    hint: { state: true },
    activeDial: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare live?: Settings
  declare readTime?: () => number
  declare running?: boolean
  declare private selected: number
  declare private hint: Handle | undefined
  declare activeDial: typeof dropletKeys[number] | undefined
  private grab?: Grab
  private stopKeys?: () => void
  private model!: Settings
  private envelope!: ReturnType<typeof bounds>
  private snapshot = ''
  private hero!: DropSurface
  private strip!: DropSurface
  private glass!: HTMLElement
  private series!: HTMLElement
  private length!: HTMLElement
  private scale!: HTMLElement
  private readonly leaders = new Map<Handle, Leader>()
  private readonly optics = new DropOptics()
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private dirty = true
  private readonly meter = new VisibleMeter(this, 32, () => {
    if (this.dirty) this.draw()
    const live = this.live ?? this.settings
    return !!(this.running && this.readTime && live.dropPulse && live.dropHertz && !this.reduced.matches)
  }, () => this.draw())

  constructor() {
    super()
    observeSize(this, () => this.refresh())
    this.selected = 3
  }

  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.changedMotion)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.reduced.removeEventListener('change', this.changedMotion)
    this.release()
  }
  private readonly changedMotion = () => {
    this.dirty = true
    this.requestUpdate()
  }
  protected override firstUpdated() {
    const element = requiredElements(this.renderRoot)
    this.glass = element('.glass-bed')
    this.series = element('.series')
    this.length = element('.length')
    this.scale = element('.scale')
    this.hero = new DropSurface(element<HTMLCanvasElement>('.glass-bed canvas'))
    this.strip = new DropSurface(element<HTMLCanvasElement>('.series canvas'))
    // Locate the four leaders once. Their endpoints follow the glass, while
    // the paddles stay under the pointer through the oscillation cycle.
    for (const key of handles) {
      const group = element<SVGGElement>(`[data-joint="${key}"]`)
      this.leaders.set(key, {
        thread: element<SVGLineElement>('line', group),
        point: element<SVGCircleElement>('circle', group),
        x: 0,
        y: 0,
      })
    }
  }
  protected override willUpdate(changes: PropertyValues) {
    if (changes.has('settings') || changes.has('live')) {
      const live = this.live ?? this.settings
      const snapshot = opticalFields.map(key => live[key]).join('/')
      if (snapshot !== this.snapshot) {
        this.snapshot = snapshot
        this.model = liquidState(live)
        this.envelope = bounds(this.model)
        this.dirty = true
      }
    }
    if (changes.has('running') || changes.has('readTime') || changes.has('selected'))
      this.dirty = true
  }
  protected override updated(changes: PropertyValues) {
    if (changes.has('hint'))
      this.dispatchEvent(new CustomEvent('profile-focus', { detail: this.hint ?? null }))
  }
  private refresh() {
    this.dirty = true
    if (this.meter.shown) this.draw()
  }
  private draw() {
    if (!this.glass) return
    const s = this.model, width = this.glass.clientWidth, height = this.glass.clientHeight
    const sw = this.series.clientWidth, sh = this.series.clientHeight
    if (!width || !height || !sw || !sh) return
    this.dirty = false
    const time = this.running && this.reduced.matches ? 0 : this.readTime?.() ?? 0
    const samples = seeds.map((seed, i) => dropSample(s, quantile(i), time, 5, seed))
    const chosen = samples[this.selected], extent = this.envelope[this.selected]
    if (!chosen || !extent) return
    const fit = (w: number, h: number, size: { x: number; y: number }) =>
      Math.min(w / size.x, h / size.y)
    // Reserve room for the fixed controls at both extremes of the pulse.
    const side = Math.min(78, Math.max(52, width * .208))
    const limit = fit(Math.max(14, width / 2 - side - 15), Math.max(16, height / 2 - 61), extent)
    // Retain visible growth under the automatic magnifier.
    const zoom = limit * (.68 + .32 / (1 + (limit / 13) ** 2))
    const x = chosen.x * zoom, y = chosen.y * zoom
    const cx = width / 2, cy = height / 2
    this.optics.prepare(this.live ?? this.settings)
    this.hero.begin(width, height)
    this.optics.paint(this.hero, s, cx, cy, x, y)
    this.hero.show()
    this.length.textContent = mm(2 * chosen.y)
    const unit = 10 ** Math.floor(Math.log10(76 / zoom))
    const major = (5 * unit * zoom <= 76 ? 5 : 2 * unit * zoom <= 76 ? 2 : 1) * unit
    this.scale.textContent = `${Number(major.toPrecision(2))} mm`
    this.glass.style.setProperty('--interval', `${major * zoom}px`)
    this.scale.style.width = `${major * zoom}px`
    this.glass.style.setProperty('--span', `${x}px`)
    this.glass.style.setProperty('--reach', `${y}px`)
    for (const [key, leader] of this.leaders) {
      const { side, y: position } = stations[key]
      const station = key === 'dropTaper' ? -.6 * s.dropTaper / 100 : position
      const { offset, radius } = shapeAt(s, station)
      leader.x = cx + (offset + side * radius) * x
      leader.y = cy + y * station
      leader.thread.setAttribute('x2', String(leader.x))
      leader.thread.setAttribute('y2', String(leader.y))
      leader.point.setAttribute('cx', String(leader.x))
      leader.point.setAttribute('cy', String(leader.y))
    }
    const spacing = sw / seeds.length
    const common = Math.min(...this.envelope.map(size => fit(spacing / 2 - 3, sh / 2 - 4, size)))
    this.strip.begin(sw, sh)
    for (const [i, sample] of samples.entries())
      this.optics.paint(this.strip, s, spacing * (i + .5), sh / 2, sample.x * common, sample.y * common)
    this.strip.show()
  }

  private edit(key: Handle, value: number) {
    if (value === this.settings[key]) return
    this.hands.move(key, value)
    this.dispatchEvent(new CustomEvent('profile-edit', { detail: { [key]: value } }))
  }
  private rounded(key: Handle, raw: number) {
    const [, min, max, step] = beadShape.controls[key]
    return Number(Math.max(min, Math.min(max, Math.round(raw / step) * step)).toFixed(2))
  }
  private nearestTip(event: PointerEvent) {
    const box = this.glass.getBoundingClientRect()
    const x = event.clientX - box.left, y = event.clientY - box.top
    // Keep the body gesture available on thin filaments and pinched waists.
    const center = Math.hypot(x - box.width / 2, y - box.height / 2)
    if (center < 4) return
    let distance = center < 19 ? 5 : event.pointerType === 'touch' ? 20 : 13
    let nearest: Handle | undefined
    for (const [key, tip] of this.leaders) {
      const d = Math.hypot(x - tip.x, y - tip.y)
      if (d < distance) {
        nearest = key
        distance = d
      }
    }
    return nearest
  }
  private stepAt(event: MouseEvent, key: Handle, marker: HTMLElement) {
    const box = marker.getBoundingClientRect()
    if (!box.width || !box.height) return
    const { axis, direction } = stations[key]
    const position = axis === 'x'
      ? (event.clientX - box.left) / box.width
      : (event.clientY - box.top) / box.height
    return (position < .25 ? -1 : position > .75 ? 1 : 0) * direction * (event.shiftKey ? 10 : 1)
  }
  private down(event: PointerEvent) {
    if (!event.isPrimary || event.button || event.ctrlKey || this.grab || !this.glass.clientWidth || !this.glass.clientHeight) return
    const target = event.target as HTMLElement
    const marker = target.closest<HTMLElement>('.handle')
    const key = (marker?.dataset.key as Handle | undefined) ?? this.nearestTip(event)
    if (!key && !target.classList.contains('grab')) return
    const tap = key && marker ? this.stepAt(event, key, marker) : 0
    if (tap === undefined) return
    event.preventDefault()
    const owner = marker ?? this.glass
    marker?.focus({ preventScroll: true })
    owner.setPointerCapture(event.pointerId)
    const value = key ? this.settings[key] : 0
    this.grab = { id: event.pointerId, owner, tap, x: event.clientX, y: event.clientY, axis: new GestureAxis(value), value, moved: false }
    const grab = this.grab
    this.gestures.watch(event, () => { if (this.grab === grab) this.release() })
    if (key) this.grab.key = key
    this.hint = key
    this.glass.dataset.dragging = key ?? 'body'
    this.stopKeys = inputDispatcher.register('drag', this.escape)
  }
  private move(event: PointerEvent) {
    const grab = this.grab
    if (!grab && event.pointerType === 'mouse' && (event.target as HTMLElement).classList.contains('grab')) {
      this.hint = this.nearestTip(event)
      return
    }
    if (grab?.id !== event.pointerId) return
    const dx = event.clientX - grab.x, dy = event.clientY - grab.y
    if (grab.tap && Math.hypot(dx, dy) < 4) return
    grab.tap = 0
    if (!grab.key) {
      // Wait for a clear direction before locking a diagonal touch to one axis.
      const x = Math.abs(dx), y = Math.abs(dy)
      if (Math.max(x, y) < 4 || (Math.abs(x - y) < 2 && x + y < 16)) return
      grab.key = x > y ? 'dropBend' : 'dropAspect'
      grab.value = this.settings[grab.key]
      grab.axis = new GestureAxis(grab.value)
      this.hint = grab.key
      this.glass.dataset.dragging = grab.key
    }
    const { axis, direction } = stations[grab.key]
    const [, min, max] = beadShape.controls[grab.key]
    grab.x = event.clientX
    grab.y = event.clientY
    const distance = axis === 'x' ? dx : dy
    if (!distance) return
    const delta = direction * distance * (max - min) / (event.shiftKey ? 960 : 160)
    const now = this.settings[grab.key]
    if (!grab.axis.tracks(now)) {
      grab.axis = new GestureAxis(now)
      grab.value = now
    }
    grab.value = Math.max(min, Math.min(max, grab.value + delta))
    const value = this.rounded(grab.key, grab.value)
    if (value === now || !this.hands.begin(event, grab.key, now)) return
    grab.moved = true
    this.edit(grab.key, grab.axis.move(value, now))
  }
  private readonly escape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !this.grab) return
    event.stopPropagation()
    event.preventDefault()
    this.release(event)
  }
  private readonly release = (event?: Event) => {
    const grab = this.grab
    if (!grab || (event instanceof PointerEvent && event.pointerId !== grab.id)) return
    delete this.grab
    if (grab.key) {
      const key = grab.key, now = this.settings[key]
      if (event?.type === 'pointerup' && grab.tap && grab.axis.tracks(now))
        this.edit(key, this.rounded(key, now + grab.tap * beadShape.controls[key][3]))
      if (grab.moved) {
        if (event && event.type !== 'pointerup') this.edit(key, grab.axis.cancel(now))
        this.hands.end(key)
      }
    }
    if (grab.owner.hasPointerCapture(grab.id)) grab.owner.releasePointerCapture(grab.id)
    delete this.glass.dataset.dragging
    this.stopKeys?.()
    this.hint = event instanceof PointerEvent && event.type === 'pointerup' && event.pointerType === 'mouse'
      ? this.shadowRoot?.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('.handle')?.dataset.key as Handle | undefined
      : undefined
  }
  private nudge(event: KeyboardEvent, key: Handle) {
    const [, min, max, step] = beadShape.controls[key]
    const station = stations[key]
    const horizontal = station.axis === 'x' ? station.direction : 1
    const vertical = station.axis === 'y' ? station.direction : -1
    const direction = event.key === 'ArrowUp' ? -vertical : event.key === 'ArrowDown' ? vertical
      : event.key === 'ArrowLeft' ? -horizontal : event.key === 'ArrowRight' ? horizontal
      : event.key === 'PageUp' ? 10 : event.key === 'PageDown' ? -10 : 0
    if (!direction && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    event.stopPropagation()
    if (this.grab?.key === key) return
    const multiple = event.shiftKey && Math.abs(direction) === 1 ? 10 : 1
    const value = this.rounded(key, direction ? this.settings[key] + direction * step * multiple
      : event.key === 'Home' ? min : max)
    if (value === this.settings[key] || !this.hands.begin(event, key, this.settings[key])) return
    this.hint = key
    this.edit(key, value)
  }
  private marker(key: Handle) {
    const { axis, direction, tip } = stations[key]
    const [label, min, max, , unit] = beadShape.controls[key]
    const t = (this.settings[key] - min) / (max - min)
    return html`<button type="button" class="handle" role="slider" data-key=${key}
      ?data-active=${(this.hint ?? this.activeDial) === key}
      aria-label=${`${label} handle`} aria-description=${`${tip}. Tap an arrow to step. Shift and arrow keys take larger steps.`}
      aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${this.settings[key]}
      aria-valuetext=${this.settings[key] + unit} aria-orientation=${axis === 'x' ? 'horizontal' : 'vertical'}
      style=${`--position: ${100 * (direction > 0 ? t : 1 - t)}%`}
      data-tip=${`${label}. ${tip}. Tap either arrow to step. Shift for fine control. Double-click resets ${labels[key].toLowerCase()}.`}
      @pointerenter=${() => { if (!this.grab) this.hint = key }}
      @pointerleave=${() => { if (!this.grab) this.hint = undefined }}
      @focus=${() => { this.hint = key }} @blur=${() => { if (!this.grab) this.hint = undefined }}
      @dblclick=${(event: MouseEvent) => {
        event.stopPropagation()
        if (!this.grab && this.stepAt(event, key, event.currentTarget as HTMLElement) === 0) this.edit(key, beadShape.defaults[key])
      }}
      @keydown=${inputDispatcher.focused((event: KeyboardEvent) => this.nudge(event, key))}>
      <span aria-hidden="true">${labels[key]}<i></i></span>
    </button>`
  }
  protected override render() {
    const scene = this.live ?? this.settings
    const samples = seeds.map((seed, i) => mm(dropSample(scene, quantile(i), 0, 5, seed).radius))
    const active = this.hint ?? this.activeDial
    const live = this.running ? this.reduced.matches ? 'Still' : 'Live' : 'Paused'
    const status = !scene.dropPulse ? 'Still' : !scene.dropHertz ? 'Fixed phase' : live
    return html`
      <header>
        <b>${names[this.selected]}</b>
        ${active ? html`<span class="meter">${controls[active][0]} <b>${Number(this.settings[active].toFixed(3))}${controls[active][4]}</b></span>` : html`
          <span class="reference" data-tip="Sample radius after Scale, before stretching.">R ${samples[this.selected]}</span>
          <span data-tip="Reference profile at 5 metres per second, before source scaling and lens effects.">5 m/s ↓</span>
        `}
      </header>
      <div class="glass-bed" @pointerdown=${this.down} @pointermove=${this.move}
        @pointerup=${this.release} @pointercancel=${this.release} @lostpointercapture=${this.release}>
        <canvas role="img" aria-label="Magnified droplet at 5 metres per second"
          aria-description="Drag vertically to change length or sideways to bend. Use the four handles or the profile dials for keyboard control."></canvas>
        <svg class="leaders" width="100%" height="100%" aria-hidden="true">
          ${handles.map(key => {
            const { side, y } = stations[key]
            return svg`<g data-joint=${key} ?data-active=${active === key}>
              <line x1=${side === 1 ? '94%' : side === -1 ? '6%' : '50%'}
                y1=${y === 1 ? '94%' : y === -1 ? '6%' : '50%'} />
              <circle r="3.25"/>
            </g>`
          })}
        </svg>
        <div class="grab" aria-hidden="true" data-axis=${this.hint ? stations[this.hint].axis : ''}
          @pointerleave=${() => { if (!this.grab) this.hint = undefined }}></div>
        ${handles.map(key => this.marker(key))}
      </div>
      <div class="readout"><span>Length <b class="length"></b></span><span class="scale"></span></div>
      <div class="series" role="group" aria-label="Inspect sample by size">
        <canvas aria-hidden="true"></canvas>
        ${samples.map((radius, i) => {
          const label = `${names[i]} · radius ${radius}`
          return html`<button type="button" aria-label=${`Inspect ${label}`}
            aria-pressed=${this.selected === i} ?data-active=${active === 'dropMin' && i === 0 || active === 'dropMax' && i === seeds.length-1 || active === 'dropBias' && i > 0 && i < seeds.length-1} data-tip=${`${label}. Magnify this sample. Keep the scene unchanged.`}
            @click=${() => { this.selected = i }}></button>`
        })}
      </div>
      <footer><span>${samples[0]}</span><span class="status">${status}</span><span>${samples.at(-1)}</span></footer>
    `
  }
}
customElements.define('drop-loupe', DropLoupe)
