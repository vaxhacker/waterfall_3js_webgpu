// Optional Dawn study. Keep the renderer and its submission path unchanged.
// Each scene draws the same number of ticks, even if a software adapter
// takes several seconds to compile a new pipeline. See reviews/LOW-GPU.md.
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const warmup = 3

function median(values) {
  const sorted = values.toSorted((a, b) => a - b)
  const half = sorted.length / 2
  return (sorted[Math.floor(half)] + sorted[Math.ceil(half) - 1]) / 2
}

// Read the actual presentation image after timing. A 1100px Laptop target
// needs a padded row in the transfer buffer, unlike a 640px Ultra light one.
async function bytes(device, output) {
  const { width, height } = output
  const stride = 4 * width
  const bytesPerRow = Math.ceil(stride / 256) * 256
  const buffer = device.createBuffer({
    size: bytesPerRow * height,
    usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
  })
  try {
    const cmd = device.createCommandEncoder()
    cmd.copyTextureToBuffer({ texture: output }, { buffer, bytesPerRow }, [width, height])
    device.queue.submit([cmd.finish()])
    await buffer.mapAsync(GPUMapMode.READ)
    const packed = new Uint8Array(stride * height)
    const rows = new Uint8Array(buffer.getMappedRange())
    for (let i = 0; i < height; i++)
      packed.set(rows.subarray(bytesPerRow * i, bytesPerRow * i + stride), stride * i)
    buffer.unmap()
    return packed
  } finally {
    buffer.destroy()
  }
}

export async function lowGpuStudy(m, device, { dir, profile, indices, frames, materials, png }) {
  assert.ok(['Ultra light', 'Laptop', 'Battery'].includes(profile), 'Use --profile=Ultra-light, Laptop or Battery')
  assert.ok(frames > warmup, 'Use at least four frames to measure a warm draw')
  const budget = new m.DeviceBudget()
  budget.limits = m.deviceProfiles[profile]
  const { limits } = budget
  const dt = 1 / limits.fps
  const side = m.materialSide(false, limits)
  const { atlas, sky } = await materials(m, device, side)
  const format = 'rgba8unorm'
  const display = new m.SpatialDisplay(device)
  const coverage = process.argv.includes('--bank-cost') ? (await import('./low-gpu-cost.mjs')).bankCounter(device) : undefined
  const renderer = new m.Renderer(device, format, atlas, budget.render(m.preset(indices[0])))
  const report = { profile, limits, side, dt, frames, warmup, scenes: [] }
  try {
    for (const index of indices) {
      const name = m.presets[index].name
      const base = m.preset(index)
      const { width, height } = m.frameSize(
        budget.render(base), 1920, 1080, 1, device.limits.maxTextureDimension2D, 1, limits.edge,
      )
      const output = device.createTexture({
        size: [width, height], format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
      })
      const stage = new m.Stage(budget)
      stage.attach(renderer)
      const { camera, sim } = stage
      const detector = new m.Sidechain(() => undefined)
      const keys = new Set()
      try {
        renderer.clear()
        camera.frame(base)
        const samples = []
        let last
        for (let i = 0; i < frames; i++) {
          const start = performance.now()
          const s = m.liveSettings(base, sim, detector)
          detector.syncWater(sim, s)
          renderer.syncTerrain(s, sim)
          camera.advance(dt, s, keys)
          detector.observeArea(s, sim, camera.camera)
          const steps = m.advanceLive(sim, dt, base, s, detector)
          camera.update(width / height, s.fov, 0, s, sim.terrain)
          last = s
          const prepared = performance.now()
          stage.draw(output, s, steps, dt, 0, 1, display.prepare(output, limits))
          const submitted = performance.now()
          await device.queue.onSubmittedWorkDone()
          const complete = performance.now()
          samples.push({
            prepareMs: prepared - start, submitMs: submitted - prepared, elapsedMs: complete - start,
          })
        }
        const rgba = await bytes(device, output)
        await writeFile(join(dir, `${String(index).padStart(3, '0')}.png`), png(m, rgba, width, height))
        const scene = display.size ?? output
        const warm = samples.slice(warmup)
        const medianMs = median(warm.map((s) => s.elapsedMs))
        const maxMs = Math.max(...warm.map((s) => s.elapsedMs))
        const cpuMs = median(warm.map((s) => s.submitMs + s.prepareMs))
        const banks = await coverage?.(renderer, budget.render(last))
        report.scenes.push({
          index, name, width, height, sceneWidth: scene.width, sceneHeight: scene.height,
          medianMs, maxMs, cpuMs, banks, samples,
        })
        console.log(name, profile, `${scene.width}×${scene.height}`, medianMs.toFixed(1), 'ms median')
        await writeFile(join(dir, 'low-gpu.json'), JSON.stringify(report, null, 2))
      } finally {
        output.destroy()
        detector.disconnect()
      }
    }
  } finally {
    renderer.destroy()
    display.destroy()
    atlas.destroy()
    sky.destroy()
  }
}
