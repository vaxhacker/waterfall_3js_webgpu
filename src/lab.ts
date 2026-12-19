import { sceneJSON, restoreScene } from './sim/config'
import { tagPNG } from './sim/png'
import { PIT } from './sim/hearth'
import { Vector3 } from 'three'
import { loadRock } from './gpu/materials'
import { Renderer } from './gpu/renderer'
import { CameraRig } from './sim/camera'
import { Simulation } from './sim/dynamics'
import { FallsAudio } from './sim/sound'
import { defaults, resolution, type Settings, type Tool } from './sim/settings'

export class Lab {
  readonly camera = new CameraRig()
  readonly sim = new Simulation()
  readonly audio = new FallsAudio()
  settings: Settings = { ...defaults }
  index = 0
  readonly keys = new Set<string>()
  json() {
    return sceneJSON(this.settings, this.camera, this.sim, this.index)
  }
  applyScene(text: string) {
    const { index, settings } = restoreScene(text, this.camera, this.sim)
    this.index = index
    this.settings = settings
    this.renderer?.clear()
    this.invalidate()
  }
  tool: Tool = 'Orbit'
  fps = 0
  offset = true
  ready = false
  onStats = () => {}
  onError = (_reason: string) => {}
  private canvas?: HTMLCanvasElement
  private context?: GPUCanvasContext
  private device?: GPUDevice
  private renderer?: Renderer
  private capture = false
  private single = false
  private disposed = false
  private frame = 0
  private before = 0
  private report = 0
  private frames = 0
  private dirty = true
  private pending = 0
  private drag?: { x: number; y: number; action: Tool | 'pan'; point: Vector3 }
  private pointers = new Map<number, Vector3>()
  private pinch = 0

