import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'
import { m, setup, standing } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: { contents: `export { PalmMonitor } from './src/renderer/plants/palms/palm-monitor'\nexport { palmKinds } from './src/simulation/plants/palms/palms'`, resolveDir: process.cwd() },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { PalmMonitor, palmKinds } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const browser = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
before(() => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } } }))
after(() => browser ? Object.defineProperty(globalThis, 'navigator', browser) : delete globalThis.navigator)

const wide = [930, 300], phone = [390, 276]
/** A scene without palms and the example palms of the FRONDZ window beside it. */
async function window(base, [across, down] = wide, live = (s) => s) {
  const scene = setup({ palms: 0, ...base }), { device, output, rig, sim, renderer } = scene, writes = []
  const screen = { configure() {}, unconfigure() {}, getCurrentTexture: () => device.createTexture({ size: [across, down], format: 'bgra8unorm' }) }
  const monitor = new PalmMonitor({ width: 0, height: 0, getContext: () => screen }, {
    palms: 'example', size: () => ({ across, down, density: 1 }), failed: () => assert.fail('the example stopped'),
  })
  const { writeBuffer } = device.queue, { createCommandEncoder } = device
  device.queue.writeBuffer = (buffer, ...rest) => {
    if (buffer.label === 'Camera on the palms') writes.push(Float32Array.from(rest[1]))
    else writeBuffer(buffer, ...rest)
  }
  device.createCommandEncoder = (spec) => {
    const encoder = createCommandEncoder(spec), { beginRenderPass } = encoder
    return { ...encoder, beginRenderPass: (pass) => ({ setViewport() {}, ...beginRenderPass(pass) }) }
  }
  let s = scene.s
  return { ...scene, monitor, writes, tune(patch) { s = { ...s, ...patch } }, async pictures(frames, force = false) {
    writes.length = 0
    for (let i = 0; i < frames; i++) {
      renderer.render(output, rig, sim, live(s, sim), 0)
      // Past the 24 pictures a second that the window allows itself.
      monitor.last = -Infinity
      renderer.paintPalms(monitor, force)
      await renderer.looks.pending
    }
    return writes.length
  }, end() {
    monitor.close()
    renderer.destroy()
    output.destroy()
    scene.maps.destroy()
  } }
}

test('the example rests while only the camera of the scene moves', async () => {
  const w = await window()
  assert.ok(await w.pictures(9) > 0)
  assert.equal(standing(w.renderer, 'palm grove'), undefined, 'the scene itself has no palms')
  assert.equal(await w.pictures(9), 0)
  w.rig.camera.position.x += .5
  w.rig.camera.updateMatrixWorld()
  assert.equal(await w.pictures(9), 0)
  assert.equal(await w.pictures(2, true), 2, 'a scene that asks for a new picture gets one')
  w.sim.time += .05
  assert.equal(await w.pictures(3), 1)
  w.tune({ palmFronds: 20 })
  assert.equal(await w.pictures(3), 1)
  w.end()
})

test('every crown of the example is in the picture, whatever grows', async () => {
  for (const size of [wide, phone]) for (const palmKind of palmKinds) for (const palmHeight of [.5, 1, 1.5]) {
    const w = await window({ palmKind, palmHeight, palmLean: 1 }, size)
    while (!await w.pictures(1)) continue
    const vp = w.writes[0], { palms } = w.monitor.grove
    const seen = (...at) => {
      const [cx, cy, , cw] = [0, 1, 2, 3].map((row) => [...at, 1].reduce((sum, value, i) => sum + value * vp[row + i * 4], 0))
      assert.ok(cw > 0)
      return [cx / cw, cy / cw]
    }
    const feet = palms.map(({ x, y, z }) => seen(x, y, z)[0])
    assert.equal(palms.length, 5)
    for (const { kind, x, y, z, height, lean: [dx, dz] } of palms) {
      const [across, up] = seen(x + dx * height, y + height, z + dz * height)
      assert.ok(Math.abs(across) < 1 && up > -.6 && up < .85, `${kind} ×${palmHeight} at ${across}, ${up}`)
    }
    assert.ok(Math.max(...feet) - Math.min(...feet) > 1.3, `they fill the width: ${feet}`)
    w.end()
  }
})

