import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// Draw the same frame with a full list and then with per-view rejection.
// Hold all sun, clock, mesh and quality inputs fixed between readbacks.
export async function compareScans(m, device, dir, { atlas, sky }) {
  const T = GPUTextureUsage,
    B = GPUBufferUsage
  const originalTexture = device.createTexture.bind(device)
  device.createTexture = (spec) => {
    if (
      ['Sun shadow depth', 'Local scene radiance and inverse distance', 'Reflection', 'Depth'].includes(
        spec.label,
      )
    )
      spec.usage |= T.COPY_SRC
    return originalTexture(spec)
  }
  const createOutput = (w, h) =>
    device.createTexture({ size: [w, h], format: 'rgba8unorm', usage: T.RENDER_ATTACHMENT | T.COPY_SRC })
  const renderer = new m.Renderer(device, 'rgba8unorm', atlas, m.preset(0))
  const originalView = renderer.field.project.bind(renderer.field),
    originalShadow = renderer.field.shadows.bind(renderer.field)
  const fullBanks = renderer.drawBanks.bind(renderer)
  // Bypass the visibility lists for the reference pass, including mirror and light.
  const read = async (texture) => {
    const rowSize = Math.ceil((texture.width * (texture.format === 'rgba16float' ? 8 : 4)) / 256) * 256
    const size = rowSize * texture.height * texture.depthOrArrayLayers
    const readback = device.createBuffer({ size, usage: B.MAP_READ | B.COPY_DST })
    const cmd = device.createCommandEncoder()
    cmd.copyTextureToBuffer(
      { texture },
      { buffer: readback, bytesPerRow: rowSize, rowsPerImage: texture.height },
      [texture.width, texture.height, texture.depthOrArrayLayers],
    )
    device.queue.submit([cmd.finish()])
    await readback.mapAsync(GPUMapMode.READ)
    let data = new Uint8Array(readback.getMappedRange()).slice()
    readback.unmap()
    readback.destroy()
    return Buffer.from(data.buffer)
  }
  const tests = [
    ['Hidden Sanctuary', 'Low', false, 429, 241],
    ['One Step from the Edge', 'Low', false, 429, 241],
    ['Golden Hour', 'Low', false, 429, 241],
    ['The Two Operators', 'Low', false, 429, 241],
    ['First Light in Amber', 'Low', false, 429, 241],
    ['Lunar Falls', 'Low', false, 429, 241],
    ['Rain on the Desktop', 'Low', true, 1100, 619],
    ['Hemp Garden', 'High', true, 1286, 724],
    ['The Two Operators', 'High', true, 1286, 724],
    ['Nickel Orchard', 'Low', true, 1100, 619],
    ['Liquid Mandala', 'Low', false, 429, 241],
  ]
  const output = {}
  try {
    for (const [name, quality, shadows, w, h] of tests) {
      const index = m.presets.findIndex((p) => p.name === name)
      assert.ok(index >= 0)
      const s = { ...m.preset(index), quality, hdr: false, trace: false, ao: false, shadows, shutter: 0 }
      const camera = new m.CameraRig(),
        sim = new m.Simulation()
      sim.time = 3.17
      renderer.clear()
      renderer.syncTerrain(s, sim)
      camera.frame(s)
      camera.arrival = s.settle
      camera.update(w / h, s.fov, 0, s, sim.terrain)
      const image = createOutput(w, h)
      async function capture(full) {
        const t = performance.now()
        renderer.field.update(s, sim.terrain, m.landscapes.read(s).field)
        renderer.field.project = full ? () => undefined : originalView
        renderer.field.shadows = full ? () => {} : originalShadow
        renderer.drawBanks = full
          ? (pass, limit, density, depth, variant) => fullBanks(pass, limit, density, depth, variant)
          : fullBanks
        if (renderer.curtainProbe) renderer.curtainProbe.key = ''
        if (renderer.spheres?.capture) renderer.spheres.capture.key = ''
        renderer.shadows.invalidate()
        renderer.clear()
        renderer.render(image, camera, sim, s, 0)
        const frame = { image: await read(image), depth: await read(renderer.images.depth) }
        if (shadows) {
          assert.equal(renderer.shadow.width, quality === 'Low' ? 1024 : 3072)
          frame.shadow = await read(renderer.shadow)
        }
        if (renderer.images.mirror.width > 1) frame.mirror = await read(renderer.images.mirror)
        const cube = renderer.curtainProbe ?? renderer.spheres?.capture
        if (cube) frame.cube = await read(cube.cube)
        console.log(name, quality, full ? 'reference' : 'optimized', Math.round(performance.now() - t))
        return frame
      }
      const a = await capture(true),
        b = await capture(false)
      const stats = {}
      for (const key of Object.keys(a)) {
        let mismatch = 0
        if (!a[key].equals(b[key]))
          for (let i = 0; i < a[key].length; i++) if (a[key][i] !== b[key][i]) mismatch++
        stats[key] = { bytes: a[key].length, mismatch }
      }
      console.log(name, quality, JSON.stringify(stats))
      output[name + ' ' + quality] = stats
      image.destroy()
      await writeFile(join(dir, 'comparisons.json'), JSON.stringify(output, null, 2))
    }
  } finally {
    renderer.destroy()
    atlas.destroy()
    sky.destroy()
    device.createTexture = originalTexture
  }
  for (const [name, attachments] of Object.entries(output)) {
    for (const [attachment, stats] of Object.entries(attachments)) {
      assert.equal(stats.mismatch, 0, name + ' · ' + attachment)
    }
  }
}
