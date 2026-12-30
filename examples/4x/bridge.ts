import { createSky } from '@4xsimulator/sdk/sky'
import type { LabelHit } from '@4xsimulator/sdk/chart-ink'
import { paintOverview } from '@4xsimulator/sdk/navigator'
import { chart, defaultLayers, type ShipMark } from '@4xsimulator/sdk/chart'
import { MapCamera, type Point } from '@4xsimulator/sdk/navigation'
import { resolution, type Graphics } from '@4xsimulator/sdk/graphics'
import type { Desk, System } from '@4xsimulator/sdk/model'

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(x, hi))
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

/** Orbit a chart or fly through it. The same projected points drive drawing
 * and picking. Changing the camera never edits the underlying galaxy. */
export class Bridge {
  readonly map = new MapCamera()
  flight = false
  guides = false
  readonly layers = { ...defaultLayers }
  overview = false
  get zoomPercent() {
    return Math.round((this.flight ? this.zoom : this.map.zoom) * 100)
  }
  private eye = { x: 0, y: 0, z: 0 }
  private yaw = 0
  private pitch = 0
  private zoom = 1
  private readonly pressed = new Set<string>()
  private readonly touches = new Map<number, Point>()
  private origin: Point | undefined
  private dragButton = 0
  private altitude = 0
  private points: (Point & { scale: number })[] = []
  private readonly labels: LabelHit[] = []
  private labelHover: LabelHit | undefined
  private ships: ShipMark[] = []
  private sky: HTMLCanvasElement | undefined
  private seed: number | undefined
  private frame = 0
  private last = 0
  private next = 0
  private hovered = -1
  private vessel = -1
  private canvas: HTMLCanvasElement | undefined
  private dirty = true
  private events = new AbortController()

