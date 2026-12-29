import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deflateSync, inflateSync } from 'node:zlib'
import { Vector3 } from 'three'
import { m, setup } from './gpu-commands.mjs'

const pool = { ...m.defaults, wind: 0, ripple: 0, swell: 0, freeze: 0, fallDirection: 1, flow: 8, spray: 0,
  hardFloor: false, riverEnabled: false, debrisRate: 0, debrisOutlet: 'A + B', debrisSpread: 0 }
const run = (sim, s, seconds) => {
  for (let i = 0; i < Math.round(seconds / m.STEP); i++) sim.tick(s)
}
const pieces = sim => sim.bodies.filter(b => b.debris)

test('a release clock integrates edits, skips frozen releases and alternates both outlets', () => {
  const sim = new m.Simulation(), s = { ...pool, debrisRate: 60 }
  run(sim, s, .5)
  run(sim, { ...s, debrisRate: 30 }, .9)
  assert.equal(pieces(sim).length, 0)
  run(sim, { ...s, debrisRate: 30 }, .1)
  assert.equal(pieces(sim).length, 1)
  assert.equal(pieces(sim)[0].p.x, s.debrisAX)
  run(sim, { ...s, freeze: 100 }, 1)
  run(sim, { ...s, fallDirection: -1 }, 1)
  assert.equal(pieces(sim).length, 1)
  assert.ok(sim.dropDebris(s))
  assert.equal(pieces(sim)[1].p.x, s.debrisBX)
  assert.equal(pieces(sim)[1].p.z, s.debrisBZ)
  run(sim, { ...pool, debrisLife: 1 }, 1.1)
  assert.equal(pieces(sim).length, 0)
})

test('a private exposure can cross a release without changing the live feed or its bodies', () => {
  const sim = new m.Simulation(), s = { ...pool, debrisRate: 60, debrisKind: 'Mixed' }
  run(sim, s, 1.75)
  const photo = sim.forkForPhoto()
  assert.deepEqual(photo.debrisFeed, sim.debrisFeed)
  const position = pieces(sim)[0].p.clone()
  run(photo, s, .5)
  assert.deepEqual(pieces(photo).map(b => b.debris), ['Crates', 'Logs'])
  assert.equal(sim.debrisFeed.sequence, 1)
  assert.deepEqual(pieces(sim)[0].p, position)
  run(sim, s, .5)
  assert.deepEqual(photo.debrisFeed, sim.debrisFeed)
  assert.deepEqual(pieces(photo), pieces(sim))
  sim.clear()
  assert.deepEqual(sim.debrisFeed, { fraction: 0, sequence: 0 })
  assert.equal(pieces(photo).length, 2)
})

test('the six materials share a bounded pool separate from hand throws and spray', () => {
  const sim = new m.Simulation(), s = { ...pool, debrisKind: 'Mixed' }
  sim.float(new Vector3(0, 2, 0), { ...s, ball: 'Crate' }, new Vector3())
  const manual = sim.bodies[0]
  for (let i = 0; i < 48; ++i) assert.ok(sim.dropDebris(s))
  assert.equal(sim.dropDebris(s), false)
  assert.deepEqual(pieces(sim).slice(0, 6).map(b => b.debris), m.debrisForms)
  for (const b of pieces(sim)) assert.equal(m.halfHeight(b, s), m.debrisMaterials[b.debris].depth * b.radius)
  sim.clearDebris()
  assert.deepEqual(sim.bodies, [manual])
  assert.equal(manual.kind, 'Crate')
})

test('density, lift, drag and rebound change the solid response without affecting ordinary bodies', () => {
  const sample = patch => {
    const sim = new m.Simulation(), s = { ...pool, debrisKind: 'Logs', ...patch }
    sim.dropDebris(s)
    const piece = pieces(sim)[0]
    piece.p.y = -.1
    piece.v.set(3, 0, 0)
    sim.tick(s)
    return piece.v
  }
  assert.ok(sample({}).y > sample({ debrisDensity: 2 }).y)
  assert.ok(sample({ debrisLift: 0 }).y < 0)
  assert.ok(sample({ debrisDrag: 3 }).x < sample({ debrisDrag: 0 }).x)
  const sim = new m.Simulation()
  sim.dropDebris(pool)
  sim.dropDebris(pool)
  const [a, b] = sim.bodies
  a.p.set(-.04, 0, 0)
  b.p.set(.04, 0, 0)
  a.v.set(2, 0, 0)
  b.v.set(-2, 0, 0)
  m.collide(sim.bodies, 1, 0, { ...pool, debrisBounce: 0 })
  assert.equal(a.v.x, 0)
  assert.equal(b.v.x, 0)
  assert.ok(a.p.distanceTo(b.p) >= a.radius + b.radius - 1e-8)
})

