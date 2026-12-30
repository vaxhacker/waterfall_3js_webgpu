import { AutoFit } from '@waterfallsim/studio/scene/auto-fit'
import { FrameLog } from '@waterfallsim/studio/scene/benchmark'
import {
  FrameClock,
  frameSize,
  unrestricted,
  validateLimits,
  type DeviceLimits,
} from '@waterfallsim/studio/scene/display'
import { ResolutionGovernor } from '@waterfallsim/studio/scene/performance'
import { sceneSize } from '@waterfallsim/studio/scene/scene-size'
import { sizes } from '@waterfallsim/studio/scene/setting-options'
import { appleMobile, handheldScreen, softwareAdapter } from '@waterfallsim/studio/scene/texture-budget'

const outputs = sizes.filter(size => size !== '16K')
type Output = (typeof outputs)[number]
const dimensions = (w: number, h: number) => w + ' × ' + h

/** Display policy for an independent canvas. The host owns the draw loop and
 * can keep audio, input and transport running when it holds the picture. */
export class DisplayControl {
  readonly log = new FrameLog()
  private readonly clock = new FrameClock()
  private readonly governor = new ResolutionGovernor()
  private windowStart = 0
  private count = 0
  private manual: DeviceLimits | undefined
  private fit: AutoFit
  private label = ''
  private software = false
  private output: Output = 'Auto'
  private readonly handheld = handheldScreen()
  private readonly compact = appleMobile()
  readonly choices = outputs.filter(size => !this.handheld || size !== '8K')
  adapter = 'Auto fit uses measured frames. Detect checks the browser’s graphics adapter.'
  detecting = false
  saved = false
  paused = true
  stage = ''
  effects = ''
  constructor(
    private readonly redraw: () => void,
    private readonly storageKey?: string,
  ) {
    this.fit = this.opening()
    try {
      const raw = storageKey && localStorage.getItem(storageKey)
      if (raw) {
        const value = JSON.parse(raw)
        if (value && typeof value === 'object') this.manual = validateLimits(value)
      }
      this.saved = !!storageKey
    } catch {
      /* Fit also works with storage disabled. */
    }
    this.reset()
  }
  private opening() {
    return new AutoFit(this.software, undefined, this.handheld, this.label, this.compact)
  }
  get size() {
    return this.output
  }
  get automatic() {
    return !this.manual && this.output === 'Auto'
  }
  get temporary() {
    return !this.manual && !this.automatic
  }
  get limits() {
    return this.manual ?? (this.automatic ? this.fit.limits : unrestricted)
  }
  get phase() {
    return this.paused ? 'Idle' : this.fit.phase
  }
  get measured() {
    return this.paused ? 0 : this.fit.fps
  }
  private reset() {
    this.governor.configure(this.limits.target, this.limits.fps)
    this.clock.resetClock()
    this.suspend()
    this.log.clearSamples()
  }
  apply(limits: DeviceLimits | null) {
    this.manual = limits ? validateLimits(limits) : undefined
    if (!limits) {
      this.output = 'Auto'
      this.fit = this.opening()
    }
    if (this.storageKey) {
      try {
        if (this.manual) localStorage.setItem(this.storageKey, JSON.stringify(this.manual))
        else localStorage.removeItem(this.storageKey)
        this.saved = true
      } catch {
        this.saved = false
      }
    }
    this.reset()
    this.redraw()
  }
  /** Fixed sizes are a session choice. Never restore a large canvas at startup. */
  select(size: Output) {
    if (!this.choices.includes(size)) return
    this.output = size
    this.reset()
    this.redraw()
  }
  async detect() {
    if (this.detecting) return
    this.detecting = true
    this.label = ''
    this.software = false
    this.adapter = 'WebGPU adapter unavailable. Auto fit can still measure drawing speed.'
    try {
      const adapter = await navigator.gpu?.requestAdapter()
      if (!adapter) return
      const info = adapter.info
      this.label = info?.description || [info?.vendor, info?.architecture].filter(Boolean).join(' ')
      this.software = softwareAdapter(adapter)
      this.adapter = [
        this.label || 'WebGPU',
        this.software ? 'Software adapter' : '',
        adapter.limits.maxTextureDimension2D + ' px texture limit',
      ]
        .filter(Boolean)
        .join(' · ')
    } catch {
      /* A browser may decline adapter access. Drawing needs no WebGPU device. */
    } finally {
      this.detecting = false
      if (this.automatic) this.apply(null)
    }
  }
  /** A fixed size uses a 16:9 backing store even when the window is docked. */
  dimensions(width: number, height: number, dpr: number) {
    const { edge, quality, renderScale } = this.limits
    const auto = this.output === 'Auto'
    const frame = frameSize(
      { size: this.output, quality },
      auto ? width : 16,
      auto ? height : 9,
      dpr,
      this.handheld ? 3840 : 7680,
      this.governor.scale,
      edge,
    )
    const result = sceneSize(frame.width, frame.height, renderScale)
    this.stage = dimensions(result.width, result.height)
    return result
  }
  allow(now: number) {
    return this.clock.allow(now, this.limits.fps)
  }
  suspend() {
    this.paused = true
    this.log.suspend()
    this.fit.suspend()
    this.count = this.windowStart = 0
  }
  submit(now: number, start: number, canvas: Pick<HTMLCanvasElement, 'width' | 'height'>, adapt = true) {
    this.paused = false
    this.log.push(now, start, {
      atMs: performance.now(),
      kind: 'submit',
      pending: 0,
      limit: 1,
      width: canvas.width,
      height: canvas.height,
      quality: this.limits.quality,
    })
    if (!adapt || this.output !== 'Auto') {
      this.fit.suspend()
      this.count = this.windowStart = 0
      return
    }
    if (!this.manual && this.fit.sample(now, 0, this.governor.scale) === 'resize') {
      this.governor.configure(this.limits.target, this.limits.fps)
      this.count = this.windowStart = 0
    }
    if (this.manual ? !this.manual.target : !this.fit.useGovernor) return
    if (!this.windowStart) this.windowStart = now
    else this.count++
    const elapsed = now - this.windowStart
    if (elapsed >= 400) {
      this.governor.sample((1000 * this.count) / elapsed)
      this.count = 0
      this.windowStart = now
    }
  }
}
