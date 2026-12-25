import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { writeFile } from 'node:fs/promises'

// Render the real scene passes into a readable attachment with a known,
// synthetic texture atlas. This isolates light and geometry and works
// in the same fresh Chrome profile as the offline WebGPU smoke tests.
async function renderStudy(captureImages) {
  const m = window.orreryStudy
  const adapter = await navigator.gpu.requestAdapter()
  const device = await adapter.requestDevice()
  const errors = [],
    frames = []
  device.addEventListener('uncapturederror', (e) => {
    errors.push(e.error.message)
    console.error(e.error.message.slice(0, 600))
  })
  const T = GPUTextureUsage,
    B = GPUBufferUsage,
    MapMode = GPUMapMode
  const width = 384,
    height = 216
  const maps = device.createTexture({
    size: [64, 64, 24],
    format: 'rgba8unorm',
    usage: T.TEXTURE_BINDING | T.COPY_DST,
  })
  const output = device.createTexture({
    size: [width, height],
    format: 'rgba8unorm',
    usage: T.RENDER_ATTACHMENT | T.COPY_SRC,
  })
  const buffer = device.createBuffer({ size: width * height * 4, usage: B.MAP_READ | B.COPY_DST })
  let renderer
  const timings = []
  try {
    const pixels = new Uint8Array(64 * 64 * 24 * 4)
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = 68 + (i % 101)
      pixels[i + 1] = 105
      pixels[i + 2] = 170
      pixels[i + 3] = 255
    }
    device.queue.writeTexture({ texture: maps }, pixels, { bytesPerRow: 256, rowsPerImage: 64 }, [64, 64, 24])
    const settings = {
      ...m.preset(m.sceneIndex('Lunar Falls')),
      framePitch: -7,
      frameYaw: 0,
      frameRadius: 16,
      frameY: 4.6,
      frameZ: -1.6,
      fov: 56,
      sky: 'Sunlight',
      backdrop: 'Landscape',
      exposure: -1,
      skyPower: 0.52,
      planetType: 'Gas giant',
      moonType: 'Cratered',
      shadows: false,
      glare: 0,
      bloom: 0,
      shafts: 0,
      moon: 0,
      planet: 0,
      rings: 0,
      shutter: 0,
      quality: 'Low',
      ripple: 0,
      sunlight: 0.9,
      aa: false,
    }
    const camera = new m.CameraRig(),
      sim = new m.Simulation()
    camera.frame(settings)
    camera.arrival = settings.settle
    camera.update(width / height, settings.fov, 0, settings)
    renderer = new m.Renderer(device, output.format, maps, settings)
    renderer.syncTerrain(settings, sim)
    const capture = async (name, patch = {}) => {
      const s = m.validateSettings({ ...settings, ...patch })
      const start = performance.now()
      renderer.render(output, camera, sim, s, 0)
      const cmd = device.createCommandEncoder()
      cmd.copyTextureToBuffer({ texture: output }, { buffer, bytesPerRow: width * 4 }, [width, height])
      device.queue.submit([cmd.finish()])
      await buffer.mapAsync(MapMode.READ)
      const data = new Uint8Array(buffer.getMappedRange()).slice()
      buffer.unmap()
      timings.push([name, Math.round(performance.now() - start)])
      if (errors.length) throw Error(errors.join('\n'))
      if (captureImages) {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0)
        frames.push([name, canvas.toDataURL()])
      }
      return data
    }
    const program = (name) => m.orreryPrograms.find((p) => p.name === name).patch
    const delta = (a, b, top = 0, bottom = height) => {
      let change = 0,
        energy = 0,
        n = 0
      for (let i = top * width * 4; i < bottom * width * 4; i += 4) {
        const d = a[i] + a[i + 1] + a[i + 2] - b[i] - b[i + 1] - b[i + 2]
        change += Math.abs(d) > 5
        energy += d
        ++n
      }
      return { pixels: change, brightness: energy / (n * 3) }
    }
    const manual = await capture('manual')
    const off = await capture('bypass', { ...program('Copper moon'), orreryEnabled: false, orreryTide: 0.4 })
    const bypass = manual.every((byte, i) => byte === off[i])
    const dark = await capture('total', program('Totality'))
    const annular = await capture('annular', program('Ring of fire'))
    const sun = await capture('clear', { ...program('Totality'), orreryMoonRadius: 0 })
    const eclipsed = await capture('copper', program('Copper moon'))
    const full = await capture('full', { ...program('Copper moon'), orreryShadow: 0 })
    const tide = await capture('tide', { ...program('Copper moon'), orreryShadow: 0, orreryTide: 0.4 })
    const orbit = await capture('arcs', program('Twin arcs'))
    const moved = await capture('turn', { ...program('Twin arcs'), orreryBearing: 65 })
    // Aim on opposite sides of the view. Sample a small region outside
    // the disc on each side to distinguish a moving beam from exposure.
    async function beam(name, x, patch = {}) {
      const scene = { moon: 4, moonLight: 3, moonPhase: 0, moonSpeed: 0, moonX: x, moonY: 12,
        lampMist: 0, sunlight: 0, ...patch }
      const a = await capture(`${name}-off`, scene)
      const b = await capture(`${name}-on`, { ...scene, moonShafts: 134 })
      const s = { ...settings, ...scene }
      const dir = (s.orreryEnabled ? m.orreryAt : m.manualSky)(s, sim.time).moon.axis
      const q = camera.camera.position.clone().set(...dir).multiplyScalar(100).add(camera.camera.position).applyMatrix4(camera.vp)
      const left = .5 + q.x * .5, top = .5 - q.y * .5
      const mean = (cx) => {
        let sum = 0, n = 0
        for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
          const d = Math.hypot(i - cx * width, j - top * height)
          if (d > .09 * height && d < .16 * height) {
            const k = (j * width + i) * 4
            for (let c = 0; c < 3; c++) sum += b[k + c] - a[k + c]
            n++
          }
        }
        return sum / (3 * n)
      }
      return { ...delta(b, a), unchanged: a.every((v, i) => v === b[i]), near: mean(left), far: mean(1 - left) }
    }
    const matched = m.matchCurrentSky({ ...settings, moon: 4, moonPhase: 0, moonSpeed: 0, moonX: 27, moonY: 12 }, sim.time)
    // Isolate the inactive comparisons from order-dependent rounding of
    // overlapping transparent droplets at the lip on software adapters.
    const still = { flow: 0, mist: 0, foam: 0 }
    const signals = {
      manualBeam: await beam('manual-beam', -27),
      orbitBeam: await beam('orbital-beam', 27, matched),
      newMoon: (await beam('new-moon', -27, { ...still, moonPhase: 180 })).unchanged,
      hidden: (await beam('hidden', 27, { ...still, moon: 0 })).unchanged,
      behind: (await beam('behind', 175, still)).unchanged,
      bypass,
      daylight: delta(sun, dark),
      ring: delta(annular, dark, 0, height / 2),
      moon: delta(full, eclipsed, 0, height / 2),
      tide: delta(tide, full, height / 2),
      stillSky: delta(tide, full, 0, height / 4),
      turn: delta(moved, orbit),
    }
    return { description: adapter.info.description, width, height, signals, timings, frames }
  } finally {
    renderer?.destroy()
    maps.destroy()
    buffer.destroy()
    output.destroy()
    device.destroy()
  }
}