test('bank contact slows debris heading into a rock and lets it drift away when the flow reverses', () => {
  const speed = (retention, direction) => {
    const sim = new m.Simulation(), s = { ...pool, debrisCatch: retention, debrisSize: .2, debrisAX: -.12 }
    sim.terrain = { at: x => x >= 0 ? .75 : -2, normal: () => new Vector3(-1, 0, 0) }
    sim.dropDebris(s)
    const piece = sim.bodies[0]
    piece.p.y = -.08
    piece.v.set(direction, 0, 0)
    sim.tick(s)
    return piece.v.x
  }
  assert.ok(speed(100, 1) < .5 * speed(0, 1))
  assert.equal(speed(100, -1), speed(0, -1))
})

test('older steady feeds keep the next boundary, and a new scene leaves its saved remainder alone', () => {
  const camera = new m.CameraRig(), sim = new m.Simulation(), s = { ...pool, debrisRate: 30 }
  sim.time = 5.5
  const data = JSON.parse(m.sceneJSON(s, camera, sim, 0))
  const next = new m.Simulation()
  m.restoreScene(JSON.stringify(data), camera, next)
  assert.deepEqual(next.debrisFeed, { fraction: 0, sequence: 0 })
  delete data.physics.debrisFeed
  m.restoreScene(JSON.stringify(data), camera, next)
  assert.deepEqual(next.debrisFeed, { fraction: .75, sequence: 2 })
  run(next, s, .5)
  assert.equal(pieces(next).length, 1)
  assert.equal(pieces(next)[0].p.x, s.debrisAX)
})

test('storm and seasonal presets follow simulation time without changing the camera or the outlets', () => {
  const looks = m.debrisPresets.map(({ patch }) => m.validateSettings({ ...pool, ...patch }))
  assert.ok(m.releaseRate(looks[0], 0) > m.releaseRate(looks[0], 10) * 10)
  const spring = looks[1]
  assert.ok(m.releaseRate(spring, spring.seasonLength / 4) > m.releaseRate(spring, 0))
  assert.equal(m.nextPiece(spring, spring.seasonLength * .75, 2).form, 'Leaves')
  for (const look of looks) {
    assert.equal(look.debrisOutlet, pool.debrisOutlet)
    assert.equal(look.path, pool.path)
    assert.equal(look.weather, pool.weather)
  }
})

test('files and links preserve released bodies and the next release, rejecting malformed debris', async () => {
  const camera = new m.CameraRig(), sim = new m.Simulation()
  const s = { ...pool, debrisKind: 'Mixed', debrisLife: 120, debrisRate: 60, routes: { debrisAX: 1 } }
  const macroMap = m.macroKeys.map(label => ({ label, targets: [] }))
  macroMap[0].targets.push(m.makeTarget(s, 'macro1', 'debrisSize'))
  s.macroMap = macroMap
  for (const key of Object.keys(m.debrisDials.controls)) assert.ok(m.assignable(key), key)
  run(sim, s, 1.25)
  pieces(sim)[0].age = 58
  const json = m.sceneJSON(s, camera, sim, 0)
  const url = await m.shareURL(json, m.playSite)
  for (const file of [json, await m.readShare(new URL(url).hash)]) {
    const next = new m.Simulation()
    const { settings } = m.restoreScene(file, new m.CameraRig(), next)
    assert.deepEqual(next.debrisFeed, sim.debrisFeed)
    assert.deepEqual(pieces(next), pieces(sim))
    assert.equal(settings.routes.debrisAX, 1)
    assert.equal(settings.macroMap[0].targets[0].key, 'debrisSize')
    assert.equal(settings.debrisKind, 'Mixed')
    run(next, settings, .75)
    assert.equal(pieces(next)[1].debris, 'Logs')
  }
  for (const patch of [{ debris: 'Straw' }, { kind: 'drop' }, { age: 301 }]) {
    const data = JSON.parse(json)
    Object.assign(data.physics.bodies.find(b => b.debris), patch)
    assert.throws(() => m.restoreScene(JSON.stringify(data), camera, sim))
  }
  const data = JSON.parse(json)
  data.physics.debrisFeed.fraction = 1
  assert.throws(() => m.restoreScene(JSON.stringify(data), camera, sim))
  assert.equal(m.sceneJSON(s, camera, sim, 0), json)
})

