import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, svg } from 'lit'
import type { LoupeFeed, LoupeMode } from '@waterfallsim/studio/graphics/loupe'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/tool-face'
import styles from './styles/loupe.css'
import sliders from './styles/slider.css'
import settings from './styles/loupe-controls.css'
import segments from './styles/segments.css'
import position from './styles/tool-dials.css'

export interface LoupeSettings {
  zoom: number
  size: number
  mode: LoupeMode
  pinned: boolean
  square: boolean
  crosshair: boolean
  pixels: boolean
}
export const loupeDefaults: LoupeSettings = {
  zoom: 3, size: 248, mode: 'Live', pinned: false, square: false, crosshair: true, pixels: false,
}
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))
const magnification = (value: number) => clamp(Math.round(value * 4) / 4, 1, 24)
const label = (value: number) => `${value}×`
const pinHint = 'Keep the loupe in place as the scene plays. Drag to move it. Click again to follow the pointer.'

// This is an inspection tool. Its choices never write scene settings,
// camera state, animation, recording or a saved photograph.
class LoupeControls extends LitElement {
  static override styles = [...foundation, position, sliders, segments, settings]
  static override properties = { options: { attribute: false } }
  declare options: LoupeSettings


  private change(patch: Partial<LoupeSettings>) {
    emit(this, 'loupe-change', patch)
  }

  private slider(key: 'zoom' | 'size', title: string, hint: string) {
    const zoom = key === 'zoom'
    const value = this.options[key]
    const text = zoom ? label(value) : `${value} px`
    const min = zoom ? 1 : 128, max = zoom ? 24 : 480
    return html`<label class="adjust" data-tip=${hint}>
      <span>${title}</span>
      <input type="range" aria-label=${title} aria-description=${hint} aria-valuetext=${text}
        min=${min} max=${max} style=${`--fill:${(value - min) / (max - min) * 100}%`} step=${zoom ? .25 : 8} .value=${String(value)}
        @input=${(e: Event) => this.change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
      <output>${text}</output>
    </label>`
  }

  private toggle(key: 'crosshair' | 'pinned' | 'square' | 'pixels', title: string, hint: string) {
    return html`<button type="button" role="switch" aria-checked=${this.options[key]} aria-description=${hint}
      @click=${() => this.change({ [key]: !this.options[key] })}>
      <span>${title}</span><i aria-hidden="true"></i>
    </button>`
  }

  protected override render() {
    const modes = {
      Live: 'Follow the latest rendered frame and release the reference image.',
      Freeze: 'Hold one frame inside the loupe. Pan and zoom without pausing the scene.',
      Split: 'Keep the reference on the left and watch live changes on the right. Choose Live for a new reference.',
    }
    return html`<tool-face instrument="loupe" heading="Magnifying glass">
      <div slot="scope" class="optics" aria-hidden="true">
        <svg viewBox="0 0 312 53">
          <defs>
            <linearGradient id="glass">
              <stop stop-color="#bdf8fc"/><stop offset=".4" stop-color="#51786c"/>
              <stop offset=".82" stop-color="#21383e"/><stop offset="1" stop-color="#8fd9b5"/>
            </linearGradient>
          </defs>
          ${Array.from({ length: 51 }, (_, i) => svg`<path d=${'M' + (6 + 6*i) + ' 0v' + (i%5 ? 3 : 6)} stroke="#8fa294"/>`)}
          <path d="M5 28H308" stroke-dasharray="4 3" stroke="#8ba898"/>
          <g fill="url(#glass)" stroke="#b9e6de" stroke-width=".8">
            <path d="M94 9Q113 28 94 47H81Q91 28 81 9Z"/>
            <path d="M151 8Q174 28 151 48Q127 28 151 8Z"/>
            <path d="M204 11Q195 28 204 45H216Q208 28 216 11Z"/>
          </g>
          ${[-1,1].map(sign => svg`<path d=${'M12 ' + (28 + sign * 18/this.options.zoom) +
            ' L93 ' + (28 + sign * 13) + ' L151 ' + (28 - sign * 11) +
            ' L210 ' + (28 - sign * 8) + ' L300 ' + (28 + sign * 19)}
            stroke="#ffee85" fill="none"/>`)}
        </svg>
        <span>${+(this.options.size / this.options.zoom).toFixed(1)} px</span>
        <span>${this.options.size} px</span>
      </div>
      <div class="dials" slot="primary">
        ${this.slider('zoom', 'Zoom', 'Magnify the finished image. The wheel and plus or minus keys also adjust zoom.')}
        ${this.slider('size', 'Size', 'Choose the loupe diameter. It shrinks to fit smaller screens.')}
      </div>
      <div class="controls">
        <div class="segments" role="group" tabindex="-1" aria-label="Magnifier frame">
          ${(Object.keys(modes) as LoupeMode[]).map(mode => html`
            <button type="button" aria-pressed=${this.options.mode === mode} aria-description=${modes[mode]}
              @click=${() => this.change({ mode })}>${mode}</button>`)}
        </div>
        <div class="switches">
          ${this.toggle('pinned', 'Pin', pinHint)}
          ${this.toggle('crosshair', 'Crosshair', 'Mark the centre pixel without covering it.')}
          ${this.toggle('square', 'Square', 'Use a square window to compare straight edges. Off gives a round lens.')}
          ${this.toggle('pixels', 'Pixels', 'Show individual source pixels. Off blends neighboring samples smoothly.')}
        </div>
      </div>
    </tool-face>`
  }
}
customElements.define('loupe-controls', LoupeControls)

