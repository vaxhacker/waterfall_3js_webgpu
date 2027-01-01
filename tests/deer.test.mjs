import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { deviceForAudit, m, readGlobal, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/sim/deer'
      export * from './packages/waterfall-core/src/sim/placed-deer'
      export { presetPatch, restorePatch, validateSettings } from './packages/waterfall-core/src/sim/config'
      export { controls, preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { morph } from './packages/waterfall-core/src/sim/slides'
      export { deerMotion } from './packages/waterfall-core/src/gpu/deer-motion'
      export { strideOf, walk } from './packages/waterfall-core/src/gpu/deer-gait'
      export { feetOf, poseFloats, solvePose } from './packages/waterfall-core/src/gpu/deer-pose'
      export { jointIndex, rigOf } from './packages/waterfall-core/src/gpu/deer-rig'
      export { headForm } from './packages/waterfall-core/src/gpu/deer-head-forms'
      export { bodyForms, pastRing } from './packages/waterfall-core/src/gpu/deer-body'
      export { Form } from './packages/waterfall-core/src/gpu/deer-form'
      export { makeSkin } from './packages/waterfall-core/src/gpu/deer-mesh'
      export { furOn } from './packages/waterfall-core/src/gpu/deer-fur'
      export { deerStride, furStride, skinLayout } from './packages/waterfall-core/src/gpu/deer-layouts'
      export { solidCells } from './packages/waterfall-core/src/sim/solid-cells'
      export { PIT } from './packages/waterfall-core/src/sim/hearth'
      export * from './packages/waterfall-core/src/gpu/deer-sites'
      export { DeerHerd } from './packages/waterfall-core/src/gpu/deer-herd'
      export { treeTrunks } from './packages/waterfall-core/src/gpu/tree-trunks'
      export { openFalls } from './packages/waterfall-core/src/sim/rock-seat'
      export { deerBank } from './packages/waterfall-core/src/ui/deer'
      export { herdingOf } from './packages/waterfall-core/src/ui/herding'
      export { settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
      export { displayValue } from './packages/waterfall-core/src/ui/parameter-help'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const r = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const at = r.presets.findIndex(({ name }) => name === 'Hidden Sanctuary')
const doe = { role: 'female', stance: 'Standing', x: 3.1, z: 2.6, heading: 90 }
const flat = (stance = 'Standing', route = []) => ({ animal: { kind: 'White-tailed deer', role: 'female' }, stance, seed: .5, size: 1, x: 0, y: 0, z: 0, heading: 0, ground: () => 0, route })

const coarseBody = { part: 'body', animal: flat().animal, level: 3 }

function breakCall(object, name, at, run) {
  const original = object[name]
  let calls = 0
  object[name] = function (...args) {
    if (++calls === at) throw Error(`interrupted ${name}`)
    return original.apply(this, args)
  }
  try {
    assert.throws(run, new RegExp(`interrupted ${name}`))
  } finally {
    object[name] = original
  }
}

test('a failed herd cannot pin the last window’s skins or keep its own uniform', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  for (const method of ['createBuffer', 'createBindGroup']) {
    const device = deviceForAudit()
    const herd = new r.DeerHerd(device, {})
    const mesh = herd.skins.get(coarseBody, true)
    const live = device.log.live
    breakCall(device, method, 1, () => new r.DeerHerd(device, {}))
    assert.equal(device.log.live, live)
    herd.destroy()
    t.mock.timers.tick(3499)
    assert.equal(mesh.vertices.disposed, false)
    t.mock.timers.tick(1)
    assert.equal(device.log.live, 0, method)
  }
})

test('interrupted deer uploads preserve a coarse skin and release every unfinished buffer', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const device = deviceForAudit()
  const herd = new r.DeerHerd(device, {})
  const { skins } = herd
  const coarse = skins.get(coarseBody, true)
  const fine = { ...coarseBody, level: 1 }
  const live = device.log.live
  for (const [owner, name] of [[device, 'createBuffer'], [device.queue, 'writeBuffer']]) {
    for (const at of [1, 2, 3]) {
      breakCall(owner, name, at, () => skins.get(fine, true))
      assert.equal(device.log.live, live, `${name} call ${at}`)
      assert.equal(skins.get(coarseBody, true), coarse)
      assert.equal(coarse.indices.disposed, false)
    }
  }
  const complete = skins.get(fine, true)
  assert.ok(complete.hairs && complete.strands)
  assert.equal(skins.get(fine, true), complete)
  herd.destroy()
  t.mock.timers.tick(3500)
  assert.equal(device.log.live, 0)
})

// The last reply must settle every waiter before the next turn. A stuck
// request should fail the test here instead of hanging the whole suite.
async function expectSettled(pending) {
  assert.ok(pending)
  const nextTurn = new Promise(resolve => setImmediate(resolve, false))
  assert.equal(await Promise.race([pending.then(() => true), nextTurn]), true)
}

test('a failed deer upload without a worker clears the pending request and permits a retry', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const device = deviceForAudit()
  const herd = new r.DeerHerd(device, {})
  const { skins } = herd
  breakCall(device, 'createBuffer', 1, () => skins.ready([coarseBody]))
  assert.equal(herd.building, undefined)
  await expectSettled(skins.ready([coarseBody]))
  assert.equal(skins.ready([coarseBody]), undefined)
  herd.destroy()
  t.mock.timers.tick(3500)
  assert.equal(device.log.live, 0)
})

test('releasing the same herd twice keeps a neighbour’s skins until the last window closes', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const device = deviceForAudit()
  const first = new r.DeerHerd(device, {})
  const other = new r.DeerHerd(device, {})
  const empty = { ...coarseBody, part: 'antlers', age: 0 }
  const mesh = first.skins.get(empty, true)
  assert.deepEqual([mesh.count, mesh.vertices.size, mesh.indices.size], [0, 4, 4])
  first.destroy()
  first.destroy()
  t.mock.timers.tick(3500)
  assert.equal(other.skins.get(empty, true), mesh)
  assert.equal(mesh.vertices.disposed, false)
  other.destroy()
  t.mock.timers.tick(3500)
  assert.equal(device.log.live, 0)
})

function skinWorkers(t) {
  const workers = []
  const old = ['Worker', 'document'].map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)])
  t.after(() => {
    for (const [name, value] of old) value ? Object.defineProperty(globalThis, name, value) : delete globalThis[name]
  })
  globalThis.document = { getElementById: () => ({ textContent: '0' }) }
  globalThis.Worker = class {
    orders = []
    constructor() { workers.push(this) }
    postMessage(order) { this.orders.push(order) }
    terminate() { this.closed = true }
    deliver(i) {
      const { key, deer } = this.orders[i]
      this.onmessage({ data: { key, skin: r.makeSkin(deer) } })
    }
  }
  return workers
}

test('a still can finish while another window is waiting for a finer skin', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const workers = skinWorkers(t)
  const device = deviceForAudit()
  const herd = new r.DeerHerd(device, {})
  const other = new r.DeerHerd(device, {})
  herd.coming = { deer: [flat()], age: 0, size: 1 }
  const first = herd.arrival
  const fine = other.skins.ready([{ ...coarseBody, level: 1 }])
  workers[0].deliver(0)
  workers[0].deliver(1)
  await expectSettled(first)
  assert.equal(herd.arrival, undefined)
  assert.ok(other.building)
  workers[0].deliver(2)
  await expectSettled(fine)
  herd.destroy()
  other.destroy()
  t.mock.timers.tick(3500)
  assert.equal(device.log.live, 0)
})

