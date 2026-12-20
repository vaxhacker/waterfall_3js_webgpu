import { Crossfader } from './sim/crossfader'
import { FramePacer } from './sim/frame-pacing'
import { FrameLog, type FrameSample } from './sim/benchmark'
import { loadScans } from './gpu/field'
import { landscapes } from './gpu/cache'
import { Sidechain } from './sim/sidechain'
import type { ProbePoint, Reading } from './gpu/probe'
import { riverFlow } from './sim/environment'
import { pickRiver } from './sim/channel'
import { STEP } from './sim/dynamics'
import { pickHearth } from './sim/steam'
import { SlideTrack, type SlideOptions } from './sim/slides'
import { present } from './ui/slides'
import { advanceLive, liveSettings } from './sim/modulation'
import { sceneJSON, restoreScene } from './sim/config'
import { FrameCapture } from './ui/snapshot'
import { Vector3 } from 'three'
import { loadRock, streamedMaps } from './gpu/materials'
import { Renderer } from './gpu/renderer'
import { ResolutionGovernor } from './sim/performance'
import { Stage } from './gpu/stage'
import { FallsAudio } from './sim/sound'
import { DeviceBudget, deviceLimitsKey, frameSize, laptopStart, loadLimits, type DeviceLimits } from './sim/device-budget'
import { presets, preset, type Settings, type Tool } from './sim/settings'

export class Lab {
  get dimensions() {
    return this.canvas ? this.canvas.width + ' × ' + this.canvas.height : 'Starting'
  }
  readonly stats = new FrameLog()
  readonly budget = new DeviceBudget()
  readonly stage = new Stage(this.budget)
  limitsSaved = true
  liteStart = false
  setLimits(value: DeviceLimits, persist = true) {
    if (this.recordSize) return
    this.budget.limits = value
    const {target, fps} = this.budget.limits
    this.governor.target = target
    this.governor.cap = fps
    this.governor.scale = 1
    if (persist) {
      this.limitsSaved = false
      try {
        localStorage.setItem(deviceLimitsKey, JSON.stringify(this.budget.limits))
        this.limitsSaved = true
      } catch { /* Private storage can be disabled. The current page still works. */ }
      if(this.liteStart) {
        this.liteStart=false
        const url=new URL(location.href)
        url.searchParams.delete('lite')
        try { history.replaceState(history.state,'',url) } catch { /* offline file */ }
      }
    }
    this.invalidate()
    this.onStats()
  }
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
  readonly chain = new Sidechain(
    () => (this.audio.enabled ? this.audio.output : undefined),
    () => this.settings,
  )
  settings: Settings = preset(0)
  constructor() {
    this.camera.frame(this.settings)
    this.chain.addEventListener('status', this.bindWaterInput)
  }
  private bindWaterInput = () => {
    if (this.chain.mode === 'Water') this.sim.waterInput = this.chain
    else delete this.sim.waterInput
  }
  get live() {
    return liveSettings(this.settings, this.sim, this.chain.value)
  }
  index = 0
  crossfader: Crossfader | undefined
  readonly keys = new Set<string>()
  json() {
    return sceneJSON(
      this.settings,
      this.camera,
      this.sim,
      this.index,
      this.crossfader?.serialize(this.sim.signalTime),
    )
  }
  applyScene(text: string, beforeReplace?: () => void) {
    const saved: unknown = JSON.parse(text)?.crossfader
    const mix = saved === undefined ? undefined : Crossfader.restore(saved)
    const { index, settings } = restoreScene(text, this.camera, this.sim)
    // An invalid import must leave the current tour or A/B mix intact.
    // restoreScene validates the whole file before writing any live state.
    beforeReplace?.()
    this.crossfader = mix
    this.index = index
    this.settings = settings
    this.waitingForScene = this.ready ? this.renderer?.prepareSwitch(this.settings) : undefined
    this.renderer?.clear()
    this.invalidate()
  }
  tool: Tool = 'Orbit'
  fps = 0
  offset = true
  ready = false
  onStats = () => {}
  onLoading = (_step: number, _label: string) => {}
  beforeRender = (_elapsed: number) => {}
  needsLiveReadout = () => false
  onNotice = (_message: string) => {}
  onCopyBlocked = (_file: File) => {}
  private exporting = false
  hdrActive = false
  private format: GPUTextureFormat = 'bgra8unorm'
  private canExtend = false
  private readonly highRange = matchMedia('(dynamic-range: high)')
  get hdrAvailable() {
    return this.budget.limits.hdr && this.canExtend && this.highRange.matches
  }
  get hdrMessage() {
    if (!this.budget.limits.hdr) return 'HDR is disabled in Performance → Device limits.'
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
      this.crossfader?.display(this.settings)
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
  private capture: FrameCapture | undefined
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
  }
  private get pointerTool() {
    return this.tool === 'Drop' && this.live.ball === 'Stick' ? 'Stick' : this.tool
  }
  private drag?: { x: number; y: number; action: Tool | 'Stick' | 'pan'; point: Vector3 }
  private pointers = new Map<number, Vector3>()
  private pinch = 0

