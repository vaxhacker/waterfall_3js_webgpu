import { logger } from '@waterfallsim/studio/scene/event-log'
import { InstrumentDisplay } from '@waterfallsim/studio/graphics/instrument-display'
import shader from './monitors/sky.wgsl'

/** A view of the reflection source, before terrain, camera and film.
 * The same equirectangular bounds drive the screen and its handles. */
export const skyTop = 90
export const skySpan = 108

export interface SkyFrame {
  revision: number
  azimuth: number
  elevation: number
  rotation: number
  heading: number
}

export type SkyFeed = (monitor: SkyMonitor) => () => void

/** Owned by the visible instrument. No new device, readback, animation
 * timer or scene pass. A held frame is drawn once, including on open. */
export class SkyMonitor {
  private readonly display: InstrumentDisplay
  private source?: GPUTexture
  private frame?: SkyFrame
  private revision = -1
  private heading = 0
  private last = -Infinity
  private failed = false
  deferred = false

  constructor(
    canvas: HTMLCanvasElement,
    private readonly update: (frame?: SkyFrame) => void,
  ) {
    this.display = new InstrumentDisplay(canvas, 'Sky monitor', shader, {
      constants: { skyScale: skySpan / 180 },
    })
  }

  paint(device: GPUDevice, texture: GPUTexture, frame: SkyFrame, force: boolean) {
    if (this.failed) return
    this.deferred = false
    if (this.source === texture && this.frame === frame) {
      if (this.revision === frame.revision) {
        if (this.heading !== frame.heading) {
          this.heading = frame.heading
          this.update({ ...frame })
        }
        return
      }
      this.deferred = !force && performance.now() - this.last < 42
      if (this.deferred) return
    }
    try {
      this.display.draw(device, texture, texture.width, Math.round((texture.width * skySpan) / 360), true)
      this.source = texture
      this.frame = frame
      this.revision = frame.revision
      this.heading = frame.heading
      this.last = performance.now()
    } catch (error) {
      logger('Graphics').warn('The sky view stopped', error)
      // Losing a secondary canvas must not stop the waterfall.
      this.close()
      this.failed = true
      this.update()
      return
    }
    this.update({ ...frame })
  }

  close() {
    this.display.close()
    this.deferred = false
    delete this.source
    delete this.frame
  }
}
