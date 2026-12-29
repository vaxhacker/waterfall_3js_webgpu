import type { VideoRoute } from '@waterfallsim/studio/scene/video-router'
import { FLOAT } from '@waterfallsim/studio/graphics/vertex-layouts'
import source from './picture-passes.wgsl'

/** Keep only the taps that survive a reuse of the renderer's two scratch
 * surfaces. No CPU readback, second scene render or unused six-image bank. */
export class VideoBus {
  private readonly plates = new Map<number, GPUTexture>()
  private readonly module: GPUShaderModule
  private readonly sampler: GPUSampler
  private readonly mix: GPUBuffer
  private readonly pipelines = new Map<string, GPURenderPipeline>()
  private returned = -Infinity
  private output: GPUTexture | undefined
  private route!: VideoRoute
  private time = 0

  constructor(private readonly device: GPUDevice) {
    this.module = device.createShaderModule({ label: 'VR-85', code: source })
    this.sampler = device.createSampler({ minFilter: 'linear', magFilter: 'linear' })
    this.mix = device.createBuffer({
      label: 'T-bar',
      size: 80,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
  }

  prepare(
    route: VideoRoute,
    w: number,
    h: number,
    time: number,
    preview: boolean,
    recorder: boolean,
    tape: boolean,
    fx: boolean,
  ) {
    this.route = route
    this.time = time
    this.output = undefined
    // 4 is the formatted picture. 5 is the FX return, 6 its delayed copy.
    const needed = new Set([4, route.program, route.fx])
    if (preview || route.mix) needed.add(route.preview)
    if (recorder && route.record < 6) needed.add(route.record)
    if (tape && route.tape >= 3) needed.add(route.tape)
    if (fx) needed.add(5)
    else needed.delete(5)
    if (fx && route.fx === 5) needed.add(6)
    for (const [id, image] of this.plates) {
      if (needed.has(id) && image.width === w && image.height === h && (id !== 6 || time >= this.returned))
        continue
      image.destroy()
      this.plates.delete(id)
      if (id === 6) this.returned = -Infinity
    }
    for (const id of needed)
      if (!this.plates.has(id)) {
        this.plates.set(
          id,
          this.device.createTexture({
            label: 'VR-85 tap ' + id,
            format: FLOAT,
            size: [w, h],
            usage:
              GPUTextureUsage.RENDER_ATTACHMENT |
              GPUTextureUsage.TEXTURE_BINDING |
              GPUTextureUsage.COPY_SRC |
              GPUTextureUsage.COPY_DST,
          }),
        )
      }
  }

  private draw(
    cmd: GPUCommandEncoder,
    target: GPUTexture,
    from: GPUTexture,
    to?: GPUTexture,
    ends: Partial<GPURenderPassDescriptor> = {},
  ) {
    const entryPoint = to ? 'dissolve' : 'camera'
    const key = entryPoint + target.format
    let pipeline = this.pipelines.get(key)
    if (!pipeline) {
      pipeline = this.device.createRenderPipeline({
        label: 'VR-85 ' + entryPoint,
        layout: 'auto',
        vertex: { module: this.module, entryPoint: 'quad' },
        fragment: { module: this.module, entryPoint, targets: [{ format: target.format }] },
      })
      this.pipelines.set(key, pipeline)
    }
    const group = this.device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 1, resource: from.createView() },
        ...(to
          ? [
              { binding: 0, resource: { buffer: this.mix } },
              { binding: 4, resource: to.createView() },
            ]
          : [{ binding: 2, resource: this.sampler }]),
      ],
    })
    const pass = cmd.beginRenderPass({
      ...ends,
      label: 'VR-85 ' + entryPoint,
      colorAttachments: [{ view: target.createView(), loadOp: 'clear', storeOp: 'store' }],
    })
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, group)
    pass.draw(3)
    pass.end()
  }

  tap(cmd: GPUCommandEncoder, index: number, source: GPUTexture) {
    const dest = this.plates.get(index)
    if (!dest) return
    if (index === 0) this.draw(cmd, dest, source)
    else this.copy(cmd, source, dest)
  }

  private copy(cmd: GPUCommandEncoder, src: GPUTexture, dest: GPUTexture) {
    cmd.copyTextureToTexture({ texture: src }, { texture: dest }, [src.width, src.height])
  }

  get filtered() {
    return this.plates.get(4)!
  }
  get effectInput() {
    if (this.route.fx !== 5) return this.plates.get(this.route.fx)!
    return Number.isFinite(this.returned) ? this.plates.get(6)! : this.filtered
  }
  get effectTarget() {
    return this.plates.get(5)!
  }
  get preview() {
    return this.route.preview === 5 ? this.output : this.plates.get(this.route.preview)
  }
  get recorder() {
    return this.route.record < 6 ? this.source(this.route.record) : undefined
  }
  get tape() {
    return this.source(this.route.tape)
  }

  private source(id: number) {
    return id === 5 ? this.output! : this.plates.get(id)!
  }
  send(cmd: GPUCommandEncoder, target: GPUTexture) {
    this.copy(cmd, this.effectInput, target)
  }
  finish(
    cmd: GPUCommandEncoder,
    target: GPUTexture,
    effects: boolean,
    ends?: Partial<GPURenderPassDescriptor>,
  ) {
    this.output = effects ? this.effectTarget : this.effectInput
    const hold = this.plates.get(6)
    // Seed the first return from Filter. A paused repaint cannot advance it.
    if (hold && this.time > this.returned) {
      this.copy(cmd, this.output, hold)
      this.returned = this.time
    }
    const a = this.source(this.route.program)
    this.device.queue.writeBuffer(this.mix, 0, new Float32Array([this.route.mix]))
    this.draw(cmd, target, a, this.route.mix ? this.source(this.route.preview) : a, ends)
  }
  release() {
    for (const image of this.plates.values()) image.destroy()
    this.plates.clear()
    this.output = undefined
    this.returned = -Infinity
  }
  destroy() {
    this.release()
    this.mix.destroy()
  }
}
