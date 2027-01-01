import { loadingPipeline } from '@waterfallsim/studio/graphics/loading-pipeline'
import { portableSurface } from '@waterfallsim/studio/graphics/player-surface'

// The baked shot never orbits. Form its right, up and backward axes once,
// then project into WebGPU's [0, 1] depth range. Only the first row of the
// column-major matrix changes with aspect. Keep Three out of this early load.
function openingCamera(u: Float32Array) {
  const x = u[16]!,
    y = Math.max(0.2, u[17]!),
    z = u[18]!
  const dx = x - u[0]!,
    dy = y - u[1]!,
    dz = z - u[2]!
  const radius = Math.hypot(dx, dy, dz)
  const horizontal = Math.hypot(dx, dz)
  if (!horizontal || !Number.isFinite(radius)) throw Error('Invalid opening camera.')
  const bx = dx / radius,
    by = dy / radius,
    bz = dz / radius
  const rx = dz / horizontal,
    rz = -dx / horizontal
  const ux = by * rz,
    uy = horizontal / radius,
    uz = -by * rx
  const f = 1 / Math.tan((u[3]! * Math.PI) / 360)
  const near = 0.07,
    far = 160,
    c = far / (near - far)
  const offset = -(x * bx + y * by + z * bz)
  u[17] = y
  // prettier-ignore
  u.set([
    0,
    f * ux,
    c * bx,
    -bx,
    0,
    f * uy,
    c * by,
    -by,
    0,
    f * uz,
    c * bz,
    -bz,
    0,
    -f * (x * ux + y * uy + z * uz),
    c * (offset + near),
    -offset,
  ])
  return (aspect: number) => {
    u[0] = (f * rx) / aspect
    u[8] = (f * rz) / aspect
    u[12] = (-f * (x * rx + z * rz)) / aspect
  }
}

// Submit this small pipeline while the bank is still arriving. Waiting for
// both first puts it behind the editor's much larger pipeline queue.
export async function compileOpening(device: GPUDevice) {
  // On Linux Firefox a virtual display can reject texture import.
  const copy = /Linux/.test(navigator.userAgent) && /Firefox\//.test(navigator.userAgent)
  const format = copy ? 'rgba8unorm' : navigator.gpu.getPreferredCanvasFormat()
  return { copy, format, pipeline: await loadingPipeline(device, format) }
}

// This canvas borrows the editor's device. Resolve after its first completed
// picture. The owner can retire the preview at any point, even during upload.
export async function openingPlayer(
  canvas: HTMLCanvasElement,
  device: GPUDevice,
  bytes: ArrayBuffer,
  signal: AbortSignal,
  release: () => void,
  stop: () => void,
): Promise<void> {
  signal.throwIfAborted()
  const [bank, count, water, version] = new Uint32Array(bytes, 0, 4)
  if (
    version !== 1 ||
    !bank ||
    bank % 8 ||
    !count ||
    count % 3 ||
    !water ||
    water < 72 ||
    water % 24 ||
    (40 + bank + count + water) * 4 !== bytes.byteLength
  )
    throw Error('Incomplete opening landscape.')

  const { copy, format, pipeline } = await compileOpening(device)
  signal.throwIfAborted()
  if (!pipeline) throw Error('Cannot prepare the opening landscape.')
  const fallback = copy ? portableSurface(canvas, device) : undefined
  const direct = fallback ? undefined : canvas.getContext('webgpu')
  const surface = fallback ?? direct
  if (!surface) throw Error('Opening surface unavailable.')

  const buffers: GPUBuffer[] = []
  let depth: GPUTexture | undefined
  let request = 0
  function close() {
    signal.removeEventListener('abort', close)
    cancelAnimationFrame(request)
    depth?.destroy()
    for (const buffer of buffers) buffer.destroy()
    direct?.unconfigure()
    fallback?.destroy()
  }
  function upload(data: Float32Array<ArrayBuffer> | Uint32Array<ArrayBuffer>, usage: number) {
    const buffer = device.createBuffer({ size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST })
    buffers.push(buffer)
    device.queue.writeBuffer(buffer, 0, data)
    return buffer
  }

  signal.addEventListener('abort', close, { once: true })
  try {
    direct?.configure({ device, format, alphaMode: 'opaque' })
    const ground = upload(new Float32Array(bytes, 160, bank), GPUBufferUsage.VERTEX)
    const indices = upload(new Uint32Array(bytes, 160 + bank * 4, count), GPUBufferUsage.INDEX)
    const sheet = upload(new Float32Array(bytes, 160 + (bank + count) * 4, water), GPUBufferUsage.VERTEX)
    const u = new Float32Array(bytes, 16, 36).slice()
    const project = openingCamera(u)
    const pace = u[19]!
    const uniforms = upload(u, GPUBufferUsage.UNIFORM)
    const group = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: uniforms } }],
    })
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frames = 0,
      time = 0,
      last = 0
    const tick = (now: number) => {
      if (signal.aborted) return
      void draw(now).catch(error => {
        if (signal.aborted) return
        // The first frame already resolved the caller's promise. Retire
        // the canvas, release the editor and abort the draw loop together.
        stop()
        console.warn('The opening preview stopped drawing.', error)
      })
    }
    const draw = async (now: number) => {
      const scale = Math.min(1, 1280 / Math.max(innerWidth, innerHeight, 1))
      const width = Math.max(1, Math.round(innerWidth * scale))
      const height = Math.max(1, Math.round(innerHeight * scale))
      if (!depth || width !== canvas.width || height !== canvas.height) {
        depth?.destroy()
        canvas.width = width
        canvas.height = height
        project(width / height)
        depth = device.createTexture({
          size: [width, height],
          format: 'depth24plus',
          usage: GPUTextureUsage.RENDER_ATTACHMENT,
        })
      } else if (document.hidden || reduced.matches || now - last < 30) {
        request = requestAnimationFrame(tick)
        return
      }
      if (frames && !reduced.matches) time += Math.min(0.1, Math.max(0, now - last) / 1000)
      last = now
      u[19] = time * pace
      device.queue.writeBuffer(uniforms, 0, u)
      const encoder = device.createCommandEncoder()
      const pass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: surface.getCurrentTexture().createView(),
            clearValue: [0.1, 0.2, 0.25, 1],
            loadOp: 'clear',
            storeOp: 'store',
          },
        ],
        depthStencilAttachment: {
          view: depth.createView(),
          depthLoadOp: 'clear',
          depthClearValue: 1,
          depthStoreOp: 'discard',
        },
      })
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group)
      pass.setVertexBuffer(0, ground)
      pass.setIndexBuffer(indices, 'uint32')
      pass.drawIndexed(count)
      pass.setVertexBuffer(0, sheet)
      pass.draw(6, 1, 3, 1)
      pass.draw(water / 8 - 9, 1, 9, 2)
      pass.draw(3, 1, 0, 3)
      pass.end()
      fallback?.copy(encoder)
      device.queue.submit([encoder.finish()])
      await (fallback ? fallback.present() : device.queue.onSubmittedWorkDone())
      signal.throwIfAborted()
      canvas.dataset.time = String(u[19])
      canvas.dataset.frame = String(++frames)
      // A single completed still can be the last thing the GPU manages
      // before a long compile. Keep the poster until water actually moves.
      if (frames === 2) canvas.hidden = false
      if (frames === 4) release()
      request = requestAnimationFrame(tick)
    }
    await draw(performance.now())
  } catch (error) {
    if (!signal.aborted) close()
    throw error
  }
}
