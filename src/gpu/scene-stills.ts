import { preset, type Settings } from '@waterfallsim/studio/scene/settings'
import { advanceLive, liveSettings } from '@waterfallsim/studio/scene/modulation'
import { stillTime } from '@waterfallsim/studio/scene/still-time'
import { STEP, type Simulation } from '@waterfallsim/studio/scene/dynamics'
import { Stage } from '@waterfallsim/studio/graphics/stage'
import type { Miniatures } from '@waterfallsim/studio/graphics/landscape-worker'
import type { Renderer } from '@waterfallsim/studio/graphics/renderer'

const width = 256
const height = 144
interface Opening {
  readonly index: number
  receive?: (texture?: GPUTexture) => void
}

// Preview simulations start at the shot's chosen time but with no history.
// Give the first automatic throw time to land on the prepared terrain.
// Its travelling rings live on the CPU. Don't replay the old impulses
// together on the first GPU step or advance the camera and signal clocks.
export function warmSkipPreview(sim: Simulation, s: Settings) {
  if (!s.autoSkip || sim.time < STEP) return
  const opening = sim.time
  const ticks = Math.floor(Math.min(opening, 1 / 3) / STEP)
  sim.time -= ticks * STEP
  for (let i = 0; i < ticks; i++) sim.tick(s)
  sim.time = opening
  sim.impacts.length = 0
}

/** Render authored openings, including shaders and camera paths, with the
 * same resources as hover previews. Only one readback can be in flight.
 * The user’s camera, simulation, history and clipboard remain untouched. */
export class SceneStills {
  private opening: Opening | undefined
  private stage: Stage | undefined
  private output: GPUTexture | undefined
  private transfer: GPUBuffer | undefined
  private canvas: HTMLCanvasElement | undefined
  private releaseTimer = 0
  private stopped = false

  constructor(
    private readonly device: GPUDevice,
    private readonly format: GPUTextureFormat,
    private readonly scenery: Miniatures,
    private readonly budget?: import('@waterfallsim/studio/scene/device-budget').DeviceBudget,
  ) {}

  // A detail preview may already be building the requested opening. Only
  // copy its first frame on a cache miss while the card is still visible.
  watch(index: number) {
    this.opening?.receive?.()
    const opening: Opening = { index }
    this.opening = opening
    return (texture?: GPUTexture) => {
      if (this.opening !== opening) return
      this.opening = undefined
      opening.receive?.(texture)
    }
  }

  private waitForFrame(opening: Opening, index: number, signal: AbortSignal) {
    return new Promise<Blob | undefined>(resolve => {
      const abort = () => {
        delete opening.receive
        resolve(undefined)
      }
      signal.addEventListener('abort', abort, { once: true })
      opening.receive = texture => {
        signal.removeEventListener('abort', abort)
        // Submit the copy synchronously, before the canvas gets presented.
        resolve(texture && opening.index === index ? this.read(texture, signal) : undefined)
      }
    })
  }

