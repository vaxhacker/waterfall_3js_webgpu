// Offscreen motion check with the actual scene renderer. See docs/reviews/SPHERES.md.
// A supplied source directory replaces only the lens field, shader and the two
// drum-driven presets. Keep terrain, water and lighting identical in both runs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { build } from 'esbuild'
import { drumLenses } from './fixtures/drum-lenses.mjs'
import { nativeGpu } from './native-gpu.mjs'

const { CASCADE_DAWN, CASCADE_MAPS } = process.env
assert.ok(
  CASCADE_DAWN && CASCADE_MAPS,
  'Set CASCADE_DAWN and CASCADE_MAPS to the local binding and decoded atlas',
)
const reference = process.argv.slice(2).find((arg) => !arg.startsWith('--'))
const { outputFiles } = await build({
  stdin: {
    contents: [
      'renderer/core/renderer',
      'renderer/core/materials',
      'simulation/settings/settings',
      'simulation/modulation/modulation',
      'simulation/core/dynamics',
      'simulation/camera/camera',
      'simulation/core/environment',
    ]
      .map((file) => `export * from "./src/${file}"`)
      .join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  write: false,
  loader: { '.wgsl': 'text', '.bin': 'binary' },
  plugins: [
    {
      name: 'lens-materials',
      setup(b) {
        if (reference) {
          b.onLoad({ filter: /[/]renderer[/]water[/]spheres[/]suspended[.]wgsl$/ }, () => ({
            contents: readFileSync(resolve(reference, 'src/renderer/water/spheres/suspended.wgsl'), 'utf8'),
            loader: 'text',
          }))
          b.onLoad({ filter: /[/]simulation[/]water[/]spheres[/]suspended[.]ts$/ }, () => ({
            contents: readFileSync(resolve(reference, 'src/simulation/water/spheres/suspended.ts'), 'utf8'),
            loader: 'ts',
          }))
        }
        b.onLoad({ filter: /[.]webp$/ }, ({ path }) => ({
          contents: basename(path, '.webp'),
          loader: 'text',
        }))
        b.onLoad({ filter: /[/]renderer[/]core[/]materials[.]ts$/ }, ({ path }) => ({
          contents: `${readFileSync(path, 'utf8')}\nexport {layers,streams}`,
          loader: 'ts',
        }))
      },
    },
  ],
})
const m = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)
const { gpu, globals } = nativeGpu(process.platform === 'linux' ? ['backend=vulkan'] : [])
Object.assign(globalThis, globals)
const adapter = await gpu.requestAdapter()
const device = await adapter.requestDevice()
const errors = []
device.addEventListener('uncapturederror', (e) => errors.push(e.error.message))
const width = 512,
  height = 288,
  count = width * height
const output = device.createTexture({
  size: [width, height],
  format: 'rgba8unorm',
  usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
})
const readback = device.createBuffer({
  size: count * 12,
  usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
})
const maps = m.atlas(device)
const camera = new m.CameraRig()
const keys = new Set()
let renderer

async function readFrame() {
  // Linear RGBA16F carries the material ID. Evaluate visibility there and
  // actual displayed color changes after bloom, grading and antialiasing.
  const cmd = device.createCommandEncoder()
  cmd.copyTextureToBuffer({ texture: output }, { buffer: readback, bytesPerRow: width * 4 }, [width, height])
  cmd.copyTextureToBuffer(
    { texture: renderer.images.color },
    { buffer: readback, offset: count * 4, bytesPerRow: width * 8 },
    [width, height],
  )
  device.queue.submit([cmd.finish()])
  await readback.mapAsync(GPUMapMode.READ)
  assert.deepEqual(errors, [])
  const bytes = readback.getMappedRange()
  const rgb = new Uint8Array(bytes, 0, count * 4).slice()
  const hdr = new Uint16Array(bytes, count * 4)
  const y = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const k = i * 4
    y[i] =
      hdr[k + 3] === 0x5670 // 103 in binary16
        ? 0.2126 * rgb[k] + 0.7152 * rgb[k + 1] + 0.0722 * rgb[k + 2]
        : NaN
  }
  readback.unmap()
  return { rgb, y }
}

