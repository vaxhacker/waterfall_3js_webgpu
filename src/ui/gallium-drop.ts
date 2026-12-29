import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, type PropertyValues } from 'lit'
import { galliumKeys, switchMaterial } from '@waterfallsim/studio/scene/material-studio'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { galliumMirror, type Mirror } from '@waterfallsim/studio/ui/gallium-reflection'
import { GalliumRender } from '@waterfallsim/studio/ui/gallium-render'
import { watchMeter } from '@waterfallsim/studio/ui/window-stack'
import styles from './styles/gallium-drop.css'

const fields = [...galliumKeys, 'ior', 'dropMin'] as const
const directions = 'Pull either side out to split the drop. Push it back to join. Drag up to stretch. You can also pinch or use the arrow keys. Hold Shift for fine changes.'
type Axis = 'metalNeck' | 'dropAspect'
interface Contact {
  id: number
  x: number
  y: number
}
interface Pull {
  first: Contact
  second?: Contact
  originX: number
  originY: number
  side: number
  w: number
  h: number
  start: Settings
  neck: number
  length: number
  moved: boolean
}

function clamp(key: Axis, value: number) {
  const [, min, max] = controls[key]
  return Math.max(min, Math.min(max, value))
}

function limit(key: Axis, value: number) {
  const step = controls[key][3]
  return Number(clamp(key, Math.round(value / step) * step).toFixed(2))
}

class GalliumDrop extends LitElement {
  static override styles = styles
  static override properties = {
    base: { attribute: false }, sample: { attribute: false }, preview: { type: Boolean },
  }
  declare base: Settings
  declare sample: Settings
  declare preview?: boolean
  private visible = false
  private unwatch?: () => void
  private size = new ResizeObserver(([entry]) => {
    if (!entry) return
    this.width = entry.contentRect.width
    this.height = entry.contentRect.height
    this.sync()
  })
  private width = 0
  private height = 0
  private renderDrop?: GalliumRender
  private mirror?: Mirror
  private loading = false
  private frame = 0
  private dirty = false
  private touchFrame = 0
  private pull: Pull | undefined
  private spring = 0
  private released = 0

  override connectedCallback() {
    super.connectedCallback()
    this.size.observe(this)
    this.unwatch = watchMeter(this, visible => {
      this.visible = visible
      this.sync()
    })
    document.addEventListener('visibilitychange', this.sync)
  }

  override disconnectedCallback() {
    this.unwatch?.()
    this.size.disconnect()
    document.removeEventListener('visibilitychange', this.sync)
    this.release()
    this.visible = false
    this.sync()
    super.disconnectedCallback()
  }

  protected override shouldUpdate(changed: PropertyValues<this>) {
    const previous = changed.get('sample')
    return !this.hasUpdated || changed.has('preview')
      || !!previous && fields.some(key => previous[key] !== this.sample[key])
  }

  protected override updated() { this.sync() }

  private sync = () => {
    if (!this.isConnected || !this.visible || !this.hasUpdated || document.hidden || !this.width || !this.height) {
      if (this.pull) this.release()
      if (this.frame) cancelAnimationFrame(this.frame)
      this.frame = this.spring = 0
      this.dirty = false
      return
    }
    if (!this.mirror) {
      if (this.loading) return
      this.loading = true
      void galliumMirror().then(mirror => {
        this.mirror = mirror
        this.sync()
      })
      return
    }
    this.dirty = true
    if (!this.frame) this.frame = requestAnimationFrame(this.draw)
  }