  async draw(index: number, signal: AbortSignal, parent: Renderer): Promise<Blob | undefined> {
    clearTimeout(this.releaseTimer)
    try {
      if (this.stopped || signal.aborted) return
      if (this.opening) {
        // On a cache hit the next miss is often a neighboring card. Let
        // playback submit first before giving that card a turn on the GPU.
        const image = await this.waitForFrame(this.opening, index, signal)
        if (image || this.stopped || signal.aborted) return image
      }
      this.stage ??= new Stage()
      const stage = this.stage
      const { camera, sim } = stage
      sim.clear()
      const base: Settings = { ...preset(index), quality: 'Low', hdr: false }
      sim.time = sim.signalTime = stillTime(base)
      const state = liveSettings(base, sim)
      const settings = this.budget?.render(state) ?? state
      // Start the textures while the worker builds the small mesh. A card
      // never draws the full-size renderer or blends from the previous card.
      parent.prefetch(settings, false)
      const prepared = stage.renderer?.matches(settings)
        ? undefined
        : await this.scenery.build(settings, signal)
      if (this.stopped || signal.aborted) return
      // Worker-less offline browsers fall back to the same miniature mesh.
      if (!stage.renderer) stage.attach(parent.preview(this.format, settings, prepared))
      else stage.renderer.clear()
      stage.renderer!.syncTerrain(settings, sim, prepared)
      await stage.renderer?.prefetch(settings, 'cut')
      if (this.stopped || signal.aborted) return
      warmSkipPreview(sim, settings)
      const steps = advanceLive(sim, 1 / 60, base, settings)
      camera.frame(settings)
      camera.arrival = settings.settle
      camera.reducedMotion = true
      camera.update(width / height, settings.fov, 0, settings, sim.terrain, sim)
      this.output ??= this.device.createTexture({
        label: 'Library still',
        size: [width, height],
        format: this.format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
      })
      stage.renderer!.render(this.output, camera, sim, settings, steps)
      // A cold herd requests its meshes during the first draw. Gather again
      // at the same instant, without repeating water steps or advancing time.
      const herd = stage.renderer!.deer
      if (herd?.arriving) {
        const ready = herd.arrival
        if (ready && !signal.aborted) {
          // Scrolling away frees the next card without cancelling shared meshes.
          let cancel!: () => void
          const cancelled = new Promise<void>(resolve => {
            cancel = resolve
          })
          signal.addEventListener('abort', cancel, { once: true })
          try {
            await Promise.race([ready, cancelled])
          } finally {
            signal.removeEventListener('abort', cancel)
          }
        }
        if (this.stopped || signal.aborted) return
        stage.renderer!.render(this.output, camera, sim, settings, 0)
        if (herd.arriving) return
      }
      return await this.read(this.output, signal)
    } finally {
      if (!this.stopped) this.releaseTimer = window.setTimeout(() => this.release(), 3500)
    }
  }

  private async read(texture: GPUTexture, signal: AbortSignal): Promise<Blob | undefined> {
    // Both the 256px tile and the 384px detail have 256-byte aligned rows.
    const stride = texture.width * 4
    const size = stride * texture.height
    if (!this.transfer || this.transfer.size < size) {
      this.transfer?.destroy()
      this.transfer = this.device.createBuffer({
        label: 'Library pixels',
        size,
        usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
      })
    }
    const transfer = this.transfer
    const command = this.device.createCommandEncoder()
    command.copyTextureToBuffer({ texture }, { buffer: transfer, bytesPerRow: stride }, [
      texture.width,
      texture.height,
    ])
    this.device.queue.submit([command.finish()])
    await transfer.mapAsync(GPUMapMode.READ)
    try {
      if (this.stopped || signal.aborted) return
      this.canvas ??= Object.assign(document.createElement('canvas'), { width, height })
      const canvas = this.canvas
      const brush = canvas.getContext('2d', { alpha: false })
      if (!brush) return
      const pixels = new Uint8ClampedArray(transfer.getMappedRange(0, size))
      if (this.format === 'bgra8unorm') {
        for (let i = 0; i < pixels.length; i += 4) {
          const b = pixels[i]!
          pixels[i] = pixels[i + 2]!
          pixels[i + 2] = b
        }
      }
      const image = new ImageData(pixels, texture.width, texture.height)
      if (texture.width === width && texture.height === height) brush.putImageData(image, 0, 0)
      else {
        const scaled = await createImageBitmap(image, { resizeWidth: width, resizeHeight: height })
        if (!this.stopped && !signal.aborted) brush.drawImage(scaled, 0, 0)
        scaled.close()
        if (this.stopped || signal.aborted) return
      }
      return new Promise(resolve => canvas.toBlob(blob => resolve(blob ?? undefined), 'image/webp', 0.91))
    } finally {
      transfer.unmap()
    }
  }
  private release() {
    clearTimeout(this.releaseTimer)
    this.stage?.destroy()
    this.stage = undefined
    this.output?.destroy()
    this.output = undefined
    this.transfer?.destroy()
    this.transfer = undefined
    this.canvas = undefined
  }
  dispose() {
    this.stopped = true
    this.opening?.receive?.()
    this.opening = undefined
    this.release()
  }
}
