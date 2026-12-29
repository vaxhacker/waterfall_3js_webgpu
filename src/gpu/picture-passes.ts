import type { Settings } from '@waterfallsim/studio/scene/settings'
import { tapeFrames, VideoTape } from '@waterfallsim/studio/scene/video-tape'
import { VideoMemory } from '@waterfallsim/studio/graphics/video-memory'
import { FLOAT } from '@waterfallsim/studio/graphics/vertex-layouts'
import source from './picture-passes.wgsl'

type Operation = 'pickup' | 'camera' | 'streak' | 'echo' | 'record'
const format = 'rgba8unorm'
const radians = Math.PI / 180

/** Two scratch surfaces already belong to the renderer. Reuse them for
 * every full-size pass. The only long-lived images belong to active effects. */
export class PicturePasses {
  private readonly module: GPUShaderModule
  private readonly sampler: GPUSampler
  private readonly pipelines = new Map<Operation, GPURenderPipeline>()
  private readonly motion: GPUBuffer
  private readonly delay: GPUBuffer
  private readonly previous = new VideoMemory()
  private send: GPUTexture | undefined
  private preview: GPUTexture | undefined
  private tape: { clock: VideoTape; texture: GPUTexture; w: number; h: number } | undefined

  constructor(private readonly device: GPUDevice) {
    this.module = device.createShaderModule({ label: 'Picture passes', code: source })
    this.sampler = device.createSampler({ minFilter: 'linear', magFilter: 'linear' })
    const flags = GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    this.motion = device.createBuffer({ label: 'Streaks', size: 80, usage: flags })
    this.delay = device.createBuffer({ label: 'Video delay', size: 80, usage: flags })
  }

  private draw(
    cmd: GPUCommandEncoder,
    op: Operation,
    input: GPUTexture,
    output: GPUTextureView,
    other?: GPUTextureView,
  ) {
    let pipeline = this.pipelines.get(op)
    if (!pipeline) {
      pipeline = this.device.createRenderPipeline({
        label: op,
        layout: 'auto',
        vertex: { module: this.module, entryPoint: 'quad' },
        fragment: {
          module: this.module,
          entryPoint: op,
          targets: [{ format: op === 'record' || op === 'camera' || op === 'pickup' ? format : FLOAT }],
        },
      })
      this.pipelines.set(op, pipeline)
    }
    const group = this.device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        ...(other ? [{ binding: 0, resource: { buffer: op === 'streak' ? this.motion : this.delay } }] : []),
        { binding: 1, resource: input.createView() },
        { binding: 2, resource: this.sampler },
        ...(other ? [{ binding: op === 'echo' ? 3 : 4, resource: other }] : []),
      ],
    })
    const pass = cmd.beginRenderPass({
      label: op,
      colorAttachments: [{ view: output, loadOp: 'clear', storeOp: 'store' }],
    })
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, group)
    pass.draw(3)
    pass.end()
  }

  blur(cmd: GPUCommandEncoder, src: GPUTexture, scratch: GPUTexture, s: Settings, time: number) {
    const { width, height } = src
    const ready = this.previous.prepare(this.device, width, height, time, !!s.lensMotion)
    const angle = s.lensBearing * radians
    this.device.queue.writeBuffer(
      this.motion,
      0,
      new Float32Array([
        s.lensDrag * Math.cos(angle),
        s.lensDrag * Math.sin(angle),
        s.lensRush / 100,
        s.lensTwirl * radians,
        ready ? s.lensMotion : 0,
      ]),
    )
    this.draw(cmd, 'streak', src, scratch.createView(), (this.previous.texture ?? src).createView())
    this.previous.capture(cmd, src, time)
    cmd.copyTextureToTexture({ texture: scratch }, { texture: src }, [width, height])
  }

  // Monitoring a different stage must never replace the delay's input.
  pickup(cmd: GPUCommandEncoder, src: GPUTexture, raw: boolean, target: 'send' | 'preview' = 'send') {
    const scale = Math.min(1, Math.sqrt(57600 / (src.width * src.height)))
    const w = Math.max(1, Math.floor(src.width * scale)),
      h = Math.max(1, Math.floor(src.height * scale))
    let image = this[target]
    if (image?.width !== w || image.height !== h) {
      image?.destroy()
      image = this[target] = this.device.createTexture({
        label: 'Router ' + target,
        format,
        size: [w, h],
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      })
    }
    this.draw(cmd, raw ? 'camera' : 'pickup', src, image.createView())
    return image
  }

  echo(cmd: GPUCommandEncoder, src: GPUTexture, out: GPUTexture, s: Settings, time: number) {
    const { width: w, height: h } = src
    if (!this.tape || this.tape.w !== w || this.tape.h !== h) {
      this.tape?.texture.destroy()
      // 97 layers at up to 320 x 180 pixels worth of storage (~21 MiB).
      const scale = Math.min(1, Math.sqrt(57600 / (w * h)))
      const texture = this.device.createTexture({
        label: 'VIDEODUB tape',
        format,
        size: [Math.max(1, Math.floor(w * scale)), Math.max(1, Math.floor(h * scale)), tapeFrames],
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      })
      this.tape = { clock: new VideoTape(), texture, w, h }
    }
    const { clock, texture } = this.tape
    const { taps, write } = clock.frame(s, time)
    this.device.queue.writeBuffer(
      this.delay,
      0,
      new Float32Array([
        Math.round(s.dubFolds),
        s.dubSpin * radians,
        w / h,
        0,
        s.dubMix / 100,
        s.dubFeedback / 100,
        0,
        0,
        ...taps,
      ]),
    )
    this.draw(cmd, 'echo', src, out.createView(), texture.createView({ dimension: '2d-array' }))
    if (write >= 0) {
      const slice = texture.createView({ dimension: '2d', baseArrayLayer: write, arrayLayerCount: 1 })
      const record = (feed: GPUTexture) => this.draw(cmd, 'record', feed, slice, out.createView())
      // Downstream sends are committed only after FX, never sampled by the
      // echo that produced them. The earliest read is the next frame.
      if (Math.round(s.routerSource) >= 3) return record
      record(Math.round(s.routerSource) && this.send ? this.send : src)
    }
  }

  release(keepMotion = false, keepTape = false, keepPreview = false) {
    if (!keepMotion) this.previous.destroy()
    if (!keepPreview) {
      this.preview?.destroy()
      this.preview = undefined
    }
    if (!keepTape) {
      this.tape?.texture.destroy()
      this.tape = undefined
      this.send?.destroy()
      this.send = undefined
    }
  }
  destroy() {
    this.release()
    this.motion.destroy()
    this.delay.destroy()
  }
}
