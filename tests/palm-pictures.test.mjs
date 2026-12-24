import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

const width = 384, height = 216
/** Draws scenes on a real device, on plain gray materials. */
async function studio(name, patch) {
  const { gpu, globals } = nativeGpu(), kept = Object.fromEntries(Object.keys(globals).map((key) => [key, globalThis[key]]))
  Object.assign(globalThis, globals)
  const { GPUTextureUsage: T, GPUBufferUsage: B, GPUMapMode } = globals
  const device = await (await gpu.requestAdapter()).requestDevice(), errors = []
  device.addEventListener('uncapturederror', ({ error }) => errors.push(error.message))
  const maps = device.createTexture({ size: [64, 64, 24], format: 'rgba8unorm', usage: T.TEXTURE_BINDING | T.COPY_DST })
  device.queue.writeTexture({ texture: maps }, new Uint8Array(64 * 64 * 24 * 4).fill(120), { bytesPerRow: 256, rowsPerImage: 64 }, [64, 64, 24])
  const output = device.createTexture({ size: [width, height], format: 'rgba8unorm', usage: T.RENDER_ATTACHMENT | T.COPY_SRC })
  const buffer = device.createBuffer({ size: 1536 * height, usage: B.MAP_READ | B.COPY_DST })
  const base = m.validateSettings({
    ...m.preset(m.presets.findIndex((p) => p.name === name)), quality: 'High', bloom: 0, shafts: 0, mist: 0, spray: 0, shutter: 0, aa: false, ...patch,
  })
  const camera = new m.CameraRig(), sim = new m.Simulation()
  camera.frame(base)
  camera.arrival = base.settle
  camera.update(width / height, base.fov, 0, base)
  sim.time = 3
  const renderer = new m.Renderer(device, output.format, maps, base)
  renderer.syncTerrain(base, sim)
  const picture = async () => {
    const cmd = device.createCommandEncoder()
    cmd.copyTextureToBuffer({ texture: output }, { buffer, bytesPerRow: 1536 }, [width, height])
    device.queue.submit([cmd.finish()])
    await buffer.mapAsync(GPUMapMode.READ)
    const data = new Uint8Array(buffer.getMappedRange()).slice()
    buffer.unmap()
    return data
  }
  return {
    /** The scene with these settings, once all it needs has been compiled. */
    async draw(change = {}) {
      const s = m.validateSettings({ ...base, ...change })
      for (;;) {
        renderer.render(output, camera, sim, s, 0)
        if (!renderer.looks.pending) return picture()
        await renderer.looks.pending
      }
    },
    end() {
      assert.deepEqual(errors, [])
      for (const thing of [renderer, maps, output, buffer, device]) thing.destroy()
      Object.assign(globalThis, kept)
    },
  }
}
const pixels = Array.from({ length: width * height }, (_, i) => i)
const light = (data, i) => .2126 * data[4 * i] + .7152 * data[4 * i + 1] + .0722 * data[4 * i + 2]
const mean = (data) => pixels.reduce((sum, i) => sum + light(data, i), 0) / pixels.length
const differs = (a, b) => pixels.filter((i) => [0, 1, 2].some((c) => Math.abs(a[4 * i + c] - b[4 * i + c]) > 12))

test('snow, wind and shade show in the picture', { skip: !process.env.CASCADE_DAWN, timeout: 120000 }, async () => {
  const w = await studio('Palm Spring', { palms: 12, palmKind: 'Jungle', palmPlace: 'Over the water', palmSway: 0, shadows: true })
  try {
    const bare = await w.draw({ palms: 0 }), still = await w.draw(), palms = differs(still, bare)
    assert.ok(palms.length > .05 * pixels.length, `${palms.length} pixels of palms`)
    assert.equal(differs(await w.draw(), still).length, 0, 'the same settings give the same picture')

    const pale = (data) => palms.filter((i) => Math.min(...data.subarray(4 * i, 4 * i + 3)) > 110).length
    const before = pale(still), after = pale(await w.draw({ palmSnow: 1 }))
    assert.ok(after > before + .04 * palms.length, `snow makes ${before} pale pixels ${after}`)

    // With short leaflets, only trunks and fronds that bend can leave their places.
    const upright = { palmKind: 'Royal', palmWidth: m.controls.palmWidth[1] }
    const calm = new Set(differs(await w.draw({ ...upright, palmWind: 1 }), bare)), blown = differs(await w.draw({ ...upright, palmWind: 100 }), bare)
    const left = blown.filter((i) => !calm.has(i)).length / blown.length
    assert.ok(left > .25, `${left} of the palms bends away in a storm`)

    const dark = []
    for (const palmShade of [0, .01, .25, .5, .75, 1]) dark.push(mean(still) - mean(await w.draw({ palmShade })))
    const all = dark.at(-1), told = `leaf shade darkens by ${dark.map((value) => value.toFixed(3)).join(', ')}`
    assert.ok(all > .2, told)
    assert.ok(dark[1] < .1 * all, told)
    for (let i = 2; i < dark.length; i++) assert.ok(dark[i] - dark[i - 1] > .1 * all, told)
  } finally { w.end() }
})
