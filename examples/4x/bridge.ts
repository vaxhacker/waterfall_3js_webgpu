import { createSky } from '@4xsimulator/sdk/sky'
import { chart } from '@4xsimulator/sdk/chart'
import { cockpit } from '@4xsimulator/sdk/cockpit'
import type { Desk } from '@4xsimulator/sdk/model'

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(x, hi))
type Point = { x: number; y: number }
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/** World units measured at the default camera distance. Steering moves the
 * observer. Looking rotates the view. Neither changes the saved star atlas. */
export class Bridge {
  private eye = { x: 0, y: 0, z: 0 }
  private yaw = 0
  private pitch = 0
  private zoom = 1
  private readonly pressed = new Set<string>()
  private readonly touches = new Map<number, Point>()
  private origin: Point | undefined
  private points: (Point & { scale: number })[] = []
  private sky: HTMLCanvasElement | undefined
  private seed: number | undefined
  private frame = 0
  private last = 0
  private hovered = -1
  private canvas: HTMLCanvasElement | undefined
  private dirty = true
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private events = new AbortController()
  showHull = true

  home() {
    this.eye = { x: 0, y: 0, z: 0 }
    this.yaw = this.pitch = 0
    this.zoom = 1
    this.pressed.clear()
    this.dirty = true
  }
  magnify(by: number) {
    this.zoom = clamp(this.zoom * by, 0.65, 4)
    this.dirty = true
  }
  private aim(dx: number, dy: number) {
    this.yaw = clamp(this.yaw - dx, -0.82, 0.82)
    this.pitch = clamp(this.pitch - dy, -0.6, 0.6)
    this.dirty = true
  }
  private step(t: number) {
    const key = (k: string) => Number(this.pressed.has(k))
    const strafe = (key('d') - key('a')) * t,
      forward = (key('w') - key('s')) * t
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw)
    this.eye.x = clamp(this.eye.x + strafe * c + forward * s, -0.75, 0.75)
    this.eye.y = clamp(this.eye.y + (key('q') - key('e')) * t + forward * Math.sin(this.pitch), -0.52, 0.52)
    this.eye.z = clamp(this.eye.z + forward * c - strafe * s, -0.65, 0.68)
    this.aim((key('arrowleft') - key('arrowright')) * t, (key('arrowup') - key('arrowdown')) * t)
  }
  private nearest(p: Point, touch = false) {
    let id = -1,
      best = touch ? 24 : 17
    this.points.forEach((point, i) => {
      if (point.scale <= 0) return
      const d = distance(p, point)
      if (d < best) {
        id = i
        best = d
      }
    })
    return id
  }
  /** Locations used by pointer picking and accessible host overlays. */
  position(i: number) {
    const p = this.points[i]
    if (p && p.scale > 0) return { ...p }
    return undefined
  }
  private hover(id: number) {
    if (id === this.hovered) return
    this.hovered = id
    if (this.canvas) this.canvas.style.cursor = id === -1 ? 'grab' : 'pointer'
    this.dirty = true
  }
  connect(canvas: HTMLCanvasElement, d: Desk, pick: (system: number, inspect: boolean) => void) {
    this.disconnect()
    this.canvas = canvas
    this.events = new AbortController()
    const { signal } = this.events
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      canvas.addEventListener(type, fn, { signal })
    }
    const point = (e: PointerEvent) => ({ x: e.offsetX, y: e.offsetY })
    const span = () => {
      const [a, b] = this.touches.values()
      return a && b ? distance(a, b) : 0
    }
    on('pointerdown', e => {
      if (e.button !== 0) return
      canvas.focus({ preventScroll: true })
      canvas.setPointerCapture(e.pointerId)
      this.origin = this.touches.size ? undefined : point(e)
      this.touches.set(e.pointerId, point(e))
    })
    on('pointermove', e => {
      const p = point(e),
        prev = this.touches.get(e.pointerId)
      if (!prev) {
        this.hover(this.nearest(p))
        return
      }
      const before = span()
      this.touches.set(e.pointerId, p)
      if (this.touches.size >= 2) {
        if (before > 1) this.magnify(span() / before)
      } else if (!this.origin || distance(this.origin, p) > 5) {
        this.origin = undefined
        const scale = Math.max(250, canvas.clientWidth * 0.85) * this.zoom
        this.aim((p.x - prev.x) / scale, (p.y - prev.y) / scale)
        this.hover(-1)
      }
    })
    on('pointerup', e => {
      if (!this.touches.delete(e.pointerId)) return
      const p = point(e)
      if (this.origin && distance(p, this.origin) < 8) {
        const id = this.nearest(p, e.pointerType === 'touch')
        if (id >= 0) pick(id, !e.shiftKey)
      }
      this.origin = undefined
      this.hover(-1)
    })
    on('lostpointercapture', e => {
      this.touches.delete(e.pointerId)
      this.origin = undefined
    })
    on('pointerleave', () => this.hover(-1))
    on('wheel', e => {
      e.preventDefault()
      this.magnify(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 14 : 1), -180, 180) * 0.0016))
    })
    on('keydown', e => {
      if (e.altKey || e.metaKey || e.ctrlKey) return
      const k = e.key.toLowerCase()
      if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k))
        this.pressed.add(k)
      else if (k === 'home' || k === '0') this.home()
      else if (k === '+' || k === '=') this.magnify(1.2)
      else if (k === '-') this.magnify(1 / 1.2)
      else if (k === 'enter') pick(d.system, true)
      else return
      e.preventDefault()
    })
    on('keyup', e => this.pressed.delete(e.key.toLowerCase()))
    on('blur', () => this.pressed.clear())
    window.addEventListener('blur', () => this.pressed.clear(), { signal })
    const c = canvas.getContext('2d', { alpha: false })!
    const draw = (now: number) => {
      this.frame = requestAnimationFrame(draw)
      const elapsed = now - this.last
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      const ratio = Math.min(2, devicePixelRatio, Math.sqrt(4800000 / (w * h)))
      if (!w || !h) return
      if (w !== Math.round(canvas.width / ratio) || h !== Math.round(canvas.height / ratio)) {
        canvas.width = Math.round(w * ratio)
        canvas.height = Math.round(h * ratio)
        this.dirty = true
      }
      if (!this.dirty && !this.pressed.size && (this.reduced.matches || elapsed < 50)) return
      if (this.pressed.size) this.step(Math.min(0.05, elapsed / 1000) * 0.52)
      this.last = now
      this.dirty = false
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
      if (!this.sky || this.seed !== d.game.seed) {
        this.seed = d.game.seed
        this.sky = createSky(this.seed)
      }
      const width = Math.max(w, h * 1.38) * 1.14,
        height = Math.max(h, width / 1.64) * 1.14
      c.drawImage(
        this.sky,
        (w - width) * 0.5 - this.yaw * w * 0.075,
        (h - height) * 0.5 - this.pitch * h * 0.09,
        width,
        height,
      )
      const focal = Math.max(w * 0.82, h * 0.8)
      const mid = Math.max(60, h * 0.14),
        bottom = h - Math.min(h * 0.2, 145)
      const cy = (mid + bottom) * 0.5,
        spanY = Math.max(120, bottom - mid)
      const cos = Math.cos(this.yaw),
        sin = Math.sin(this.yaw),
        up = Math.sin(this.pitch),
        level = Math.cos(this.pitch)
      this.points = d.game.systems.map(star => {
        const x = ((star.x - 0.5) * w * 0.82) / focal - this.eye.x
        const y = ((star.y - 0.5) * spanY) / focal - this.eye.y
        const z = 1 + star.z * 0.075 - this.eye.z
        const forward = sin * x + cos * z
        const depth = up * y + level * forward
        if (depth <= 0.05) return { x: 0, y: 0, scale: 0 }
        const scale = this.zoom / depth
        return {
          x: w * 0.5 + (x * cos - z * sin) * focal * scale,
          y: cy + (y * level - forward * up) * focal * scale,
          scale,
        }
      })
      c.save()
      chart(c, w, h, d.game, this.points, d.system, this.hovered, this.reduced.matches ? 0 : now / 1000)
      c.restore()
      if (this.showHull) {
        c.save()
        cockpit(c, w, h, d.game, d.system)
        c.restore()
      }
    }
    this.dirty = true
    this.frame = requestAnimationFrame(draw)
  }
  invalidate() {
    this.dirty = true
  }
  disconnect() {
    this.events.abort()
    this.pressed.clear()
    this.touches.clear()
    this.canvas = undefined
    cancelAnimationFrame(this.frame)
  }
}