async function measure(name, start, frames, live) {
  const { scene, patch } = drumLenses[name] ?? { scene: name }
  const index = m.presets.findIndex((p) => p.name === scene)
  assert.ok(index >= 0, scene)
  const base = { ...m.preset(index), ...patch }
  const sim = new m.Simulation()
  sim.time = sim.signalTime = start
  let s = m.liveSettings(live ? base : { ...base, routes: {} }, sim)
  renderer.clear()
  renderer.syncTerrain(s, sim)
  camera.frame(s)
  camera.arrival = s.settle
  sim.transit.advance(s, start, m.riverFlow(s), m.fallTime(s))
  let last, prior
  let peakChange = 0,
    peakArea = 0,
    squared = 0,
    samples = 0,
    contrast = 0,
    neighbors = 0
  for (let frame = 0; frame < frames + 2; frame++) {
    let steps = 0
    if (frame && live) {
      steps = m.advanceLive(sim, 1 / 30, base)
      s = m.liveSettings(base, sim)
      camera.advance(1 / 30, s, keys)
    } else if (frame) {
      for (; steps < 2; steps++) sim.tick(s)
    }
    camera.update(width / height, s.fov, 0, s, sim.terrain)
    renderer.render(output, camera, sim, s, steps, undefined, output.format)
    if (frame < 2) continue
    const now = await readFrame()
    let sum = 0,
      changed = 0,
      common = 0
    for (let i = 0; i < count; i++) {
      const value = now.y[i]
      if (!Number.isFinite(value)) continue
      if (i % width < width - 1 && Number.isFinite(now.y[i + 1]) && Number.isFinite(now.y[i + width])) {
        contrast += Math.hypot(value - now.y[i + 1], value - now.y[i + width])
        neighbors++
      }
      if (!last || !Number.isFinite(last.y[i])) continue
      sum += value - last.y[i]
      common++
      for (let c = i * 4; c < i * 4 + 3; c++) {
        if (Math.abs(now.rgb[c] - last.rgb[c]) > 12) {
          changed++
          break
        }
      }
      if (prior && Number.isFinite(prior.y[i])) {
        squared += (value - 2 * last.y[i] + prior.y[i]) ** 2
        samples++
      }
    }
    if (last) {
      assert.ok(common > 100, `${name} lost the lenses`)
      peakChange = Math.max(peakChange, Math.abs(sum / common))
      peakArea = Math.max(peakArea, (100 * changed) / common)
    }
    prior = last
    last = now
  }
  const rms = Math.sqrt(squared / samples),
    gradient = contrast / neighbors
  const row = { name, live, frames, peakChange, peakArea, rms, gradient }
  console.log(JSON.stringify(row, (_, v) => (typeof v === 'number' ? Number(v.toFixed(3)) : v)))
  assert.ok(Number.isFinite(rms) && gradient > 0)
  return row
}

try {
  for (const [i, name] of m.layers.entries()) {
    const pixels = readFileSync(resolve(CASCADE_MAPS, `${name}.rgba`))
    device.queue.writeTexture(
      { texture: maps, origin: [0, 0, i] },
      pixels,
      { bytesPerRow: 8192 },
      [2048, 2048],
    )
  }
  const stream = new m.MaterialStream(device, maps, () => {})
  stream.mipmaps(0, m.layers.length, 0)
  stream.mask = 2 ** m.layers.length - 1
  stream.view = maps.createView()
  stream.request = () => {}
  m.streams.set(maps, stream)
  renderer = new m.Renderer(device, output.format, maps, m.preset(0))
  console.log(adapter.info.description, width, height, reference ?? 'working tree')
  const silver = await measure('Silver drop', 1.45, 26, true)
  const glass = await measure('Clear bead', 1.2, 12, true)
  if (!reference) {
    assert.ok(silver.peakChange < 3 && silver.peakArea < 10 && silver.gradient > 6, silver.name)
    assert.ok(glass.peakChange < 2 && glass.peakArea < 24 && glass.gradient > 9, glass.name)
  }
  if (process.argv.includes('--all')) {
    const scenes = m.presets.filter(({ options }) => options.orbCount >= 0.5).map(({ name }) => name)
    for (const name of [...Object.keys(drumLenses), ...scenes]) {
      const row = await measure(name, 3.17, name === silver.name ? 18 : 12, false)
      // Small beads reflecting a star field stress the shader independently
      // of the score. Keep a contrast floor alongside the temporal limit.
      if (!reference && name === 'Twelve Places at Midnight')
        assert.ok(row.rms < 17 && row.gradient > 12, name)
    }
  }
} finally {
  renderer?.destroy()
  for (const resource of [readback, output, maps, device]) resource.destroy()
}
