/**
 * The last pass over a finished picture: strobe, mosaic, paint, copies of
 * itself and the levels of the signal. A scene that leaves them alone never
 * creates any of this.
 */
import { photoWindow, type FilmOffset, type PhotoPlan } from '@waterfallsim/studio/scene/photo'
import { videoEffectUniforms, type VideoEffectValues } from '@waterfallsim/studio/scene/video-effects'
import source from './video-effects.wgsl'

const FLOAT = 'rgba16float'
type Library = {
  module: GPUShaderModule
  layout: GPUBindGroupLayout
  pipelines: Map<string, GPURenderPipeline>
}
const libraries = new WeakMap<GPUDevice, Library>()
function library(device: GPUDevice) {
  let known = libraries.get(device)
  if (!known) {
    const texture = { sampleType: 'float' } as const,
      visibility = GPUShaderStage.FRAGMENT
    known = {
      module: device.createShaderModule({ label: 'Video effects', code: source }),
      layout: device.createBindGroupLayout({
        label: 'Video effects',
        entries: [
          { binding: 0, visibility, texture },
          { binding: 1, visibility, texture },
          { binding: 2, visibility, sampler: {} },
          { binding: 3, visibility, buffer: {} },
        ],
      }),
      pipelines: new Map(),
    }
    libraries.set(device, known)
  }
  return known
}

export class VideoEffects {
  private readonly uniform: GPUBuffer
  private readonly sampler: GPUSampler
  private picture: GPUTexture | undefined
  private readonly images: { still?: GPUTexture; copies?: [GPUTexture, GPUTexture] } = {}
  /** When the strobe took the picture it holds, and when the last one was drawn. */
  private taken = -Infinity
  private last: number | undefined
  /** How far the newest copy went from the one before it. */
  private step = 0