test('a full basin fits in a share link without publishing manually thrown crates or accepting a 49th piece', async () => {
  const sim = new m.Simulation(), s = { ...pool, debrisKind: 'Mixed', debrisSpread: 75 }
  sim.float(new Vector3(0, 2, 0), { ...s, ball: 'Crate' })
  for (let i = 0; i < 48; i++) assert.ok(sim.dropDebris(s))
  run(sim, s, .5)
  assert.equal(pieces(sim).length, 48)
  const camera = new m.CameraRig(), next = new m.Simulation()
  const file = m.sceneJSON(s, camera, sim, 0)
  const link = await m.shareURL(file, m.playSite)
  m.restoreScene(await m.readShare(new URL(link).hash), camera, next)
  assert.deepEqual(next.bodies, pieces(sim))
  const data = JSON.parse(file)
  data.physics.bodies.push(data.physics.bodies.find(b => b.debris))
  assert.throws(() => m.restoreScene(JSON.stringify(data), camera, next), /Invalid debris/)
})

const still = { ...pool, flow: 0, current: 0, debrisOutlet: 'A', debrisKind: 'Logs', debrisAX: 0, debrisAZ: 3.1 }

test('the outlet readout predicts raised launches and ignores terrain in wrapped spaces', () => {
  const terrain = m.prepare(m.defaults).terrain
  const sample = (x, z, space = still.space) => {
    const sim = new m.Simulation()
    sim.terrain = terrain
    const s = { ...still, debrisAX: x, debrisAZ: z, space }
    const lift = m.outletLift(s, terrain, x, z, 0)
    sim.dropDebris(s)
    assert.equal(sim.bodies[0].p.y, .38 + lift)
    for (let i = 0; i < 120 && !sim.rings[3]; ++i) sim.tick(s)
    return { lift, time: sim.rings[2], size: sim.rings[3] }
  }
  const a = sample(-1.8, -.75), b = sample(1.8, -.75)
  assert.equal(a.lift, 0)
  assert.ok(a.size > 0 && b.lift > 1 && b.size > a.size && b.time > a.time)
  assert.deepEqual(sample(1.8, 0), a)
  for (const space of ['Klein bottle', 'Möbius strip']) assert.deepEqual(sample(1.8, -.75, space), a)
  assert.equal(m.outletLift(still, terrain, 1.8, -.75, 1.5), 0)
})

test('a floating piece settles after entry and can still splash again from height', () => {
  for (const debrisKind of m.debrisForms) {
    const sim = new m.Simulation(), s = { ...still, ripple: 82, debrisKind, debrisSize: .12 }
    sim.dropDebris(s)
    run(sim, s, 2)
    assert.ok(sim.rings[3] > 0, debrisKind)
    const first = sim.wakeSnapshot()
    run(sim, s, 8)
    assert.deepEqual(sim.wakeSnapshot(), first, debrisKind)
    sim.bodies[0].p.y = 1
    run(sim, s, 1)
    assert.notDeepEqual(sim.wakeSnapshot(), first, debrisKind)
  }
})

test('stacked logs rest on their drafts and a fast vertical throw cannot tunnel', () => {
  const sim = new m.Simulation()
  sim.dropDebris(still)
  run(sim, still, 2)
  sim.dropDebris(still)
  run(sim, still, 6)
  const [a, b] = sim.bodies
  const height = m.halfHeight(a, still) + m.halfHeight(b, still)
  assert.ok(Math.abs(b.p.y - a.p.y - height) < .005)
  a.p.set(0, 0, 0)
  b.p.set(0, -1, 0)
  a.v.set(0, 0, 0)
  b.v.set(0, -2 / m.STEP, 0)
  m.collide([a, b], 1, m.STEP, still)
  assert.ok(b.p.y - a.p.y >= height && b.v.y > a.v.y)
})

