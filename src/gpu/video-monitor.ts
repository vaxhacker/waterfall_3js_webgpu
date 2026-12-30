import type { LoupeFeed } from '@waterfallsim/studio/graphics/loupe'
import type { PineShot } from '@waterfallsim/studio/graphics/pine-monitor'
import type { PalmShot } from '@waterfallsim/studio/graphics/palm-monitor'
import type { MossShot } from '@waterfallsim/studio/graphics/moss-monitor'
import type { OutfallShot } from '@waterfallsim/studio/graphics/outfall-monitor'
import type { MoonfallShot } from '@waterfallsim/studio/graphics/moonfall-monitor'
import type { MudShot } from '@waterfallsim/studio/graphics/mud-monitor'
import type { DeerShot } from '@waterfallsim/studio/graphics/deer-monitor'
import type { TreeShot } from '@waterfallsim/studio/graphics/christmas/monitor'
import type { PoppyShot } from '@waterfallsim/studio/graphics/poppy-monitor'
import type { RedwoodShot } from '@waterfallsim/studio/graphics/redwood-monitor'
import type { SceneView } from '@waterfallsim/studio/graphics/scene-monitor'
import type { FaceShot } from '@waterfallsim/studio/graphics/face-monitor'
import type { ShroomShot } from '@waterfallsim/studio/graphics/shroom-monitor'
import type { TankShot } from '@waterfallsim/studio/graphics/tank-monitor'
import { InstrumentDisplay } from '@waterfallsim/studio/graphics/instrument-display'
import shader from './monitors/video.wgsl'

export type VideoFeed = (
  canvas: HTMLCanvasElement,
  view?:
    | LoupeFeed
    | SceneView
    | PoppyShot
    | PineShot
    | PalmShot
    | MossShot
    | DeerShot
    | RedwoodShot
    | TreeShot
    | MoonfallShot
    | FaceShot
    | ShroomShot
    | TankShot
    | MudShot
    | OutfallShot,
) => () => void

// The input has already gone through the camera, grade, sensor and film.
// Wide scopes letterbox internally. A responsive viewfinder keeps the
// texture's own aspect ratio so CSS can fit it to the panel in one step.
export class VideoMonitor {
  private readonly display: InstrumentDisplay
  private readonly router: boolean
  private last = -Infinity
  private failedDevice: GPUDevice | undefined
  deferred = false
  constructor(
    canvas: HTMLCanvasElement,
    private readonly shape: 'wide' | 'source' = 'wide',
    readonly preview = false,
  ) {
    this.router = preview || canvas.dataset?.programBus !== undefined
    this.display = new InstrumentDisplay(canvas, 'Stage video', shader, {
      constants: { targetAspect: shape === 'wide' ? 16 / 9 : 0 },
    })
  }
  paint(device: GPUDevice, texture: GPUTexture, force: boolean) {
    if (this.failedDevice === device) return
    this.failedDevice = undefined
    // Wall milliseconds throttle only the viewfinder. Skipping its draw leaves
    // scene time, recording and the feedback clocks running.
    this.deferred = !force && performance.now() - this.last < 1000 / (this.router ? 20 : 24)
    if (this.deferred) return
    try {
      const scale = this.shape === 'source' ? 640 / Math.max(texture.width, texture.height) : 0
      const width = scale ? Math.max(1, Math.round(texture.width * scale)) : this.router ? 384 : 640
      const height = scale ? Math.max(1, Math.round(texture.height * scale)) : this.router ? 216 : 360
      this.display.draw(device, texture, width, height, false)
      this.last = performance.now()
      return true
    } catch {
      this.close()
      // A suspended canvas or lost device can recover on the next visit.
      // Avoid retrying a broken connection on every animation frame.
      this.failedDevice = device
    }
  }
  close(keep = false) {
    this.display.close(keep)
    this.failedDevice = undefined
    // Reopening after a fold or a visibility change draws at once.
    this.last = -Infinity
    this.deferred = false
  }
}

/** A capture stream retains its original canvas. Switch its input on the
 * GPU while recording without replacing the MediaRecorder or audio track. */
export class VideoRecorderFeed {
  readonly canvas = document.createElement('canvas')
  private readonly display: InstrumentDisplay

  constructor(width: number, height: number) {
    this.canvas.width = width
    this.canvas.height = height
    // Instant replay keeps recording through a rotation. Fit each source
    // into the original frame without stretching it or changing the stream.
    this.display = new InstrumentDisplay(this.canvas, 'VR-85 recorder', shader, {
      constants: { targetAspect: width / height },
    })
  }
  paint(device: GPUDevice, source: GPUTexture) {
    this.display.draw(device, source, this.canvas.width, this.canvas.height, false)
  }
  close() {
    this.display.close()
  }
}