test('a failed background deer upload releases its request, continues the queue and ignores late replies', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const workers = skinWorkers(t)
  const device = deviceForAudit()
  const herd = new r.DeerHerd(device, {})
  const { skins } = herd
  const head = { ...coarseBody, part: 'head' }
  const fine = { ...coarseBody, level: 2 }
  const coarse = skins.get(coarseBody, true)
  const live = device.log.live
  const ready = skins.ready([fine, head])
  const [first] = workers
  assert.equal(first.orders.length, 1)
  const failure = t.mock.method(device.queue, 'writeBuffer', () => { throw Error('interrupted upload') })
  first.deliver(0)
  failure.mock.restore()
  assert.equal(device.log.live, live)
  assert.equal(first.orders[1].deer, head)
  first.deliver(1)
  await expectSettled(ready)
  assert.equal(first.closed, true)
  assert.equal(herd.building, undefined)
  assert.equal(skins.ready([head]), undefined)
  assert.equal(skins.get(fine, false), coarse)
  const retry = herd.building
  assert.ok(retry)
  first.deliver(0)
  first.onerror({ message: 'late' })
  assert.ok(herd.building)
  workers[1].deliver(0)
  await expectSettled(retry)
  assert.equal(skins.ready([fine]), undefined)
  herd.destroy()
  t.mock.timers.tick(3500)
  assert.equal(device.log.live, 0)
})

test('when the helper cannot accept a deer mesh the remaining jobs finish here', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const workers = skinWorkers(t)
  const device = deviceForAudit()
  const herd = new r.DeerHerd(device, {})
  const jobs = [coarseBody, { ...coarseBody, part: 'head' }, { ...coarseBody, part: 'antlers' }]
  const pending = herd.skins.ready(jobs)
  const [worker] = workers
  worker.postMessage = () => { throw Error('worker closed') }
  worker.deliver(0)
  await expectSettled(pending)
  assert.equal(worker.closed, true)
  assert.equal(herd.skins.ready(jobs), undefined)
  assert.equal(herd.building, undefined)
  herd.destroy()
  t.mock.timers.tick(3500)
  assert.equal(device.log.live, 0)
})

test('scenes start without deer, but for a few, and links carry deer only when they are there', () => {
  assert.deepEqual(r.presets.filter((_, i) => r.preset(i).deer).map(({ name }) => name),
    ['The Ceiling Needs Watering', 'Small Under Tall Trees', 'First Down to the Water', 'Somebody Upholstered the Rocks', 'Still Deciding About You'])
  assert.ok(!Object.keys(r.presetPatch(at, r.preset(at))).some((key) => key.startsWith('deer')))
  const settings = { ...r.preset(at), deer: r.writeDeer([doe, null, { ...doe, stance: 'Walking' }]) }
  const patch = JSON.parse(JSON.stringify(r.presetPatch(at, settings)))
  assert.equal(patch.deer, settings.deer)
  assert.equal(r.restorePatch(at, patch, () => Error('invalid')).deer, settings.deer)
  for (const deer of ['rubbish', settings.deer + 'A', 3, null]) assert.throws(() => r.validateSettings({ ...settings, deer }))
})

test('nine deer come back from their text as they were put, and a gap stays a gap', () => {
  const herd = r.deerRoles.flatMap((role, i) => r.deerStances.slice(0, 3).map((stance, j) => ({ role, stance, x: 4 * i - 7.25, z: j - 3.5, heading: 45 * j })))
  assert.equal(herd.length, r.deerLimit)
  assert.deepEqual(r.readDeer(r.writeDeer(herd)), herd)
  assert.deepEqual(r.readDeer(r.writeDeer([null, doe])).slice(0, 3), [null, doe, null])
  assert.throws(() => r.writeDeer([...herd, doe]), /Too many deer/)
  assert.equal(r.displayValue('deer', r.writeDeer([doe, null, doe])), '2 deer')
})

test('every deer setting has its place and its help', () => {
  const placed = Object.entries(r.settingLocations).filter(([path]) => path.startsWith('World › Deer')).flatMap(([, keys]) => keys.split(' ')).sort()
  const banked = [...r.deerBank.fields, ...r.deerBank.groups.flatMap(({ fields }) => fields)].sort()
  assert.deepEqual(banked, ['deer', ...Object.keys(r.deer.defaults), ...Object.keys(r.deerChoices)].sort())
  assert.deepEqual(placed, banked)
})

test('ready arrangements find ground that carries them in very different scenes', () => {
  for (const name of ['Hidden Sanctuary', 'Milkweed at Noon']) for (const [group, herd] of Object.entries(r.deerGroups)) {
    const s = { ...m.preset(m.presets.findIndex((p) => p.name === name)), deer: r.writeDeer(herd) }, { terrain } = m.landscapes.read(s)
    const found = r.herdOf(s, terrain), ground = r.groundUnder(terrain)
    assert.equal(found.length, herd.length, `${group} in ${name}`)
    for (const { x, z, size } of found) assert.ok(ground(x, z) > -.3 * size, `${group} in ${name} stands in deep water`)
    for (const [i, a] of found.entries()) for (const b of found.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .5, 'two deer share a place')
    assert.deepEqual(r.herdOf(s, terrain).map(({ x, z }) => [x, z]), found.map(({ x, z }) => [x, z]))
  }
})

test('a deer stands where it was put, with every hoof on the ground, and moves only off water, walls and the falls', () => {
  for (const name of ['Hidden Sanctuary', 'Milkweed at Noon', 'Golden Hour']) {
    const s = m.preset(m.presets.findIndex((p) => p.name === name)), { terrain } = m.landscapes.read(s), ground = r.groundUnder(terrain), strands = r.openFalls(s)(0)
    const left = Math.min(...strands.map(({ x }) => x)), right = Math.max(...strands.map(({ x }) => x)), front = Math.max(...strands.map(({ z }) => z))
    let fair = 0, stays = 0
    for (let x = -7.5; x <= 7.5; x += 1.5) for (let z = -3; z <= 8; z += .75) {
      const [deer] = r.herdOf({ ...s, deer: r.writeDeer([{ role: 'female', stance: 'Standing', x, z, heading: 60 }]) }, terrain)
      assert.ok(deer, `${name}: no place near ${x}, ${z}`)
      const pose = r.deerMotion(deer, { deerMovement: 0, deerAlert: 0 }, 0), rig = r.rigOf(deer.animal), { spot } = r.solvePose(rig, pose, new Float32Array(r.poseFloats), 0, deer.size)
      for (const [i, joint] of ['pasternL', 'pasternR', 'fetlockL', 'fetlockR'].entries()) {
        // Above a hoof that lies on the ground the pastern stands at its own height.
        const foot = pose.feet[i], up = pose.y + deer.size * spot[joint].y - foot.y
        assert.ok(Math.abs(foot.y - ground(foot.x, foot.z)) < 1e-9 && up > .03 && up < 1.3 * deer.size * rig.at[joint][1], `${name}: ${joint} ${up.toFixed(3)} m over its hoof near ${x}, ${z}`)
      }
      // Ground a deer could stand on: dry, less steep than 35 degrees, and out of the falls.
      const around = Array.from({ length: 12 }, (_, i) => ground(x + .35 * Math.cos(i * Math.PI / 6), z + .35 * Math.sin(i * Math.PI / 6)))
      if (ground(x, z) < -.3 || Math.max(...around) - Math.min(...around) > .5 || (x > left - .5 && x < right + .5 && z < front + .6)) continue
      const moved = Math.hypot(deer.x - x, deer.z - z)
      fair++
      if (moved < 1e-6) stays++
      assert.ok(moved < .3, `${name}: ${moved.toFixed(2)} m from ${x}, ${z}`)
    }
    assert.ok(fair > 10 && stays > .75 * fair, `${name}: ${stays} of ${fair} stay`)
  }
})