export async function checkOrreryGPU(page) {
  const { outputFiles } = await build({
    stdin: {
      contents: [
        'simulation/settings/settings',
        'simulation/tours/tours',
        'simulation/sky/orrery/orrery-programs',
        'simulation/sky/orrery/orrery',
        'simulation/scenes/sharing/config',
        'renderer/core/renderer',
        'simulation/camera/camera',
        'simulation/core/dynamics',
      ]
        .map((file) => 'export * from "./src/' + file + '"')
        .join('\n'),
      resolveDir: process.cwd(),
    },
    loader: { '.bin': 'binary', '.wgsl': 'text', '.webp': 'empty' },
    bundle: true,
    format: 'iife',
    globalName: 'orreryStudy',
    target: 'es2022',
    write: false,
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  const { frames, signals, ...details } = await page.evaluate(renderStudy, !!process.env.ORRERY_CAPTURE)
  console.log('Orrery frame study', details, signals)
  for (const [name, url] of frames)
    await writeFile('.cache/orrery-' + name + '.png', Buffer.from(url.split(',')[1], 'base64'))
  for (const { pixels, near, far } of [signals.manualBeam, signals.orbitBeam]) {
    assert.ok(pixels > 1000 && near > 2 && near > far * 1.5, 'Moon beam missed the disc')
  }
  assert.ok(signals.newMoon && signals.hidden && signals.behind, 'Inactive Moon produced rays')
  assert.equal(signals.bypass, true, 'Manual sky changed while the orbital model was disabled')
  assert.ok(signals.daylight.brightness > 4)
  assert.ok(signals.ring.brightness > 1)
  assert.ok(signals.moon.pixels > 40)
  assert.ok(signals.tide.pixels > 50)
  assert.equal(signals.stillSky.pixels, 0)
  assert.ok(signals.turn.pixels > 500)
}
