import assert from 'node:assert/strict'
import { after, before, mock, test } from 'node:test'
import { build } from 'esbuild'
import { setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { DeerMonitor } from './src/gpu/deer-monitor'
      export { antlerTip } from './src/gpu/deer-antlers'
      export { seedOf } from './src/gpu/deer-sites'
      export { exampleDeer, FaceCamera } from './src/ui/deer-frame'
      export { deerKinds } from './src/sim/deer'
      export { deerRoles } from './src/sim/placed-deer'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'binary', '.css': 'empty', '.wgsl': 'text', '.webp': 'empty' },
})
const r = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const browser = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
before(() => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } } }))
after(() => browser ? Object.defineProperty(globalThis, 'navigator', browser) : delete globalThis.navigator)

/** A scene without deer, and the head of one in the HUSH window beside it. */
async function window(animal = { kind: 'White-tailed deer', role: 'male' }, level = 1, rate) {
  const scene = setup({ deer: '', deerAntlers: .8 }), { device, output, rig, sim, renderer } = scene
  const screen = { configure(options) { this.alphaMode = options.alphaMode }, unconfigure() {}, getCurrentTexture: () => device.createTexture({ size: [600, 560], format: 'bgra8unorm' }) }
  const face = new r.FaceCamera(animal, r.seedOf(0))
  let herd = [r.exampleDeer(animal, 0)], s = scene.s, drawn = 0
  const found = {}, monitor = new r.DeerMonitor({ width: 0, height: 0, getContext: () => screen }, {
    herd: () => herd, camera: face.aim, level, rate, size: () => ({ across: 600, down: 560, density: 1 }),
    drawn: (find) => { drawn++; found.find = find; face.follow(find) }, failed: () => assert.fail('the head stopped'),
  })
  const { writeBuffer } = device.queue, { createCommandEncoder } = device
  // The window hands over more numbers than the scene does.
  device.queue.writeBuffer = (buffer, ...rest) => { if (buffer.label !== 'Camera on the deer') writeBuffer(buffer, ...rest) }
  device.createCommandEncoder = (spec) => {
    const encoder = createCommandEncoder(spec), { beginRenderPass } = encoder
    return { ...encoder, beginRenderPass: (pass) => ({ setViewport() {}, ...beginRenderPass(pass) }) }
  }
  return { ...scene, monitor, screen, found, tune(patch) { s = { ...s, ...patch } }, place(next) { herd = next }, async pictures(frames, force = false, held = false) {
    drawn = 0
    for (let i = 0; i < frames; i++) {
      renderer.render(output, rig, sim, s, 0)
      if (!held) monitor.last = -Infinity
      renderer.paintDeer(monitor, force)
      await renderer.looks.pending
      await new Promise(setImmediate)
    }
    return drawn
  }, async first() {
    for (let i = 0; i < 400; i++) if (await this.pictures(1)) return
    assert.fail('no picture came')
  }, end() {
    monitor.close()
    renderer.destroy()
    output.destroy()
    scene.maps.destroy()
  } }
}

test('the head needs no deer in the scene, and rests while only the camera of the scene moves', async () => {
  const w = await window()
  await w.first()
  assert.equal(w.screen.alphaMode, 'premultiplied', 'the window shows through around it')
  // Finer skins may still arrive.
  for (let i = 0; i < 400; i++) if (!await w.pictures(3)) break
  w.rig.camera.position.x += .5
  w.rig.camera.updateMatrixWorld()
  assert.equal(await w.pictures(9), 0)
  assert.equal(await w.pictures(2, true), 2, 'a scene that asks for a new picture gets one')
  w.sim.time += .05
  assert.ok(await w.pictures(3) > 0)
  w.place([r.exampleDeer({ kind: 'White-tailed deer', role: 'female' }, 0)])
  await w.first()
  w.end()
})