test('a walking hoof on the ground stays where it is and never hurries, and every walk ends square', () => {
  // In a steady walk a hoof is in the air for .37 of a stride and covers one, so at its quickest it goes 2 / .37 times
  // as fast as the body: 5.4 cm while that moves one. More would be a jump.
  const names = ['hoofL', 'hoofR', 'clawL', 'clawR'], out = new Float32Array(r.poseFloats)
  for (const kind of r.deerKinds) for (const role of r.deerRoles) for (const strides of [1.15, 1.7, 2.35, 3.39, 4.65]) {
    const deer = { ...flat('Walking'), animal: { kind, role } }, rig = r.rigOf(deer.animal), length = strides * r.strideOf(deer), name = `${kind}, ${role}, ${strides} strides, hoof`
    const path = { length, at: (gone) => ({ x: 0, z: gone, heading: 0 }) }, rest = r.deerMotion(deer, { deerMovement: 0, deerAlert: 0 }, 0)
    const steps = Array.from({ length: Math.ceil(100 * length) + 1 }, (_, i) => r.walk(deer, path, Math.min(length, i / 100)))
    steps.forEach(({ nod: _, ...pose }, i) => {
      const { spot } = r.solvePose(rig, { ...rest, ...pose }, out), down = pose.feet.filter(({ y }) => y === 0)
      assert.ok(down.length >= 2, `${kind}, ${role}: ${down.length} hooves on the ground at step ${i}`)
      pose.feet.forEach((foot, k) => {
        const before = steps[Math.max(0, i - 1)].feet[k], moved = Math.hypot(foot.x - before.x, foot.z - before.z)
        if (foot.y === 0 && before.y === 0) assert.ok(moved < 1e-9, `${name} ${k} slides ${moved} m at step ${i}`)
        assert.ok(moved < .06, `${name} ${k} jumps ${moved} m at step ${i}`)
        if (foot.y > 0 || foot.tip) return
        const { x, y, z } = spot[names[k]], [, sole] = rig.at[names[k]], miss = Math.hypot(x - foot.x, y - sole, z + pose.z - foot.z + .4 * sole)
        assert.ok(miss < .02, `${name} ${k} is drawn ${miss} m from where it stands at step ${i}`)
      })
    })
    for (const [k, foot] of steps[0].feet.entries()) assert.ok(Math.abs(steps.at(-1).feet[k].z - foot.z - length) < 1e-9, `${name} ${k} does not end square`)
  }
})

test('seen from far away every leg still has its skin all around, down to the hoof', () => {
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], minus = (a, b) => a.map((v, i) => v - b[i])
  const meets = (from, way, [p, q, s]) => {
    const u = minus(q, p), v = minus(s, p), h = cross(way, v), size = dot(u, h), o = minus(from, p), a = dot(o, h) / size, k = cross(o, u), b = dot(way, k) / size
    return a > -1e-6 && b > -1e-6 && a + b < 1 + 1e-6 && dot(v, k) / size > 0
  }
  for (const kind of Object.keys(r.roleNames)) for (const role of r.deerRoles) for (const level of [2, 3]) {
    const animal = { kind, role }, { at } = r.rigOf(animal), form = new r.Form(r.bodyForms(animal)), { vertices, indices } = r.makeSkin({ part: 'body', animal, level }), view = new DataView(vertices)
    const points = Array.from({ length: vertices.byteLength / r.deerStride }, (_, i) => [0, 4, 8].map((o) => view.getFloat32(i * r.deerStride + o, true)))
    const skin = Array.from({ length: indices.length / 3 }, (_, i) => [0, 1, 2].map((k) => points[indices[3 * i + k]])).filter((t) => t[0][0] > 0)
    for (const [joint, next] of [['cannonL', 'pasternL'], ['pasternL', 'hoofL'], ['shankL', 'fetlockL'], ['fetlockL', 'clawL']]) for (const share of [.2, .5, .8]) {
      // From the heart of the bone out to eight sides.
      let heart = at[joint].map((v, i) => v + share * (at[next][i] - v)), deep = 1
      for (let x = -8; x <= 8; x++) for (let z = -16; z <= 16; z++) {
        const p = [at[joint][0] + share * (at[next][0] - at[joint][0]) + .001 * x, heart[1], at[joint][2] + share * (at[next][2] - at[joint][2]) + .001 * z], d = form.distance(...p, form.near(...p, .05))
        if (d < deep) [heart, deep] = [p, d]
      }
      for (let k = 0; k < 8; k++) {
        const way = [Math.cos(k * Math.PI / 4), 0, Math.sin(k * Math.PI / 4)]
        assert.ok(skin.some((t) => meets(heart, way, t)), `${kind} ${role} at level ${level} has a hole ${share} of the way from ${joint} to ${next}`)
      }
    }
  }
})

test('hooves reach the place the pose gives them', () => {
  const deer = flat(), rig = r.rigOf(deer.animal), pose = r.walk(deer, { length: 0, at: () => ({ x: 0, z: 0, heading: 0 }) }, 0), out = new Float32Array(r.poseFloats)
  const { spot } = r.solvePose(rig, { ...r.deerMotion(deer, { deerMovement: 0, deerAlert: 0 }, 0), ...pose }, out)
  assert.ok(out.every(Number.isFinite))
  for (const [i, name] of ['hoofL', 'hoofR', 'clawL', 'clawR'].entries()) {
    const sole = rig.at[name][1], rest = r.feetOf(rig)[i]
    assert.ok(Math.abs(spot[name].y - sole) < 1e-6, `${name} stands ${spot[name].y - sole} m off the ground`)
    assert.ok(Math.abs(pose.feet[i].z - rest[2]) < .05)
  }
})

test('on level ground no toe leaves its print before the hoof swings', () => {
  const out = new Float32Array(r.poseFloats)
  for (const kind of r.deerKinds) for (const role of r.deerRoles) {
    const deer = { animal: { kind, role }, size: 1, seed: .37, slot: 0, stance: 'Walking', x: 0, y: 0, z: 0, heading: 0, ground: () => 0 }
    const path = { length: 4, at: (z) => ({ x: 0, z, heading: 0 }) }, rig = r.rigOf(deer.animal), soles = r.feetOf(rig), rest = r.deerMotion({ ...deer, route: [path] }, { deerMovement: 0, deerAlert: 0 }, 0)
    let worst = 0
    for (let gone = 0; gone <= path.length; gone += .02) {
      const pose = { ...rest, ...r.walk(deer, path, gone) }, { spot, spin } = r.solvePose(rig, pose, out)
      for (const [i, hoof] of ['hoofL', 'hoofR', 'clawL', 'clawR'].entries()) if (!pose.feet[i].fold) {
        const { x, y, z, tip } = pose.feet[i], [hx, hy, hz] = rig.at[hoof], long = .77 * hy
        const toe = spot[hoof].clone().set(soles[i][0] - hx, -hy, soles[i][2] + long - hz).applyQuaternion(spin[hoof]).add(spot[hoof])
        worst = Math.max(worst, Math.hypot(pose.x + toe.x - x, pose.y + toe.y - (y - long * Math.sin(tip)), pose.z + toe.z - (z + long * Math.cos(tip))))
      }
    }
    assert.ok(worst < .004, `${kind}, ${role}: a toe is ${(1000 * worst).toFixed(0)} mm off its print`)
  }
})

test('whoever eats or drinks brings the mouth to the grass or the water', () => {
  for (const kind of r.deerKinds) for (const role of r.deerRoles) for (const stance of ['Grazing', 'Drinking']) for (const slope of [-.12, 0, .12]) {
    const deer = { ...flat(stance), animal: { kind, role }, ground: (x, z) => slope * z }, rig = r.rigOf(deer.animal)
    const pose = r.deerMotion(deer, { deerMovement: 0, deerAlert: 0 }, 0), { spot, spin } = r.solvePose(rig, pose, new Float32Array(r.poseFloats))
    const mouth = spot.head.clone().set(0, -.16 * rig.skull, .86 * rig.skull).applyQuaternion(spin.head).add(spot.head)
    // Whatever lies below 0 in a scene is under water, and nobody eats there.
    const over = mouth.y - Math.max(0, slope * mouth.z)
    assert.ok(over > -.03 && over < .07, `${kind}, ${role}, ${stance}: the mouth is ${over.toFixed(3)} m over the ground`)
  }
  // A flood stands higher, and it rises and falls.
  const flood = { deerMovement: 0, deerAlert: 0, floodEnabled: true, floodBase: .1, floodPulse: 20, floodPeriod: 40, floodHold: 20 }, deer = { ...flat('Drinking'), ground: () => -.1 }, rig = r.rigOf(deer.animal), levels = new Set()
  for (let now = 0; now < 40; now += 4) {
    const pose = r.deerMotion(deer, flood, now), { spot, spin } = r.solvePose(rig, pose, new Float32Array(r.poseFloats)), level = m.poolStage(flood, now)
    const over = spot.head.clone().set(0, -.16 * rig.skull, .86 * rig.skull).applyQuaternion(spin.head).add(spot.head).y + pose.y - level
    assert.ok(over > -.03 && over < .07, `the mouth is ${over.toFixed(3)} m over a flood at ${level.toFixed(2)}`)
    levels.add(level)
  }
  assert.ok(levels.size > 3)
})