  // Coalesce simultaneous live controls and pointer edits. No idle clock or
  // camera readback. Elastic return ends after the short release gesture.
  private draw = (now: number) => {
    this.frame = 0
    if (!this.dirty && !(this.spring && !this.pull)) return
    this.dirty = false
    const canvas = this.renderRoot.querySelector('canvas')
    if (!canvas || !this.mirror) return
    const scale = Math.min(this.preview ? 1 : Math.max(1.25, devicePixelRatio),
      Math.sqrt((this.preview ? 74000 : 236000) / (this.width * this.height)))
    const w = Math.round(this.width * scale)
    const h = Math.round(this.height * scale)
    if (canvas.width !== w) canvas.width = w
    if (canvas.height !== h) canvas.height = h
    const pen = canvas.getContext('2d')
    if (!pen || !w || !h) return
    this.renderDrop ??= new GalliumRender()
    let bend = this.spring
    if (bend && !this.pull) {
      const t = Math.max(0, now - this.released) / 340
      if (t < 1) {
        bend *= Math.cos(9 * t) * (1 - t) ** 3
      } else this.spring = bend = 0
    }
    this.renderDrop.draw(pen, this.mirror, this.sample, bend)
    // Retain our order alongside the transport's animation frame. Re-queuing
    // only from a Lit update can skip alternate frames during continuous LFOs.
    this.frame = requestAnimationFrame(this.draw)
  }

  private begin(e: PointerEvent) {
    if (this.preview || e.button) return
    const target = e.currentTarget as HTMLElement
    const contact = { id: e.pointerId, x: e.clientX, y: e.clientY }
    const p = this.pull
    if (p) {
      if (e.pointerType !== 'touch' || p.second || e.pointerId === p.first.id) return
      p.second = contact
      p.originX = Math.abs(p.first.x - contact.x)
      p.originY = Math.abs(p.first.y - contact.y)
      target.setPointerCapture(e.pointerId)
      return
    }
    if (!e.isPrimary) return
    const box = target.getBoundingClientRect()
    const distance = (e.clientX - box.left) / box.width - .5
    if (this.spring) {
      this.spring = 0
      this.sync()
    }
    this.pull = {
      first: contact, originX: contact.x, originY: contact.y, start: this.base, moved: false,
      neck: this.base.metalNeck, length: this.base.dropAspect,
      w: box.width, h: box.height, side: Math.abs(distance) < .08 ? 0 : Math.sign(distance),
    }
    target.setPointerCapture(e.pointerId)
  }

  private move(e: PointerEvent) {
    const p = this.pull
    if (!p || this.preview) return
    const finger = p.first.id === e.pointerId ? p.first : p.second
    if (!finger || finger.id !== e.pointerId) return
    finger.x = e.clientX
    finger.y = e.clientY
    if (!p.second) return this.change(p, e.shiftKey)
    // Touch contacts arrive separately. Measure the pair together so a pan
    // cannot briefly pinch the drop or turn metal on.
    if (!this.touchFrame) this.touchFrame = requestAnimationFrame(() => {
      this.touchFrame = 0
      this.change(p, false)
    })
  }

  private change(p: Pull, fine: boolean) {
    if (p !== this.pull || this.preview) return
    // A single finger moves one end. With two fingers the distance between
    // them controls the span, so translating the pair leaves the recipe alone.
    const x = p.second ? Math.abs(p.first.x - p.second.x) : p.first.x
    const y = p.second ? Math.abs(p.first.y - p.second.y) : p.first.y
    const dx = (x - p.originX) * (p.second ? .5 : 1)
    const dy = (y - p.originY) * (p.second ? .5 : -1)
    if (!p.moved && Math.max(Math.abs(dx), Math.abs(dy)) < 2) return
    if (!p.second && (p.moved || Math.abs(dx) >= 2)) p.side ||= Math.sign(dx)
    // Accumulate the unsnapped motion so Shift can change mid-pull and
    // reversing from either hard stop responds immediately.
    p.originX = x
    p.originY = y
    const scale = fine ? .1 : 1
    p.neck = clamp('metalNeck', p.neck + (p.second ? 1 : p.side) * dx * scale * 4 / p.w)
    p.length = clamp('dropAspect', p.length + dy * scale * 5 / p.h)
    const neck = limit('metalNeck', p.neck), length = limit('dropAspect', p.length)
    const patch: Partial<Settings> = {}
    if (dx && this.base.metalNeck !== neck) patch.metalNeck = neck
    if (dy && this.base.dropAspect !== length) patch.dropAspect = length
    if (!Object.keys(patch).length) return
    p.moved = true
    this.spring = Math.min(1, Math.max(-1, (neck - p.start.metalNeck) * (p.second ? .25 : p.side * .75)))
    emit(this, 'tune', patch)
  }

