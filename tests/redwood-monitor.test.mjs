import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'
import { readGlobal, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: { contents: `export { RedwoodMonitor } from './packages/waterfall-core/src/gpu/redwood-monitor'; export { redwoodPasses } from './packages/waterfall-core/src/gpu/redwoods/passes'; export { renderSettings } from './packages/waterfall-core/src/sim/modulation'`, resolveDir: process.cwd() },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'text', '.webp': 'empty' },
})
const { RedwoodMonitor, redwoodPasses, renderSettings } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const browser = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
before(() => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } } }))
after(() => browser ? Object.defineProperty(globalThis, 'navigator', browser) : delete globalThis.navigator)

/** A scene and one picture of the example redwood in the OLD GROWTH window beside it. */
function window(redwood, patch, size = {}) {
  const scene = setup({ redwoodSway: 0, ...patch }), { device, output, rig, sim, renderer } = scene, views = [], told = [], planting = []
  const screen = { wiped: 0, configure() {}, unconfigure() { screen.wiped++ }, getCurrentTexture: () => device.createTexture({ size: [280, 940], format: 'bgra8unorm' }) }
  const monitor = new RedwoodMonitor({ width: 0, height: 0, getContext: () => screen }, {
    redwood, planting: busy => planting.push(busy), size: () => ({ across: 280, down: 940, density: 1, metres: 118, left: .3, room: Infinity, ...size }), shown: (metres) => told.push(metres),
  })
  const { writeBuffer } = device.queue
  device.queue.writeBuffer = (buffer, ...rest) => {
    if (/^Camera .*redwood$/.test(buffer.label)) views.push(Float32Array.from(rest[1]))
    else writeBuffer(buffer, ...rest)
  }
  let s = scene.s
  return { ...scene, monitor, screen, told, planting, views, tune(change) { s = { ...s, ...change } }, async pictures(frames, force = false, frame = s) {
    views.length = 0
    for (let i = 0; i < frames; i++) {
      renderer.render(output, rig, sim, frame, 0)
      // Past the 24 pictures a second that the window allows itself.
      monitor.last = -Infinity
      monitor.waited = 3
      renderer.paintRedwood(monitor, force)
      await renderer.looks.pending
    }
    return views.length
  }, end() {
    monitor.close()
    renderer.destroy()
    output.destroy()
    scene.maps.destroy()
  } }
}
/** Wait for its passes and draw it once. */
const first = async (w) => {
  for (let i = 0; i < 40; i++) if (await w.pictures(1)) return
  assert.fail('the example never came')
}
const place = (view, [x, y, z]) => {
  const row = (k) => view[k] * x + view[k + 4] * y + view[k + 8] * z + view[k + 12]
  return [row(0) / row(3), row(1) / row(3)]
}

for (const redwood of ['foot', 'whole']) test(`the ${redwood} is drawn when the tree changes and rests otherwise`, async () => {
  const w = window(redwood)
  await first(w)
  assert.equal(w.told.length, 1)
  w.rig.camera.position.x += .5
  w.rig.camera.updateMatrixWorld()
  w.sim.time += 3
  assert.equal(await w.pictures(6), 0)
  assert.equal(w.monitor.deferred, false, 'and lets the scene rest')
  assert.equal(await w.pictures(2, true), 2, 'a scene that asks for a new picture gets one')
  for (const change of [{ redwoodHeight: 100 }, { redwoodGirth: 8 }, { redwoodBark: 2 }, { frost: 60 }]) {
    w.tune(change)
    assert.equal(await w.pictures(12), 1, JSON.stringify(change))
  }
  w.end()
})

