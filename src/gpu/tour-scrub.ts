import type { DeviceBudget } from '../sim/device-budget'
import { renderSettings } from '../sim/modulation'
import type { Settings } from '../sim/settings'
import { ShotPath } from '../sim/shot'
import { positionShot, TourCursor, type TourPosition } from '../sim/tour-scrub'
import type { Cue } from '../sim/tours'
import type { Renderer } from './renderer'
import { Stage } from './stage'
import { VideoMonitor } from './video-monitor'

/** Borrow the live renderer's immutable assets, never its clocks, cameras,
 * wave grid or transition. A cancelled drag can return to that exact frame. */
export class TourScrub {
  private readonly cursor: TourCursor
  private readonly path = new ShotPath()
  private readonly stage: Stage
  private readonly monitor?: VideoMonitor
  private showing?: Cue
  pending: TourPosition | undefined

  constructor(
    private readonly budget: DeviceBudget, display: Settings, reducedMotion: boolean,
    readonly screen?: HTMLCanvasElement,
  ) {
    if (screen) this.monitor = new VideoMonitor(screen, 'source')
    this.cursor = new TourCursor(display)
    this.stage = new Stage(budget)
    this.stage.camera.reducedMotion = reducedMotion
    this.stage.sim.paused = true
  }

  draw(source: Renderer, output: GPUTexture, device: GPUDevice) {
    const sample = this.pending && this.cursor.sample(this.pending)
    this.pending = undefined
    if (!sample) return
    const { cue, base, offset, frame } = sample
    const stage = this.stage
    const settings = frame?.settings ?? base
    const renderer = stage.renderer ?? source.preview(output.format, this.budget.render(settings))
    if (!stage.renderer) stage.attach(renderer)
    if (cue !== this.showing || !frame || frame.swap) stage.cancel()
    this.showing = cue
    // A cut may be crossed repeatedly in either direction. Set both clocks
    // explicitly and never promote or tear down the user's renderer.
    if (frame && !frame.complete) stage.transition(frame.swap ? { ...frame, swap: false } : frame)
    positionShot(stage, this.path, cue, base, offset, frame)
    const live = renderSettings(settings, stage.sim)
    renderer.syncTerrain(live, stage.sim)
    stage.camera.update(output.width / output.height, live.fov, 0, live, stage.sim.terrain, stage.sim)
    stage.draw(output, live, 0, 0, 0)
    // A large editor can cover most of the shot. Reuse its final pixels in
    // the inspector without another scene render, CPU readback or frame loop.
    if (this.screen && this.monitor?.paint(device, output, true)) this.screen.hidden = false
    return frame
  }

  destroy() {
    this.monitor?.close()
    if (this.screen) this.screen.hidden = true
    this.stage.destroy()
  }
}