  private finish(e: PointerEvent) {
    const p = this.pull
    if (!p || (e.pointerId !== p.first.id && e.pointerId !== p.second?.id)) return
    if (e.type === 'pointercancel') return this.cancel()
    if (this.touchFrame) this.change(p, false)
    this.release()
    if (!p.moved) return
    this.released = performance.now()
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) this.spring = 0
    this.sync()
  }

  private release() {
    const p = this.pull
    this.pull = undefined
    if (this.touchFrame) cancelAnimationFrame(this.touchFrame)
    this.touchFrame = 0
    if (!p) return
    const target = this.renderRoot.querySelector('canvas')
    if (!target) return
    for (const contact of [p.first, p.second]) {
      if (contact && target.hasPointerCapture(contact.id)) target.releasePointerCapture(contact.id)
    }
  }

  private cancel() {
    const p = this.pull
    if (!p) return
    this.release()
    this.spring = 0
    this.sync()
    if (!p.moved || this.preview) return
    const s = p.start
    const patch: Partial<Settings> = { metalNeck: s.metalNeck, dropAspect: s.dropAspect }
    // The first drag can have activated metal, including a liquid's thermal
    // defaults. Escape must restore the original recipe as well as the axes.
    const activated = switchMaterial('gallium', s, true)
    if (activated.liquid) {
      patch.temperature = s.temperature
      patch.boilingPoint = s.boilingPoint
    }
    for (const key of Object.keys(activated) as (keyof Settings)[]) Object.assign(patch, { [key]: s[key] })
    emit(this, 'tune', patch)
  }

  private nudge(e: KeyboardEvent) {
    if (this.preview) return
    if (e.key === 'Escape' && this.pull) {
      e.stopPropagation()
      e.preventDefault()
      this.cancel()
      return
    }
    const x = +(e.key === 'ArrowRight') - +(e.key === 'ArrowLeft')
    const y = +(e.key === 'ArrowUp') - +(e.key === 'ArrowDown')
    const end = e.key === 'Home' || e.key === 'End'
    if (!(x || y || end)) return
    e.preventDefault()
    e.stopPropagation()
    const axis = y ? 'dropAspect' : 'metalNeck'
    const next = end ? (e.key === 'Home' ? 0 : 1.5) : this.base[axis] + (x + y) * (e.shiftKey ? .01 : .05)
    const value = limit(axis, next)
    if (this.base[axis] !== value) emit(this, 'tune', { [axis]: value })
  }

  protected override render() {
    const { metalNeck, dropAspect } = this.sample
    return html`<canvas tabindex=${this.preview ? -1 : 0} role="slider" aria-label="Liquid metal beading"
        aria-description=${directions} aria-valuemin="0" aria-valuemax="1.5" aria-valuenow=${metalNeck}
        aria-valuetext=${`${metalNeck.toFixed(2)}× beading, ${dropAspect.toFixed(2)}× length`}
        data-tip=${directions} @pointerdown=${this.begin} @pointermove=${this.move}
        @pointerup=${this.finish} @lostpointercapture=${this.finish} @pointercancel=${this.finish}
        @keydown=${inputDispatcher.focused(this.nudge)}></canvas>
      <div class="horizontal" aria-hidden="true" style=${`--position:${metalNeck / 1.5 * 43}%`}><i></i><i></i></div>
      <div class="vertical" aria-hidden="true" style=${`--position:${(dropAspect - .4) / 2.6 * 92}%`}><i></i></div>
      <div class="axes" aria-hidden="true">
        <span>↔ ${metalNeck.toFixed(2)}×</span><span>↕ ${dropAspect.toFixed(2)}×</span>
      </div>`
  }
}

customElements.define('gallium-drop', GalliumDrop)
