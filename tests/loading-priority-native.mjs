// Run from each checkout, keeping CASCADE_DAWN and the physical GPU the same.
// node /path/to/tests/loading-priority-native.mjs .cache/before
// node /path/to/tests/loading-priority-native.mjs .cache/after --check-detail
// This exercises real shaders on a synthetic clock. It cannot measure startup time.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [, , dir, check] = process.argv
assert.ok(dir && !dir.startsWith('-') && (!check || check === '--check-detail'),
  'Supply a capture directory and optionally --check-detail')
assert.ok(process.env.CASCADE_DAWN, 'Set CASCADE_DAWN to a native WebGPU binding')
await mkdir(dir, { recursive: true })
const { m } = await import(pathToFileURL(resolve('tests/gpu-commands.mjs')))
const { nativeGpu } = await import(pathToFileURL(resolve('tests/native-gpu.mjs')))
const { gpu, globals } = nativeGpu(process.platform === 'linux' ? ['backend=vulkan'] : [])
Object.assign(globalThis, globals)
const adapter = await gpu.requestAdapter()
assert.ok(adapter && !adapter.info.isFallbackAdapter, 'A hardware WebGPU adapter is required')
const { vendor, architecture, description } = adapter.info
console.log({ vendor, architecture, description })
const device = await adapter.requestDevice()
const errors = []
device.addEventListener('uncapturederror', event => errors.push(event.error.message))

// Each new callback means the preceding GPU submission completed. Keep the
// same clock through shader compilation, GPU readback and PNG encoding.
const format = 'rgba8unorm'
let now = 1000
Object.defineProperty(performance, 'now', { value: () => now })
Object.defineProperty(globalThis, 'navigator', { value: { gpu: { getPreferredCanvasFormat: () => format } } })
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => 'Auto' } })

async function read(texture) {
  const { width, height } = texture
  const bytesPerRow = Math.ceil(width / 64) * 256
  const buffer = device.createBuffer({
    size: bytesPerRow * height, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
  })
  try {
    const encoder = device.createCommandEncoder()
    encoder.copyTextureToBuffer({ texture }, { buffer, bytesPerRow }, [width, height])
    device.queue.submit([encoder.finish()])
    await buffer.mapAsync(GPUMapMode.READ)
    const source = new Uint32Array(buffer.getMappedRange())
    const pixels = new Uint32Array(width * height)
    for (let row = 0; row < height; row++) {
      const start = row * bytesPerRow / 4
      pixels.set(source.subarray(start, start + width), row * width)
    }
    buffer.unmap()
    return pixels
  } finally {
    buffer.destroy()
  }
}

function difference(a, b) {
  let count = 0
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) count++
  return count
}

async function capture(name, clientWidth, clientHeight) {
  const settings = { ...m.preset(0), timeScale: 1 }
  const camera = new m.CameraRig()
  camera.frame(settings)
  m.landscapes.read(settings)
  const view = new m.LoadingView()
  let texture, pending, resume, attached = false, shown = false, draws = 0
  const context = {
    configure({ format }) {
      texture = device.createTexture({
        format, size: [surface.width, surface.height],
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
      })
    },
    getCurrentTexture() { draws++; return texture },
    unconfigure() { texture.destroy(); texture = undefined },
  }
  const surface = {
    dataset: {}, style: {}, setAttribute() {},
    getContext: kind => kind === 'webgpu' ? context : null,
    remove() { attached = false },
  }
  const canvas = { clientWidth, clientHeight, parentNode: {}, after(node) { attached = node === surface } }
  globalThis.document = { hidden: false, createElement: () => surface }
  globalThis.requestAnimationFrame = callback => {
    assert.equal(pending, undefined)
    pending = callback
    resume?.()
    return 1
  }
  globalThis.cancelAnimationFrame = () => { pending = undefined }
  async function advance(frame) {
    const callback = pending
    pending = undefined
    let timeout
    try {
      await new Promise((resolve, reject) => {
        resume = resolve
        timeout = setTimeout(() => reject(Error(`Missing preview frame ${frame}`)), 10000)
        callback(now)
      })
    } finally {
      clearTimeout(timeout)
    }
    assert.deepEqual(errors, [])
    assert.equal(draws, frame)
    if (check && frame === 1) assert.ok(!attached && !shown && !view.visible, 'Isolated first frame escaped')
    else assert.ok(attached && shown && view.visible && surface.style.pointerEvents === 'none')
  }
  try {
    assert.ok(view.start({
      device, canvas, settings, camera, edge: 1920, opening: true, paused: () => false,
      visible: value => { shown = value },
    }))
    let first, second
    for (let frame = 1; frame <= 61; frame++, now += 50) {
      // Water moves for the first pair, then holds the exact same pose.
      // Subsequent differences isolate the addition of preview detail.
      if (frame === 3) settings.timeScale = 0
      await advance(frame)
      if (![1, 2, 11, 61].includes(frame)) continue
      const { width, height } = texture
      assert.deepEqual([width, height], clientWidth > 1024 ? [1024, 576] : [clientWidth, clientHeight])
      const pixels = await read(texture)
      const image = await m.encodePhoto(
        { width, height, passWidth: width, passHeight: height, stride: 1 },
        [new Blob([pixels])], '{}', new AbortController().signal, () => {},
      )
      await writeFile(join(dir, `${name}-${frame}.png`), new Uint8Array(await image.arrayBuffer()))
      if (frame === 1) first = pixels
      if (frame === 2) second = pixels
      const changed = difference(pixels, frame <= 2 ? first : second)
      console.log({ name, width, height, frame, elapsedMs: (frame - 1) * 50, changed })
      if (frame === 2) assert.ok(changed > 100, 'The first two pictures must move')
      if (frame > 2) {
        if (check) assert.ok(changed > 100, 'Detail must change at fixed water time')
        else assert.equal(changed, 0, 'Baseline moved at fixed water time')
      }
    }
  } finally {
    view.close(true)
  }
  assert.ok(!attached && !shown && !view.visible && !pending && !texture, 'Preview did not detach')
}

try {
  assert.ok(await m.loadingPipeline(device, format), 'Loading shader compilation failed')
  await capture('desktop', 1920, 1080)
  await capture('narrow', 390, 844)
  await device.queue.onSubmittedWorkDone()
  assert.deepEqual(errors, [])
} finally {
  m.landscapes.dispose()
  device.destroy()
}
