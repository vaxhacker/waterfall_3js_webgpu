import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(), contents: `
      export * from './packages/waterfall-core/src/ui/treez-settings'
      export { PineMonitor } from './packages/waterfall-core/src/gpu/pine-monitor'
      export { otherLocations, settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
      export { controls, defaults } from './packages/waterfall-core/src/sim/settings'
      export { instrumentFor } from './packages/waterfall-core/src/ui/instrument-catalog'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { pineLooks, pineGroups, pineKeys, pineStatus, PineMonitor, instrumentFor, otherLocations, settingLocations, controls, defaults } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('Treez owns the pine dials and preserves the individual Explorer rows', () => {
  const world = Object.entries(settingLocations).filter(([key]) => key.startsWith('World › Evergreen trees'))
    .flatMap(([, keys]) => keys.split(' ')).sort()
  assert.deepEqual(world, [...pineKeys].sort())
  assert.deepEqual(Object.values(pineGroups).flatMap(group => Object.keys(group)).sort(), world)
  for (const key of world) {
    assert.equal(instrumentFor(key), 'treez', key)
    assert.deepEqual(otherLocations[key], ['Apps › Treez'])
  }
  assert.equal(instrumentFor('foliage'), 'growroom')
})

test('a grove changes only the pine shape and count, preserving sites and other plants', () => {
  for (const [name, patch] of Object.entries(pineLooks)) {
    assert.deepEqual(Object.keys(patch).sort(), pineKeys.filter(key => key !== 'pineSeed').sort(), name)
    for (const [key, value] of Object.entries(patch)) {
      const [, low, high, step] = controls[key], n = (value - low) / step
      assert.ok(value >= low && value <= high && Math.abs(n - Math.round(n)) < 1e-6, `${name} ${key}`)
    }
  }
  assert.match(pineStatus({ ...defaults, foliage: false, pines: 5 }), /off/)
  assert.match(pineStatus({ ...defaults, foliage: true, pines: 5, palms: 14 }), /2 of 16/)
})

test('Treez draws a separate sample with the scene shader and turns only its own camera', async () => {
  const { setup } = await import('./gpu-commands.mjs')
  const { s, device, renderer, output, rig, sim, maps } = setup({ pines: 0, palms: 2, pineSeed: 4 })
  const browser = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } } })
  const screen = { configure() {}, unconfigure() {}, getCurrentTexture: () => output }
  let view = 'Tree', turn = 0
  const monitor = new PineMonitor({ getContext: () => screen }, {
    size: () => ({ across: 350, down: 450, density: 1 }), inspect: () => ({ turn, view }),
    failed: () => assert.fail('the preview stopped'),
  })
  const pine = () => device.log.draws.filter(([name]) => name === 'pineVS')
  let camera
  const write = device.queue.writeBuffer
  device.queue.writeBuffer = (buffer, ...args) => {
    if (buffer.label === 'Camera on the pine') camera = args[1].slice()
    else write(buffer, ...args)
  }
  try {
    renderer.render(output, rig, sim, s, 0)
    const source = renderer.windowFrame.globals, before = source.slice()
    assert.equal(pine().length, 0)
    const draw = async () => {
      device.log.draws.length = 0
      renderer.paintPines(monitor, true)
      await renderer.looks.pending
      if (!pine().length) renderer.paintPines(monitor, true)
      assert.deepEqual(pine(), [['pineVS', 'pineFS', 8448, 1, 16384, 0]])
      assert.deepEqual(source, before)
      assert.ok(camera.every(Number.isFinite))
      return camera.slice(0, 16)
    }
    const full = await draw()
    turn = 1.4
    assert.notDeepEqual(await draw(), full)
    turn = 0
    view = 'Crown'
    const crown = await draw()
    assert.notDeepEqual(crown, full)
    view = 'Bark'
    assert.notDeepEqual(await draw(), crown)
    view = 'Tree'
    assert.deepEqual(await draw(), full)
  } finally {
    monitor.close()
    renderer.destroy()
    output.destroy()
    maps.destroy()
    if (browser) Object.defineProperty(globalThis, 'navigator', browser)
    else delete globalThis.navigator
  }
  assert.equal(device.log.live, 0)
})