test('paused bursts spread without losing or teleporting pieces', () => {
  for (const debrisKind of [...m.debrisForms, 'Mixed']) {
    const sim = new m.Simulation(), s = { ...still, debrisKind, debrisSize: .36, debrisLife: 3 }
    sim.paused = true
    for (let i = 0; i < 48; ++i) assert.ok(sim.dropDebris(s))
    const start = sim.bodies.map(b => b.p.clone())
    sim.paused = false
    sim.tick(s)
    assert.ok(sim.bodies.every((b, i) => start[i].distanceTo(b.p) < .15), debrisKind)
    run(sim, s, 2.9)
    assert.equal(pieces(sim).length, 48, debrisKind)
    run(sim, s, .2)
    assert.equal(pieces(sim).length, 0, debrisKind)
  }
})

test('bank retention releases a log travelling away from either river edge', () => {
  for (const side of [-1, 1]) {
    const speed = (debrisCatch, direction) => {
      const sim = new m.Simulation()
      const s = { ...still, riverEnabled: true, riverWidth: 1, riverLinked: false, riverVelocity: 0,
        debrisOutlet: 'Automatic', debrisSize: .15, debrisCatch }
      sim.dropDebris(s)
      const [log] = sim.bodies
      log.p.copy(m.riverPoint(s, 4, side * .49))
      log.v.set(side * direction, 0, 0)
      sim.tick(s)
      return side * log.v.x
    }
    assert.equal(speed(0, -1), speed(100, -1))
    assert.ok(speed(100, 1) < speed(0, 1))
  }
})

test('a saturated rain or hail frame still has room for a log impact', () => {
  for (const weather of ['Rain', 'Hail']) {
    const sim = new m.Simulation(), s = { ...still, weather, rain: 100, fallSpeed: 3 }
    sim.dropDebris(s)
    run(sim, s, 24 * m.STEP)
    assert.equal(sim.impacts.length, m.MAX_IMPACTS)
    assert.ok(sim.impacts.some(hit => !hit.weather && hit.x === 0 && hit.z === 3.1), weather)
  }
})

test('a debris link without a checker resumes the same wakes and trajectory', async () => {
  const sim = new m.Simulation(), s = { ...still, ripple: 100, debrisKind: 'Mixed' }
  for (let i = 0; i < 6; ++i) sim.dropDebris(s)
  run(sim, s, .4)
  assert.ok(sim.wakeSnapshot())
  const camera = new m.CameraRig(), next = new m.Simulation()
  const url = await m.shareURL(m.sceneJSON(s, camera, sim, 0), m.playSite)
  const { settings } = m.restoreScene(await m.readShare(new URL(url).hash), camera, next)
  assert.deepEqual(next.wakeSnapshot(), sim.wakeSnapshot())
  run(sim, s, 1)
  run(next, settings, 1)
  assert.deepEqual(next.bodies, sim.bodies)
})

test('paused links keep the checker in collision order between the released pieces', async () => {
  const s = { ...still, ripple: 100, debrisKind: 'Mixed', checkerBall: .75, checkerX: 0, checkerZ: 3.1 }
  for (const before of [0, 3, 6]) {
    const sim = new m.Simulation(), camera = new m.CameraRig()
    sim.paused = true
    for (let i = 0; i < before; ++i) assert.ok(sim.dropDebris(s))
    sim.syncChecker(s)
    for (let i = before; i < 6; ++i) assert.ok(sim.dropDebris(s))
    const file = m.sceneJSON(s, camera, sim, 0)
    const link = await m.shareURL(file, m.playSite)
    const next = new m.Simulation()
    const { settings } = m.restoreScene(await m.readShare(new URL(link).hash), camera, next)
    assert.equal(next.paused, true)
    assert.equal(next.bodies.findIndex(b => b.kind === 'Checkerball'), before)
    next.paused = sim.paused = false
    for (const seconds of [m.STEP, 1]) {
      run(sim, s, seconds)
      run(next, settings, seconds)
      assert.deepEqual(next.bodies, sim.bodies)
      assert.deepEqual(next.wakeSnapshot(), sim.wakeSnapshot())
    }
  }
})

test('checker positions count only retained debris and older links put the checker first', async () => {
  const s = { ...still, checkerBall: .75 }
  const sim = new m.Simulation()
  sim.float(new Vector3(2, 1, 0), { ...s, ball: 'Crate' })
  assert.ok(sim.dropDebris(s))
  sim.syncChecker(s)
  const url = await m.shareURL(m.sceneJSON(s, new m.CameraRig(), sim, 0), m.playSite)
  const data = JSON.parse(inflateSync(Buffer.from(url.split('=1.')[1], 'base64url')))
  const read = () => m.readShare('#scene=1.' + deflateSync(JSON.stringify(data)).toString('base64url'))
  const order = async () => JSON.parse(await read()).physics.bodies.map(b => b.kind)
  assert.deepEqual(await order(), ['Crate', 'Checkerball'])
  const feed = data[21]
  delete feed.checkerIndex
  assert.deepEqual(await order(), ['Checkerball', 'Crate'])
  for (const index of [-1, .5, 2, '1', null]) {
    feed.checkerIndex = index
    await assert.rejects(read(), /Invalid shared scene/)
  }
  feed.checkerIndex = 1
  data[11] = null
  await assert.rejects(read(), /Invalid shared scene/)
})