  async start(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const saved = loadLimits()
    this.liteStart = new URL(location.href).searchParams.has('lite')
    this.setLimits(this.liteStart ? laptopStart(saved) : saved, false)
    this.camera.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
    const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })
    if (!adapter)
      throw new Error(
        'WebGPU is unavailable. Enable hardware acceleration in a WebGPU browser and open this page over HTTPS or localhost.',
      )
    const context = canvas.getContext('webgpu')
    if (!context) throw new Error('This browser could not initialize a WebGPU canvas.')
    this.stats.gpuAvailable = adapter.features.has('timestamp-query')
    this.onLoading(2, 'Starting graphics')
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
    this.format = navigator.gpu.getPreferredCanvasFormat()
    const format = this.format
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
    this.onLoading(3, 'Loading terrain and textures')
    // Count both parallel jobs in completion order, including cache hits.
    let first = true
    const waitingFor = (label: string) => {
      if (first && !this.disposed) this.onLoading(4, label)
      first = false
    }
    const [maps] = await Promise.all([
      loadRock(device, () => this.invalidate()).then((atlas) => {
        waitingFor('Loading terrain')
        return atlas
      }),
      loadScans().then(() => waitingFor('Loading textures')),
    ])
    this.maps = maps
    if (this.disposed) return
    this.onLoading(5, 'Building the landscape')
    this.stage.attach(new Renderer(device, format, maps, this.budget.render(this.settings)))
    this.onLoading(6, 'Rendering the first frame')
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
    this.previewStage ??= new Stage(this.budget)
    const stage = this.previewStage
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
      if (!pace.allow(now) || (!warmup && elapsed < 1 / Math.min(thumbnail ? 20 : 65, this.budget.limits.fps || Infinity))) {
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
      const s = liveSettings(base, sim)
      const dt = warmup ? 1 / 60 : Math.min(elapsed, 0.08)
      const steps = advanceLive(sim, dt, base, s)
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
    this.capture?.cancel(reason)
    this.capture = undefined
    cancelAnimationFrame(this.frame)
    this.onError(reason)
  }
  dispose() {
    this.capture?.cancel()
    this.capture = undefined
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
    this.waitingForScene = this.ready ? this.renderer?.prepareSwitch(this.settings) : undefined
    this.renderer?.clear()
    this.camera.frame(framing)
    this.invalidate()
  }
  invalidate() {
    this.dirty = true
  }
  async snapshot(clipboard = false) {
    if (this.exporting || this.disposed) return 'A capture is already in progress.'
    this.exporting = true
    const request = new FrameCapture(clipboard)
    this.capture = request
    this.invalidate()
    if (clipboard) this.onNotice('Preparing PNG…')
    const message = await request.finish((file) => {
      if (!this.disposed) this.onCopyBlocked(file)
    })
    this.exporting = false
    if (!this.disposed) this.onNotice(message)
    return message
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
  // A tour can nominate its next landscape. Never let an adjacent but
  // unrelated catalog entry evict the next cue from the worker queue.
  suggestedScene: () => Settings | undefined = () => preset((this.index + 1) % presets.length)
  private waitingForScene: (() => boolean) | undefined
  private lastPrefetch = -1
  private animate = (now: number) => {
    if (this.disposed) return
    this.frame = requestAnimationFrame(this.animate)
    if (this.ready && this.obscured() && !this.capture) {
      // Leave the last canvas frame in the compositor behind the menu.
      this.before = this.report = now
      this.frames = 0
      if (this.stats.enabled) this.stats.suspend()
      return
    }
    // Preserve the outgoing frame and defer both physics and the cue clock.
    // The next submission still reports the full switch gap in the trace.
    if (this.waitingForScene?.()) {
      this.before = now
      return
    }
    this.waitingForScene = undefined
    const logging = this.stats.enabled && !document.hidden
    const start = logging ? performance.now() : 0
    if (!this.pacer.allow(now, this.ready)) {
      if (logging) {
        if (this.sim.paused) this.stats.suspend()
        else this.stats.skip(start, this.pacer.pending, this.ready ? this.pacer.limit : 2)
      }
      return
    }
    if (this.ready && !this.capture && !this.budget.allow(now)) return
    try {
      const previous = this.sim
      if (this.chain.mode && this.chain.mode !== 'Water')
        this.chain.tick(this.live, Math.min(0.5, (now - this.before) / 1000))
      this.beforeRender(Math.max(0, (now - this.before) / 1000))
      if (this.sim !== previous) delete previous.waterInput
      if (this.chain.mode === 'Water') this.bindWaterInput()
      const canvas = this.canvas!,
        device = this.device!,
        settings = this.live
      const dt = Math.min(0.1, Math.max(0, (now - this.before) / 1000))
      this.before = now
      const adaptive = settings.size === 'Auto' && (!this.capture || this.capture.clipboard) ? this.governor.scale : 1
      const requested = this.budget.render(settings)
      const { width, height } = this.recordSize ?? frameSize(
        requested,canvas.clientWidth,canvas.clientHeight,window.devicePixelRatio,
        device.limits.maxTextureDimension2D,adaptive,this.budget.limits.edge,
      )
      const resized = canvas.width !== width || canvas.height !== height
      if (resized) {
        canvas.width = width
        canvas.height = height
      }
      // PNG export uses the SDR output transform even on HDR displays.
      const hdr = requested.hdr && !this.capture && !this.recordSize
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
        const steps = this.single ? 1 : advanceLive(this.sim, dt, this.settings, settings, this.chain)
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
        let sample: FrameSample | undefined
        const renderer = this.renderer!
        if (
          this.stats.gpuAvailable &&
          (logging || !this.pacer.software) &&
          this.stats.drawNumber++ % (logging ? 5 : 12) === 0
        ) {
          // Readback can arrive after a scene change. Associate it with the
          // originating draw even if a new benchmark section is now active.
          renderer.gpuSample = logging
            ? (ms) => {
                this.sampleGpu(ms)
                if (sample) sample.gpuMs = ms
              }
            : this.sampleGpu
        }
        this.stage.draw(
          output,
          live,
          steps,
          dt,
          offset,
          this.recordSize || this.capture ? 1 : this.governor.incomingScale,
        )
        renderer.gpuSample = undefined
        if (logging) {
          sample = {
            atMs: performance.now(),
            kind: 'submit',
            pending: this.pacer.pending,
            limit: this.ready ? this.pacer.limit : 2,
            scene: this.index,
            width,
            height,
            quality: requested.quality,
            phase: this.stage.blending ? 'blend' : this.stage.preparing ? 'prepare' : 'single',
          }
          this.stats.push(now, start, sample)
        }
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
          const completed = performance.now()
          this.pacer.complete(submitted, completed)
          if (sample) sample.completionMs = completed - sample.atMs
          if (this.disposed) return
          if (!this.ready) {
            this.ready = true
            this.onStats()
          }
        })
        if (this.capture) {
          const capture = this.capture
          this.capture = undefined
          capture.encode(canvas, () => this.json())
        }
      } else if (logging) this.stats.suspend()
      if (this.audio.enabled)
        this.audio.update(
          riverFlow(settings) * (1 - settings.freeze / 100),
          this.camera.radius,
          this.sim.paused,
          settings,
          this.sim.time,
        )
      if (now - this.report >= 400) {
        if (this.ready && !this.stage.preparing && this.lastPrefetch !== this.index) {
          this.lastPrefetch = this.index
          const next = this.suggestedScene()
          if (next) landscapes.prefetch(next)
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
    const tool = this.drag?.action ?? this.pointerTool
    const s = this.live
    return this.camera.pick(
      (e.clientX - rect.left) / rect.width,
      (e.clientY - rect.top) / rect.height,
      (ray) => {
        if (tool === 'Stick') return pickHearth(ray, s, this.sim, false)
        if (tool === 'Pour' || tool === 'Splash') {
          const drum = this.sim.drumFires.pick(ray, s)
          if (drum) return drum
          const hearth = pickHearth(ray, s, this.sim, true)
          if (hearth) return hearth
        }
        return pickRiver(ray, s)
      },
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
    const action = e.shiftKey || e.button === 2 ? 'pan' : e.altKey || e.button === 1 ? 'Orbit' : this.pointerTool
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
      const patch = {
        pourX: Math.max(-10, Math.min(10, x)),
        pourZ: Math.max(-24, Math.min(15, z)),
      }
      if (this.crossfader) {
        this.crossfader.edit({ ...this.crossfader.active.settings, ...patch })
        const frame = this.crossfader.frame()
        this.settings = frame.settings
        this.stage.scrub(frame)
      } else this.settings = { ...this.settings, ...patch }
      this.invalidate()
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
    if (action === 'Drop') this.sim.float(point, this.live, clicked ? new Vector3() : dir)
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
      if (clicked && point.y > 5) {
        // Aim a tap down the current. Dragging still sets a custom heading.
        this.sim.skip(point, new Vector3(0, 0, 1), this.live)
      } else if (clicked) {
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