test('a sip puts the lip at the local surface, nostrils clear and the neck reaching forward', () => {
  const out = new Float32Array(r.poseFloats)
  for (const kind of r.deerKinds) for (const role of r.deerRoles) for (const size of [.7, 1.4]) {
    const animal = { kind, role }, rig = r.rigOf(animal), head = r.headForm(animal), tall = rig.at.bladeL[1] * size
    const deer = { ...flat('Drinking'), animal, size, heading: .6, ground: (x, z) => z > .46 * tall ? -.12 * tall : 0 }
    for (const level of [0, .14 * tall]) {
      const surface = (x, z) => {
        assert.ok(deer.ground(x, z) < 0, 'sample the pool beyond the bank')
        return level
      }
      const pose = r.deerMotion(deer, { deerMovement: 0, deerAlert: 0 }, 0, [deer], surface)
      const { spot, spin } = r.solvePose(rig, pose, out, 0, size)
      const height = (point) => pose.y + size * spot.head.clone().set(...point).multiplyScalar(.001).applyQuaternion(spin.head).add(spot.head).y - level
      const lip = height(head.net[0][5]), nose = height(head.nose.at)
      assert.ok(Math.abs(lip) < .006 * tall && nose > 0, `${kind} ${role} lip ${lip}, nostril ${nose}`)
      const chain = [spot.neck1, spot.neck2, spot.neck3, spot.head]
      const angles = chain.slice(1).map((joint, i) => {
        const { x, y, z } = joint.clone().sub(chain[i])
        assert.ok(z > 0 && y < 0, 'the neck doubles back')
        return Math.atan2(-y, Math.hypot(x, z))
      })
      assert.ok(Math.max(...angles) - Math.min(...angles) < .16, `${kind} ${role} kink ${angles}`)
    }
  }
})

function checkNeck(rig, spot, out) {
  const { animal } = rig
  // Check the actual triangles and the centre seam with the packed weights the shader sees.
  const { vertices, indices } = r.makeSkin({ animal, part: 'body', level: 1 }), view = new DataView(vertices)
  const past = r.pastRing(animal), length = -past(...rig.at.neck1), nape = [], neck = new Map()
  for (let o = 0; o < vertices.byteLength; o += r.deerStride) {
    const x = view.getFloat32(o, true), y = view.getFloat32(o + 4, true), z = view.getFloat32(o + 8, true)
    const t = 1 + past(x, y, z) / length
    if (t < -.1 || t > 1) continue
    const bent = (a, b, c, w) => {
      const point = spot.head.clone().set(0, 0, 0)
      for (let k = 0; k < 4; k++) {
        const joint = 12 * view.getUint8(o + 24 + k), weight = view.getUint8(o + 28 + k) / 255
        const at = (j) => weight * (out[j] * a + out[j + 1] * b + out[j + 2] * c + out[j + 3] * w)
        point.x += at(joint)
        point.y += at(joint + 4)
        point.z += at(joint + 8)
      }
      return point
    }
    const p = bent(x, y, z, 1), normal = (offset) => view.getInt16(o + offset, true) / 32767
    neck.set(o / r.deerStride, { p, n: bent(normal(12), normal(14), normal(16), 0).normalize() })
    if (!x && t >= .32 && t <= .97 && z < rig.at.head[2] + (y - rig.at.head[1]) * .78) nape.push({ t, p })
  }
  // The throat used to fold back inside the breast while the spine still looked straight.
  let area = 0, reversed = 0
  for (let i = 0; i < indices.length; i += 3) {
    const a = neck.get(indices[i]), b = neck.get(indices[i + 1]), c = neck.get(indices[i + 2])
    if (!a || !b || !c) continue
    const face = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p))
    area += face.length()
    if (face.dot(a.n) + face.dot(b.n) + face.dot(c.n) < 0) reversed += face.length()
  }
  assert.ok(reversed < .001 * area, `${100 * reversed / area}% of the neck turns inward`)
  return nape
}

test('the inside of a stag’s heavier neck stays open as he drinks', () => {
  const animal = { kind: 'Red deer', role: 'male' }, rig = r.rigOf(animal)
  const deer = { ...flat('Drinking'), animal, ground: (x, z) => z > .65 ? -.2 : 0 }
  const pose = r.deerMotion(deer, { deerMovement: 0, deerAlert: 0 }, 0)
  const out = new Float32Array(r.poseFloats), { spot } = r.solvePose(rig, pose, out)
  checkNeck(rig, spot, out)
})

test('the drawn nape runs smoothly into the head on the bank in First Down to the Water', () => {
  const s = m.preset(m.presets.findIndex(p => p.name === 'First Down to the Water')), { terrain } = m.landscapes.read(s)
  const [deer] = r.herdOf(s, terrain), { animal, size, ground } = deer, rig = r.rigOf(animal)
  assert.equal(deer.stance, 'Drinking')
  const pose = r.deerMotion(deer, { ...s, deerMovement: 0 }, 0), out = new Float32Array(r.poseFloats)
  const { spot, spin } = r.solvePose(rig, pose, out, 0, size)
  const lip = spot.head.clone().set(...r.headForm(animal).net[0][5]).multiplyScalar(.001).applyQuaternion(spin.head).add(spot.head).multiplyScalar(size)
  assert.ok(ground(pose.x + lip.x, pose.z + lip.z) < -.04 && Math.abs(pose.y + lip.y) < .006)
  const nape = checkNeck(rig, spot, out)
  nape.sort((a, b) => a.t - b.t)
  assert.ok(nape.length > 12)
  const first = nape[0].p, axis = nape.at(-1).p.clone().sub(first).normalize()
  for (const [i, { p }] of nape.entries()) {
    const deviation = p.clone().sub(first).cross(axis).length()
    assert.ok(deviation < .03 * size, `nape bows ${deviation} m`)
    if (i) assert.ok(p.clone().sub(nape[i - 1].p).dot(axis) > 0, 'skin folds back')
  }
})

test('coat roots share the bend of the triangle underneath them', () => {
  // A neck triangle with one joint per corner. The two coordinates are
  // also the fractions belonging to its second and third joints.
  const vertices = new ArrayBuffer(3 * r.deerStride), view = new DataView(vertices)
  const neck = [r.jointIndex.neck1, r.jointIndex.neck2, r.jointIndex.neck3]
  for (const [i, bone] of neck.entries()) {
    const at = i * r.deerStride
    view.setFloat32(at, i === 1 ? 1 : 0, true)
    view.setFloat32(at + 4, i === 2 ? 1 : 0, true)
    view.setUint8(at + 24, bone)
    view.setUint8(at + 28, 255)
  }
  const coat = new DataView(r.furOn({ vertices, indices: new Uint32Array([0, 1, 2]) }, 64))
  for (let o = 0; o < coat.byteLength; o += r.furStride) {
    const x = coat.getFloat32(o, true), y = coat.getFloat32(o + 4, true)
    const expected = [1 - x - y, x, y], weights = [0, 0, 0]
    for (let k = 0; k < 4; k++) {
      const part = coat.getUint8(o + 24 + k)
      if (part) weights[neck.indexOf(coat.getUint8(o + 20 + k))] += part
    }
    assert.equal(weights.reduce((a, b) => a + b), 255)
    assert.ok(weights.every((w, i) => Math.abs(w - 255 * expected[i]) <= 1))
  }
})

test('drinking sites need reachable water under the muzzle even at low tide', () => {
  const s = { ...m.preset(at), deerKind: 'White-tailed deer', deerSize: 1 }, { terrain } = m.landscapes.read(s)
  const wish = { ...doe, x: 0, z: 0, heading: 0, stance: 'Drinking' }
  const land = { ...r.landOf(s, terrain), ground: (x, z) => z > .55 ? -.12 : 0, clear: () => true, splash: { left: 1, right: 2, front: -2 } }
  const here = (patch) => r.standsAt(s, { ...land, ...patch }, wish, 0, [], 0)
  assert.equal(here({}).stance, 'Drinking')
  assert.equal(here({ ground: (x, z) => z > .8 ? -.12 : .15 }), undefined, 'the old fixed probe is wet beyond the reach of the lip')
  assert.equal(here({ lowWater: -.16 }), undefined)
  assert.equal(here({ inPool: () => false }), undefined)
  assert.equal(here({ wades: 0 }), undefined)
})

