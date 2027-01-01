import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { html, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { controls, defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import type { DesignPreview } from '@waterfallsim/studio/ui/designer-diagram'
import { dialText } from '@waterfallsim/studio/ui/designer-dial'
import { designSurface, type DesignTransit } from '@waterfallsim/studio/scene/designer-flow'
import { DesignerNavigation } from '@waterfallsim/studio/ui/designer-navigation'
import { fit } from '@waterfallsim/studio/ui/designer-view'
import { icon } from '@waterfallsim/studio/ui/icons'
import { designerFrame, drawDesigner } from '@waterfallsim/studio/ui/designer-glass'
import { DesignerRaster } from '@waterfallsim/studio/ui/designer-raster'
import { rockIdle, type DesignerBank, type DesignerDial } from '@waterfallsim/studio/ui/designer-programs'
import { emit } from '@waterfallsim/studio/ui/events'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/designer-screen.css'

const navigate =
  'Hover or touch and hold to sample a cross-section. Plan and side views mark the section in amber. Drag to orbit. Shift-drag to pan. Scroll to zoom or pinch and move with two fingers. Arrow keys orbit, Shift with arrows pans, + and − zoom. F fits. Home or double-click resets only this view.'

type Grip = readonly [key: DesignerDial, label: string, vertical?: DesignerDial]
const grips: Record<DesignerBank, readonly Grip[]> = {
  Shape: [
    ['lip', 'Lip'],
    ['fallWaist', 'Waist', 'fallFocus'],
    ['fallFlare', 'Landing'],
  ],
  Rapids: [],
  Ribbons: [
    ['fallBands', 'Ribbons'],
    ['fallGap', 'Gap'],
    ['fallPleat', 'Pleat'],
  ],
  Path: [
    ['fallWave', 'S-curve'],
    ['fallBend', 'Bend', 'fallArch'],
    ['fallTwist', 'Twist'],
  ],
  Pulse: [
    ['attack', 'Attack'],
    ['pulse', 'Depth'],
    ['decay', 'Decay'],
  ],
  Nozzle: [
    ['laminar', 'Laminar'],
    ['sputter', 'Sputter'],
    ['sputterHz', 'Rate'],
  ],
  Spray: [
    ['jetSpray', 'Spray'],
    ['jetAim', 'Aim', 'jetLift'],
    ['jetCone', 'Fan'],
  ],
  Course: [
    ['slideDrop', 'Drop'],
    ['slideBend', 'Bend'],
    ['slideSplit', 'Stone'],
  ],
  Rock: [
    ['slideRun', 'Slope'],
    ['slideSteps', 'Steps'],
    ['slideGather', 'Gather'],
  ],
}

type Drag = {
  target: HTMLElement
  id: number
  x: number
  y: number
  axes: Map<DesignerDial, { history: GestureAxis; position: number }>
  grip: Grip
  width: number
  height: number
  reverse: boolean
}

function clamp(key: DesignerDial, value: number) {
  const [, lo, hi] = controls[key]
  return Math.min(hi, Math.max(lo, value))
}
function snap(key: DesignerDial, value: number) {
  const [, lo, , step] = controls[key]
  return Number((lo + Math.round((value - lo) / step) * step).toFixed(4))
}
function extent(key: DesignerDial) {
  const [, lo, hi] = controls[key]
  return hi - lo
}

/** Only this child repaints on transport ticks. Grip coordinates are
 * authored values, so an oscillator never pulls them under a finger. */
export class DesignerScreen extends ScenePart {
  static override properties = {
    settings: { attribute: false },
    live: { attribute: false },
    preview: { attribute: false },
    bank: {},
    running: { type: Boolean },
    readTime: { attribute: false },
    readTransit: { attribute: false },
  }
  static override styles = styles
  declare settings: Settings
  declare live: Settings
  declare preview?: DesignPreview
  declare bank: DesignerBank
  declare running?: boolean
  declare readTime?: () => number
  declare readTransit?: () => DesignTransit | undefined
  private drag?: Drag
  private width = 0
  private height = 0
  private frame = 0
  private painted: ReturnType<typeof designerFrame> | undefined
  private direct = false
  private readonly repaint = () => {
    this.painted = undefined
    this.schedule()
  }
  private readonly raster = new DesignerRaster(this.repaint)
  private readonly release = () => {
    if (this.raster.cancel()) this.painted = undefined
    this.raster.close()
  }
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly motion = () => this.requestUpdate()
  private readonly tick = () => this.schedule(true)
  private readonly meter = new VisibleMeter(
    this,
    40,
    () => !!this.running && !this.reduced.matches,
    this.tick,
    this.release,
  )
  private readonly view = new DesignerNavigation(
    () => this.schedule(),
    (camera) =>
      fit(
        designSurface(this.live, this.readTime?.() ?? 0, this.readTransit?.()),
        this.width,
        this.height,
        camera,
        this.bank === 'Spray',
      ),
  )
  private readonly sizing = new ResizeObserver((entries) => {
    const rect = entries[0]?.contentRect
    if (!rect) return
    this.width = rect.width
    this.height = rect.height
    this.schedule()
  })
  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.motion)
    this.sizing.observe(this)
  }
  override disconnectedCallback() {
    this.finish()
    this.reduced.removeEventListener('change', this.motion)
    this.view.clear()
    this.sizing.disconnect()
    this.release()
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.painted = undefined
    super.disconnectedCallback()
  }
  protected override updated(changes: PropertyValues<this>) {
    if (this.drag && !this.drag.target.isConnected) this.finish()
    if (changes.has('bank')) {
      this.finish()
      const previous = changes.get('bank')
      if (previous) for (const [key, , vertical] of grips[previous]) {
        this.hands.end(key)
        if (vertical) this.hands.end(vertical)
      }
    }
    // The meter owns playback refresh. A fresh frame of automation alone
    // should never start a second animation loop or unfreeze reduced motion.
    if (this.running && changes.size === 1 && changes.has('live')) return
    this.schedule()
  }
  private schedule(animation = false) {
    if (!animation) {
      // Input always wins, including when a meter tick already queued RAF.
      this.direct = true
      if (this.raster.cancel()) this.painted = undefined
    }
    if (!this.frame && this.isConnected)
      this.frame = requestAnimationFrame(() => {
        this.frame = 0
        const direct = this.direct
        this.direct = false
        if (this.inert) return
        if (!direct && this.raster.defer(this.tick)) return
        const canvas = this.renderRoot.querySelector('canvas')
        // The filament layer writes pixels directly. Keep this 2D canvas
        // CPU-backed so software GPU drivers avoid a transfer for each path.
        const ctx = canvas?.getContext('2d', { willReadFrequently: true })
        if (!canvas || !ctx || !this.width || !this.height || document.hidden) return
        // Keep the survey marks on an integer raster in the full-size scope.
        // The small launcher preview paints fewer pixels.
        const ratio = this.width >= 460 ? 2 : Math.min(2, Math.max(1.5, devicePixelRatio))
        const w = Math.round(this.width * ratio),
          h = Math.round(this.height * ratio)
        if (!w || !h) return
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w
          canvas.height = h
          this.painted = undefined
        } else if (!this.meter.shown && this.running) return
        // Retain in-flight water for geometry-only choices. A new source
        // or direction needs its own feed, never the scene's previous one.
        const patch = this.preview?.patch
        const args = [
          patch ? { ...this.live, ...patch } : this.live,
          this.bank,
          this.width,
          this.height,
          this.view.camera,
          this.readTime?.() ?? 0,
          patch?.fallDirection !== undefined || patch?.flow !== undefined ? undefined : this.readTransit?.(),
          this.view.probe,
        ] as const
        const frame = designerFrame(...args)
        const previous = this.painted
        if (previous && previous.length === frame.length && previous.every((value, i) => value === frame[i])) return
        ctx.setTransform(w / this.width, 0, 0, h / this.height, 0, 0)
        const animate = !direct && previous && !this.preview &&
          this.meter.shown && this.running && !this.reduced.matches && this.raster.available
        const probing = drawDesigner(ctx, ...args, animate ? this.raster : undefined)
        this.painted = frame
        if (probing !== undefined) canvas.toggleAttribute('data-probing', probing)
      })
  }

  private begin(e: PointerEvent, grip: Grip, reverse: boolean) {
    if (this.drag || e.ctrlKey || e.button !== 0 || !e.isPrimary || !this.width || !this.height) return
    e.preventDefault()
    const target = e.currentTarget as HTMLElement
    target.focus({ preventScroll: true })
    this.gestures.capture(e, this.finish)
    this.drag = {
      target,
      id: e.pointerId,
      grip,
      x: e.clientX,
      y: e.clientY,
      reverse,
      axes: new Map(),
      width: Math.max(1, this.width * 0.14),
      height: Math.max(1, this.height * 0.7),
    }
    window.addEventListener('blur', this.finish)
  }
  private move(e: PointerEvent) {
    const d = this.drag
    if (!d || e.pointerId !== d.id) return
    const [key, , yKey] = d.grip
    const dx = (e.clientX - d.x) * (d.reverse ? -1 : 1)
    const dy = (e.clientY - d.y) * (yKey === 'fallFocus' ? 1 : -1)
    d.x = e.clientX
    d.y = e.clientY
    const factor = e.shiftKey ? 0.12 : 1
    const patch: Partial<Settings> = {}
    const slide = (field: DesignerDial, distance: number) => {
      if (!distance) return
      const now = this.settings[field]
      let axis = d.axes.get(field)
      // An independent edit becomes the new starting point on this axis.
      if (!axis?.history.tracks(now)) {
        axis = { history: new GestureAxis(now), position: now }
        d.axes.set(field, axis)
      }
      axis.position = clamp(field, axis.position + distance * factor)
      const value = snap(field, axis.position)
      if (value === now || !this.hands.begin(e, field, now)) return
      patch[field] = axis.history.move(value, now)
    }
    slide(key, ((dx + (yKey ? 0 : dy)) / d.width) * extent(key))
    if (yKey) slide(yKey, (dy / d.height) * (yKey === 'fallFocus' ? 100 : extent(yKey)))
    this.edit(patch)
  }
  private readonly finish = (e?: Event) => {
    const d = this.drag
    if (!d || (e instanceof PointerEvent && d.id !== e.pointerId)) return
    const undo: Partial<Settings> = {}
    for (const [key, axis] of d.axes) {
      this.hands.end(key)
      const now = this.settings[key], restored = axis.history.cancel(now)
      if (restored !== now) undo[key] = restored
    }
    delete this.drag
    window.removeEventListener('blur', this.finish)
    if (d.target.hasPointerCapture(d.id)) d.target.releasePointerCapture(d.id)
    if (e?.type === 'pointercancel' || e?.type === 'keydown') this.edit(undo)
  }
  private edit(patch: Partial<Settings>) {
    const keys = Object.keys(patch) as DesignerDial[]
    for (const key of keys) this.hands.move(key, patch[key]!)
    if (keys.some((key) => patch[key] !== this.settings[key]))
      emit(this, 'tune', patch)
  }
  private keyboard(e: KeyboardEvent, grip: Grip) {
    if (e.key === 'Escape' && this.drag) this.finish(e)
    else {
      const [key, , yKey] = grip
      const vertical = e.key === 'ArrowUp' || e.key === 'ArrowDown'
      const target = vertical && yKey ? yKey : key
      if (!vertical && !['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
      if (!this.hands.begin(e, target, this.settings[target])) return
      const sign = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : -1
      if (e.key === 'Home' || e.key === 'End') this.edit({ [key]: controls[key][e.key === 'Home' ? 1 : 2] })
      else if (vertical || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const step = sign * (target === 'fallFocus' ? -1 : 1) * controls[target][3] * (e.shiftKey ? 10 : 1)
        this.edit({ [target]: snap(target, clamp(target, this.settings[target] + step)) })
      } else return
    }
    e.preventDefault()
    e.stopPropagation()
  }

  private handle(grip: Grip, index: number) {
    const [key, label, yKey] = grip
    const s = this.settings
    if (this.bank === 'Rock' && rockIdle(key, s)) return null
    const [name, min, max] = controls[key]
    const left = index === 1
    const width = key === 'fallWaist'
    const amount = (s[key] - min) / (max - min)
    const x = left ? (width ? 40 - amount * 14 : 26 + amount * 14) : 60 + amount * 14
    const y = left ? (width ? 15 + 0.7 * s.fallFocus : 50) : index === 0 ? 15 : 85
    const readout = dialText(key, s[key]) + (yKey ? ` · ${controls[yKey][0]} ${dialText(yKey, s[yKey])}` : '')
    const help =
      'Drag horizontally for ' +
      name.toLowerCase() +
      (yKey ? ` and vertically for ${controls[yKey][0].toLowerCase()}` : '') +
      '. Arrow keys adjust. Shift slows a drag. Double-click to reset.'
    return html`<div role="slider" aria-label=${`${name} handle`} aria-description=${help} data-tip=${help}
      tabindex="0" class=${left ? 'left' : 'right'} style=${`left:${x}%;top:${y}%`}
      aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${s[key]} aria-valuetext=${readout}
      @focus=${() => emit(this, 'design-focus', key)}
      @pointerdown=${(e: PointerEvent) => this.begin(e, grip, width)}
      @pointermove=${this.move} @pointerup=${this.finish} @blur=${this.finish}
      @pointercancel=${this.finish} @lostpointercapture=${this.finish}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.keyboard(e, grip))}
      @dblclick=${() => this.edit({ [key]: defaults[key], ...(yKey ? { [yKey]: defaults[yKey] } : {}) })}>
      <i aria-hidden="true" class=${yKey ? 'xy' : ''}></i><span>${label}<em>${dialText(key, s[key])}</em></span>
    </div>`
  }
  protected override render() {
    const view = this.view
    return html`<canvas role="group" tabindex="0" aria-label=${`${this.live.waterfallShape} waterfall projection`}
      aria-describedby="guide" aria-keyshortcuts="ArrowRight ArrowLeft ArrowUp ArrowDown Home f"
      @pointerdown=${view.down} @pointermove=${view.move} @pointerleave=${view.leave}
      @pointerup=${view.release} @lostpointercapture=${view.release} @pointercancel=${view.release}
      @contextrestored=${this.repaint}
      @blur=${view.clear} @wheel=${view.wheel} @keydown=${inputDispatcher.focused(view.keyboard)}
      @contextmenu=${(event: Event) => event.preventDefault()} @dblclick=${view.reset}></canvas>
      <div id="guide" class="guide">${navigate}</div>
      ${this.preview ? html`<output>Preview · ${this.preview.name}</output>` : null}
      <aside>
        <button type="button" aria-label="Fit waterfall" aria-description="Frame the falling sheet at this angle. Press F on the wireframe." @click=${view.fit}>${icon('expand', 15)}</button>
        <button type="button" aria-label="Reset wireframe view" aria-description=${navigate} @click=${view.reset}>${icon('reset', 15)}</button>
      </aside>
      ${repeat(
        grips[this.bank],
        ([key]) => key,
        (grip, index) => this.handle(grip, index),
      )}`
  }
}
customElements.define('designer-screen', DesignerScreen)