  async start(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })
    if (!adapter)
      throw new Error(
        'WebGPU is unavailable. Use a GPU-enabled browser with hardware acceleration on localhost or HTTPS.',
      )
    const context = canvas.getContext('webgpu')
    if (!context) throw new Error('This browser could not initialize a WebGPU canvas.')
    const device = await adapter.requestDevice({
      requiredLimits: {
        maxTextureDimension2D: Math.min(16384, adapter.limits.maxTextureDimension2D),
      },
    })
    if (this.disposed) {
      device.destroy()
      return
    }
    this.context = context
    this.device = device
    void device.lost.then(({ message }) => {
      if (!this.disposed)
        this.fail('Graphics device lost. ' + message + ' Reload to restart at Auto resolution.')
    })
    device.addEventListener('uncapturederror', (event) => this.fail(event.error.message))
    const format = navigator.gpu.getPreferredCanvasFormat()
    context.configure({ device, format, alphaMode: 'opaque' })
    if (adapter.info?.isFallbackAdapter || /llvmpipe|swiftshader/i.test(adapter.info?.description ?? '')) {
      this.settings = { ...this.settings, quality: 'Low' }
    }
    this.renderer = new Renderer(device, format, await loadRock(device), this.settings)
    this.sim.terrain = this.renderer.terrain
    this.before = this.report = performance.now()
    this.frame = requestAnimationFrame(this.animate)
  }
  private fail(reason: string) {
    cancelAnimationFrame(this.frame)
    this.onError(reason)
  }
  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.frame)
    this.renderer?.destroy()
    this.device?.destroy()
    this.audio.close()
  }
  clear() {
    this.sim.clear()
    this.renderer?.clear()
    this.camera.frame(this.settings)
    this.invalidate()
  }
  invalidate() {
    this.dirty = true
  }
  snapshot() {
    this.capture = true
  }
  step() {
    this.sim.paused = true
    this.single = true
  }
  bullet() {
    this.camera.auto = !this.camera.auto
    if (this.camera.auto) {
      this.settings = { ...this.settings, path: 'Manual' }
      this.sim.paused = true
      const drops = this.sim.bodies.filter((b) => b.kind === 'drop')
      const highest = drops.reduce<(typeof drops)[number] | undefined>(
        (a, b) => (!a || b.p.y > a.p.y ? b : a),
        undefined,
      )
      if (highest) {
        this.camera.target.copy(highest.p)
        this.camera.radius = 3.9
      }
    }
    this.invalidate()
  }
  private animate = (now: number) => {
    if (this.disposed) return
    this.frame = requestAnimationFrame(this.animate)
    if (this.pending >= 2) return
    try {
      const canvas = this.canvas!,
        device = this.device!,
        settings = this.settings
      const dt = Math.min(0.1, Math.max(0, (now - this.before) / 1000))
      this.before = now
      const autoScale =
        settings.quality === 'Low'
          ? Math.min(1, 1100 / Math.max(canvas.clientWidth, canvas.clientHeight))
          : window.devicePixelRatio
      const { width, height } = resolution(
        settings.size,
        canvas.clientWidth * autoScale,
        canvas.clientHeight * autoScale,
        device.limits.maxTextureDimension2D,
      )
      const resized = canvas.width !== width || canvas.height !== height
      if (resized) {
        canvas.width = width
        canvas.height = height
      }
      const moving = this.camera.advance(dt, settings, this.keys)
      if (
        !this.sim.paused ||
        moving ||
        this.single ||
        this.dirty ||
        resized ||
        this.camera.auto ||
        this.capture
      ) {
        const steps = this.single ? 1 : this.sim.advance(dt, settings)
        if (this.single) {
          this.sim.tick(settings)
          this.onStats()
        }
        this.single = this.dirty = false
        this.camera.update(
          width / height,
          settings.fov,
          this.offset ? Math.min(0.24, 235 / canvas.clientWidth) : 0,
          settings,
        )
        this.renderer!.render(this.context!.getCurrentTexture(), this.camera, this.sim, settings, steps)
        this.frames++
        this.pending++
        void device.queue.onSubmittedWorkDone().then(() => {
          this.pending--
          if (!this.ready) {
            this.ready = true
            this.onStats()
          }
        })
        if (this.capture) {
          this.capture = false
          const config = this.json()
          canvas.toBlob(async (blob) => {
            if (!blob) return this.onError('The browser could not encode this resolution.')
            const link = document.createElement('a')
            link.href = URL.createObjectURL(await tagPNG(blob, config))
            link.download = `Cascade-${width}x${height}-${Date.now()}.png`
            link.click()
            setTimeout(() => URL.revokeObjectURL(link.href), 30000)
          })
        }
      }
      if (now - this.report >= 400) {
        this.fps = Math.round((1000 * this.frames) / (now - this.report))
        this.frames = 0
        this.report = now
        this.audio.update(settings.flow, this.camera.radius, this.sim.paused)
        this.onStats()
      }
    } catch (error) {
      this.fail(String(error))
    }
  }
  private position(e: PointerEvent) {
    const rect = this.canvas!.getBoundingClientRect()
    return this.camera.pick((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height)
  }
  private distance() {
    const [a, b] = this.pointers.values()
    return a && b ? a.distanceTo(b) : 0
  }
  down = (e: PointerEvent) => {
    this.canvas!.setPointerCapture(e.pointerId)
    this.pointers.set(e.pointerId, new Vector3(e.clientX, e.clientY))
    if (this.pointers.size > 1) {
      this.pinch = this.distance()
      this.sim.pourAt = null
      delete this.drag
      return
    }
    const action = e.shiftKey || e.button === 2 ? 'pan' : e.altKey || e.button === 1 ? 'Orbit' : this.tool
    const point = this.position(e)
    this.drag = { x: e.clientX, y: e.clientY, action, point }
    if (action === 'Orbit' || action === 'pan') {
      this.camera.auto = false
    }
    if (action === 'Pour') this.sim.beginPour(point, this.settings)
    if (action === 'Stick') {
      if (this.sim.hearth.state === 'Ready') {
        this.settings = { ...this.settings, fire: true }
        this.sim.hearth.toss(this.settings, 'Fire')
      } else this.sim.hearth.lift()
    }
    this.invalidate()
    this.onStats()
  }
  move = (e: PointerEvent) => {
    if (!this.pointers.has(e.pointerId)) return
    this.pointers.get(e.pointerId)!.set(e.clientX, e.clientY, 0)
    if (this.pointers.size >= 2) {
      const dist = this.distance()
      this.camera.zoom((this.pinch - dist) * 3)
      this.pinch = dist
    } else if (this.drag) {
      const drag = this.drag
      if (drag.action === 'Stick') this.sim.hearth.drag(this.position(e))
      if (drag.action === 'Pour') this.sim.pourAt = this.position(e)
      if (drag.action === 'Orbit' || drag.action === 'pan') {
        const dx = e.clientX - drag.x,
          dy = e.clientY - drag.y
        if (drag.action === 'Orbit') this.camera.orbitBy(dx, dy)
        else this.camera.panBy(dx, dy)
        drag.x = e.clientX
        drag.y = e.clientY
      }
    }
    this.invalidate()
  }
  up = (e: PointerEvent) => {
    this.pointers.delete(e.pointerId)
    this.sim.pourAt = null
    if (!this.drag) return
    const { action, point, x, y } = this.drag
    delete this.drag
    if (e.type === 'pointercancel') return
    const clicked = Math.hypot(e.clientX - x, e.clientY - y) < 7
    const dir = this.position(e).sub(point).normalize()
    if (action === 'Float') this.sim.float(point, this.settings, clicked ? new Vector3() : dir)
    if (action === 'Stick' && this.sim.hearth.state === 'Held') {
      const dest = this.position(e)
      if (!clicked || this.sim.hearth.heat < 0.1) {
        const fire = dest.distanceTo(PIT) < 1.7
        this.sim.hearth.toss(this.settings, fire ? 'Fire' : 'Pool', dest)
      }
    }
    if (action === 'Splash') this.sim.splash(point, this.settings, 1, clicked ? new Vector3() : dir)
    if (action === 'Skip') {
      if (clicked) {
        const start = this.camera.camera.position.clone().lerp(point, 0.54)
        start.y = 0
        this.sim.skip(start, point.sub(start), this.settings)
      } else this.sim.skip(point, dir, this.settings)
    }
    this.invalidate()
    this.onStats()
  }
  wheel = (e: WheelEvent) => {
    e.preventDefault()
    this.camera.zoomBy(e.deltaY)
    this.invalidate()
  }
}