test('the bank doe starts a sip at the pool, swallows, lifts clear and comes back to the same water', () => {
  const s = m.preset(m.presets.findIndex(p => p.name === 'First Down to the Water')), { terrain } = m.landscapes.read(s)
  const herd = r.herdOf(s, terrain), [deer] = herd, { animal, size } = deer
  const rig = r.rigOf(animal), head = r.headForm(animal), out = new Float32Array(r.poseFloats)
  const drawn = new r.DeerHerd(deviceForAudit(), {})
  drawn.stand(herd)
  const beat = new Set()
  let wet = 0, dry = 0, again = 0
  try {
    for (let i = 0; i < 150; i++) {
      const t = i / 24, surface = (x, z) => .018 * Math.sin(3 * t + x + z)
      const pose = r.deerMotion(deer, s, t, herd, surface)
      const { spot, spin } = r.solvePose(rig, pose, out, 0, size)
      const point = (p) => spot.head.clone().set(...p).multiplyScalar(.001).applyQuaternion(spin.head).add(spot.head).multiplyScalar(size)
      const lip = point(head.net[0][5]), x = pose.x + lip.x, z = pose.z + lip.z
      const gap = pose.y + lip.y - surface(x, z)
      drawn.move(s, t, undefined, surface)
      const [cx, cz, cos, sin, ...others] = drawn.sips
      assert.ok(others.every(v => v === 0), 'the standing fawn makes a ring')
      if (i === 0) assert.ok(Math.abs(gap) < .006 && Math.hypot(cos, sin) > .8)
      if (Math.hypot(cos, sin)) {
        assert.ok(Math.abs(gap) < .02 && Math.hypot(cx - x, cz - z) < .0001)
        assert.ok(deer.ground(x, z) < surface(x, z))
        if (i < 24) beat.add(Math.floor(4 * pose.sip.phase))
        if (dry) again++
        wet++
      }
      if (gap > .05) {
        assert.equal(Math.hypot(cos, sin), 0)
        dry++
      }
    }
    assert.ok(wet > 60 && dry > 15 && again > 15)
    assert.equal(beat.size, 4)
    drawn.move(s, 0, undefined, () => 0)
    const first = drawn.sips.slice()
    drawn.stand([])
    drawn.move(s, 1, undefined, () => 0)
    assert.ok(drawn.sips.every(v => v === 0))
    drawn.stand(herd)
    drawn.move(s, 0, undefined, () => 0)
    assert.deepEqual(drawn.sips, first)
  } finally {
    drawn.destroy()
  }
})

test('a resting deer lies on its folded legs, and none of them goes through the ground', () => {
  for (const kind of r.deerKinds) for (const role of r.deerRoles) {
    const deer = { ...flat('Lying down'), animal: { kind, role } }, { spot } = r.solvePose(r.rigOf(deer.animal), r.deerMotion(deer, { deerMovement: 0, deerAlert: 0 }, 0), new Float32Array(r.poseFloats))
    for (const [name, { y }] of Object.entries(spot)) assert.ok(y > -.04, `${kind}, ${role}: ${name} is ${y.toFixed(3)} m deep`)
    assert.ok(spot.cannonL.z > spot.forearmL.z && spot.hoofL.z < spot.cannonL.z, 'the forelegs are not folded')
  }
})

test('at Movement 0 a deer holds still, and Watchfulness lifts its head only above it', () => {
  const at = (deerMovement, deerAlert) => Array.from({ length: 240 }, (_, i) => r.deerMotion(flat('Grazing'), { deerMovement, deerAlert }, i / 4))
  const still = at(0, 1)
  for (const pose of still) assert.deepEqual(pose, still[0])
  const highest = (poses) => Math.max(...poses.map(({ neck }) => neck[0]))
  assert.ok(highest(at(.6, 1)) > -.2, 'a watchful deer never looks up')
  assert.ok(highest(at(.6, 0)) < -1.3, 'an easy one stops grazing')
  const one = r.deerMotion(flat('Grazing'), { deerMovement: .6, deerAlert: 1 }, 12)
  assert.deepEqual(r.deerMotion(flat('Grazing'), { deerMovement: .6, deerAlert: 1 }, 12), one)
})

test('another kind takes over only when every one of its deer is whole', async () => {
  const deer = r.writeDeer([doe, { ...doe, role: 'male', x: -4.2, z: 3 }, { ...doe, role: 'fawn', x: 4.4, z: 3.4 }]), scene = setup({ deer, deerAntlers: .8 }), { renderer, device, output, rig, sim } = scene
  /** What a frame shows of each deer: bodies and antlers together, and heads. */
  const frame = (patch = {}) => {
    device.log.draws.length = 0
    Object.assign(scene.s, patch)
    renderer.render(output, rig, sim, { ...scene.s }, 0)
    const count = (name) => { const ids = device.log.draws.filter(([, fragment]) => fragment === name).map((draw) => draw.at(-1)); return renderer.deer.deer.map((_, id) => ids.filter((i) => i === id).length) }
    return { kinds: [...new Set(renderer.deer.deer.map(({ animal }) => animal.kind))], bodies: count('deerFS'), heads: count('deerHeadFS') }
  }
  const settle = async () => { for (let i = 0; i < 40; i++) { frame(); await renderer.looks.pending; await new Promise(setImmediate) } }
  await settle()
  const whole = frame()
  assert.ok(whole.bodies[0] > 0 && whole.bodies[1] === 2 * whole.bodies[0] && whole.heads.every((count) => count === whole.bodies[0]), 'the first herd is not whole')
  // From here on the skins come one by one, as they do from another thread.
  const old = Object.fromEntries(['Worker', 'document'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)])), orders = []
  let worker
  globalThis.Worker = class { constructor() { worker = this } postMessage(order) { orders.push(order) } terminate() {} }
  globalThis.document = { getElementById: () => ({ textContent: '0' }) }
  try {
    let frames = 0
    for (let shown = frame({ deerKind: 'Red deer' }); shown.kinds[0] !== 'Red deer'; shown = frame()) {
      assert.deepEqual(shown, { ...whole, kinds: ['White-tailed deer'] }, `frame ${frames}`)
      const { key, deer } = orders.shift() ?? assert.fail('the new herd never comes')
      worker.onmessage({ data: { key, skin: r.makeSkin(deer) } })
      assert.ok(frames++ < 12, 'fine skins come before the first ones')
    }
    assert.deepEqual(frame(), { ...whole, kinds: ['Red deer'] })
  } finally {
    for (const [name, value] of Object.entries(old)) value ? Object.defineProperty(globalThis, name, value) : delete globalThis[name]
    renderer.destroy()
    output.destroy()
    scene.maps.destroy()
  }
})

