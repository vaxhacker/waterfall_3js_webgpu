import type { SceneCrop } from '@waterfallsim/studio/scene/scene-crop'
import { logger } from '@waterfallsim/studio/scene/event-log'
import { InstrumentDisplay } from '@waterfallsim/studio/graphics/instrument-display'
import code from './moonfall.wgsl'

/** The light of the moon on the example, as the trims set it. */
export interface MoonfallLight {
  /** The colour of moonlight times its strength. Black is a night without it. */
  color: readonly [number, number, number]
  mist: number
  bow: number
  glint: number
}

/** What a window asks for with every picture of its example waterfall. */
export interface MoonfallShot {
  readonly moonfall: 'example'
  /** Three stills of one waterfall under each other: without the moon, in
   * moonlight, and white where water falls. */
  readonly source: string
  light(): MoonfallLight
  /** The part of a still, and the size of the canvas in device pixels.
   * Nothing is drawn without a size. */
  cut(): SceneCrop & { across: number; down: number }
  drawn(): void
  failed(): void
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}

const fastest = 24
/** The longest side that is worth drawing: the stills have no more detail. */
const longest = 1920
/** Seconds after which every movement in the shader is back where it began.
 * Windows stay open for days, and a longer clock would lose its fractions. */
export const moonfallLoop = 12800
/** Milliseconds before a picture that did not load is asked for again. */
const patience = 10_000

/** One waterfall by night that is the same over every scene. The moon lights
 * it the way the trims say, and its water keeps falling. Nothing here looks at
 * the running scene, which only lends its clock. */
export class MoonfallMonitor {
  private readonly display: InstrumentDisplay
  private readonly params = new Float32Array(12)
  private device: GPUDevice | undefined
  private stills: GPUTexture | undefined
  private loading = false
  private retry = -Infinity
  private stopped = false
  /** Seconds the water has fallen. */
  private time = 0
  private last = -Infinity
  /** A resting scene owes this window its final picture. */
  deferred = false

  constructor(
    canvas: HTMLCanvasElement,
    private readonly shot: MoonfallShot,
  ) {
    this.display = new InstrumentDisplay(canvas, 'Moonlit falls', code)
  }

  paint(device: GPUDevice, force: boolean, paused: boolean) {
    if (this.stopped) return
    if (this.device !== device) this.release()
    this.device = device
    if (!this.stills) {
      if (performance.now() >= this.retry) void this.load(device)
      return
    }
    const now = performance.now()
    this.deferred = !force && now - this.last < 1000 / fastest
    if (this.deferred) return
    const { x, y, width, height, across, down } = this.shot.cut()
    if (!(across > 0 && down > 0)) return
    // A window that was away goes on where it stopped.
    if (!paused) this.time = (this.time + Math.min(0.1, Math.max(0, (now - this.last) / 1000))) % moonfallLoop
    try {
      const { color, mist, bow, glint } = this.shot.light(),
        scale = Math.min(1, longest / Math.max(across, down))
      this.params.set([x, y, width, height, ...color, this.time, mist, bow, glint, 0])
      this.display.draw(
        device,
        this.stills,
        Math.max(1, Math.round(across * scale)),
        Math.max(1, Math.round(down * scale)),
        true,
        { params: this.params },
      )
      this.last = now
      this.shot.drawn()
    } catch (error) {
      this.fail(error)
    }
  }

  private async load(device: GPUDevice) {
    if (this.loading) return
    this.loading = true
    try {
      const answer = await fetch(this.shot.source, { signal: AbortSignal.timeout(15_000) })
      if (!answer.ok) throw Error(`The stills answered ${answer.status}`)
      const image = await createImageBitmap(await answer.blob(), { premultiplyAlpha: 'none' }),
        size = [image.width, image.height]
      // The window may have closed, or the graphics card gone, in the meantime.
      if (this.device === device) {
        this.stills = device.createTexture({
          label: 'Moonlit falls',
          size,
          format: 'rgba8unorm',
          usage:
            GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
        })
        device.queue.copyExternalImageToTexture({ source: image }, { texture: this.stills }, size)
        this.shot.refresh?.()
      }
      image.close()
    } catch (error) {
      // Only a lost download. The sky and the moon stay, and the next try may do.
      logger('Graphics').warn('The moonlit falls did not load', error)
      this.retry = performance.now() + patience
    } finally {
      this.loading = false
    }
  }
  private fail(error: unknown) {
    logger('Graphics').warn('The moonlit falls stopped', error)
    this.stopped = true
    this.close()
    this.shot.failed()
  }

  private release() {
    this.stills?.destroy()
    this.stills = this.device = undefined
  }
  close(keep = false) {
    this.display.close(keep)
    this.release()
    this.last = this.retry = -Infinity
    this.deferred = false
  }
}