test('only another shape makes the example grow again', async () => {
  const w = window('foot')
  await first(w)
  // The feet settle.
  await w.pictures(4, true)
  const { tree, grove } = w.monitor, { revision } = grove
  for (const change of [{ redwoodColor: .9 }, { redwoodBark: .3 }, { redwoodMoss: 1 }, { redwoodFog: 0 }, { frost: 80 }, { redwoods: 9, redwoodSeed: 4 }]) {
    w.tune(change)
    await w.pictures(2)
    assert.equal(w.monitor.tree, tree, JSON.stringify(change))
    assert.equal(grove.revision, revision, JSON.stringify(change))
  }
  for (const change of [{ redwoodHeight: 60 }, { redwoodHollow: 0 }, { redwoodLimbs: 20 }, { redwoodKind: 'Giant sequoia' }]) {
    const { tree } = w.monitor
    w.tune(change)
    for (let i = 0; i < 40 && w.monitor.tree === tree; i++) await w.pictures(1)
    assert.notEqual(w.monitor.tree, tree, JSON.stringify(change))
  }
  w.end()
})

test('the limbs keep clear of the scale beside the whole tree, and a new width grows no other tree', async () => {
  const size = { room: 10 }, w = window('whole', { redwoodKind: 'Giant sequoia' }, size)
  await first(w)
  await w.pictures(4, true)
  const { grove } = w.monitor, { revision } = grove, wall = () => grove.data[15]
  assert.ok(wall() > 200 + 7 && wall() <= 200 + 9, `the limbs end at ${wall()}, and the leaves of a metre before 210`)
  size.room = 7
  assert.equal(await w.pictures(1), 1, 'another width is another picture')
  assert.ok(wall() < 200 + 6)
  size.room = 1e4
  await w.pictures(1)
  assert.equal(wall(), 0, 'with room enough every limb has its own length')
  assert.equal(grove.revision, revision)
  w.end()
  const wood = setup({ redwoods: 5 })
  wood.renderer.render(wood.output, wood.rig, wood.sim, wood.s, 0)
  assert.equal(wood.renderer.objects.redwoods?.data[15] ?? 0, 0, 'and so has every tree of a scene')
  wood.renderer.destroy()
})

test('no leaf of the example waits for a soft edge that a window never blends', async () => {
  for (const redwood of ['foot', 'whole']) for (const down of [840, 1130]) {
    const w = window(redwood, {}, { down })
    await first(w)
    assert.equal(w.monitor.grove.blends, false, `${redwood}, ${down} high`)
    w.end()
  }
})

test('the example is one tree of its own, the same whatever grows in the scene', async () => {
  const seen = []
  for (const patch of [{ redwoods: 0 }, { redwoods: 12, redwoodSeed: 5, redwoodPlace: 'Along the banks' }, { space: 'Klein bottle' }, { mist: 100 }, { cityBasin: 2.5 }, { citySluice: 1 }]) {
    const w = window('foot', patch)
    await first(w)
    const { monitor: { grove, tree }, renderer } = w
    assert.equal(tree.wood.filter(({ wood }) => wood === 'tree').length, 1)
    assert.notEqual(grove, renderer.objects.redwoods)
    assert.ok(tree.wood.every(({ x, z }) => Math.hypot(x - 200, z) < 40), 'far from the scene')
    assert.equal(grove.land(200, 0), 2, 'on ground of its own, so it has its roots and bark in every scene')
    assert.deepEqual(readGlobal(w.views[0], 'redwoods'), [Math.fround(.9), 0, 0, 0], 'in a shade of its own, whatever grows in the scene')
    seen.push(JSON.stringify([tree, [...w.views[0].subarray(0, 32)], [...w.views[0].subarray(48, 51), ...w.views[0].subarray(52, 55)]]))
    w.end()
  }
  assert.equal(new Set(seen).size, 1)
})

test('a scene with automation shows its example too, and no haze lies before a whole tree', async () => {
  const w = window('whole', { mist: 90, routes: { flow: 1 } })
  w.sim.signalTime = .3
  w.tune({})
  const live = renderSettings(w.s, w.sim)
  assert.ok(!Object.hasOwn(live, 'redwoodHeight'))
  for (let i = 0; i < 40 && !w.views.length; i++) await w.pictures(1, false, live)
  assert.equal(w.monitor.stopped, false)
  assert.equal(w.monitor.tree.wood.filter(({ wood }) => wood === 'tree').length, 1)
  assert.equal(w.monitor.grove.wood.length, w.monitor.tree.wood.length)
  assert.ok(readGlobal(w.renderer.frameData, 'air')[3] > 0, 'the scene has haze')
  assert.equal(readGlobal(w.views[0], 'air')[3], 0)
  w.end()
})

