import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { loadingChoice, loadingPlan } from '@waterfallsim/studio/scene/loading-policy'
import { skyAxis } from '@waterfallsim/studio/scene/orrery'
import { customCourse } from '@waterfallsim/studio/scene/rock-slide'
import { PreviewDetail } from '@waterfallsim/studio/scene/render-priority'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { waterMark } from '@waterfallsim/studio/scene/shot'
import { liquidTint } from '@waterfallsim/studio/scene/water-stain'
import { landscapes } from '@waterfallsim/studio/graphics/cache'
import { loadingPipeline } from '@waterfallsim/studio/graphics/loading-pipeline'
import type { LandscapeData } from '@waterfallsim/studio/graphics/preparation'

/** Use the same mean flight as the beam meter. The lip is horizontal and
 * the drop grows as time squared. The terrain itself is the worker mesh. */
export function loadingWater(s: Settings) {
  const data: number[] = []
  const point = (x: number, y: number, z: number, u = 0, v = 0) => data.push(x, y, z, 0, 1, 0, u, v)
  point(-1, -1, 0)
  point(3, -1, 0)
  point(-1, 3, 0)
  for (const i of [0, 1, 2, 2, 1, 3]) point(i & 1 ? 32 : -32, 0, i & 2 ? 32 : -32)
  const flow = riverFlow(s)
  if (flow > 0) {
    const lanes = 32,
      steps = 20
    const paths = Array.from({ length: lanes + 1 }, (_, i) => {
      const u = (i * 2) / lanes - 1
      const lip = waterMark(s, 'Lip', u)
      const foot = waterMark(s, 'Impact', u)
      return (f: number) =>
        point(
          lip.x + (foot.x - lip.x) * f,
          lip.y + (foot.y - lip.y) * f * f,
          lip.z + (foot.z - lip.z) * f,
          u,
          f,
        )
    })
    for (let i = 0; i < lanes; i++)
      for (let j = 0; j < steps; j++) {
        for (const corner of [0, 1, 2, 2, 1, 3]) paths[i + (corner & 1)]!((j + (corner >> 1)) / steps)
      }
  }
  return new Float32Array(data)
}

interface Options {
  canvas: HTMLCanvasElement
  device: GPUDevice
  settings: Settings
  camera: CameraRig
  edge: number
  opening: boolean
  paused: () => boolean
  visible: (shown: boolean, finished?: boolean) => void
}

/** A temporary display surface. It never enters a Stage, a capture or the
 * Auto fit sample stream. Closing the view invalidates pending GPU callbacks. */
export class LoadingView {
  private frame = 0
  private stop?: (finished: boolean) => Animation | undefined
  private closed = false
  private openingPair?: Promise<void>
  private release?: () => void
  visible = false

  /** Give the first moving picture a short lead over the second batch of
   * uploads. A warm shader cache, hidden tab or missing terrain skips the wait. */
  async lead(shared: Promise<unknown>) {
    if (!this.openingPair || this.closed || document.hidden) return
    let timeout: number | undefined
    try {
      await Promise.race([
        shared,
        this.openingPair,
        new Promise<void>(resolve => {
          timeout = window.setTimeout(resolve, 600)
        }),
      ])
    } finally {
      clearTimeout(timeout)
    }
  }

  start({ canvas, device, settings: s, camera, edge, opening, paused, visible }: Options) {
    const choice = loadingChoice()
    // A straight sheet would run through ledges on a custom slide. Keep the
    // current scene or the cover until the actual water path is available.
    if (choice === 'Auto' && customCourse(s)) return
    const plan = loadingPlan(choice, edge, opening)
    if (!plan || !device.createRenderPipelineAsync || !canvas.parentNode) return
    if (opening)
      this.openingPair = new Promise(resolve => {
        this.release = resolve
      })
    const format = navigator.gpu.getPreferredCanvasFormat()
    const after = performance.now() + plan.delay
    const pipeline = loadingPipeline(device, format)
    const cached = landscapes.lookup(s)
    const begin = (now: number) => {
      if (this.closed) return
      const data = now >= after && !document.hidden && cached()
      if (!data) {
        this.frame = requestAnimationFrame(begin)
        return
      }
      void pipeline
        .then(p => {
          if (this.closed) return
          if (!p) return this.close()
          const view = document.createElement('canvas')
          view.dataset.loadingView = opening ? 'opening' : 'switch'
          view.setAttribute('aria-hidden', 'true')
          view.style.pointerEvents = 'none'
          const size = Math.max(1, canvas.clientWidth, canvas.clientHeight)
          const scale = Math.min(1, plan.edge / size)
          view.width = Math.max(1, Math.round(canvas.clientWidth * scale))
          view.height = Math.max(1, Math.round(canvas.clientHeight * scale))
          const ctx = view.getContext('webgpu')
          if (!ctx) return this.close()
          const dispose: (() => void)[] = []
          let entry: Animation | undefined
          this.stop = finished => {
            for (const f of dispose) f()
            const remove = () => {
              entry?.cancel()
              view.remove()
              ctx.unconfigure()
            }
            if (this.visible) visible(false, finished)
            if (!finished || !this.visible || document.hidden || camera.reducedMotion || !view.animate) {
              remove()
              return
            }
            // Keep the last lightweight picture only long enough to reveal the
            // full renderer behind it. Never fade through another selection.
            const opacity = entry ? Number(getComputedStyle(view).opacity) : 1
            entry?.cancel()
            if (!opacity) {
              remove()
              return
            }
            const fade = view.animate([{ opacity }, { opacity: 0 }], {
              duration: opening ? 380 : 280,
              easing: 'cubic-bezier(.35, 0, .2, 1)',
              fill: 'forwards',
            })
            void fade.finished.then(remove, remove)
            return fade
          }
          ctx.configure({ device, format, alphaMode: 'opaque' })
          const draw = makeView(device, p, ctx, view, data, s, camera.fork(), dispose)
          const detail = new PreviewDetail(plan)
          let completed = 0
          let time = 0,
            previous = performance.now(),
            last = -Infinity
          const animate = (now: number) => {
            if (this.closed) return
            const idle = paused() || camera.reducedMotion || document.hidden
            if (document.hidden || now - last < 1000 / plan.fps || (idle && this.visible)) {
              if (idle) previous = now
              this.frame = requestAnimationFrame(animate)
              return
            }
            if (!idle) time += Math.min(0.1, Math.max(0, now - previous) * 0.001) * s.timeScale
            previous = last = now
            try {
              const levels = detail.frame(now, idle)
              // Slow cards can stay on the first tier for the entire wait.
              // Start with water, stone and light already present in Auto.
              draw(time, choice === 'Auto' ? levels.map(level => 0.48 + 0.52 * level) : levels)
              void device.queue
                .onSubmittedWorkDone()
                .then(() => {
                  if (this.closed) return
                  // An isolated first frame is a poor substitute for the poster.
                  // An idle view is intentionally still and already fully shaded.
                  if (++completed === 1 && !idle) {
                    this.frame = requestAnimationFrame(animate)
                    return
                  }
                  if (!this.visible) {
                    canvas.after(view)
                    if (!opening && !camera.reducedMotion && typeof view.animate === 'function') {
                      entry = view.animate([{ opacity: 0 }, { opacity: 1 }], {
                        duration: 360,
                        easing: 'ease-in-out',
                      })
                    }
                    this.visible = true
                    performance.clearMarks('loading-view')
                    performance.mark('loading-view')
                    visible(true)
                    this.release?.()
                  }
                  this.frame = requestAnimationFrame(animate)
                })
                .catch(() => this.close())
            } catch {
              this.close()
            }
          }
          animate(previous)
        })
        .catch(() => this.close())
    }
    this.frame = requestAnimationFrame(begin)
    return true
  }

