import type { LoupeFeed } from '@waterfallsim/studio/graphics/loupe'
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
  private last = -Infinity
  private failed = false
  deferred = false
  constructor(
    canvas: HTMLCanvasElement,
    private readonly shape: 'wide' | 'source' = 'wide',
    readonly preview = false,
  ) {
    this.display = new InstrumentDisplay(canvas, 'Stage video', shader, {
      constants: { targetAspect: shape === 'wide' ? 16 / 9 : 0 },
    })
  }
  paint(device: GPUDevice, texture: GPUTexture, force: boolean) {
    if (this.failed) return
    // Wall milliseconds throttle only the viewfinder. Skipping its draw leaves
    // scene time, recording and the feedback clocks running.
    this.deferred = !force && performance.now() - this.last < 1000 / 24
    if (this.deferred) return
    try {
      const scale = this.shape === 'source' ? 640 / Math.max(texture.width, texture.height) : 0
      const width = scale ? Math.max(1, Math.round(texture.width * scale)) : 640
      const height = scale ? Math.max(1, Math.round(texture.height * scale)) : 360
      this.display.draw(device, texture, width, height, false)
      this.last = performance.now()
      return true
    } catch {
      this.failed = true
      this.close()
    }
  }
  close(keep = false) {
    this.display.close(keep)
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
