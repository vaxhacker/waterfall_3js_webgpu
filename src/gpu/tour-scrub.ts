import { savedPath, pathPending } from '@waterfallsim/studio/app/path-store'
import { pose } from '@waterfallsim/studio/scene/pathfinder'
import type { DeviceBudget } from '@waterfallsim/studio/scene/device-budget'
import { renderSettings } from '@waterfallsim/studio/scene/modulation'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { isBlend } from '@waterfallsim/studio/scene/slides'
import { ShotPath } from '@waterfallsim/studio/scene/shot'
import { positionShot, TourCursor, type TourPosition } from '@waterfallsim/studio/scene/tour-scrub'
import type { Cue } from '@waterfallsim/studio/scene/tours'
import { landscapeBytes, landscapes } from '@waterfallsim/studio/graphics/cache'
import { fieldKey } from '@waterfallsim/studio/graphics/field'
import type { Miniatures } from '@waterfallsim/studio/graphics/landscape-worker'
import type { LandscapeData } from '@waterfallsim/studio/graphics/preparation'
import type { DisplayPass } from '@waterfallsim/studio/graphics/reconstruction'
import type { Renderer } from '@waterfallsim/studio/graphics/renderer'
import { Stage } from '@waterfallsim/studio/graphics/stage'
import { VideoMonitor } from '@waterfallsim/studio/graphics/video-monitor'

interface TerrainSource {
  build: Miniatures['build']
  cached?: Miniatures['cached']
}
type Sample = NonNullable<ReturnType<TourCursor['sample']>>
type Prepared = { sample: Sample; primary: LandscapeData; partner: LandscapeData | undefined }

/** Keep both sides of a cut resident during a gesture. Cold scenes share
 * the thumbnail worker. While it runs, new pointer positions replace the
 * previous request and the last complete frame stays on screen. */
class ScrubTerrain {
  private readonly controller = new AbortController()
  private readonly recent = new Map<string, LandscapeData>()
  private loading = false
  private fallback = false
  private bytes = 0

  constructor(private readonly worker?: TerrainSource) {}

  private remember(key: string, data: LandscapeData) {
    this.recent.set(key, data)
    this.bytes += landscapeBytes(data)
    // A blend needs two endpoints even if one uses an unusually large mesh.
    while (this.recent.size > 2 && (this.recent.size > 3 || this.bytes > 32 * 1024 * 1024)) {
      const oldest = this.recent.keys().next().value!
      this.bytes -= landscapeBytes(this.recent.get(oldest)!)
      this.recent.delete(oldest)
    }
    return data
  }

  read(settings: Settings) {
    const key = fieldKey(settings)
    const cached = this.recent.get(key)
    if (cached) {
      this.recent.delete(key)
      this.recent.set(key, cached)
      return cached
    }
    const kept = this.worker?.cached?.(key)
    if (kept) return this.remember(key, kept)
    if (this.loading) return
    if (!this.worker || this.fallback) return this.remember(key, landscapes.read(settings, true))
    this.loading = true
    const { signal } = this.controller
    const finish = (data?: LandscapeData) => {
      this.loading = false
      if (signal.aborted) return
      // Defer a CPU fallback to the next requested frame. A stale request
      // must never rebuild a discarded terrain on the pointer thread.
      if (data) this.remember(key, data)
      else this.fallback = true
    }
    void this.worker.build(settings, signal).then(finish, () => finish())
  }

  release() {
    this.controller.abort()
    this.recent.clear()
    this.bytes = 0
  }
}

/** Borrow the live renderer's immutable assets, never its clocks, cameras,
 * wave grid or transition. A cancelled drag can return to that exact frame. */
export class TourScrub {
  private readonly cursor: TourCursor
  private readonly path = new ShotPath()
  private readonly stage: Stage
  private readonly monitor?: VideoMonitor
  private showing?: Cue
  private readonly terrain: ScrubTerrain
  private prepared: Prepared | undefined
  private marker: TourPosition | undefined
  private sample: Sample | undefined

  get pending() {
    return this.marker
  }
  set pending(point: TourPosition | undefined) {
    this.marker = point
    this.sample = undefined
    this.prepared = undefined
  }

  constructor(
    private readonly budget: DeviceBudget,
    display: Settings,
    reducedMotion: boolean,
    readonly screen?: HTMLCanvasElement,
    worker?: TerrainSource,
  ) {
    if (screen) this.monitor = new VideoMonitor(screen, 'source')
    this.terrain = new ScrubTerrain(worker)
    this.cursor = new TourCursor(display)
    this.stage = new Stage(budget)
    this.stage.camera.reducedMotion = reducedMotion
    this.stage.sim.paused = true
  }

  /** Acquire the canvas texture only after the latest pose can be drawn. */
  prepare(): boolean {
    if (!this.pending) return false
    this.sample ??= this.cursor.sample(this.pending)
    const sample = this.sample
    if (!sample) {
      this.pending = undefined
      return false
    }
    const { frame, base } = sample
    if (pathPending(sample.cue.scene) || (frame && sample.next && pathPending(sample.next.scene)))
      return false
    if (landscapes.shaders(frame?.settings ?? base)) return false
    // Pick up a cached B while A builds. Once A finishes, it replaces
    // B in the worker’s only slot.
    const primary = this.terrain.read(frame?.settings ?? base)
    const blending = frame && !frame.complete && isBlend(frame.mode)
    const partner = blending ? this.terrain.read(frame.target) : undefined
    if (!primary || (blending && (!partner || landscapes.shaders(frame.target)))) return false
    this.prepared = { sample, primary, partner }
    return true
  }

  draw(source: Renderer, output: GPUTexture, device: GPUDevice, display?: DisplayPass, liveBlackout = 0) {
    if (!this.prepared) return
    const { sample, primary, partner } = this.prepared
    this.pending = undefined
    const { cue, base, offset, frame } = sample
    const stage = this.stage
    const settings = frame?.settings ?? base
    const renderer = stage.renderer ?? source.preview(output.format, this.budget.render(settings), primary)
    if (!stage.renderer) stage.attach(renderer)
    if (cue !== this.showing || !frame || frame.swap) stage.cancel()
    this.showing = cue
    // A cut may be crossed repeatedly in either direction. Set both clocks
    // explicitly and never promote or tear down the user's renderer.
    if (frame && !frame.complete) stage.transition(frame.swap ? { ...frame, swap: false } : frame, partner)
    positionShot(stage, this.path, cue, base, offset, frame, sample.previous)
    const live = renderSettings(settings, stage.sim)
    renderer.syncTerrain(live, stage.sim, fieldKey(live) === fieldKey(settings) ? primary : undefined)
    const path = savedPath(cue.scene)
    const start = frame && savedPath(sample.next?.scene)?.[0]
    const eye = frame?.swap ? start : path && pose(path, Math.min(cue.hold, offset))
    stage.camera.update(output.width / output.height, live.fov, 0, live, stage.sim.terrain, stage.sim, eye)
    stage.incomingPose = start
    stage.liveBlackout = liveBlackout
    stage.blackout = sample.blackout
    stage.draw(output, live, 0, 0, 0, 1, display)
    // A large editor can cover most of the shot. Reuse its final pixels in
    // the inspector without another scene render, CPU readback or frame loop.
    const program = sample.blackout || liveBlackout ? output : (display?.image ?? output)
    if (this.screen && this.monitor?.paint(device, program, true)) this.screen.hidden = false
    return frame
  }

  destroy() {
    this.terrain.release()
    this.pending = undefined
    this.monitor?.close()
    if (this.screen) this.screen.hidden = true
    this.stage.destroy()
  }
}