type Point = { x: number; y: number }
type Rect = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>
// Divide the available space at the panel edges. The aim point is independent
// of the display position, so even a corner pixel can stay centred and visible.
function slots(frame: Rect, covered: Rect[]) {
  let spaces = [frame]
  for (const box of covered) {
    if (box.left === box.right || box.top === box.bottom) continue
    const next: Rect[] = []
    for (const r of spaces) {
      if (box.left >= r.right || box.right <= r.left || box.top >= r.bottom || box.bottom <= r.top) {
        next.push(r)
        continue
      }
      if (box.left > r.left) next.push({ ...r, right: box.left })
      if (box.right < r.right) next.push({ ...r, left: box.right })
      if (box.top > r.top) next.push({ ...r, bottom: box.top })
      if (box.bottom < r.bottom) next.push({ ...r, top: box.bottom })
    }
    if (next.some(r => capacity(r) >= 60)) spaces = next
  }
  return spaces
}
const capacity = (r: Rect) => Math.min(r.right - r.left, r.bottom - r.top) - 26
type Drag = { id: number; start: Point; origin: Point; relative: boolean; moved: boolean }

/** Follow the displayed picture in normalized coordinates, independent of
 * the camera projection, output resolution, deck and UI pixel density. */
export class SceneLoupe extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    options: { attribute: false }, windows: { attribute: false }, obstacles: { attribute: false }, watchVideo: { attribute: false }, editing: { type: Boolean },
  }
  declare options: LoupeSettings
  declare watchVideo?: VideoFeed
  declare windows?: ReadonlySet<string>
  declare editing: boolean
  declare obstacles?: () => NodeListOf<Element>
  private spaces: Rect[] = []
  private size = 0
  private x = .5
  private y = .5
  private width = 1
  private height = 1
  private frameWidth = 0
  private frameHeight = 0
  private center = { x: 0, y: 0 }
  private drag?: Drag
  private readonly resize = new ResizeObserver(() => this.measure())
  private reflow = 0
  private readonly moving = new MutationObserver(() => {
    this.reflow ||= requestAnimationFrame(() => {
      this.reflow = 0
      // Only the lens moves or shrinks. What it looks at stays the same.
      this.fit()
    })
  })
  private release: (() => void) | undefined
  private connected: VideoFeed | undefined
  private pending = 0
  private readonly source: LoupeFeed = {
    view: () => {
      const { size, zoom, pixels, mode } = this.options
      // The lens itself is square in display pixels, even in portrait. Its picture always
      // has the chosen size, and a lens with less room shows the middle of it. A window on
      // the move changes that room at every step, and a new canvas size costs new textures.
      const span = size / zoom
      return {
        x: this.x, y: this.y, width: span / this.width, height: span / this.height,
        resolution: Math.max(1, Math.min(1536, Math.round(size * devicePixelRatio))),
        pixels, mode,
      }
    },
    frame: (width, height) => {
      if (width === this.frameWidth && height === this.frameHeight) return
      this.frameWidth = width
      this.frameHeight = height
      this.requestUpdate()
    },
    failed: () => emit(this, 'loupe-error', null),
  }

  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    this.moving.disconnect()
    cancelAnimationFrame(this.reflow)
    this.reflow = 0
    this.release?.()
    this.connected = this.release = undefined
    cancelAnimationFrame(this.pending)
    this.pending = 0
    super.disconnectedCallback()
  }

  focusAim() {
    this.renderRoot.querySelector<HTMLElement>('.aim')?.focus({preventScroll: true})
  }

  protected override updated(changed: Map<PropertyKey, unknown>) {
    if (!this.isConnected) return
    if (this.connected !== this.watchVideo) {
      this.release?.()
      this.connected = this.watchVideo
      const canvas = this.renderRoot.querySelector('canvas')
      if (canvas) this.release = this.watchVideo?.(canvas, this.source)
    }
    if (changed.has('editing') || changed.has('windows') || changed.has('obstacles')) {
      this.resize.disconnect()
      this.moving.disconnect()
      this.resize.observe(this)
      this.obstacles?.().forEach(el => {
        this.resize.observe(el)
        if (el.localName === 'studio-window') {
          this.moving.observe(el, { attributes: true, attributeFilter: ['style'] })
        }
      })
      this.measure()
    } else if (changed.has('options') || !this.size) this.measure()
  }

  private measure() {
    if (!this.options) return
    this.fit()
    this.look()
  }

  /** Find the room that the windows leave, and stand in it. */
  private fit() {
    this.width = Math.max(1, this.clientWidth)
    this.height = Math.max(1, this.clientHeight)
    const areas = slots(
      { left: 0, top: 0, right: this.width, bottom: this.height },
      Array.from(this.obstacles?.() ?? [], el => el.getBoundingClientRect()),
    )
    this.size = Math.max(1, Math.min(this.options.size, Math.max(...areas.map(capacity))))
    this.spaces = areas.filter(area => capacity(area) >= this.size)
    this.style.setProperty('--loupe-size', `${this.size}px`)
    this.style.setProperty('--loupe-picture', `${this.options.size}px`)
    this.settle()
  }

  /** Look at this part of the picture, from 0 to 1. */
  aimAt(x: number, y: number) {
    this.x = clamp(x, 0, 1)
    this.y = clamp(y, 0, 1)
    this.place()
  }
  private place() {
    this.settle()
    this.look()
  }
  /** Stand as close to the aim as the room allows. */
  private settle() {
    const r = this.size / 2 + 13
    const point = this.point
    let distance = Infinity
    for (const space of this.spaces) {
      const x = clamp(point.x, space.left + r, space.right - r)
      const y = clamp(point.y, space.top + r, space.bottom - r)
      const d = (x - point.x) ** 2 + (y - point.y) ** 2
      if (d >= distance) continue
      this.center = { x, y }
      distance = d
    }
    this.style.setProperty('--loupe-x', `${this.center.x}px`)
    this.style.setProperty('--loupe-y', `${this.center.y}px`)
    // Near the edge the image can move while the glass stays parked.
    // Mark the actual source point, including when pinned via keyboard.
    this.toggleAttribute('offset', distance > 4)
    this.toggleAttribute('detached', distance > 18 ** 2)
    if (distance > 18 ** 2) {
      const dx = this.center.x - point.x, dy = this.center.y - point.y
      const reach = this.options.square ? Math.max(Math.abs(dx), Math.abs(dy)) : Math.sqrt(distance)
      const gap = reach > r ? Math.sqrt(distance) * (1 - r / reach) : 0
      this.style.setProperty('--aim-x', `${point.x}px`)
      this.style.setProperty('--aim-y', `${point.y}px`)
      this.style.setProperty('--aim-gap', `${Math.max(0, gap - 8)}px`)
      this.style.setProperty('--aim-angle', `${Math.atan2(dy, dx)}rad`)
    }
  }
  /** Draw what is under the aim now, once a frame. */
  private look() {
    if (!this.pending) this.pending = requestAnimationFrame(() => {
      this.pending = 0
      this.source.refresh?.()
      if (this.options.pixels) this.requestUpdate()
    })
  }

  private get point() {
    return { x: this.x * this.width, y: this.y * this.height }
  }
  private aim(point: Point) {
    this.x = clamp(point.x / this.width, 0, 1)
    this.y = clamp(point.y / this.height, 0, 1)
    this.place()
  }
  private coordinate(e: PointerEvent) {
    const box = this.getBoundingClientRect()
    return { x: e.clientX - box.left, y: e.clientY - box.top }
  }

  private change(patch: Partial<LoupeSettings>) {
    emit(this, 'loupe-change', patch)
  }

  private down(e: PointerEvent) {
    if (this.drag || e.button !== 0) return
    const start = this.coordinate(e)
    const dx = start.x - this.center.x, dy = start.y - this.center.y
    const relative = this.options.pinned && (this.options.square
      ? Math.max(Math.abs(dx), Math.abs(dy)) : Math.hypot(dx, dy)) <= this.size / 2 + 10
    this.drag = { id: e.pointerId, start, origin: this.point, relative, moved: false }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    this.focusAim()
    if (!relative) this.aim(start)
  }
  /** Keep sampling sky under the toolbar without taking its clicks. */
  followSky(e: PointerEvent) {
    if (!this.drag && !e.buttons) this.move(e)
  }
  private move(e: PointerEvent) {
    const drag = this.drag
    if (drag && drag.id !== e.pointerId) return
    if (!drag && (e.pointerType === 'touch' || this.options.pinned || this.editing)) return
    const current = this.coordinate(e)
    if (!drag) return this.aim(current)
    const dx = current.x - drag.start.x, dy = current.y - drag.start.y
    if (!drag.moved && Math.hypot(dx, dy) < 3) return
    drag.moved = true
    this.aim(drag.relative ? { x: drag.origin.x + dx, y: drag.origin.y + dy } : current)
  }
  private end(e: PointerEvent) {
    const drag = this.drag
    if (!drag || drag.id !== e.pointerId) return
    if (e.type === 'pointerup') {
      this.move(e)
      this.change({ pinned: e.pointerType === 'touch' || drag.moved || !drag.relative })
    } else this.aim(drag.origin)
    delete this.drag
  }

  private zoom(inward: boolean) {
    const zoom = magnification(this.options.zoom * (inward ? 1.25 : .8))
    if (this.options.zoom !== zoom) this.change({ zoom })
  }
  private wheelAmount = 0
  private wheel(e: WheelEvent) {
    if (e.ctrlKey || e.metaKey || !e.deltaY) return
    e.preventDefault()
    // A trackpad can send many small deltas for a single wheel notch.
    const delta = e.deltaY * (e.deltaMode === 0 ? 1 : e.deltaMode === 1 ? 20 : 100)
    this.wheelAmount = this.wheelAmount * delta < 0 ? delta : this.wheelAmount + delta
    if (Math.abs(this.wheelAmount) >= 32) {
      this.zoom(this.wheelAmount < 0)
      this.wheelAmount = 0
    }
  }

  private key(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return
    const step = e.shiftKey ? 10 : 1
    const w = this.frameWidth || this.width
    const h = this.frameHeight || this.height
    switch (e.key) {
      case 'ArrowLeft': case 'ArrowRight': case 'ArrowUp': case 'ArrowDown': {
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
        this.x = (clamp(Math.min(w-1, Math.floor(this.x*w)) + dx, 0, w-1) + .5) / w
        this.y = (clamp(Math.min(h-1, Math.floor(this.y*h)) + dy, 0, h-1) + .5) / h
        if (!this.options.pinned) this.change({ pinned: true })
        this.place()
        break
      }
      case 'Home': this.aim({ x: this.width / 2, y: this.height / 2 }); break
      case '+': case '=': this.zoom(true); break
      case '-': case '_': this.zoom(false); break
      case 'Enter': if (!e.repeat) this.change({ pinned: !this.options.pinned }); break
      default: return
    }
    e.preventDefault()
  }

  protected override render() {
    const { crosshair, mode, pixels, pinned, square, zoom } = this.options
    const x = Math.min(this.frameWidth-1, Math.floor(this.x * this.frameWidth))
    const y = Math.min(this.frameHeight-1, Math.floor(this.y * this.frameHeight))
    return html`<div class="aim" tabindex="0" role="application" aria-label="Magnifying glass"
      aria-describedby="loupe-help"
      @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.end}
      @pointercancel=${this.end} @lostpointercapture=${this.end}
      @wheel=${this.wheel} @keydown=${inputDispatcher.focused(this.key)} @contextmenu=${(e: Event) => e.preventDefault()}>
      <span id="loupe-help" hidden>Move to aim. Click to pin or release. Arrows move one pixel, Shift moves ten. Plus and minus zoom. Home centres. Escape closes.</span>
      <div class="glass-body" ?data-square=${square} ?data-pin=${pinned} aria-hidden="true">
        <div class="lens"><canvas ?data-pixels=${pixels}></canvas></div>
        ${mode === 'Split' ? html`<div class="split"></div>` : nothing}
        ${crosshair ? html`<svg class="mark" viewBox="0 0 42 42">
          <path d="M2 21h13m12 0h13M21 2v13m0 12v13" stroke="#060e12" stroke-width="3"/>
          <path d="M2 21h13m12 0h13M21 2v13m0 12v13" stroke="#faffff"/>
        </svg>` : nothing}
        <div class="meter">
          ${pinned ? icon('pin', 12) : nothing}<b>${label(zoom)}</b>
          ${mode === 'Live' ? nothing : html`<span>${mode === 'Freeze' ? 'Held' : 'Held | Live'}</span>`}
          ${pixels && x>=0 && y>=0 ? html`<span>${x}, ${y}</span>` : nothing}
        </div>
      </div>
      <i class="sample-point" aria-hidden="true"></i>
    </div>`
  }
}
customElements.define('scene-loupe', SceneLoupe)