  close(finished = false) {
    if (this.closed) return
    this.closed = true
    this.release?.()
    cancelAnimationFrame(this.frame)
    const fade = this.stop?.(finished)
    this.visible = false
    return fade
  }
}

function makeView(
  device: GPUDevice,
  pipeline: GPURenderPipeline,
  context: GPUCanvasContext,
  canvas: HTMLCanvasElement,
  data: LandscapeData,
  s: Settings,
  camera: CameraRig,
  dispose: (() => void)[],
) {
  const { width, height } = canvas
  const depth = device.createTexture({
    size: [width, height],
    format: 'depth24plus',
    usage: GPUTextureUsage.RENDER_ATTACHMENT,
  })
  dispose.push(() => depth.destroy())
  function upload(bytes: Float32Array, usage: number) {
    const buffer = device.createBuffer({ size: bytes.byteLength, usage: usage | GPUBufferUsage.COPY_DST })
    dispose.push(() => buffer.destroy())
    device.queue.writeBuffer(buffer, 0, bytes.buffer as ArrayBuffer, bytes.byteOffset, bytes.byteLength)
    return buffer
  }
  const ground = upload(data.vertices, GPUBufferUsage.VERTEX)
  const mesh = loadingWater(s)
  const water = upload(mesh, GPUBufferUsage.VERTEX)
  const uniforms = new Float32Array(36)
  camera.update(width / height, s.fov, 0, s, data.terrain)
  uniforms.set(camera.vp.elements)
  uniforms.set(camera.camera.position.toArray(), 16)
  uniforms.set(skyAxis(s.sun, s.elevation), 20)
  uniforms[23] = Math.min(1, Math.max(0, 0.14 + uniforms[21]!) * s.sunlight)
  uniforms.set(liquidTint(s, s.liquid), 24)
  uniforms.set(waterMark(s, 'Impact').toArray(), 28)
  uniforms[31] = Math.min(1, riverFlow(s) * 0.16)
  const buffer = upload(uniforms, GPUBufferUsage.UNIFORM)
  const group = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer } }],
  })
  const depthView = depth.createView()
  return (time: number, levels: ArrayLike<number>) => {
    uniforms[19] = time * s.fallDirection * (1 - s.freeze / 100)
    uniforms.set(levels, 32)
    device.queue.writeBuffer(buffer, 0, uniforms)
    const cmd = device.createCommandEncoder({ label: 'Loading landscape' })
    const pass = cmd.beginRenderPass({
      colorAttachments: [
        {
          view: context.getCurrentTexture().createView(),
          clearValue: [0.1, 0.2, 0.25, 1],
          loadOp: 'clear',
          storeOp: 'store',
        },
      ],
      depthStencilAttachment: {
        view: depthView,
        depthLoadOp: 'clear',
        depthClearValue: 1,
        depthStoreOp: 'discard',
      },
    })
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, group)
    pass.setVertexBuffer(0, ground)
    pass.draw(data.vertices.length / 8)
    pass.setVertexBuffer(0, water)
    pass.draw(6, 1, 3, 1)
    if (mesh.length > 72) pass.draw(mesh.length / 8 - 9, 1, 9, 2)
    pass.draw(3, 1, 0, 3)
    pass.end()
    device.queue.submit([cmd.finish()])
  }
}
