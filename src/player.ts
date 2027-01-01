import { Matrix4, PerspectiveCamera, Vector3, WebGPUCoordinateSystem } from 'three'
import { firstAdapter } from '@waterfallsim/studio/graphics/first-adapter'
import { loadingPipeline } from '@waterfallsim/studio/graphics/loading-pipeline'
import { playerControls } from '@waterfallsim/studio/graphics/player-controls'

import { portableSurface } from '@waterfallsim/studio/graphics/player-surface'

declare const PLAYER_LAND: string
const query = new URLSearchParams(location.search)
const copy = query.get('present') === 'copy'
const native = query.get('pixels') === 'native'
const download = new AbortController()

async function ravine() {
  const response = await fetch(PLAYER_LAND, { signal: download.signal })
  if (!response.ok || !response.body) throw Error('The landscape could not be loaded.')
  const bytes = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const [bank, indices, water, version] = new Uint32Array(bytes, 0, 4)
  if (version !== 1 || !bank || !indices || !water || (40 + bank + indices + water) * 4 !== bytes.byteLength)
    throw Error('Incomplete landscape.')
  performance.mark('landscape')
  return {
    u: new Float32Array(bytes, 16, 36),
    ground: new Float32Array(bytes, 160, bank),
    index: new Uint32Array(bytes, 160 + bank * 4, indices),
    water: new Float32Array(bytes, 160 + (bank + indices) * 4, water),
  }
}

const status = document.querySelector<HTMLElement>('#status')!
const controls = document.querySelector<HTMLElement>('#controls')!
let stopped = false
function failure(error: unknown) {
  if (stopped) return
  stopped = true
  download.abort()
  controls.hidden = true
  status.hidden = false
  status.textContent = error instanceof Error ? error.message : 'Could not start the waterfall.'
  status.dataset.error = 'true'
}

async function graphics() {
  const adapter = await firstAdapter()
  if (!adapter) throw Error('WebGPU is unavailable. Enable hardware acceleration and reload.')
  const device = await adapter.requestDevice()
  device.addEventListener('uncapturederror', event => failure(Error(event.error.message)))
  void device.lost.then(() => failure(Error('Graphics device lost. Reload to try again.')))
  performance.mark('device')
  const format = copy ? 'rgba8unorm' : navigator.gpu.getPreferredCanvasFormat()
  const pipeline = await loadingPipeline(device, format)
  if (!pipeline) throw Error('The graphics driver could not prepare the waterfall.')
  performance.mark('pipeline')
  return { device, format, pipeline }
}

async function play() {
  const canvas = document.querySelector<HTMLCanvasElement>('#water')!
  const [{ device, format, pipeline }, { u, ground, index, water }] = await Promise.all([
    graphics(),
    ravine(),
  ])
  // Device loss can win the race with the last chunk of the landscape.
  if (stopped) return
  const fallback = copy ? portableSurface(canvas, device) : undefined
  const direct = fallback ? undefined : canvas.getContext('webgpu')
  direct?.configure({ device, format, alphaMode: 'opaque' })
  const ctx = fallback ?? direct
  if (!ctx) throw Error('WebGPU canvas unavailable.')
  // A virtual display may be able to render the scene but unable to
  // present a GPU canvas. Never force a copy or reload a working session.
  if (!copy)
    window.setTimeout(() => {
      if (status.hidden || stopped) return
      const link = document.createElement('a')
      link.href = native ? '?pixels=native&present=copy' : '?present=copy'
      link.textContent = 'Try compatibility mode'
      status.append(' ', link)
    }, 2600)
  function upload(data: Float32Array<ArrayBuffer> | Uint32Array<ArrayBuffer>, usage: number) {
    const buffer = device.createBuffer({
      size: data.byteLength,
      usage: usage | GPUBufferUsage.COPY_DST,
    })
    device.queue.writeBuffer(buffer, 0, data)
    return buffer
  }
  const bank = upload(ground, GPUBufferUsage.VERTEX)
  const triangles = upload(index, GPUBufferUsage.INDEX)
  const sheet = upload(water, GPUBufferUsage.VERTEX)
  const uniforms = upload(u, GPUBufferUsage.UNIFORM)
  const group = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: uniforms } }],
  })
  const camera = new PerspectiveCamera(u[3]!, 1, 0.07, 160)
  camera.coordinateSystem = WebGPUCoordinateSystem
  const target = new Vector3().fromArray(u)
  const delta = new Vector3().fromArray(u, 16).sub(target)
  const radius = delta.length()
  const azimuth = Math.atan2(delta.x, delta.z)
  const tilt = Math.acos(delta.y / radius)
  const vp = new Matrix4()
  const pace = u[19]!
  const input = playerControls(canvas, document.querySelector('#pause')!, document.querySelector('#reset')!)
  let depth: GPUTexture | undefined
  let time = 0,
    last = 0,
    frames = 0
  let previous = ''
  async function draw(now: number) {
    if (stopped) return
    const { paused, yaw, pitch, zoom } = input
    const key = [innerWidth, innerHeight, paused, yaw, pitch, zoom].join('/')
    if (document.hidden || (key === previous && (paused || now - last < 30))) {
      if (paused || document.hidden) last = now
      return schedule()
    }
    previous = key
    if (last && !paused) time += Math.min(0.1, (now - last) / 1000)
    last = now
    // Keep native mode bounded by one UHD frame and the active device.
    const edge = native ? device.limits.maxTextureDimension2D : 1280
    const scale = Math.min(
      1,
      edge / Math.max(innerWidth, innerHeight),
      Math.sqrt((3840 * 2160) / (innerWidth * innerHeight)),
    )
    const width = Math.max(1, Math.round(innerWidth * scale))
    const height = Math.max(1, Math.round(innerHeight * scale))
    if (!depth || width !== canvas.width || height !== canvas.height) {
      depth?.destroy()
      canvas.width = width
      canvas.height = height
      depth = device.createTexture({
        size: [width, height],
        format: 'depth24plus',
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      })
    }
    camera.aspect = width / height
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    camera.position.setFromSphericalCoords(radius, tilt - pitch, azimuth + yaw).add(target)
    camera.position.y = Math.max(0.2, camera.position.y)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    u.set(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements)
    u.set(camera.position.toArray(), 16)
    u[19] = time * pace
    device.queue.writeBuffer(uniforms, 0, u)
    const encoder = device.createCommandEncoder()
    const pass = encoder.beginRenderPass({
      colorAttachments: [
        {
          view: ctx!.getCurrentTexture().createView(),
          loadOp: 'clear',
          storeOp: 'store',
          clearValue: [0.1, 0.2, 0.25, 1],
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
    pass.setVertexBuffer(0, bank)
    pass.setIndexBuffer(triangles, 'uint32')
    pass.drawIndexed(index.length)
    pass.setVertexBuffer(0, sheet)
    pass.draw(6, 1, 3, 1)
    pass.draw(water.length / 8 - 9, 1, 9, 2)
    pass.draw(3, 1, 0, 3)
    pass.end()
    fallback?.copy(encoder)
    device.queue.submit([encoder.finish()])
    await (fallback ? fallback.present() : device.queue.onSubmittedWorkDone())
    if (stopped) return
    if (!frames) {
      performance.mark('first-frame')
      status.hidden = true
      controls.hidden = false
    }
    Object.assign(canvas.dataset, {
      frame: ++frames,
      time: time * pace,
      yaw,
      zoom,
      paused,
    })
    schedule()
  }
  function schedule() {
    requestAnimationFrame(now => void draw(now).catch(failure))
  }
  schedule()
}

void play().catch(failure)