test('the example shows both kinds of a mixed grove, and the plants under it', async () => {
  const w = await window({ palmKind: 'Royal', palmOther: 'Date', palmShare: 50, palmUnder: 100 })
  await w.pictures(4)
  const { grove } = w.monitor
  assert.deepEqual(new Set(grove.palms.map(({ kind }) => kind)), new Set(['Royal', 'Date']))
  const all = grove.shrubs.map(({ x, z }) => [x, z])
  w.tune({ palmUnder: 40 })
  await w.pictures(4)
  assert.ok(grove.shrubs.length > 0)
  assert.deepEqual(grove.shrubs.map(({ x, z }) => [x, z]), all.slice(0, grove.shrubs.length), 'a lower setting only takes plants away')
  w.end()
})

test('automation anywhere in the scene leaves the example as it is', async () => {
  const look = { palmKind: 'Jungle', palmShare: 20, palmUnder: 40, palmSkirt: .5, palmShade: .4 }
  const still = await window(look), moved = await window({ ...look, routes: { mist: 1 } }, wide, m.renderSettings)
  for (const w of [still, moved]) while (!await w.pictures(1)) continue
  const { stems, values } = moved.monitor.grove
  assert.equal(stems.length, 5)
  assert.deepEqual(stems, still.monitor.grove.stems)
  assert.ok(values.every(Number.isFinite))
  assert.deepEqual(values, still.monitor.grove.values)
  still.end()
  moved.end()
  const growing = await window({ ...look, routes: { palmHeight: 1 } }, wide, (s, sim) => { sim.time = sim.signalTime += .7; return m.renderSettings(s, sim) })
  while (!await growing.pictures(1)) continue
  const before = growing.monitor.grove.stems[0].height
  await growing.pictures(6)
  assert.notEqual(growing.monitor.grove.stems[0].height, before, 'and automation of the palms shows')
  growing.end()
})

test('the redwoods of a scene leave the example in daylight', async () => {
  const w = await window({ redwoods: 12, redwoodFog: .5, haze: 1 })
  const shade = () => w.renderer.frameData[m.at.redwoods]
  for (let i = 0; i < 90 && !(shade() > .3 && w.writes.length); i++) await w.pictures(1, true)
  assert.ok(shade() > .3, 'the scene lies in their shade')
  const { redwoods } = m.at
  assert.deepEqual([...w.writes[0].subarray(redwoods, redwoods + 4)], [0, 0, 0, 0])
  w.end()
})

test('the example stands in a straight space, however the scene is bent', async () => {
  const straight = await window(), bent = await window({ space: 'Klein bottle', pattern: 'Kaleidoscope' })
  await straight.pictures(4)
  await bent.pictures(4)
  assert.deepEqual([m.at.scene + 2, m.at.pattern].map((i) => bent.monitor.stage.shown[i]), [0, 0])
  straight.end()
  bent.end()
})

test('the example casts its own shade, and all of it lies on its map', async () => {
  for (const size of [wide, phone]) for (const palmKind of ['Coconut', 'Clump', 'Royal']) {
    const w = await window({ palmKind, shadows: false, contactFilter: 0, palmHeight: 1.4, palmLean: .8 }, size)
    while (!await w.pictures(1)) continue
    const [numbers] = w.writes, { palms } = w.monitor.grove, sun = numbers.subarray(m.at.light, m.at.eye)
    assert.equal(numbers[m.at.detail + 3], 1, 'whether or not the scene has shadows')
    const { photoUV } = m.at
    assert.deepEqual([...numbers.subarray(photoUV + 7, photoUV + 12)], [0, ...numbers.subarray(photoUV + 8, photoUV + 11), 1], 'its edge is smooth, and it is no print of many pictures')
    const onMap = (...at) => [0, 1, 2].map((row) => [...at, 1].reduce((sum, value, i) => sum + value * sun[row + i * 4], 0))
    for (const { x, y, z, height, lean: [dx, dz] } of palms) for (const [px, py, pz] of [[x, y, z], [x + dx * height, y + height, z + dz * height]]) {
      const [across, up, deep] = onMap(px, py, pz)
      assert.ok(Math.abs(across) < .95 && Math.abs(up) < .95 && deep > 0 && deep < 1, `${palmKind}: ${[across, up, deep]}`)
    }
    w.end()
  }
})