test('in a paused scene the shadow follows the antlers and the pose', async () => {
  const deer = r.writeDeer([{ ...doe, role: 'male' }]), scene = setup({ deer, deerAntlers: .1, deerMovement: .6 }), { renderer, device, output, rig, sim, s } = scene
  sim.time = 3
  /** The sizes of whatever goes into the sun's map in a frame. */
  const cast = (settings) => {
    device.log.draws.length = 0
    renderer.render(output, rig, sim, settings, 0)
    return device.log.draws.filter(([vertex]) => vertex === 'deerSun').map(([, , count]) => count)
  }
  for (let i = 0; i < 40; i++) { cast(s); await renderer.looks.pending; await new Promise(setImmediate) }
  assert.deepEqual(cast(s), [], 'nothing changes, and the shadow is drawn again')
  const [{ animal, seed }] = renderer.deer.deer, pair = r.makeSkin({ part: 'antlers', animal, level: 2, age: 1, seed }).indices.length
  // Another thread builds the new pair, and it comes some frames later.
  const old = Object.fromEntries(['Worker', 'document'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)])), orders = []
  let worker
  globalThis.Worker = class { constructor() { worker = this } postMessage(order) { orders.push(order) } terminate() {} }
  globalThis.document = { getElementById: () => ({ textContent: '0' }) }
  const full = { ...s, deerAntlers: 1 }, drawn = []
  try {
    drawn.push(...cast(full))
    while (orders.length) {
      const { key, deer } = orders.shift()
      worker.onmessage({ data: { key, skin: r.makeSkin(deer) } })
      drawn.push(...cast(full))
    }
    assert.ok(drawn.includes(pair), `the shadow keeps the old antlers: ${drawn} and not ${pair}`)
    assert.deepEqual(cast(full), [])
    assert.ok(cast({ ...full, deerMovement: 0 }).includes(pair), 'the shadow keeps the old pose')
    assert.deepEqual(cast({ ...full, deerMovement: 0, deerWinter: .7 }), [], 'a coat casts no other shadow')
  } finally {
    for (const [name, value] of Object.entries(old)) value ? Object.defineProperty(globalThis, name, value) : delete globalThis[name]
    renderer.destroy()
    output.destroy()
    scene.maps.destroy()
  }
})

test('every point of every skin faces somewhere', () => {
  const short = (view, at) => Math.hypot(...[0, 2, 4].map((i) => view.getInt16(at + i, true) / 32767)) < .5
  for (const kind of r.deerKinds) for (const role of r.deerRoles) for (const part of ['body', 'head', ...role === 'male' ? ['antlers'] : []]) for (const level of [2, 3]) {
    const { vertices } = r.makeSkin({ part, animal: { kind, role }, level, age: .9, seed: .4 }), view = new DataView(vertices), stride = part === 'head' ? r.skinLayout.arrayStride : r.deerStride
    for (let at = 0; at < vertices.byteLength; at += stride) if (short(view, at + 12)) assert.fail(`${kind}, ${role}: a point of the ${part} at level ${level} has no direction, ${[0, 4, 8].map((i) => view.getFloat32(at + i, true).toFixed(4))}`)
  }
})

test('the head of a walking deer never snaps from one frame to the next', () => {
  // It is up from the grass in .4 seconds, and turns from one side to the other in .7. At its quickest
  // neither the neck nor the head does more than 10 radians a second.
  // It goes out and around, as every route does, and never turns on the spot in no time.
  const route = [{ length: 1.4, at: (d) => ({ x: 0, z: d, heading: 0 }) }, { length: 3.4, at: (d) => ({ x: .6 * Math.sin(Math.PI * d / 3.4) ** 2, z: 1.4 * Math.cos(Math.PI * d / 3.4) ** 2, heading: 2 * Math.PI * d / 3.4 }) }]
  for (const seed of [.05, .3, .55, .8]) {
    const deer = { ...flat('Walking', route), seed }
    let before
    for (let i = 0; i < 60 * 90; i++) {
      const { head, neck } = r.deerMotion(deer, { deerMovement: 1, deerAlert: 1 }, i / 60), now = [head[0], neck[0], head[1], neck[1]]
      if (before) for (const k of now.keys()) assert.ok(Math.abs(now[k] - before[k]) < .17, `seed ${seed}: ${(Math.abs(now[k] - before[k]) * 180 / Math.PI).toFixed(1)} degrees at ${(i / 60).toFixed(2)} s`)
      before = now
    }
  }
})

test('an LFO on Deer size lets every deer grow on its own spot', () => {
  const deer = r.writeDeer([doe, { ...doe, stance: 'Walking', x: -4.6, z: 4 }, { ...doe, role: 'male', stance: 'Grazing', x: 4.4, z: 1.4 }]), scene = setup({ deer }), { renderer, output, rig, sim, s } = scene
  const where = [], solve = renderer.device.queue.writeBuffer
  const spots = () => renderer.deer.deer.map((_, id) => ['hoofL', 'clawR', 'chest'].flatMap((joint) => renderer.deer.where(id, joint, r.rigOf(renderer.deer.deer[id].animal).at[joint]).toArray()))
  let live = s
  sim.time = 20
  renderer.render(output, rig, sim, s, 0)
  renderer.render(output, rig, sim, s, 0)
  const herd = renderer.deer.deer
  assert.ok(herd[1].route.length, 'nobody walks')
  for (let i = 0; i <= 80; i++) {
    // As a route does it, over the scene that somebody set.
    live = Object.assign(m.draftFrame(s), { deerSize: .7 + .01 * i })
    renderer.render(output, rig, sim, live, 0)
    assert.equal(renderer.deer.deer, herd, 'the herd is placed again')
    const now = spots()
    for (const [id, spot] of where.at(-1)?.entries() ?? []) for (const [k, x] of spot.entries()) assert.ok(Math.abs(now[id][k] - x) < .03, `deer ${id} jumps ${(now[id][k] - x).toFixed(3)} m at size ${live.deerSize.toFixed(2)}`)
    where.push(now)
  }
  const tall = (at) => where[at][0][7] - herd[0].y
  assert.ok(tall(80) > 1.9 * tall(0), 'it does not grow')
  renderer.device.queue.writeBuffer = solve
  renderer.destroy()
  output.destroy()
  scene.maps.destroy()
})

/** The herd of a scene, and every place where the back of each comes. */
function herdIn(name, placed, patch = {}) {
  const s = { ...m.preset(m.presets.findIndex((p) => p.name === name)), ...patch, deer: r.writeDeer(placed) }, { terrain, vertices, solidCount } = m.landscapes.read(s), herd = r.herdOf(s, terrain)
  return { s, terrain, solid: r.solidCells(terrain, vertices, solidCount), herd, backs: herd.map((deer) => {
    const tall = deer.size * r.rigOf(deer.animal).at.bladeL[1], spots = [deer, ...deer.route.flatMap(({ length, at }) => Array.from({ length: Math.ceil(length / .1) }, (_, i) => at(.1 * i)))]
    return { tall, points: spots.flatMap(({ x, z, heading }) => [-.42, 0, .42].map((at) => [x + at * tall * Math.sin(heading), z + at * tall * Math.cos(heading)])) }
  }) }
}

test('while one scene changes into another, every deer stays where it is or walks on', () => {
  const from = { ...m.preset(at), deer: r.writeDeer([doe, { ...doe, stance: 'Walking', x: -4.6, z: 4 }]) }, to = m.preset(m.presets.findIndex(({ name }) => name === 'Lunar Falls')), { terrain } = m.landscapes.read(from)
  const walker = r.herdOf(from, terrain)[1], start = Array.from({ length: 60 }, (_, i) => i).find((time) => {
    const [now, soon] = [time, time + .5].map((t) => r.deerMotion(walker, from, t))
    return Math.hypot(soon.x - now.x, soon.z - now.z) > .2
  })
  assert.ok(start !== undefined, 'nobody is on its way')
  for (const key of Object.keys(r.deer.defaults)) for (const ends of [[1, 2], [2, 1]]) {
    const [a, b] = ends.map((end) => r.controls[key][end]), herd = r.herdOf({ ...from, [key]: a }, terrain)
    // Playback reuses the same two settings. Check the cached dial list
    // against fresh scenes around the midpoint and at the last frame.
    const left = { ...from, [key]: a }, right = { ...to, [key]: b }
    let was
    for (let i = 0; i <= 90; i++) {
      const s = r.morph(left, right, i / 91, false)
      if (i === 45 || i === 46 || i === 90)
        assert.deepEqual(s, r.morph({ ...from, [key]: a }, { ...to, [key]: b }, i / 91, false), key + ' frame ' + i)
      if (i % 30 === 1) assert.deepEqual(r.herdOf(s, terrain).map(({ x, z }) => [x, z]), herd.map(({ x, z }) => [x, z]), `${key}: the herd is placed again`)
      const now = herd.map((deer) => r.deerMotion(deer, s, start + i / 60))
      for (const [id, { x, z }] of was?.entries() ?? []) assert.ok(Math.hypot(now[id].x - x, now[id].z - z) < .03, `${key} from ${a} to ${b}: deer ${id} jumps ${Math.hypot(now[id].x - x, now[id].z - z).toFixed(2)} m`)
      was = now
    }
  }
})

