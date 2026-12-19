import { FramePacer } from './sim/frame-pacing'
import { FrameLog } from './sim/benchmark'
import { loadScans } from './gpu/field'
import { landscapes } from './gpu/cache'
import { Sidechain } from './sim/sidechain'
import type { ProbePoint, Reading } from './gpu/probe'
import { airState, riverFlow } from './sim/environment'
import { STEP } from './sim/dynamics'
import { pickHearth } from './sim/steam'
import { SlideTrack, type SlideOptions } from './sim/slides'
import { present } from './ui/slides'
import { modulate } from './sim/modulation'
import { sceneJSON, restoreScene } from './sim/config'
import { tagPNG } from './sim/png'
import { Vector3 } from 'three'
import { loadRock, streamedMaps } from './gpu/materials'
import { Renderer } from './gpu/renderer'
import { ResolutionGovernor } from './sim/performance'
import { Stage } from './gpu/stage'
import { FallsAudio } from './sim/sound'
import { presets, preset, defaults, resolution, type Settings, type Tool } from './sim/settings'

export class Lab {
  get dimensions() {
    return this.canvas ? this.canvas.width + ' × ' + this.canvas.height : 'Starting'
  }
  readonly stats = new FrameLog()
  readonly stage = new Stage()
  get camera() {
    return this.stage.camera
  }
  get sim() {
    return this.stage.sim
  }
  private get renderer() {
    return this.stage.renderer
  }
  readonly audio = new FallsAudio()
  readonly chain = new Sidechain(() => (this.audio.enabled ? this.audio.output : undefined))
  settings: Settings = { ...defaults }
  get live() {
    return airState(modulate(this.settings, this.sim.signalTime, this.chain.value), this.sim.time)
  }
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
  beforeRender = (_elapsed: number) => {}
  needsLiveReadout = () => false
  onNotice = (_message: string) => {}
  hdrActive = false
  private format: GPUTextureFormat = 'bgra8unorm'
  private canExtend = false
  private readonly highRange = matchMedia('(dynamic-range: high)')
  get hdrAvailable() {
    return this.canExtend && this.highRange.matches
  }
  get hdrMessage() {
    if (!this.canExtend) return 'SDR output. This browser does not expose extended WebGPU tone mapping.'
    if (!this.highRange.matches) return 'SDR output. This window needs a display with HDR enabled.'
    return this.hdrActive ? 'Switch to SDR output' : 'Extend highlights on this HDR display'
  }
  private configureRange(hdr: boolean) {
    const context = this.context!,
      device = this.device!
    let enabled = false
    if (hdr && this.hdrAvailable) {
      try {
        context.configure({
          device,
          format: 'rgba16float',
          colorSpace: 'srgb',
          usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
          alphaMode: 'opaque',
          toneMapping: { mode: 'extended' },
        })
        enabled = context.getConfiguration()?.toneMapping?.mode === 'extended'
      } catch {
        enabled = false
      }
    }
    if (!enabled)
      context.configure({
        device,
        format: this.format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
        alphaMode: 'opaque',
      })
    this.hdrActive = enabled
    if (hdr && !enabled) {
      this.settings = { ...this.settings, hdr: false }
      this.onNotice(this.hdrAvailable ? 'Could not configure an HDR canvas. Using SDR.' : this.hdrMessage)
    }
    this.dirty = true
    this.onStats()
  }
  onError = (_reason: string) => {}
  private canvas?: HTMLCanvasElement
  private context?: GPUCanvasContext
  private device?: GPUDevice
  private maps?: GPUTexture
  recordSize: { width: number; height: number } | undefined
  private capture = false
  private single = false
  private disposed = false
  private frame = 0
  private before = 0
  private lastMotion = 0
  private report = 0
  private frames = 0
  readonly governor = new ResolutionGovernor()
  private previewStage: Stage | undefined
  private previewExpiry = 0
  obscured = () => false
  private dirty = true
  probe: ProbePoint | undefined
  onReading = (_r: Reading) => {}
  private sampledPoint: ProbePoint | undefined
  private lastSample = 0
  readonly pacer = new FramePacer()
  adapterLabel = 'WebGPU'
  private readonly sampleGpu = (ms: number) => {
    this.pacer.measure(ms)
    if (this.stats.enabled) this.stats.measure(ms)
  }
  private drag?: { x: number; y: number; action: Tool | 'pan'; point: Vector3 }
  private pointers = new Map<number, Vector3>()
  private pinch = 0

