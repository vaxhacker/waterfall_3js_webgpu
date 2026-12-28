import assert from 'node:assert/strict'
import { m } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

export const width = 480, height = 272

// A timed-out draw can finish after the next test has opened its device.
// Restore the command recorder's constants only after the last draw closes.
const previous = new Map()
let open = 0
function useDawn(globals) {
  if (!open) {
    for (const key of Object.keys(globals)) previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key))
    Object.assign(globalThis, globals)
  }
  open++
}
function releaseDawn() {
  if (--open) return
  for (const [key, descriptor] of previous) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor)
    else delete globalThis[key]
  }
  previous.clear()
}

/** Draws one scene on a real device, on plain gray materials. */
export async function studio(name, patch = {}) {
  const { gpu, globals } = nativeGpu()
  const { GPUTextureUsage: T, GPUBufferUsage: B, GPUMapMode } = globals
  const device = await (await gpu.requestAdapter()).requestDevice(), errors = []
  device.addEventListener('uncapturederror', ({ error }) => errors.push(error.message))
  const maps = device.createTexture({ size: [64, 64, 24], format: 'rgba8unorm', usage: T.TEXTURE_BINDING | T.COPY_DST })
  device.queue.writeTexture({ texture: maps }, new Uint8Array(64 * 64 * 24 * 4).fill(120), { bytesPerRow: 256, rowsPerImage: 64 }, [64, 64, 24])
  const output = device.createTexture({ size: [width, height], format: 'rgba8unorm', usage: T.RENDER_ATTACHMENT | T.COPY_SRC })
  const buffer = device.createBuffer({ size: 2048 * height, usage: B.MAP_READ | B.COPY_DST })
  const base = m.validateSettings({
    ...m.preset(m.presets.findIndex((p) => p.name === name)), quality: 'High', bloom: 0, shafts: 0, shutter: 0, aa: false, grain: 0, aperture: 0, ...patch,
  })
  const camera = new m.CameraRig(), sim = new m.Simulation()
  camera.frame(base)
  camera.arrival = base.settle
  camera.update(width / height, base.fov, 0, base)
  sim.time = 3
  let renderer, closed = false
  function end() {
    if (closed) return
    closed = true
    try {
      for (const thing of [renderer, maps, output, buffer, device]) thing?.destroy()
    } finally { releaseDawn() }
    assert.deepEqual(errors, [])
  }
  useDawn(globals)
  try {
    renderer = new m.Renderer(device, output.format, maps, base)
    renderer.syncTerrain(base, sim)
  } catch (error) {
    end()
    throw error
  }
  return {
    renderer, sim, camera, end,
    /** The scene with these settings, once all it needs has been compiled. */
    async draw(change = {}) {
      const s = m.validateSettings({ ...base, ...change })
      for (;;) {
        renderer.render(output, camera, sim, s, 0)
        if (!renderer.looks.pending) break
        await renderer.looks.pending
      }
      const cmd = device.createCommandEncoder()
      cmd.copyTextureToBuffer({ texture: output }, { buffer, bytesPerRow: 2048 }, [width, height])
      device.queue.submit([cmd.finish()])
      await buffer.mapAsync(GPUMapMode.READ)
      const rows = new Uint8Array(buffer.getMappedRange()), data = new Uint8Array(width * height * 4)
      for (let y = 0; y < height; y++) data.set(rows.subarray(y * 2048, y * 2048 + width * 4), y * width * 4)
      buffer.unmap()
      return data
    },
  }
}
export const pixels = Array.from({ length: width * height }, (_, i) => i)
export const differs = (a, b, by = 12) => pixels.filter((i) => [0, 1, 2].some((c) => Math.abs(a[4 * i + c] - b[4 * i + c]) > by))