test('nobody stands in the way of a walking deer, whoever came first', () => {
  let walks = 0
  for (const name of ['Hidden Sanctuary', 'Silver Meadow', 'Jade Monsoon', 'Paper Canyon']) for (const x of [-4.4, 4.2]) for (const late of [0, 1]) {
    const walker = { ...doe, stance: 'Walking', x, z: 3.6, heading: 0 }, others = [[0, 1], [.7, -.6], [-.6, 1.8], [0, 0]].map(([dx, dz]) => ({ ...doe, x: x + dx, z: 3.6 + dz }))
    const { herd, backs } = herdIn(name, late ? [...others, { ...walker, x: x + .4 }] : [walker, { ...walker, x: x + .4 }, ...others])
    walks += herd.filter(({ route }) => route.length).length
    for (const [i, a] of backs.entries()) for (const [j, b] of backs.slice(i + 1).entries()) {
      const near = Math.min(...a.points.flatMap(([ax, az]) => b.points.map(([bx, bz]) => Math.hypot(ax - bx, az - bz))))
      assert.ok(near > .27 * (a.tall + b.tall), `${name}: deer ${i} and ${i + j + 1} come within ${near.toFixed(2)} m`)
    }
  }
  assert.ok(walks > 9, `only ${walks} deer walk`)
})

test('where the ground is short a walk is shorter, down to half a deer', () => {
  for (const name of ['Silver Meadow', 'First Snow', 'Caldera']) {
    const { herd: [{ route, size }] } = herdIn(name, [{ ...doe, stance: 'Walking', x: 3.6, z: 2.2, heading: 270 }], { deerKind: 'Fallow deer' })
    assert.ok(route.length === 2 && route[0].length > .4 * size, `${name}: no way`)
  }
})

test('no deer stands in a column, a wall of ice or the fire', () => {
  const box = (x, z, half) => [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].flatMap(([a, b, c, d]) => {
    const [p, q] = [[a, b], [c, d]].map(([i, j]) => [x + half * i, z + half * j]), side = (u, y) => [u[0], y, u[1], (a + c) / 2, 0, (b + d) / 2, 6, 1], top = (u) => [u[0], 5, u[1], 0, 1, 0, 6, 1]
    return [side(p, 0), side(q, 0), side(q, 5), side(p, 0), side(q, 5), side(p, 5), top(p), top(q), top([x, z])].flat()
  })
  const { terrain } = m.landscapes.read(m.preset(at)), solid = r.solidCells(terrain, new Float32Array(box(4, 4, .9)), 36)
  assert.ok([[4, 4], [4.8, 4.8], [3.2, 4]].every(([x, z]) => solid[terrain.cell(x, z)]), 'a column is solid all through')
  assert.ok(![[2.8, 4], [4, 5.4]].some(([x, z]) => solid[terrain.cell(x, z)]), 'beside it is room')
  assert.equal(r.solidCells(terrain, new Float32Array(box(4, 4, .9).map((v, i) => i % 8 === 1 ? v + 6 : v)), 36), undefined, 'what floats overhead is in nobody\u2019s way')
  let near = 0
  for (const [name, patch] of [['The Drowned Arcade'], ['The Sunken Forum'], ['Ice Cathedral'], ['Hidden Sanctuary', { fire: true }], ['Hidden Sanctuary', m.palaceRecipes['Star gate']]]) for (const x of [-6, -4.8, -3.6, -2.4, 2.4, 3.6, 4.8]) for (const z of [-1, .6, 2.2, 3.8, 5.4]) {
    const { s, terrain, solid, herd: [deer], backs: [back] } = herdIn(name, [{ ...doe, x, z }], patch)
    if (!deer) continue
    for (const [px, pz] of back.points) {
      if (s.fire) assert.ok(Math.hypot(px - r.PIT.x, pz - r.PIT.z) > 1.6, `${name}: a deer burns near ${x}, ${z}`)
      for (let a = 0; a < 8; a++) if (solid?.[terrain.cell(px + .12 * Math.cos(a * Math.PI / 4), pz + .12 * Math.sin(a * Math.PI / 4))]) assert.fail(`${name}: a deer stands in stone near ${x}, ${z}`)
    }
    near += +(Math.hypot(deer.x - x, deer.z - z) < 1)
  }
  assert.ok(near > 90, `${near} places are still where somebody put them`)
})

test('a deer wades up to its belly, and stays out of ice, heat and whatever is no water', () => {
  const s = { ...m.preset(m.presets.findIndex((p) => p.name === 'Golden Hour')) }, { terrain } = m.landscapes.read(s), ground = r.groundUnder(terrain), shore = []
  for (let x = -5; x <= 5; x += .2) for (let z = 0; z <= 9; z += .4) if (ground(x, z) < -.15 && ground(x, z) > -.38) shore.push([x, z])
  const depths = (patch) => shore.map(([x, z]) => {
    const [deer] = r.herdOf({ ...s, ...patch, deer: r.writeDeer([{ role: 'female', stance: 'Standing', x, z, heading: 90 }]) }, terrain), tall = deer.size * r.rigOf(deer.animal).at.bladeL[1]
    return { stays: Math.hypot(deer.x - x, deer.z - z) < .01, deep: -Math.min(...r.deerMotion(deer, { deerMovement: 0, deerAlert: 0 }, 0).feet.map(({ y }) => y)) / tall }
  })
  const wading = depths({})
  assert.ok(wading.some(({ stays, deep }) => stays && deep > .3), 'nobody stands in the water')
  assert.ok(wading.every(({ deep }) => deep <= .461), 'the belly is in the water')
  for (const patch of [{ liquid: 'Magma' }, { liquid: 'Liquid metal' }, { liquid: 'Toxic waste' }, { liquidMix: 40 }, { freeze: 60 }, { temperature: 90 }]) {
    const deepest = Math.max(...depths(patch).map(({ deep }) => deep))
    assert.ok(deepest < 0, `${JSON.stringify(patch)}: a hoof is ${deepest.toFixed(2)} deep`)
  }
})

test('in a flood the deer keep to its shore, and nobody makes rings from under it', () => {
  const placed = [doe, { ...doe, stance: 'Drinking', x: -3.5, z: 2 }, { ...doe, stance: 'Grazing', x: 4.4, z: 3.8 }, { ...doe, stance: 'Lying down', x: -4.6, z: 3.4 }, { ...doe, role: 'male', stance: 'Walking', x: 4.2, z: .4 }]
  for (const [name, patch] of [['Hidden Sanctuary', { floodEnabled: true, floodBase: 1.4 }], ['The House Lights Go Down'], ['The Glass Is Falling']]) {
    const s = { ...m.preset(m.presets.findIndex((p) => p.name === name)), ...patch, deer: r.writeDeer(placed) }, { terrain } = m.landscapes.read(s), herd = r.herdOf(s, terrain), top = m.floodLimit(s)
    assert.ok(top > 1)
    assert.equal(herd.length, placed.length, `${name}: somebody finds no shore`)
    for (const deer of herd) {
      const deep = (top - Math.min(...r.deerMotion(deer, { deerMovement: 0, deerAlert: 0 }, 0).feet.map(({ y }) => y))) / (deer.size * r.rigOf(deer.animal).at.bladeL[1])
      assert.ok(deep <= .461, `${name}: ${deer.stance}, with ${Math.round(100 * deep)}% under water`)
    }
    const drawn = new r.DeerHerd(deviceForAudit(), {})
    drawn.gather(s, terrain, name, true)
    drawn.move(s, 0)
    assert.ok(drawn.legsInWater(12).every((v) => v === 0), 'rings over a deer far below')
    drawn.destroy()
  }
})