test('both antlers and the whole face are in the picture of every head', async () => {
  for (const kind of r.deerKinds) for (const role of r.deerRoles) {
    const animal = { kind, role }, w = await window(animal, 2)
    await w.first()
    // Then the camera knows how it holds its neck.
    await w.pictures(4, true)
    const { find } = w.found, inside = ({ x, y }) => x > .02 && x < .98 && y > .01 && y < .98
    const nose = find(0, 'head', [0, 0, 0])
    assert.ok(Number.isFinite(nose.x) && Number.isFinite(nose.y), `${kind} ${role}`)
    if (role === 'male') for (const side of [1, -1]) {
      const low = find(0, 'head', r.antlerTip(animal, .1, r.seedOf(0), side)), tip = find(0, 'head', r.antlerTip(animal, 1, r.seedOf(0), side))
      assert.ok(inside(tip), `${kind}: a tip at ${tip.x.toFixed(2)}, ${tip.y.toFixed(2)}`)
      assert.ok(low.y - tip.y > .12, `${kind}: pulling up makes them ${(low.y - tip.y).toFixed(2)} longer`)
      assert.equal(Math.sign(tip.x - .5), side, `${kind}: side ${side} is on its own side`)
    }
    w.end()
  }
})

test('nothing is drawn or computed again while the deer hold still', async () => {
  const w = await window()
  w.tune({ deerMovement: 0 })
  await w.first()
  for (let i = 0; i < 400; i++) if (!await w.pictures(3)) break
  const { queue } = w.device, { writeBuffer } = queue
  let written = 0
  queue.writeBuffer = (buffer, ...rest) => { if (/deer/i.test(buffer.label)) written++; writeBuffer(buffer, ...rest) }
  for (let i = 0; i < 4; i++) {
    w.sim.time += 5
    assert.equal(await w.pictures(3), 0, 'the clock of the scene goes on')
  }
  assert.equal(written, 0)
  w.tune({ deerAntlers: .5 })
  assert.equal(await w.pictures(3), 1, 'a setting shows')
  w.end()
})

test('24 pictures a second at most, and 12 on the map, however fast the scene runs', async () => {
  for (const rate of [undefined, 12]) {
    const w = await window(undefined, 2, rate)
    await w.first()
    let clock = performance.now()
    const now = mock.method(performance, 'now', () => clock)
    let drawn = 0
    for (let i = 0; i < 288; i++) {
      clock += 1000 / 144
      w.sim.time += 1 / 144
      drawn += await w.pictures(1, false, true)
    }
    now.mock.restore()
    assert.ok(drawn <= 2 * (rate ?? 24) && drawn > 1.5 * (rate ?? 24), `${drawn} in two seconds`)
    w.end()
  }
})

/** The skins that go to the card from here on. */
function skinsOf({ device }) {
  const made = [], { createBuffer } = device
  device.createBuffer = (spec) => {
    if (/^Deer (body|head),/.test(spec.label)) made.push(spec.label)
    return createBuffer(spec)
  }
  return made
}

test('the skins are built while the shaders still compile', async () => {
  const w = await window(), made = skinsOf(w)
  const { looks } = w.renderer, { shows } = looks
  looks.shows = (look, ...rest) => look !== 'deer window' && shows.call(looks, look, ...rest)
  assert.equal(await w.pictures(3), 0, 'a deer without its shaders shows')
  assert.ok(['body', 'head'].every((part) => made.some((label) => label.startsWith(`Deer ${part}`))), made.join())
  looks.shows = shows
  await w.first()
  w.end()
})

test('a window that opens right after another finds the animal there', async () => {
  const w = await window()
  await w.first()
  for (let i = 0; i < 400; i++) if (!await w.pictures(3)) break
  const made = skinsOf(w)
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    w.monitor.close()
    mock.timers.tick(3000)
    await w.first()
    assert.deepEqual(made, [], 'it is built again')
    mock.timers.tick(60000)
    w.tune({ deerAntlers: .5 })
    assert.equal(await w.pictures(1, true), 1, 'its skins went while it stood there')
    assert.deepEqual(made, [])
    w.monitor.close()
    mock.timers.tick(3500)
    await w.first()
    assert.ok(made.length, 'the skins never go')
  } finally {
    mock.timers.reset()
    w.end()
  }
})