  home() {
    this.hover(-1)
    this.map.reset()
    this.eye = { x: 0, y: 0, z: 0 }
    this.yaw = this.pitch = 0
    this.zoom = 1
    this.pressed.clear()
    this.dirty = true
  }
  focus(target: System) {
    this.hover(-1)
    this.flight = false
    this.map.focus(target)
    this.dirty = true
  }
  magnify(by: number, pivot?: Point, z = 0) {
    if (this.flight) this.zoom = clamp(this.zoom * by, 0.65, 6)
    else this.map.magnify(by, pivot, z)
    this.dirty = true
  }
  private aim(dx: number, dy: number) {
    this.yaw = clamp(this.yaw - dx, -0.82, 0.82)
    this.pitch = clamp(this.pitch - dy, -0.6, 0.6)
    this.dirty = true
  }
  private step(t: number) {
    const key = (k: string) => Number(this.pressed.has(k))
    const strafe = key('d') - key('a'),
      forward = key('w') - key('s')
    const lr = key('arrowleft') - key('arrowright'),
      ud = key('arrowup') - key('arrowdown')
    if (!this.flight) {
      const speed = t * clamp((this.canvas?.clientWidth ?? 1000) * 0.54, 340, 1000)
      this.map.pan((lr - strafe) * speed, (forward + ud) * speed)
      this.map.rotate((key('e') - key('q')) * t * 1.2, (key('r') - key('v')) * t)
      return
    }
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw)
    t *= 0.52
    this.eye.x = clamp(this.eye.x + (strafe * c + forward * s) * t, -0.75, 0.75)
    this.eye.y = clamp(this.eye.y + (key('q') - key('e') + forward * Math.sin(this.pitch)) * t, -0.52, 0.52)
    this.eye.z = clamp(this.eye.z + (forward * c - strafe * s) * t, -0.65, 0.68)
    this.aim(lr * t, ud * t)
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
  // Retain the original hit area while the hover preview is up. A longer
  // name or an extra line of text can displace the label under the pointer.
  private target(p: Point, touch = false) {
    const contains = (r: LabelHit) =>
      Math.abs(r.x - p.x) <= r.halfWidth && Math.abs(r.y - p.y) <= r.halfHeight
    const star = this.nearest(p, touch)
    if (star >= 0 && distance(p, this.points[star]!) < 10) this.labelHover = undefined
    else if (!this.labelHover || !contains(this.labelHover)) this.labelHover = this.labels.find(contains)
    return this.labelHover?.system ?? star
  }
  private shipAt(p: Point, touch = false) {
    const star = this.nearest(p, touch)
    let best = Math.min(touch ? 18 : 11, star < 0 ? Infinity : distance(p, this.points[star]!))
    let id = -1
    for (const ship of this.ships) {
      const d = distance(p, ship)
      if (d < best) {
        best = d
        id = ship.id
      }
    }
    return id
  }
  position(i: number) {
    const p = this.points[i]
    return p && p.scale > 0 ? { ...p } : undefined
  }
  shipPosition(id: number) {
    return this.ships.find(mark => mark.id === id)
  }
  private hover(id: number, vessel = -1) {
    if (id < 0) this.labelHover = undefined
    if (id === this.hovered && vessel === this.vessel) return
    this.hovered = id
    this.vessel = vessel
    if (this.canvas) this.canvas.style.cursor = id < 0 && vessel < 0 ? 'grab' : 'pointer'
    this.dirty = true
  }
  private fly(p: System, w: number, h: number) {
    const focal = Math.max(w * 0.82, h * 0.8)
    const cos = Math.cos(this.yaw),
      sin = Math.sin(this.yaw),
      up = Math.sin(this.pitch),
      level = Math.cos(this.pitch)
    const x = ((p.x - 0.5) * w * 0.82) / focal - this.eye.x,
      y = ((p.y - 0.5) * h * 0.7) / focal - this.eye.y,
      z = 1 - p.z * 0.095 - this.eye.z
    const forward = sin * x + cos * z,
      depth = up * y + level * forward
    if (depth <= 0.05) return { x: 0, y: 0, scale: 0 }
    const scale = this.zoom / depth
    return {
      x: w * 0.5 + (x * cos - z * sin) * focal * scale,
      y: h * 0.48 + (y * level - forward * up) * focal * scale,
      scale,
    }
  }
  connect(
    canvas: HTMLCanvasElement,
    d: Desk,
    graphics: Graphics,
    pick: (system: number, inspect: boolean) => void,
    selectShip: (ship: number) => void,
    send: (system: number) => void,
  ) {
    this.disconnect()
    this.canvas = canvas
    this.events = new AbortController()
    const { signal } = this.events
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      canvas.addEventListener(type, fn, { signal })
    }
    const point = (e: MouseEvent) => ({ x: e.offsetX, y: e.offsetY })
    const pinch = () => {
      const [a, b] = this.touches.values()
      return a && b ? { centre: midpoint(a, b), span: distance(a, b) } : undefined
    }
    let peek = 0,
      held = false
    const clearPeek = () => window.clearTimeout(peek)
    signal.addEventListener('abort', clearPeek, { once: true })
    const height = (p: Point) => d.game.systems[this.nearest(p, true)]?.z ?? 0
    on('contextmenu', e => e.preventDefault())
    on('pointerdown', e => {
      if (e.button > 2 || this.touches.size >= 2) return
      e.preventDefault()
      canvas.focus({ preventScroll: true })
      canvas.setPointerCapture(e.pointerId)
      const p = point(e)
      this.origin = this.touches.size ? undefined : p
      clearPeek()
      held = false
      if (this.origin && e.pointerType === 'touch') {
        this.hover(-1)
        peek = window.setTimeout(() => {
          if (!this.origin) return
          const vessel = this.shipAt(p, true)
          const star = vessel === -1 ? this.target(p, true) : -1
          if (star < 0 && vessel < 0) return
          held = true
          this.hover(star, vessel)
        }, 400)
      }
      this.dragButton = e.button
      this.touches.set(e.pointerId, p)
      this.altitude = height(pinch()?.centre ?? p)
    })
    on('pointermove', e => {
      const p = point(e),
        prev = this.touches.get(e.pointerId)
      if (!prev) {
        const ship = this.shipAt(p)
        this.hover(ship < 0 ? this.target(p) : -1, ship)
        return
      }
      const before = pinch()
      this.touches.set(e.pointerId, p)
      const after = pinch()
      if (before && after) {
        if (before.span < 2 || after.span < 2) return
        if (this.flight) this.magnify(after.span / before.span)
        else this.map.grab(before.centre, after.centre, this.altitude, after.span / before.span)
      } else {
        if (this.origin && distance(this.origin, p) < 5) return
        const start = this.origin ?? prev
        const dx = p.x - start.x,
          dy = p.y - start.y
        this.origin = undefined
        if (this.flight) {
          const scale = Math.max(250, canvas.clientWidth * 0.85) * this.zoom
          this.aim(dx / scale, dy / scale)
        } else if (this.dragButton === 2) this.map.rotate(dx * 0.006, -dy * 0.006)
        else this.map.grab(start, p, this.altitude)
      }
      this.hover(-1)
      this.dirty = true
    })
    on('pointerup', e => {
      if (!this.touches.delete(e.pointerId)) return
      const p = point(e)
      clearPeek()
      if (held) {
        this.origin = undefined
        return
      }
      if (this.origin && distance(p, this.origin) < 6) {
        const touch = e.pointerType === 'touch'
        const id = this.target(p, touch),
          v = this.shipAt(p, touch)
        if (this.dragButton === 2 && id >= 0) send(id)
        else if (this.dragButton === 0) {
          if (v >= 0) selectShip(v)
          else if (id >= 0) pick(id, !e.shiftKey)
          else selectShip(-1)
        }
      }
      this.origin = undefined
      this.hover(-1)
    })
    const cancel = (e: PointerEvent) => {
      this.touches.delete(e.pointerId)
      this.origin = undefined
    }
    on('lostpointercapture', cancel)
    on('pointercancel', cancel)
    on('pointerleave', e => {
      if (!held || e.pointerType !== 'touch') this.hover(-1)
    })
    on('wheel', e => {
      e.preventDefault()
      const p = point(e)
      this.magnify(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 14 : 1), -240, 240) * 0.00185), p, height(p))
    })
    on('keydown', e => {
      if (e.altKey || e.metaKey || e.ctrlKey) return
      const k = e.key.toLowerCase()
      if (
        ['w', 'a', 's', 'd', 'q', 'e', 'r', 'v', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(
          k,
        )
      )
        this.pressed.add(k)
      else if (k === 'home' || k === '0') this.home()
      else if (k === 'f') {
        this.focus(d.game.systems[d.system]!)
        d.refresh()
      } else if (k === '+' || k === '=') this.magnify(1.2)
      else if (k === '-') this.magnify(1 / 1.2)
      else if (k === 'escape') selectShip(-1)
      else if (k === 'enter') pick(d.system, true)
      else return
      e.preventDefault()
    })
    on('keyup', e => this.pressed.delete(e.key.toLowerCase()))
    on('blur', () => this.pressed.clear())
    window.addEventListener('blur', () => this.pressed.clear(), { signal })
    const c = canvas.getContext('2d', { alpha: false })!
    const root = canvas.getRootNode() as ShadowRoot
    // Keep small lettering crisp even on low render scales. The chart's
    // animated reticles and marching orders do not invalidate this layer.
    const ink = root.querySelector<HTMLCanvasElement>('#chart-ink')?.getContext('2d')
    const zoomLabel = root.querySelector<HTMLElement>('#zoom-level')
    let lastZoom = 0
    const draw = (now: number) => {
      this.frame = requestAnimationFrame(draw)
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      if (!w || !h || document.hidden) return
      const pixels = resolution(w, h, devicePixelRatio, graphics.limits)
      if (canvas.width !== pixels.width || canvas.height !== pixels.height) {
        canvas.width = pixels.width
        canvas.height = pixels.height
        this.dirty = true
      }
      if (ink) {
        const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(8_000_000 / (w * h)))
        const cols = Math.round(w * ratio),
          rows = Math.round(h * ratio)
        if (ink.canvas.width !== cols || ink.canvas.height !== rows) {
          ink.canvas.width = cols
          ink.canvas.height = rows
          ink.setTransform(cols / w, 0, 0, rows / h, 0, 0)
          this.dirty = true
        }
      }
      const interval = graphics.interval
      if (now + 1 < this.next && this.next - now < 45) return
      if (!this.dirty && !this.pressed.size && !graphics.animated) return
      this.next = Math.max(now - interval * 0.5, this.next) + interval
      if (!interval) this.next = now
      this.map.resize(w, h)
      if (this.pressed.size) this.step(Math.min(0.05, (now - this.last) / 1000))
      this.last = now
      const refreshLabels = this.dirty || this.pressed.size > 0
      if (refreshLabels) ink?.clearRect(0, 0, w, h)
      this.dirty = false
      c.setTransform(pixels.width / w, 0, 0, pixels.height / h, 0, 0)
      if (!this.sky || this.seed !== d.game.seed || this.sky.width !== graphics.skySize * 2) {
        this.seed = d.game.seed
        this.sky = createSky(this.seed, graphics.skySize)
      }
      const camera = this.map
      const width = Math.max(w, h * 1.64) * 1.24 * (this.flight ? 1 : 1 + 0.11 * Math.log2(camera.zoom))
      const height = width / 1.64
      const x = this.flight ? this.yaw * 0.075 : (camera.x - 0.5) * 0.14
      const y = this.flight ? this.pitch * 0.09 : (camera.y - 0.5) * 0.14
      c.fillStyle = '#050b1b'
      c.fillRect(0, 0, w, h)
      c.drawImage(this.sky, (w - width) * 0.5 - x * w, (h - height) * 0.5 - y * h, width, height)
      if (this.hovered >= d.game.systems.length) this.hover(-1)
      this.points = d.game.systems.map(s => (this.flight ? this.fly(s, w, h) : camera.project(s)))
      const mini = this.overview && !this.flight ? root.querySelector<HTMLCanvasElement>('#overview') : null
      const reserved = []
      if (mini) {
        const rect = mini.getBoundingClientRect()
        const area = canvas.getBoundingClientRect()
        reserved.push({
          x: rect.x - area.x + rect.width / 2,
          y: rect.y - area.y + rect.height / 2,
          halfWidth: rect.width / 2 + 7,
          halfHeight: rect.height / 2 + 7,
        })
        paintOverview(mini, d.game, d.system, camera, w, h)
      }
      if (zoomLabel && lastZoom !== this.zoomPercent) {
        lastZoom = this.zoomPercent
        zoomLabel.textContent = lastZoom + '%'
      }
      this.ships = chart(
        c,
        w,
        h,
        d.game,
        this.points,
        d.system,
        this.hovered,
        graphics.animated ? now / 1000 : 0,
        this.guides,
        graphics.glow,
        d.ship ?? -1,
        this.vessel,
        this.layers,
        reserved,
        !ink ? c : refreshLabels ? ink : null,
        this.labels,
      )
      graphics.sample(now, canvas)
    }
    this.dirty = true
    this.frame = requestAnimationFrame(draw)
  }
  invalidate() {
    this.labelHover = undefined
    this.dirty = true
  }
  disconnect() {
    this.events.abort()
    this.pressed.clear()
    this.touches.clear()
    this.labels.length = 0
    this.labelHover = undefined
    this.canvas = undefined
    cancelAnimationFrame(this.frame)
  }
}