  async start(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.camera.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
    const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })
    if (!adapter)
      throw new Error(
        'WebGPU is unavailable. Use a GPU-enabled browser with hardware acceleration on localhost or HTTPS.',
      )
    const context = canvas.getContext('webgpu')
    if (!context) throw new Error('This browser could not initialize a WebGPU canvas.')
    this.stats.gpuAvailable = adapter.features.has('timestamp-query')
    const device = await adapter.requestDevice({
      requiredFeatures: this.stats.gpuAvailable ? ['timestamp-query'] : [],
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
    const format = (this.format = navigator.gpu.getPreferredCanvasFormat())
    context.configure({
      device,
      format,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
      alphaMode: 'opaque',
    })
    this.canExtend = !!context.getConfiguration?.()?.toneMapping
    const info = adapter.info
    const label = info?.description || [info?.vendor, info?.architecture].filter(Boolean).join(' ')
    this.pacer.software = !!info?.isFallbackAdapter || /llvmpipe|swiftshader|software rasterizer/i.test(label)
    this.adapterLabel = [this.pacer.software ? 'Software adapter' : 'WebGPU', label]
      .filter(Boolean)
      .join(' · ')
    if (this.pacer.software) {
      this.settings = { ...this.settings, quality: 'Low' }
    }
    const [maps] = await Promise.all([loadRock(device, () => this.invalidate()), loadScans()])
    this.maps = maps
    if (this.disposed) return
    this.stage.attach(new Renderer(device, format, maps, this.settings))
    this.before = this.report = performance.now()
    this.frame = requestAnimationFrame(this.animate)
  }
  // Only the material atlas and compiled pipelines are shared. Time, camera,
  // wave buffers and render targets belong to this single hovered scene.
  readonly preview = (
    canvas: HTMLCanvasElement,
    index: number,
    slides?: () => SlideOptions,
    targetIndex?: number,
  ) => {
    const device = this.device,
      context = canvas.getContext('webgpu')
    if (!context || !device || !this.renderer) return () => {}
    const track = new SlideTrack()
    let options = slides?.()
    let current = index
    const source = targetIndex === undefined ? preset(index) : this.settings
    let base: Settings = { ...source, quality: 'Low' }
    context.configure({ device, format: this.format, alphaMode: 'opaque' })
    clearTimeout(this.previewExpiry)
    const stage = (this.previewStage ??= new Stage())
    if (!stage.renderer) stage.attach(this.renderer.preview(this.format, base))
    else {
      stage.sim.clear()
      stage.renderer.clear()
    }
    const stationary = new Set<string>()
    stage.camera.frame(base)
    stage.camera.reducedMotion = this.camera.reducedMotion
    stage.camera.arrival = 6
    stage.sim.time = stage.sim.signalTime = base.lightning ? 0.032 : index === 98 ? 0.05 : 3.17
    const thumbnail = canvas.hasAttribute('data-tile')
    if (!thumbnail) landscapes.prefetch(preset(targetIndex ?? index))
    const pace = new FramePacer()
    pace.software = this.pacer.software
    let warmup = 1
    let stopped = false,
      frame = 0,
      before = performance.now()
    const draw = (now: number) => {
      if (stopped) return
      const elapsed = (now - before) / 1000
      if (!pace.allow(now) || (!warmup && elapsed < 1 / (thumbnail ? 20 : 65))) {
        frame = requestAnimationFrame(draw)
        return
      }
      before = now
      if (slides) {
        // Reuse the running renderer and its wave grid as the pointer moves between effects.
        const selected = slides()
        if (options !== selected) {
          options = selected
          track.reset()
          stage.cancel()
          present(canvas)
          base = { ...(current === index ? source : preset(current)), quality: 'Low' }
        }
        const frame = track.advance(
          Math.min(0.2, elapsed),
          current,
          base,
          selected,
          current === index ? (targetIndex ?? index + 1) : index,
          current !== index && targetIndex !== undefined ? { ...source, quality: 'Low' } : undefined,
        )
        if (frame) {
          base = frame.settings
          current = frame.index
          stage.transition(frame)
          present(canvas, frame)
        }
      }
      const { camera, sim } = stage
      const s = airState(modulate(base, sim.signalTime), sim.time)
      const dt = warmup ? 1 / 60 : Math.min(elapsed, 0.08)
      const steps = sim.advance(dt, s)
      camera.advance(dt, s, stationary)
      camera.update(16 / 9, s.fov, 0, s)
      stage.draw(context.getCurrentTexture(), s, steps, dt, 0)
      const id = pace.submit(now)
      warmup = 0
      const time = sim.time.toFixed(3)
      void device.queue.onSubmittedWorkDone().then(() => {
        pace.complete(id, performance.now())
        if (!stopped) canvas.dataset.time = time
      })
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      stopped = true
      cancelAnimationFrame(frame)
      if (slides) present(canvas)
      context.unconfigure()
      stage.cancel()
      this.previewExpiry = window.setTimeout(() => {
        stage.destroy()
        this.previewStage = undefined
      }, 1600)
    }
  }
  private fail(reason: string) {
    cancelAnimationFrame(this.frame)
    this.onError(reason)
  }
  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.frame)
    clearTimeout(this.previewExpiry)
    this.previewStage?.destroy()
    if (this.maps) streamedMaps(this.maps)?.stop()
    this.stage.destroy()
    landscapes.dispose()
    this.device?.destroy()
    this.chain.disconnect()
    this.audio.close()
  }
  clear(framing = this.settings) {
    this.stage.cancel()
    this.sim.clear()
    this.renderer?.clear()
    this.camera.frame(framing)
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
  private lastPrefetch = -1
  private animate = (now: number) => {
    if (this.disposed) return
    this.frame = requestAnimationFrame(this.animate)
    if (this.ready && this.obscured() && !this.capture) {
      // Leave the last canvas frame in the compositor behind the menu.
      this.before = this.report = now
      this.frames = 0
      return
    }
    if (!this.pacer.allow(now, this.ready)) return
    try {
      this.chain.tick(this.settings, Math.min(0.5, (now - this.before) / 1000))
      this.beforeRender(Math.max(0, (now - this.before) / 1000))
      const canvas = this.canvas!,
        device = this.device!,
        settings = this.live
      const dt = Math.min(0.1, Math.max(0, (now - this.before) / 1000))
      this.before = now
      const adaptive = settings.size === 'Auto' && !this.capture ? this.governor.scale : 1
      const autoScale =
        settings.quality === 'Low'
          ? Math.min(1, 1100 / Math.max(canvas.clientWidth, canvas.clientHeight))
          : window.devicePixelRatio
      const { width, height } =
        this.recordSize ??
        resolution(
          settings.size,
          canvas.clientWidth * autoScale * adaptive,
          canvas.clientHeight * autoScale * adaptive,
          device.limits.maxTextureDimension2D,
        )
      const resized = canvas.width !== width || canvas.height !== height
      if (resized) {
        canvas.width = width
        canvas.height = height
      }
      // PNG export uses the SDR output transform even on HDR displays.
      const hdr = settings.hdr && !this.capture && !this.recordSize
      if (hdr !== this.hdrActive || (hdr && !this.hdrAvailable)) this.configureRange(hdr)
      const moving = this.camera.advance(dt, settings, this.keys)
      if (
        !this.sim.paused ||
        moving ||
        this.single ||
        (this.probe && this.probe !== this.sampledPoint && now - this.lastSample >= 142) ||
        this.dirty ||
        resized ||
        this.camera.auto ||
        this.capture
      ) {
        const steps = this.single ? 1 : this.sim.advance(dt, settings)
        if (this.single) {
          this.sim.signalTime += STEP
          this.sim.tick(settings)
          this.onStats()
        }
        this.single = this.dirty = false
        const offset = this.offset ? Math.min(0.24, 235 / canvas.clientWidth) : 0
        this.camera.update(width / height, settings.fov, offset, settings)
        const output = this.context!.getCurrentTexture()
        const live = this.live
        if (this.renderer)
          this.renderer.gpuSample =
            this.stats.gpuAvailable &&
            (this.stats.enabled || !this.pacer.software) &&
            this.stats.drawNumber++ % (this.stats.enabled ? 5 : 12) === 0
              ? this.sampleGpu
              : undefined
        this.stage.draw(
          output,
          live,
          steps,
          dt,
          offset,
          this.recordSize || this.capture ? 1 : this.governor.incomingScale,
        )
        if (this.stats.enabled) this.stats.push(now)
        if (this.probe && now - this.lastSample >= (this.probe === this.sampledPoint ? 250 : 142)) {
          this.lastSample = now
          const sample = this.renderer?.inspect(this.probe, output, this.camera, live, this.sim)
          if (sample) this.sampledPoint = this.probe
          void sample
            ?.then((reading) => {
              if (this.probe) this.onReading(reading)
            })
            .catch(() => {
              if (!this.disposed) this.onNotice('Probe unavailable on this device')
            })
        }
        this.frames++
        if ((Object.keys(settings.routes).length || this.needsLiveReadout()) && now - this.lastMotion > 33) {
          this.lastMotion = now
          this.onStats()
        }
        const submitted = this.pacer.submit(now)
        void device.queue.onSubmittedWorkDone().then(() => {
          this.pacer.complete(submitted, performance.now())
          if (this.disposed) return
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
            link.download = `Cascɐdè-${width}x${height}-${Date.now()}.png`
            link.click()
            setTimeout(() => URL.revokeObjectURL(link.href), 30000)
          })
        }
      }
      if (this.audio.enabled)
        this.audio.update(
          riverFlow(settings) * (1 - settings.freeze / 100),
          this.camera.radius,
          this.sim.paused,
          settings,
        )
      if (now - this.report >= 400) {
        if (this.ready && this.lastPrefetch !== this.index) {
          this.lastPrefetch = this.index
          landscapes.prefetch(preset((this.index + 1) % presets.length))
        }
        this.fps = Math.round((1000 * this.frames) / (now - this.report))
        if (!this.sim.paused && this.ready && !this.recordSize && !document.hidden)
          this.governor.sample(this.fps, this.stage.blending, settings.size === 'Auto')
        this.frames = 0
        this.report = now

        this.onStats()
      }
    } catch (error) {
      this.fail(String(error))
    }
  }
  private position(e: PointerEvent) {
    const rect = this.canvas!.getBoundingClientRect()
    const tool = this.drag?.action ?? this.tool
    return this.camera.pick(
      (e.clientX - rect.left) / rect.width,
      (e.clientY - rect.top) / rect.height,
      tool === 'Pour' || tool === 'Splash' || tool === 'Stick'
        ? (ray) => pickHearth(ray, this.live, this.sim, tool !== 'Stick')
        : undefined,
    )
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
    if (action === 'Pour') this.sim.beginPour(point, this.live)
    if (action === 'Stick' && this.sim.hearth.state !== 'Ready') this.sim.hearth.lift()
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
    if (
      e.type !== 'pointercancel' &&
      this.drag?.action === 'Pour' &&
      this.settings.pourLocked &&
      this.sim.pourAt
    ) {
      const { x, z } = this.sim.pourAt
      this.settings = {
        ...this.settings,
        pourX: Math.max(-10, Math.min(10, x)),
        pourZ: Math.max(-4, Math.min(15, z)),
      }
      this.onStats()
    }
    this.sim.pourAt = null
    if (!this.drag) return
    const { action, point, x, y } = this.drag
    delete this.drag
    if (e.type === 'pointercancel') return
    const clicked = Math.hypot(e.clientX - x, e.clientY - y) < 7
    const target = this.position(e)
    const dir = target.clone().sub(point).normalize()
    if (action === 'Float') this.sim.float(point, this.live, clicked ? new Vector3() : dir)
    if (action === 'Stick') this.sim.hearth.release(this.live, target)
    if (action === 'Splash')
      this.sim.splash(
        point,
        this.live,
        1,
        clicked ? new Vector3() : dir,
        !clicked && target.y > 0 ? target : undefined,
      )
    if (action === 'Skip') {
      if (clicked) {
        const start = this.camera.camera.position.clone().lerp(point, 0.54)
        start.y = 0
        this.sim.skip(start, point.sub(start), this.live)
      } else this.sim.skip(point, dir, this.live)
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