test('a low gravity crown is still drawn after one second and retires at its shader lifetime', () => {
  const { s, sim, rig, renderer, maps, output, device } = setup({ gravity: .5, crown: 1 })
  try {
    sim.rings.set([0, 3, 0, 1])
    for (const time of [1.5, 2.2]) {
      sim.time = time
      device.log.draws.length = 0
      renderer.render(output, rig, sim, s, 0)
      assert.equal(device.log.draws.some(([name]) => name === 'crownVS'), time < 2)
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('every debris form, hand drop and skipping profile travels over the brink into the pool', () => {
  const s = { ...m.defaults, wind: 0, checkerBall: 0, riverEnabled: true, riverLinked: true,
    debrisRate: 0, debrisSpread: 0, debrisOutlet: 'Automatic' }
  const { terrain } = m.prepare(s)
  const launch = (name, release) => {
    const sim = new m.Simulation()
    sim.terrain = terrain
    release(sim, m.riverPoint(s, 4))
    const body = name === 'Stick' ? sim.hearth.wood : sim.bodies[0]
    let crossed = false
    for (let i = 0; i < 6 / m.STEP && !sim.rings[3]; i++) {
      sim.tick(s)
      if (body.overBrink) crossed = true
    }
    assert.ok(crossed && sim.rings[3] > 0, name)
    assert.ok(Number.isFinite(body.p.length() + body.v.length()), name)
  }
  for (const debrisKind of m.debrisForms)
    launch(debrisKind, sim => sim.dropDebris({ ...s, debrisKind }))
  for (const ball of m.dropObjects)
    launch(ball, (sim, p) => ball === 'Stick' ? sim.hearth.release(s, p) : sim.float(p, { ...s, ball }))
  for (const skipShape of m.stoneShapes)
    launch(skipShape, (sim, p) => sim.skip(p, new Vector3(.12, 0, 1), { ...s, skipShape }))
})

test('bounded debris meshes coexist with ducks, normal solids and spray at every live budget', () => {
  const sim = new m.Simulation()
  for (let i = 0; i < 6; i++) sim.dropDebris({ ...pool, debrisKind: 'Mixed' })
  const solid = { ...sim.bodies[0], debris: undefined }
  const bodies = [{ ...solid, kind: 'Steel' }, ...sim.bodies, { ...solid, kind: 'drop' }, { ...solid, kind: 'Rubber duck' }]
  for (const detail of [0, 1, 2]) {
    const data = new Float32Array(bodies.length * 12)
    const batch = m.packBodies(data, bodies, pool, 0, false, 0, 2, detail)
    assert.equal(batch.debris, 5)
    assert.equal(batch.sides, [6, 8, 12][detail])
    const order = bodies.map((_, i) => data[i * 12 + 8])
    assert.equal(order[0], 13)
    assert.deepEqual(order.slice(1, 6).sort(), [14, 15, 16, 17, 18])
    assert.deepEqual(order.slice(6, 8).sort(), [4, 8])
    assert.equal(order[8], 0)
    const calls = []
    m.drawSolids({ draw: (...args) => calls.push(args) }, batch)
    assert.deepEqual(calls, [[3456 * 9, 1], [6 * 12 * batch.sides, 5, 0, 1], [3456, 2, 0, 6]])
  }
})

test('automatic releases follow the lower Multnomah landing and respect a manual outlet', () => {
  const s = m.preset(m.sceneIndex('Multnomah Falls'))
  const sim = new m.Simulation()
  assert.equal(s.debrisOutlet, 'Automatic')
  assert.ok(sim.dropDebris(s))
  assert.ok(Math.abs(sim.bodies[0].p.z - 2.65) < .01, 'crate reaches the lower pool')
  assert.ok(sim.dropDebris({ ...s, debrisOutlet: 'A' }))
  assert.equal(sim.bodies[1].p.z, s.debrisAZ)
})
