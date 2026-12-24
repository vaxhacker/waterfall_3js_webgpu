import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'
import { setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { RedwoodFoot } from './src/gpu/redwood-foot'
    export { RedwoodPortrait } from './src/gpu/redwood-portrait'
    export { standBefore } from './src/gpu/redwood-stand'
    export { landHeight, redwoodSites } from './src/gpu/redwoods/sites'
    export { inPicture } from './src/sim/scene-crop'
    export { defaults } from './src/sim/settings'
    export { Terrain } from './src/sim/terrain'
    export { treeLooks } from './src/ui/old-growth-settings'
    export { PerspectiveCamera } from 'three'
  ` },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'text', '.webp': 'empty' },
})
const { RedwoodFoot, RedwoodPortrait, standBefore, landHeight, redwoodSites, inPicture, defaults, Terrain, treeLooks, PerspectiveCamera } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)
const browser = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
before(() => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } } }))
after(() => browser ? Object.defineProperty(globalThis, 'navigator', browser) : delete globalThis.navigator)

/** A scene and one picture of its first redwood in the OLD GROWTH window. */
function window(Picture, patch) {
  const scene = setup({ redwoods: 3, ...patch }), { device, output, rig, sim, renderer } = scene, views = [], told = []
  const screen = { configure() {}, unconfigure() {}, getCurrentTexture: () => device.createTexture({ size: [280, 940], format: 'bgra8unorm' }) }
  const picture = new Picture({ width: 0, height: 0, getContext: () => screen }, {
    redwood: Picture === RedwoodFoot ? 'foot' : 'whole',
    size: () => ({ across: 280, down: 940, density: 1, metres: 118, left: .3 }), shown: (metres) => told.push(metres),
  })
  const { writeBuffer } = device.queue
  device.queue.writeBuffer = (buffer, ...rest) => {
    if (/^Camera .*redwood$/.test(buffer.label)) views.push(Float32Array.from(rest[1]))
    else writeBuffer(buffer, ...rest)
  }
  let s = scene.s
  return { ...scene, told, picture, tune(change) { s = { ...s, ...change } }, async pictures(frames, force = false) {
    views.length = 0
    for (let i = 0; i < frames; i++) {
      renderer.render(output, rig, sim, s, 0)
      // Past the 24 pictures a second that the window allows itself.
      picture.last = -Infinity
      renderer.paintRedwood(picture, force)
      await renderer.looks.pending
    }
    return views.length
  }, views, end() {
    picture.close()
    renderer.destroy()
    output.destroy()
    scene.maps.destroy()
  } }
}

test('the whole tree is drawn when it changes and rests otherwise', async () => {
  const w = window(RedwoodPortrait), { redwoodHeight } = w.s
  assert.equal(await w.pictures(6), 1)
  assert.deepEqual(w.told, [redwoodHeight])
  w.rig.camera.position.x += .5
  w.rig.camera.updateMatrixWorld()
  w.sim.time += 3
  assert.equal(await w.pictures(6), 0)
  assert.equal(w.picture.deferred, false, 'and lets the scene rest')
  assert.equal(await w.pictures(2, true), 2, 'a scene that asks for a new picture gets one')
  for (const change of [{ redwoodHeight: 100 }, { redwoodGirth: 8 }, { redwoodKind: 'Giant sequoia' }, { frost: 60 }]) {
    w.tune(change)
    assert.equal(await w.pictures(3), 1, JSON.stringify(change))
  }
  w.tune({ redwoods: 0 })
  assert.equal(await w.pictures(3), 0)
  assert.deepEqual(w.told, [redwoodHeight, 100, undefined], 'without trees the drawing is back')
  w.end()
})

test('the whole tree stands on the lower edge, to the scale of the window', async () => {
  const w = window(RedwoodPortrait, { redwoodLean: 0 })
  await w.pictures(3)
  const [view] = w.views, at = (y) => {
    const row = (k) => view[k] * 200 + view[k + 4] * (2 + y) + view[k + 12]
    return [row(0) / row(3), row(1) / row(3)]
  }
  for (const [metres, down] of [[0, -1], [59, 0], [118, 1]]) {
    const [x, y] = at(metres)
    assert.ok(Math.abs(x - (2 * .3 - 1)) < .001 && Math.abs(y - down) < .001, `${metres} m at ${x}, ${y}`)
  }
  w.end()
})

test('the foot rests while only the camera of the scene moves', async () => {
  const w = window(RedwoodFoot)
  assert.ok(await w.pictures(9) > 0)
  assert.ok(w.told.length === 1 && w.told[0] > 3, `${w.told} m of the trunk`)
  assert.equal(await w.pictures(9), 0)
  w.rig.camera.position.x += .5
  w.rig.camera.updateMatrixWorld()
  assert.equal(await w.pictures(9), 0)
  assert.equal(await w.pictures(2, true), 2, 'a scene that asks for a new picture gets one')
  w.tune({ redwoods: 0 })
  assert.equal(await w.pictures(3), 0)
  assert.equal(w.told.at(-1), undefined)
  w.end()
})

test('every look shows the foot of its first tree from dry, open ground', () => {
  const ground = new Terrain(new Float32Array(), 0, 1000, -.6)
  for (const [name, patch] of Object.entries(treeLooks)) for (const shape of [.35, 1, 2.6]) for (const redwoodSeed of [0, 1, 7]) {
    const s = { ...defaults, ...patch, redwoodSeed }, wood = redwoodSites({ ...s, redwoodLean: 0 }, ground), land = landHeight(s, ground)
    const [tree, ...others] = wood, where = `${name}, arrangement ${redwoodSeed}, shape ${shape}`
    if (!tree) continue
    const stand = standBefore(wood, land, shape), [x, y, z] = stand.eye
    assert.ok(y - land(x, z) >= 1.6, `${where}: the eye is above the ground`)
    for (const one of others) if (one.wood === 'tree') assert.ok(Math.hypot(one.x - x, one.z - z) > one.radius, `${where}: not inside a trunk`)
    const camera = new PerspectiveCamera(stand.fov, shape, .07, 160)
    camera.position.set(x, y, z)
    camera.lookAt(...stand.target)
    camera.updateMatrixWorld()
    const foot = inPicture(camera, tree.x, tree.y, tree.z), top = inPicture(camera, tree.x, tree.y + stand.metres, tree.z)
    assert.ok(foot && foot.x > .05 && foot.x < .95 && foot.y > .6 && foot.y < 1, `${where}: the foot at ${JSON.stringify(foot)}`)
    if (stand.metres < tree.length) assert.ok(Math.abs(top.y) < .06, `${where}: ${stand.metres} m end at ${top.y}`)
    // A little more of the same view is no reason to walk around the tree.
    assert.equal(standBefore(wood, land, shape * 1.02, stand.way).way, stand.way, where)
  }
})