test('the foot is in the picture at every girth, and the whole tree stands to the scale of the window', async () => {
  for (const redwoodGirth of [1.8, 5, 9]) {
    const w = window('foot', { redwoodGirth })
    await first(w)
    const [x, y] = place(w.views[0], [200, 2, redwoodGirth / 2])
    assert.ok(Math.abs(x) < .01 && y > -1 && y < -.4, `the foot at ${x}, ${y}`)
    assert.ok(w.told[0] > 20, `${w.told[0]} m of the trunk`)
    w.end()
  }
  const w = window('whole')
  await first(w)
  assert.deepEqual(w.told, [w.s.redwoodHeight])
  for (const [metres, down] of [[0, -1], [59, 0], [118, 1]]) {
    const [x, y] = place(w.views[0], [200, 2 + metres, 0])
    assert.ok(Math.abs(x - (2 * .3 - 1)) < .001 && Math.abs(y - down) < .001, `${metres} m at ${x}, ${y}`)
  }
  w.end()
})

const shapes = [{}, { redwoodKind: 'Giant sequoia' }, { redwoodHeight: 112, redwoodGirth: 9, redwoodHollow: 1, redwoodFerns: 1, redwoodLean: 1 }, { redwoodFerns: 0, redwoodHollow: 0, redwoodGirth: 1.5, redwoodFlare: 0 }]

test('a window draws nothing that it did not prepare, and prepares nothing that it cannot draw', async () => {
  const drawn = new Set()
  for (const redwood of ['foot', 'whole']) for (const shape of shapes) {
    const w = window(redwood, shape)
    await first(w)
    await w.pictures(2, true)
    for (const { pass } of w.monitor.grove.drawn.camera.batches) drawn.add(pass)
    w.end()
  }
  const prepared = [...redwoodPasses].filter(([, { only }]) => only !== 'scene').map(([key]) => key)
  assert.deepEqual([...drawn].sort(), prepared.sort())
})

/** All that the picture is drawn from, without the way it came about. */
const picture = ({ monitor: { grove } }) => grove.drawn.camera.batches.map(({ pass, instances, numbers }) => [pass, instances, [...numbers]])

test('a tree that changed looks like one that was grown that way', async () => {
  const changes = [{ redwoodCrown: .3 }, { redwoodLimbs: 60 }, { redwoodHeight: 60 }, { redwoodFerns: 1 }, { redwoodGirth: 7 }, { redwoodFlare: .2 }, { redwoodHollow: 0 }, { redwoodLean: 1 }]
  for (const redwood of ['foot', 'whole']) {
    const w = window(redwood), soFar = {}
    await first(w)
    for (const change of changes) {
      Object.assign(soFar, change)
      w.tune(change)
      await w.pictures(3, true)
      const fresh = window(redwood, soFar)
      await first(fresh)
      await fresh.pictures(3, true)
      assert.deepEqual(picture(w), picture(fresh), `${redwood} ${JSON.stringify(change)}`)
      fresh.end()
    }
    w.end()
  }
})

test('the floor is laid again only for a change that it shows', async () => {
  const w = window('foot')
  await first(w)
  const [, floor] = w.monitor.grove.grown.find(([name]) => name === 'floor')
  /** The ferns themselves. A floor that is laid again has others. */
  const ferns = () => {
    const rows = []
    floor.aim({ view: 'camera', eye: w.monitor.camera.position, pixels: 900, level: 2, sees: () => true }, (pass, _mesh, row) => { if (pass === 'fern') rows.push(row) })
    return rows
  }
  for (const [change, stays] of [[{ redwoodCrown: .4 }, true], [{ redwoodHeight: 100 }, true], [{ redwoodLimbs: 50 }, true], [{ redwoodFerns: 1 }, false], [{ redwoodGirth: 7 }, false], [{ redwoodFlare: .3 }, false]]) {
    const before = new Set(ferns())
    assert.ok(before.size > 20)
    w.tune(change)
    // Growth can span several frames. Compare the ferns once the new tree is drawn.
    await first(w)
    assert.equal(ferns().some((row) => before.has(row)), stays, JSON.stringify(change))
  }
  w.end()
})

