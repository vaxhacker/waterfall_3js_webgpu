import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Isolate the cost of displaying an existing rgba16float reflection map.
// These are local observations including wall time to queue completion,
// not a hardware performance threshold or a second scene renderer.
export async function checkSkyboxGPU(page) {
  const { outputFiles } = await build({
    entryPoints: ['packages/waterfall-core/src/gpu/sky-monitor.ts'],
    loader: { '.wgsl': 'text' }, bundle: true,
    format: 'iife',
    globalName: 'skyStudy',
    target: 'es2022',
    write: false,
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  const result = await page.evaluate(async () => {
    const adapter = await navigator.gpu.requestAdapter()
    const device = await adapter.requestDevice()
    const failures = []
    device.addEventListener('uncapturederror', (e) => failures.push(e.error.message))
    const canvas = document.createElement('canvas')
    document.body.append(canvas)
    const { SkyMonitor } = window.skyStudy
    const scratch = document.createElement('canvas')
    const ctx = scratch.getContext('2d', { willReadFrequently: true })
    const updates = []
    const monitor = new SkyMonitor(canvas, (frame) => updates.push(frame))
    const frame = { revision: 1, heading: 0, azimuth: 12, elevation: 22, rotation: 17 }
    const records = []
    try {
      for (const width of [256, 512, 1024]) {
        const height = width / 2
        const source = device.createTexture({
          size: [width, height],
          format: 'rgba16float',
          usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
        })
        const data = new Uint16Array(width * height * 4)
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const i = (x + y * width) * 4
            const channel = y < height / 3 ? 2 : x < width / 2 ? 0 : 1
            data[i + channel] = 0x3c00
            data[i + 3] = 0x3c00
          }
        }
        device.queue.writeTexture({ texture: source }, data, { bytesPerRow: width * 8 }, [width, height])
        monitor.paint(device, source, frame, true)
        ctx.drawImage(canvas, 0, 0, 100, 100)
        const color = (x, y) => [...ctx.getImageData(x, y, 1, 1).data]
        const pixels = [color(25, 25), color(25, 75), color(75, 75)]
        const before = updates.length
        for (let i = 0; i < 120; i++) monitor.paint(device, source, frame, true)
        const held = updates.length - before
        frame.heading++
        monitor.paint(device, source, frame, true)
        const heading = updates.at(-1)?.heading
        await device.queue.onSubmittedWorkDone()
        const cpu = [],
          complete = []
        for (let i = 0; i < 17; i++) {
          await new Promise(requestAnimationFrame)
          frame.revision++
          const start = performance.now()
          monitor.paint(device, source, frame, true)
          const submitted = performance.now()
          await device.queue.onSubmittedWorkDone()
          if (i > 1) {
            cpu.push(submitted - start)
            complete.push(performance.now() - start)
          }
        }
        const median = (values) =>
          Number(values.sort((a, b) => a - b)[Math.floor(values.length / 2)].toFixed(2))
        records.push({
          size: [canvas.width, canvas.height],
          held,
          heading,
          pixels,
          encodeMs: median(cpu),
          queueCompleteMs: median(complete),
        })
        source.destroy()
      }
      return {
        records,
        failures,
        adapter: adapter.info.description,
        software: adapter.info.isFallbackAdapter,
      }
    } finally {
      monitor.close()
      canvas.remove()
      device.destroy()
    }
  })
  console.log('Sky monitor', result)
  assert.deepEqual(result.failures, [])
  for (const [i, item] of result.records.entries()) {
    assert.deepEqual(item.size, [256 * 2 ** i, Math.round(256 * 2 ** i * 0.3)])
    assert.equal(item.held, 0)
    assert.equal(item.heading, i + 1)
    for (const [index, channel] of [2, 0, 1].entries()) {
      const pixel = item.pixels[index]
      assert.ok(pixel[channel] > 200)
      assert.equal(pixel[(channel + 1) % 3], 0)
      assert.equal(pixel[3], 255)
    }
  }
}