  constructor(private readonly device: GPUDevice) {
    this.sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' })
    this.uniform = device.createBuffer({
      label: 'Video effects',
      size: 64,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
  }
  private texture(label: string, width: number, height: number) {
    return this.device.createTexture({
      label,
      size: [width, height],
      format: FLOAT,
      usage:
        GPUTextureUsage.RENDER_ATTACHMENT |
        GPUTextureUsage.TEXTURE_BINDING |
        GPUTextureUsage.COPY_SRC |
        GPUTextureUsage.COPY_DST,
    })
  }
  /** It holds pictures of a scene. */
  get busy() {
    return !!(this.picture || this.images.still || this.images.copies)
  }
  private fits(texture: GPUTexture | undefined, { width, height }: GPUTexture) {
    return texture?.width === width && texture.height === height
  }
  /** Where the scene draws its finished picture instead of on the output. The
   * still and the copies of another size go on until new ones take their place. */
  input(output: GPUTexture) {
    if (this.picture && this.fits(this.picture, output)) return this.picture
    this.releaseInput()
    this.picture = this.texture('Video signal', output.width, output.height)
    return this.picture
  }
  releaseInput() {
    this.picture?.destroy()
    this.picture = undefined
  }
  private pipeline(format: GPUTextureFormat, keeps: boolean) {
    const { module, layout, pipelines } = library(this.device),
      key = `${format} ${keeps}`
    let pipeline = pipelines.get(key)
    if (!pipeline) {
      pipeline = this.device.createRenderPipeline({
        label: 'Video effects',
        layout: this.device.createPipelineLayout({ bindGroupLayouts: [layout] }),
        vertex: { module, entryPoint: 'signalVS' },
        fragment: {
          module,
          entryPoint: keeps ? 'copiesFS' : 'signalFS',
          targets: [{ format }, ...(keeps ? [{ format: FLOAT } as const] : [])],
        },
      })
      pipelines.set(key, pipeline)
    }
    return pipeline
  }
  /** `time` is the clock of the scene in seconds. While it stands, every edit
   * shows at once and the copies stay where they are. A photo has no time, so
   * it has neither strobe nor copies. */
  draw(
    cmd: GPUCommandEncoder,
    output: GPUTexture,
    s: VideoEffectValues,
    time: number | undefined,
    paused: boolean,
    {
      film,
      ends = {},
    }: {
      film?: { plan: PhotoPlan; offset: FilmOffset } | undefined
      ends?: Partial<GPURenderPassDescriptor>
    } = {},
  ) {
    const images = this.images,
      picture = this.picture!,
      { width, height } = picture
    const passed = time === undefined || this.last === undefined ? 0 : time - this.last
    // Another scene or a restart sets the clock back.
    if (passed < 0) this.forget()
    if (time !== undefined) this.last = time

    let shown = picture
    if (s.vtStrobe > 0 && time !== undefined && !paused) {
      let { still } = images
      if (!still || time - this.taken >= s.vtStrobe || time < this.taken) {
        if (!still || !this.fits(still, picture)) {
          still?.destroy()
          still = images.still = this.texture('Strobe still', width, height)
        }
        cmd.copyTextureToTexture({ texture: picture }, { texture: still }, [width, height])
        this.taken = time
      }
      shown = still
    } else if (time !== undefined && !(s.vtStrobe > 0)) {
      images.still?.destroy()
      delete images.still
      this.taken = -Infinity
    }

    const feeds = s.vtFeedback > 0 && time !== undefined
    if (!feeds && time !== undefined && images.copies) {
      for (const copy of images.copies) copy.destroy()
      delete images.copies
    }
    const fresh = feeds && !images.copies
    if (fresh)
      images.copies = [
        this.texture('Video copies', width, height),
        this.texture('Video copies', width, height),
      ]
    // Strobe holds the input picture. Feedback remembers the processed output.
    const keeps = feeds && (passed > 0 || fresh)
    // The exponent counts sixtieths of a second. A flash fading into black at 80%
    // leaves .8^6 ≈ .262 after 100 ms, in one step or six. A single one-second
    // stall also leaves .262 because of the six-step cap.
    if (keeps) this.step = Math.min(6, Math.max(0, passed) * 60)
    if (keeps && !this.fits(images.copies![1], picture)) {
      images.copies![1].destroy()
      images.copies![1] = this.texture('Video copies', width, height)
    }
    // A new frame reads newest, writes older and swaps them. Repainting reads
    // older without swapping. Changing feedback from 80% to 50% and back while
    // paused restores the original trail, however many times the slider moved.
    const [newest, older] = images.copies ?? [picture, picture]
    // No time has passed: draw the newest copy again from the one before it.
    const past = !feeds ? picture : keeps ? newest : older

    // Use the full exposure aspect for square tiles and rotations. Only the final
    // lookup in video-effects.wgsl maps those coordinates to this photo tile.
    const { width: whole, height: tall } = film?.plan ?? picture
    const values = videoEffectUniforms(s, whole / tall, this.step)
    if (!feeds) values[2] = 0
    this.device.queue.writeBuffer(this.uniform, 0, new Float32Array([...values, ...photoWindow(film)]))
    const { layout } = library(this.device)
    const group = this.device.createBindGroup({
      layout,
      entries: [
        { binding: 0, resource: shown.createView() },
        { binding: 1, resource: past.createView() },
        { binding: 2, resource: this.sampler },
        { binding: 3, resource: { buffer: this.uniform } },
      ],
    })
    const target = (texture: GPUTexture) =>
      ({ view: texture.createView(), loadOp: 'clear', storeOp: 'store' }) as const
    const pass = cmd.beginRenderPass({
      ...ends,
      label: 'Video effects',
      colorAttachments: [target(output), ...(keeps ? [target(older)] : [])],
    })
    pass.setPipeline(this.pipeline(output.format, keeps))
    pass.setBindGroup(0, group)
    pass.draw(3)
    pass.end()
    if (keeps) images.copies = [older, newest]
  }
  /** A new scene starts without the pictures of the one before. */
  forget() {
    const { images } = this
    images.still?.destroy()
    for (const copy of images.copies ?? []) copy.destroy()
    delete images.still
    delete images.copies
    this.resume()
  }
  /** Go on in another world of a blend, which has a clock of its own. */
  resume() {
    this.taken = -Infinity
    this.last = undefined
  }
  /** Nothing to do. Give the memory back. */
  rest() {
    this.forget()
    this.releaseInput()
  }
  destroy() {
    this.rest()
    this.uniform.destroy()
  }
}