test('a tree grows over several frames, and the last picture stays until it stands', async () => {
  const w = window('foot')
  await first(w)
  const { grove } = w.monitor, steps = []
  // Growing takes longer than a frame has.
  for (const [, part] of grove.grown) {
    const { grow } = part
    part.grow = (...all) => {
      steps[steps.length - 1]++
      grow(...all)
      for (const start = performance.now(); performance.now() < start + 6;);
    }
  }
  const drawn = [], change = async (redwoodGirth, frames) => {
    w.tune({ redwoodGirth })
    for (let i = 0; i < frames; i++) {
      steps.push(0)
      if (await w.pictures(1)) drawn.push(w.monitor.tree.wood[0].radius)
    }
  }
  await change(4, 2)
  assert.deepEqual(drawn, [])
  assert.equal(w.monitor.deferred, true, 'it comes back for the rest')
  await change(8, 12)
  assert.equal(Math.max(...steps), 1, 'one part in a frame')
  assert.deepEqual(drawn, [2, 4], 'the tree that was coming up, and then the one that the slider has reached')
  // Back to what the glass shows, before the other one stands.
  await change(3, 2)
  w.tune({ redwoodGirth: 8 })
  assert.equal(await w.pictures(3), 0)
  await change(5, 14)
  assert.deepEqual(drawn, [2, 4, 2.5], 'and not the one that nobody waits for')
  w.end()
})

test('a window that is covered keeps its last picture until the next one', async () => {
  const w = window('foot')
  await first(w)
  const { grove } = w.monitor
  w.monitor.close(true)
  assert.equal(w.screen.wiped, 0)
  assert.equal(w.monitor.grove, undefined, 'and nothing else')
  await first(w)
  assert.notEqual(w.monitor.grove, grove)
  w.monitor.close()
  assert.equal(w.screen.wiped, 1, 'a window that closes gives back its canvas')
  w.end()
})

test('the foot and the whole tree never grow in the same frame', async () => {
  const w = window('foot'), other = window('whole'), { renderer, output, rig, sim, s } = w
  const pair = [w.monitor, other.monitor]
  await first(w)
  for (const redwoodGirth of [3, 4, 5, 6]) {
    const drawn = []
    for (let frame = 0; frame < 12; frame++) {
      renderer.render(output, rig, sim, { ...s, redwoodGirth }, 0)
      const before = pair.map(({ last }) => last)
      for (const monitor of pair) {
        monitor.last = Math.min(monitor.last, performance.now() - 100)
        renderer.paintRedwood(monitor, false)
      }
      drawn.push(pair.filter(({ last }, i) => last > before[i]).length)
      await renderer.looks.pending
    }
    assert.ok(Math.max(...drawn) === 1, `${drawn}`)
    assert.ok(pair.every(({ deferred }) => !deferred), 'and both have it in the end')
  }
  other.end()
  w.end()
})

test('the window tracks scene planting independently of its own tree and clears on removal', async () => {
  const w = window('foot', { redwoods: 0 })
  try {
    await w.pictures(2)
    w.tune({ redwoods: 9 })
    await w.pictures(2)
    assert.deepEqual(w.planting, [false, true])
    await w.pictures(70)
    assert.deepEqual(w.planting, [false, true, false])
    w.tune({ redwoods: 12 })
    await w.pictures(1)
    w.tune({ redwoods: 0 })
    await w.pictures(1)
    assert.deepEqual(w.planting.slice(-2), [true, false])
  } finally {
    w.monitor.close()
    w.renderer.destroy()
  }
})