test('no deer stands in a tree', () => {
  const s = { ...m.preset(at), palms: 9, pines: 12, mangroves: 8, foliage: true }, { terrain } = m.landscapes.read(s), trunks = r.treeTrunks(s, terrain)
  assert.ok(trunks.length > 20, `${trunks.length} trunks`)
  assert.equal(r.treeTrunks({ ...m.preset(at), foliage: false }, terrain).length, 0)
  for (const { x, z } of trunks) for (const heading of [0, 90]) {
    const [deer] = r.herdOf({ ...s, deer: r.writeDeer([{ role: 'male', stance: 'Standing', x, z, heading }]) }, terrain), tall = deer.size * r.rigOf(deer.animal).at.bladeL[1]
    for (const fore of [-.42, 0, .42]) {
      const px = deer.x + fore * tall * Math.sin(deer.heading), pz = deer.z + fore * tall * Math.cos(deer.heading)
      for (const trunk of trunks) assert.ok(Math.hypot(px - trunk.x, pz - trunk.z) > trunk.near + .25 * tall, `a buck stands in the tree at ${trunk.x.toFixed(1)}, ${trunk.z.toFixed(1)}`)
    }
  }
})

test('an edit of the falls, the pool or the trees moves the deer as opening the scene does', () => {
  const herd = [{ ...doe, x: 2, z: -1 }, { ...doe, x: -2, z: .6, heading: 0 }, { ...doe, x: 2.6, z: 0 }, { ...doe, role: 'male', x: -3.5, z: 2 }]
  const s = { ...m.preset(at), lip: .6, flow: 2, deer: r.writeDeer(herd) }, { terrain } = m.landscapes.read(s), drawn = new r.DeerHerd(deviceForAudit(), {})
  const spots = (deer) => deer.map(({ slot, stance, x, y, z }) => [slot, stance, x, y, z]), before = spots(r.herdOf(s, terrain))
  for (const [key, value] of Object.entries({ lip: 1.7, flow: 20, liquid: 'Magma', temperature: 80, freeze: 100, floodEnabled: true, palms: 16, mangroves: 6 })) {
    const edited = { ...s, [key]: value }, fresh = spots(r.herdOf(edited, terrain))
    assert.notDeepEqual(fresh, before, `${key} moves nobody`)
    for (const [scene, there] of [[s, before], [edited, fresh], [s, before]]) {
      assert.deepEqual(spots(r.herdingOf(scene, terrain).herd), there, `the map, ${key} ${scene[key]}`)
      drawn.gather(scene, terrain, 'the same ground', true)
      assert.deepEqual(spots(drawn.deer), there, `the scene, ${key} ${scene[key]}`)
    }
    // An LFO on it moves nobody.
    drawn.gather(Object.assign(m.draftFrame(s), { [key]: value }), terrain, 'the same ground', true)
    assert.deepEqual(spots(drawn.deer), before, `an LFO on ${key}`)
  }
  // A palm that lost its old place to the falls looks for another by the starting view.
  const all = [{ ...doe }, { ...doe, stance: 'Drinking', x: -3.5, z: 2 }, { ...doe, stance: 'Grazing', x: 4.4, z: 3.8 }, { ...doe, stance: 'Lying down', x: -4.6, z: 3.4 },
    { ...doe, role: 'male', stance: 'Walking', x: 4.2, z: .4 }, { ...doe, x: 2, z: -1 }, { ...doe, stance: 'Walking', x: -4, z: 0 }, { ...doe, stance: 'Grazing', x: -5, z: 5 }]
  // Use the original sightline that sends a palm across a grazing spot.
  const near = { ...m.preset(at), frameX: -.21, frameY: 2.05, foliage: true, palms: 9, deer: r.writeDeer(all) }, far = { ...near, frameRadius: 17 }, { terrain: grown } = m.landscapes.read(near)
  assert.notDeepEqual(r.treeTrunks(far, grown), r.treeTrunks(near, grown))
  assert.notDeepEqual(spots(r.herdOf(far, grown)), spots(r.herdOf(near, grown)))
  for (const scene of [near, far]) {
    drawn.gather(scene, grown, 'the same ground', true)
    assert.deepEqual(spots(drawn.deer), spots(r.herdOf(scene, grown)), `the scene, from ${scene.frameRadius} m`)
    assert.deepEqual(spots(r.herdingOf(scene, grown).herd), spots(r.herdOf(scene, grown)), `the map, from ${scene.frameRadius} m`)
  }
  drawn.destroy()
})

test('no deer stands in the water that runs down a slide', () => {
  const s = { ...m.preset(at), slideRun: 6, slideGather: -1, lip: 1.4 }, { terrain } = m.landscapes.read(s), { splash } = r.landOf(s, terrain), free = r.landOf({ ...s, slideRun: 0 }, terrain).splash
  assert.ok(splash.front > free.front + 2, `the water reaches ${splash.front.toFixed(1)} m out`)
  for (const x of [-2, -.7, .8]) for (const z of [0, 1.5, 3]) for (const deer of r.herdOf({ ...s, deer: r.writeDeer([{ role: 'female', stance: 'Standing', x, z, heading: 90 }]) }, terrain)) {
    assert.ok(deer.x < splash.left || deer.x > splash.right || deer.z > splash.front, `a doe stands at ${deer.x.toFixed(1)}, ${deer.z.toFixed(1)}`)
  }
})

test('the pool knows the legs of whoever wades, and nothing of the others', async () => {
  const golden = m.presets.findIndex((p) => p.name === 'Golden Hour'), stand = async (herd) => {
    const { s, renderer, device, output, rig, sim, maps } = setup({ ...m.preset(golden), deer: r.writeDeer(herd) })
    // Their skins and passes come first.
    for (let i = 0; i < 40; i++) { renderer.render(output, rig, sim, s, 0); await renderer.looks.pending; await new Promise(setImmediate) }
    const deer = renderer.deer?.deer ?? [], waders = readGlobal(device.log.uniforms.findLast((data) => data.length > 1000), 'waders')
    renderer.destroy(); output.destroy(); maps.destroy()
    return { deer, waders }
  }
  const { terrain } = m.landscapes.read(m.preset(golden)), ground = r.groundUnder(terrain)
  let wet
  for (let x = -5; x < -1; x += .1) for (let z = 1; z < 7; z += .4) {
    const wish = { ...doe, x, z }, [deer] = ground(x, z) < -.2 ? r.herdOf({ ...m.preset(golden), deer: r.writeDeer([wish]) }, terrain) : []
    if (deer && ground(deer.x, deer.z) < -.2) wet ??= wish
  }
  assert.ok(wet)
  assert.ok((await stand([])).waders.every((v) => v === 0))
  assert.ok((await stand([{ ...doe, x: -5.9, z: .8 }])).waders.every((v) => v === 0), 'a deer on the bank makes rings')
  const { deer: [, wader], waders: [fx, fz, hx, hz, ...rest] } = await stand([{ ...doe, x: 4.4, z: 4 }, wet])
  assert.ok(Math.abs((fx + hx) / 2 - wader.x) < .1 && Math.abs((fz + hz) / 2 - wader.z) < .1, 'the rings are elsewhere')
  assert.ok(Math.hypot(fx - hx, fz - hz) > .5, 'fore and hind legs share one ring')
  assert.ok(rest.every((v) => v === 0), 'only one of them wades')
})

test('no deer stands inside the rock of a slope, and the trees are where they were', () => {
  for (const name of ['Sable Falls', 'Mosquito Falls', 'Chapel Falls']) {
    const { s, output, rig, sim, renderer } = setup(m.preset(m.presets.findIndex((p) => p.name === name)))
    renderer.render(output, rig, sim, s, 0)
    const { land, ground } = renderer
    assert.deepEqual(r.treeTrunks(s, ground), r.treeTrunks(s, land), name)
    /** How many of those who are asked to stand beside the falls have rock up to the belly, on one ground or the other. */
    const buried = (on) => {
      const herds = []
      for (let x = -3.6; x <= 2.4; x += .6) for (let z = -2.6; z <= 3; z += .7) herds.push(...r.herdOf({ ...s, deer: r.writeDeer([{ role: 'female', stance: 'Standing', x, z, heading: 90 }]) }, on))
      assert.ok(herds.length > 20, `${name}: ${herds.length} found a place`)
      return herds.filter((deer) => ground.at(deer.x, deer.z) - deer.y > .4).length
    }
    if (name !== 'Chapel Falls') assert.ok(buried(land) > 10, name)
    assert.equal(buried(ground), 0, name)
    renderer.destroy()
  }
})
