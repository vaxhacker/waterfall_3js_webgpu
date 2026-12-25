import assert from 'node:assert/strict'
import { after, before, mock, test } from 'node:test'
import { build } from 'esbuild'
import { setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { DeerMonitor } from './src/gpu/deer-monitor'
      export { antlerPoints, antlerTip } from './src/gpu/deer-antlers'
      export { rackOf, wholeRack } from './src/gpu/deer-antler-limbs'
      export { seedOf } from './src/gpu/deer-sites'
      export { exampleDeer, FaceCamera, headFrame } from './src/ui/deer-frame'
      export { deerKinds } from './src/sim/deer'
      export { deerRoles } from './src/sim/placed-deer'
      export { makeSkin } from './src/gpu/deer-mesh'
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
async function window(animal = { kind: 'White-tailed deer', role: 'male' }, level = 1, rate, live = (s) => s, shape = {}, slot = 0) {
  const scene = setup({ deer: '', deerAntlers: .8, ...shape }), { device, output, rig, sim, renderer } = scene
  const screen = { configure(options) { this.alphaMode = options.alphaMode }, unconfigure() {}, getCurrentTexture: () => device.createTexture({ size: [600, 560], format: 'bgra8unorm' }) }
  const face = new r.FaceCamera(animal, r.seedOf(slot), r.headFrame(animal, r.seedOf(slot), r.rackOf(scene.s)))
  let herd = [r.exampleDeer(animal, slot)], s = scene.s, drawn = 0
  const found = {}, monitor = new r.DeerMonitor({ width: 0, height: 0, getContext: () => screen }, {
    herd: () => herd, camera: face.aim, level, rate, size: () => ({ across: 600, down: 560, density: 1 }),
    drawn: (find) => { drawn++; found.find = find }, failed: () => assert.fail('the head stopped'),
  })
  const { writeBuffer } = device.queue, { createCommandEncoder } = device
  // The window hands over more numbers than the scene does.
  device.queue.writeBuffer = (buffer, ...rest) => { if (buffer.label !== 'Camera on the deer') writeBuffer(buffer, ...rest) }
  device.createCommandEncoder = (spec) => {
    const encoder = createCommandEncoder(spec), { beginRenderPass } = encoder
    return { ...encoder, beginRenderPass: (pass) => ({ setViewport() {}, ...beginRenderPass(pass) }) }
  }
  return { ...scene, scene: s, monitor, screen, found, tune(patch) { s = { ...s, ...patch } }, place(next) { herd = next }, async pictures(frames, force = false, held = false) {
    drawn = 0
    for (let i = 0; i < frames; i++) {
      renderer.render(output, rig, sim, live(s), 0)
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
    await w.pictures(4, true)
    const { find } = w.found, inside = ({ x, y }) => x > .02 && x < .98 && y > .01 && y < .98
    const nose = find(0, 'head', [0, 0, 0])
    assert.ok(Number.isFinite(nose.x) && Number.isFinite(nose.y), `${kind} ${role}`)
    if (role === 'male') for (const side of [1, -1]) {
      const low = find(0, 'head', r.antlerTip(animal, { ...r.wholeRack, age: .1 }, r.seedOf(0), side)), tip = find(0, 'head', r.antlerTip(animal, r.wholeRack, r.seedOf(0), side))
      assert.ok(inside(tip), `${kind}: a tip at ${tip.x.toFixed(2)}, ${tip.y.toFixed(2)}`)
      assert.ok(low.y - tip.y > .12, `${kind}: pulling up makes them ${(low.y - tip.y).toFixed(2)} longer`)
      assert.equal(Math.sign(tip.x - .5), side, `${kind}: side ${side} is on its own side`)
    }
    w.end()
  }
})

test('antlers of every shape are whole in the picture', async () => {
  for (const kind of r.deerKinds) for (const shape of [{ deerSpread: 1.6 }, { deerPointLength: 1.8, deerCurve: 0 }, { deerSpread: 1.6, deerThickness: 1.6, deerPointLength: 1.8, deerPoints: 2, deerUneven: 1 }]) {
    const animal = { kind, role: 'male' }, full = { deerAntlers: 1, ...shape }, w = await window(animal, 2, undefined, undefined, full)
    await w.first()
    await w.pictures(4, true)
    for (const side of [1, -1]) for (const point of r.antlerPoints(animal, r.rackOf(w.scene), r.seedOf(0), side).all) {
      const { x, y } = w.found.find(0, 'head', point)
      assert.ok(x > .005 && x < .995 && y > .005, `${kind}, ${JSON.stringify(shape)}: a point at ${x.toFixed(2)}, ${y.toFixed(2)}`)
    }
    w.end()
  }
})

test('a portrait follows a sideways turn before drawing the antlers', async () => {
  const slot = 5, shape = { deerMovement: 1, deerAntlers: .53, deerSpread: 1.6, deerThickness: 1.6, deerPointLength: 1.8, deerPoints: 2, deerCurve: 1.4, deerUneven: 1 }
  for (const kind of r.deerKinds) {
    const animal = { kind, role: 'male' }, w = await window(animal, 2, undefined, undefined, shape, slot)
    await w.first()
    for (const time of [12, 3, 1.2, 8.7]) {
      w.sim.time = time
      await w.pictures(1, true)
      for (const side of [1, -1]) for (const point of r.antlerPoints(animal, r.rackOf(w.scene), r.seedOf(slot), side).all) {
        const { x, y } = w.found.find(0, 'head', point)
        assert.ok(x > .01 && x < .99 && y > .01 && y < .99, `${kind} at ${time}s: a point at ${x.toFixed(2)}, ${y.toFixed(2)}`)
      }
    }
    w.end()
  }
})

// A scene with two liquids in the pool comes as a frame that holds only what it changes.
for (const [scene, live] of [['', undefined], [' beside mixed liquids', (s) => Object.assign(Object.create(s), { density: s.density })]]) test(`nothing is drawn or computed again while the deer hold still${scene}`, async () => {
  const w = await window(undefined, 1, undefined, live)
  w.tune({ deerMovement: 0 })
  await w.first()
  const settle = async () => { for (let i = 0; i < 400; i++) if (!await w.pictures(3)) break }
  await settle()
  const { queue } = w.device, { writeBuffer } = queue
  let written = 0
  queue.writeBuffer = (buffer, ...rest) => { if (/deer/i.test(buffer.label)) written++; writeBuffer(buffer, ...rest) }
  for (let i = 0; i < 4; i++) {
    w.sim.time += 5
    assert.equal(await w.pictures(3), 0, 'the clock of the scene goes on')
  }
  assert.equal(written, 0)
  for (const patch of [{ deerAntlers: .5 }, { deerSpread: .55 }, { deerUneven: 0 }, { deerStain: .7 }, { deerWinter: .9 }, { deerColor: .8 }]) {
    w.tune(patch)
    assert.equal(await w.pictures(3), 1, `${Object.keys(patch)} shows`)
    await settle()
  }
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
    if (/^Deer (body|head|antlers),/.test(spec.label)) made.push(spec.label)
    return createBuffer(spec)
  }
  return made
}

test('the skins are built while the shaders still compile', async () => {
  const w = await window(), made = skinsOf(w)
  const { looks } = w.renderer, { shows } = looks
  looks.shows = (look, ...rest) => look !== 'deer window' && shows.call(looks, look, ...rest)
  assert.equal(await w.pictures(3), 0, 'a deer without its shaders shows')
  assert.ok(['body', 'head', 'antlers'].every((part) => made.some((label) => label.startsWith(`Deer ${part}`))), made.join())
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
    assert.ok(made.length && made.every((name) => name.startsWith('Deer antlers,')))
    made.length = 0
    w.monitor.close()
    mock.timers.tick(3500)
    await w.first()
    assert.ok(made.length, 'the skins never go')
  } finally {
    mock.timers.reset()
    w.end()
  }
})

test('an animal that is half built when its window closes is there for the next', async () => {
  const w = await window(), orders = [], built = []
  const old = Object.fromEntries(['Worker', 'document'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
  let worker
  globalThis.Worker = class { constructor() { worker = this } postMessage(order) { orders.push(order) } terminate() {} }
  globalThis.document = { getElementById: () => ({ textContent: '0' }) }
  const deliver = () => {
    for (const { key, deer } of orders.splice(0)) {
      built.push(key)
      worker.onmessage({ data: { key, skin: r.makeSkin(deer) } })
    }
  }
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    assert.equal(await w.pictures(1), 0)
    assert.equal(orders.length, 1, 'nothing is being built')
    w.monitor.close()
    deliver()
    let drawn = 0
    for (let i = 0; i < 40 && !drawn; i++) {
      drawn = await w.pictures(1)
      if (drawn) assert.ok(built.some((key) => key.startsWith('antlers,')), 'the grips appeared before the antlers')
      deliver()
    }
    assert.ok(drawn, 'no picture came')
    assert.equal(new Set(built).size, built.length, `built twice: ${built.join(' | ')}`)
  } finally {
    mock.timers.reset()
    for (const [name, value] of Object.entries(old)) value ? Object.defineProperty(globalThis, name, value) : delete globalThis[name]
    w.end()
  }
})

test('the map follows a deer that somebody drags with 24 pictures a second', async () => {
  const animal = { kind: 'White-tailed deer', role: 'male' }, w = await window(animal, 2, 12)
  await w.first()
  let clock = performance.now(), drawn = 0
  const now = mock.method(performance, 'now', () => clock)
  for (let i = 0; i < 288; i++) {
    clock += 1000 / 144
    w.place([{ ...r.exampleDeer(animal, 0), x: i / 288 }])
    drawn += await w.pictures(1, false, true)
  }
  now.mock.restore()
  assert.ok(drawn > 1.5 * 24, `${drawn} in two seconds`)
  w.end()
})

test('an error in a herd stops its window and not the scene, with or without its shaders', async () => {
  const warn = mock.method(console, 'warn', () => {})
  try {
    for (const early of [true, false]) {
      const w = await window(), { looks } = w.renderer, { shows } = looks
      let failed = 0
      w.monitor.shot.failed = () => { failed++ }
      if (early) looks.shows = (look, ...rest) => look !== 'deer window' && shows.call(looks, look, ...rest)
      else await w.first()
      w.place({ map() { throw Error('no such deer') } })
      await w.pictures(4)
      assert.equal(failed, 1, early ? 'while the shaders compile' : 'in a picture')
      looks.shows = shows
      w.end()
    }
  } finally {
    warn.mock.restore()
  }
})
