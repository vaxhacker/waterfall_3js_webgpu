/**
 * The last pass over a finished picture: strobe, mosaic, paint, copies of
 * itself and the levels of the signal. A scene that leaves them alone never
 * creates any of this.
 */
import type { Settings } from '../sim/settings'
import { videoEffectUniforms } from '../sim/video-effects'
import source from './video-effects.wgsl'

const FLOAT = 'rgba16float'
type Library = { module: GPUShaderModule; layout: GPUBindGroupLayout; pipelines: Map<string, GPURenderPipeline> }
const libraries = new WeakMap<GPUDevice, Library>()
function library(device: GPUDevice) {
  let known = libraries.get(device)
  if (!known) {
    const texture = { sampleType: 'float' } as const, visibility = GPUShaderStage.FRAGMENT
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
  private images: { picture: GPUTexture; still?: GPUTexture; copies?: [GPUTexture, GPUTexture] } | undefined
  /** When the strobe took the picture it holds, and when the last one was drawn. */
  private taken = -Infinity
  private last: number | undefined

  constructor(private readonly device: GPUDevice) {
    this.sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' })
    this.uniform = device.createBuffer({
      label: 'Video effects',
      size: 48,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
  }
  private texture(label: string, width: number, height: number) {
    return this.device.createTexture({
      label,
      size: [width, height],
      format: FLOAT,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC | GPUTextureUsage.COPY_DST,
    })
  }
  /** Where the scene draws its finished picture instead of on the output. */
  input({ width, height }: GPUTexture) {
    const { images } = this
    if (images?.picture.width === width && images.picture.height === height) return images.picture
    this.rest()
    this.images = { picture: this.texture('Video signal', width, height) }
    return this.images.picture
  }
  private pipeline(format: GPUTextureFormat, keeps: boolean) {
    const { module, layout, pipelines } = library(this.device), key = `${format} ${keeps}`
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
  /** `time` is the clock of the scene in seconds. In a pause every edit shows
   * at once and the copies stay where they are. A photo has no time, so it has
   * neither strobe nor copies. */
  draw(cmd: GPUCommandEncoder, output: GPUTexture, s: Settings, time: number | undefined, paused: boolean, ends: Partial<GPURenderPassDescriptor> = {}) {
    const images = this.images!, { picture } = images, { width, height } = picture
    const passed = time === undefined || this.last === undefined ? 0 : time - this.last
    // Another scene or a restart sets the clock back.
    if (passed < 0) this.forget()
    if (time !== undefined) this.last = time

    let shown = picture
    if (s.vtStrobe > 0 && time !== undefined && !paused) {
      images.still ??= this.texture('Strobe still', width, height)
      if (time - this.taken >= s.vtStrobe || time < this.taken) {
        cmd.copyTextureToTexture({ texture: picture }, { texture: images.still }, [width, height])
        this.taken = time
      }
      shown = images.still
    } else if (!(s.vtStrobe > 0)) {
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
    if (fresh) images.copies = [this.texture('Video copies', width, height), this.texture('Video copies', width, height)]
    const [past, next] = images.copies ?? [picture, picture]

    const step = Math.min(6, Math.max(0, passed) * 60)
    const values = videoEffectUniforms(feeds ? s : { ...s, vtFeedback: 0 }, width / height, step)
    this.device.queue.writeBuffer(this.uniform, 0, new Float32Array(values))
    const keeps = feeds && (passed > 0 || fresh), { layout } = library(this.device)
    const group = this.device.createBindGroup({
      layout,
      entries: [
        { binding: 0, resource: shown.createView() },
        { binding: 1, resource: (feeds ? past : picture).createView() },
        { binding: 2, resource: this.sampler },
        { binding: 3, resource: { buffer: this.uniform } },
      ],
    })
    const target = (texture: GPUTexture) => ({ view: texture.createView(), loadOp: 'clear', storeOp: 'store' }) as const
    const pass = cmd.beginRenderPass({
      ...ends,
      label: 'Video effects',
      colorAttachments: [target(output), ...(keeps ? [target(next)] : [])],
    })
    pass.setPipeline(this.pipeline(output.format, keeps))
    pass.setBindGroup(0, group)
    pass.draw(3)
    pass.end()
    if (keeps) images.copies = [next, past]
  }
  /** A new scene starts without the pictures of the one before. */
  forget() {
    const { images } = this
    images?.still?.destroy()
    for (const copy of images?.copies ?? []) copy.destroy()
    if (images) this.images = { picture: images.picture }
    this.taken = -Infinity
    this.last = undefined
  }
  /** Nothing to do. Give the memory back. */
  rest() {
    this.forget()
    this.images?.picture.destroy()
    this.images = undefined
  }
  destroy() {
    this.rest()
    this.uniform.destroy()
  }
}
