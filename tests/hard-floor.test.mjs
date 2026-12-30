import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Ray, Vector3 } from 'three'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const still = {
  ...m.defaults,
  hardFloor: true,
  floorRelief: 0,
  floorDrain: 0,
  wind: 0,
  current: 0,
  flow: 0,
  fallDelay: 0,
  pulse: 0,
  spray: 0,
}
const tick = (sim, settings, n) => {
  for (let i = 0; i < n; i++) sim.tick(settings)
}
function sheet(depth) {
  const sim = new m.Simulation()
  const floor = sim.syncFloor(still)
  for (let i = 1; i < floor.cells.length; i += 4) floor.cells[i] = depth
  return sim
}

test('hard floors are opt-in and distinct from a checker pattern on water', () => {
  const legacy = { ...m.defaults, checkerFloor: 1 }
  for (const key of ['hardFloor', 'floorDrain', 'floorRelief']) delete legacy[key]
  const old = m.validateSettings(legacy)
  assert.equal(old.hardFloor, false)
  const sim = new m.Simulation()
  sim.tick(old)
  assert.equal(sim.floor, undefined)
  for (const title of ['Annex D', 'Towers on 28.8']) assert.equal(m.preset(m.sceneIndex(title)).hardFloor, false)
  const index = m.sceneIndex('After the Test Card')
  const amiga = m.preset(index)
  assert.ok(amiga.hardFloor && amiga.checkerFloor && amiga.checkerBall)
  assert.equal(m.restorePatch(index, {}, assert.fail).hardFloor, false)
  assert.ok(m.restorePatch(index, m.presetPatch(index, amiga), assert.fail).hardFloor)
  sim.tick(amiga)
  assert.ok(sim.floor.volume > 0)
  sim.tick(old)
  assert.equal(sim.floor, undefined)
})

test('reversed flow cannot withdraw from a dry cell, including the first unswept half-step', () => {
  const settings = { ...still, flow: 10.5, fallDirection: -1 }
  const sim = new m.Simulation()
  for (let tick = 0; tick < 5; tick++) {
    sim.tick(settings)
    assert.equal(sim.floor.volume, 0)
    const saved = m.sceneJSON(settings, new m.CameraRig(), sim, 0)
    const restored = new m.Simulation()
    m.restoreScene(saved, new m.CameraRig(), restored)
    assert.deepEqual(restored.floorSnapshot(), sim.floorSnapshot())
  }
})

test('a withdrawal removes available mass and the same fraction of momentum', () => {
  const sim = new m.Simulation()
  const floor = sim.syncFloor(still)
  floor.land(0, 3, 0.06, 1.5, -3, 0)
  const original = floor.cells.slice()
  floor.land(0, 3, -0.03, -4, 5, 2)
  assert.ok(Math.abs(floor.volume - 0.03) < 1e-7)
  floor.cells.forEach((value, i) => {
    if (i % 4) assert.ok(Math.abs(value - original[i] / 2) < 1e-6, i)
  })
  m.HardFloor.read(floor.snapshot())
  floor.land(0, 3, -1, -4, 5, 2)
  assert.equal(floor.volume, 0)
  assert.ok(floor.cells.every((v, i) => i % 4 === 0 || v === 0))
  m.HardFloor.read(floor.snapshot())
})

test('curtain volume travels outward, gathers in hollows and leaves through the floor drains', () => {
  const sim = new m.Simulation()
  const s = { ...still, floorRelief: 22, flow: 1.25 }
  const floor = sim.syncFloor(s)
  tick(sim, s, 360)
  assert.ok(Math.abs(floor.volume - 3 * s.flow) < 0.001)
  assert.ok(floor.sample(0, 1, 1) > 0)
  s.flow = 0
  tick(sim, s, 1200)
  let low = 0
  for (let i = 0; i < floor.cells.length; i += 4)
    if (floor.cells[i] < -0.132) low += floor.cells[i + 1] * floor.spacing ** 2
  assert.ok(low > 0.7 * floor.volume)
  assert.ok(Math.abs(floor.volume - 3.75) < 0.002)
  s.floorDrain = 100
  tick(sim, s, 12)
  assert.ok(floor.volume > 0 && floor.volume < 3.75)
  tick(sim, s, 1200)
  assert.equal(floor.volume, 0)
})

test('the shallow solver balances still water, blocks rock walls and bounds extreme feeds', () => {
  const sim = new m.Simulation()
  const rough = { ...still, floorRelief: 22 }
  const floor = sim.syncFloor(rough)
  const c = floor.cells
  for (let i = 0; i < c.length; i += 4) c[i + 1] = 0.1 - c[i]
  tick(sim, rough, 120)
  for (let i = 0; i < c.length; i += 4) {
    assert.ok(Math.abs(c[i] + c[i + 1] - 0.1) < 1e-6)
    assert.ok(Math.abs(c[i + 2]) + Math.abs(c[i + 3]) < 1e-6)
  }
  sim.clear()
  sim.terrain = { at: (x) => Math.abs(x) < 0.5 ? 1 : -1 }
  const blocked = sim.syncFloor(still)
  blocked.land(-1, 4, 0.18, 3, 0, 2)
  tick(sim, still, 120)
  assert.ok(Math.abs(blocked.volume - 0.18) < 0.0001)
  const before = blocked.cells.slice()
  blocked.displayField()
  assert.deepEqual(blocked.cells, before, 'rendering must never add water to a wall')
  for (let x = 0; x < 8; x += 0.1) assert.equal(blocked.sample(x, 4, 1), 0)
  const extreme = { ...still, gravity: 25, basin: 24, flow: 24, fallDirection: 2, lip: 0.25 }
  tick(sim, extreme, 600)
  assert.ok(blocked.cells.every(Number.isFinite))
  for (let i = 1; i < blocked.cells.length; i += 4) {
    const depth = blocked.cells[i]
    assert.ok(depth >= 0 && depth <= 1.5)
    assert.ok(Math.max(Math.abs(blocked.cells[i + 1]), Math.abs(blocked.cells[i + 2])) < depth * 6 + 0.00001)
  }
})

test('changing the basin span keeps the volume over the same ground', () => {
  const sim = new m.Simulation()
  const floor = sim.syncFloor(still)
  floor.land(-3, 3, 0.12, 1, 0, 2)
  for (const basin of [50, 24, 60, 30]) {
    sim.syncFloor({ ...still, basin })
    assert.ok(Math.abs(floor.volume - 0.12) < 1e-6)
    assert.ok(floor.sample(-3, 3, 1) > 0)
  }
})

test('a splash bead accounts for its own volume, and a continuous pour feeds a visible draining film', () => {
  const s = { ...still, spray: 200 }
  const sim = new m.Simulation()
  const drop = {
    kind: 'drop', radius: 0.07, age: 0, angle: 0, skips: 0,
    p: new Vector3(0, 0.012, 4), v: new Vector3(0, -6, 0),
  }
  const volume = () => 4 / 3 * Math.PI * drop.radius ** 3
  const started = volume()
  sim.bodies.push(drop)
  sim.tick(s)
  assert.ok(drop.v.y > 0 && Math.hypot(drop.v.x, drop.v.z) > 0 && drop.radius < 0.07)
  assert.ok(Math.abs(sim.floor.volume + volume() - started) < 1e-8)
  tick(sim, s, 72)
  assert.equal(sim.bodies.length, 0)
  assert.ok(Math.abs(sim.floor.volume - started) < 0.000002)
  const pour = { ...s, pourLocked: true, floorDrain: 100 }
  sim.clear()
  tick(sim, pour, 480)
  const floor = sim.floor
  assert.ok(floor.sample(pour.pourX, pour.pourZ, 1) > 0.01)
  const open = floor.volume
  tick(sim, { ...pour, floorDrain: 0 }, 480)
  assert.ok(floor.volume > 3 * open)
  tick(sim, { ...pour, pourLocked: false }, 84)
  assert.ok(floor.volume > 0)
  tick(sim, { ...pour, pourLocked: false }, 1200)
  assert.equal(floor.volume, 0)
})

const airborneVolume = sim =>
  sim.bodies.reduce((total,b)=>total+(b.kind==='drop'?(4*Math.PI/3)*b.radius**3:0),0)

test('skip spray is borrowed from the film and returns at the next contact instead of filling the basin', () => {
  const s = { ...still, basin:33, spray:100 }
  const sim = new m.Simulation()
  const floor = sim.syncFloor(s)
  for(let i=1;i<floor.cells.length;i+=4)floor.cells[i]=.45
  const initial = floor.volume
  sim.skip(new Vector3(-4,.45,4),new Vector3(1,0,0),s,10)
  let peak=0, maxError=0
  for(let i=0;i<600;++i) {
    sim.tick(s)
    const flight=airborneVolume(sim)
    peak=Math.max(peak,flight)
    maxError=Math.max(maxError,Math.abs(floor.volume+flight-initial))
  }
  assert.ok(sim.skips>=8)
  assert.ok(peak>20e-6, 'the test must loft at least 20 mL')
  assert.equal(airborneVolume(sim),0)
  assert.ok(maxError<1e-6, 'worst error should be under 1 mL, got '+maxError*1e6+' mL')
})

test('boiling ejects beads at the current waterline and cannot supply a dry floor',()=>{
  for(const depth of [0,.30]) {
    const s = { ...still, basin:33, spray:100, bubble:.08, ventSpread:.5, boilKick:1, temperature:130, ventCount:4, boilRate:2 }
    const sim=new m.Simulation()
    const floor=sim.syncFloor(s)
    for(let i=1;i<floor.cells.length;i+=4)floor.cells[i]=depth
    const initial=floor.volume
    let peak=0
    for(let i=0;i<360;++i) {
      if(i===180)s.temperature=20
      sim.tick(s)
      const flight=airborneVolume(sim)
      peak=Math.max(peak,flight)
      assert.ok(Math.abs(flight+floor.volume-initial)<1e-6)
    }
    if(depth)assert.ok(peak>2e-6)
    else assert.equal(peak+floor.volume,0)
    assert.equal(airborneVolume(sim),0)
  }
})

test('thin water transmits hard contact while deeper water supports floating and stone skips', () => {
  const s = { ...still, radius: 0.1, ball: 'Cork', dropHeight: 0.55, force: 8, skipShape: 'Disc' }
  for (const depth of [0, 0.006, 0.48]) {
    const sim = sheet(depth)
    sim.float(new Vector3(0, depth, 4), s)
    const ball = sim.bodies[0]
    let minimum = Infinity
    for (let i = 0; i < 480; i++) {
      sim.tick(s)
      minimum = Math.min(minimum, ball.p.y - s.radius)
    }
    if (depth < 0.01) {
      assert.ok(minimum >= 0)
      assert.equal(ball.p.y, s.radius)
      assert.equal(ball.v.y, 0)
    } else {
      assert.ok(minimum > 0.04)
      assert.ok(Math.abs(ball.p.y - depth) < 0.05)
    }
    sim.skip(new Vector3(-4, depth, 4), new Vector3(1, 0, 0), s)
    const stone = sim.bodies[1]
    tick(sim, s, 44)
    assert.equal(stone.skips, depth > 0.01 ? 1 : 0)
    assert.ok(stone.p.y >= m.halfHeight(stone, s))
  }
})

test('floor picks, material restitution and displaced water share the same contacts', () => {
  const bounces = []
  for (const bed of ['Sand', 'Glazed tile']) {
    const sim = new m.Simulation()
    const s = { ...still, bed, floorRelief: 10, radius: 0.1, ball: 'Rubber' }
    const ray = new Ray(new Vector3(0, 4, 3), new Vector3(0, -1, 0))
    const point = sim.pickPool(ray, s)
    assert.ok(point.y < 0 && Math.abs(point.y - sim.floor.level(0, 3)) < 0.0001)
    sim.float(point, s)
    const b = sim.bodies[0]
    for (let i = 0; i < 100 && b.v.y <= 0; i++) sim.tick(s)
    assert.ok(b.p.y >= sim.floor.sample(b.p.x, b.p.z, 0) + s.radius - 1e-6)
    bounces.push(b.v.y)
  }
  assert.ok(bounces[1] > 3 * bounces[0])
  const sim = sheet(0.32)
  const volume = sim.floor.volume
  sim.float(new Vector3(0, 0.32, 4), { ...still, dropHeight: 0.8, ball: 'Steel', radius: 0.17 })
  tick(sim, still, 64)
  assert.ok(sim.floor.cells.some((v, i) => i % 4 === 2 && Math.abs(v) > 0.001))
  assert.ok(Math.abs(sim.floor.volume - volume) < 0.001)
})

test('pause, exposure, files and links preserve the floor state and reject malformed data atomically', async () => {
  const sim = new m.Simulation()
  const camera = new m.CameraRig()
  const s = { ...still, spray: 78, pourLocked: true, floorRelief: 4 }
  tick(sim, s, 147)
  const photo = sim.forkForPhoto()
  const saved = sim.floorSnapshot()
  tick(photo, s, 30)
  assert.deepEqual(sim.floorSnapshot(), saved)
  assert.notDeepEqual(photo.floorSnapshot(), saved)
  sim.paused = true
  assert.equal(sim.advance(0.1, s), 0)
  const json = m.sceneJSON(s, camera, sim, 0)
  const url = await m.shareURL(json, m.playSite)
  const next = new m.Simulation()
  for (const file of [await m.readShare(new URL(url).hash), json]) {
    const restored = m.restoreScene(file, new m.CameraRig(), next)
    assert.ok(restored.settings.hardFloor)
    assert.deepEqual(next.floorSnapshot(), saved)
    assert.deepEqual(next.floor.cells, sim.floor.cells)
  }
  for (const invalid of [{ field: 'AAE=' }, { field: '//8=' }, { rain: -2 }, { rain: 1 }, { seed: 0.4 }]) {
    const parsed = JSON.parse(json)
    Object.assign(parsed.physics.floor, invalid)
    assert.throws(() => m.restoreScene(JSON.stringify(parsed), camera, sim))
    assert.equal(m.sceneJSON(s, camera, sim, 0), json)
  }
  tick(sim, s, 120)
  tick(next, s, 120)
  assert.deepEqual(next.floor.cells, sim.floor.cells)
  assert.deepEqual(next.bodies, sim.bodies)
  sim.clear()
  assert.equal(sim.floor, undefined)
})

test('the optional opaque floor precedes refraction on paused edits and releases its buffer on bypass', () => {
  const { renderer, device, rig, maps, output, sim, s } = setup({ ...still, quality: 'Low' })
  const write = device.queue.writeBuffer
  let upload
  device.queue.writeBuffer = (buffer, ...args) => {
    if (buffer.label?.startsWith('Floor elevation')) upload = buffer
    write(buffer, ...args)
  }
  try {
    sim.paused = true
    for (const enabled of [false, true, false, true]) {
      device.log.draws.length = device.log.uniforms.length = 0
      renderer.render(output, rig, sim, { ...s, hardFloor: enabled }, 0)
      const entries = device.log.draws.map(([vertex]) => vertex)
      const uniform = device.log.uniforms.find((values) => values.length === globalsLength)
      assert.equal(readGlobal(uniform, 'checkTone')[1] > 0, enabled)
      assert.equal(entries.filter((v) => v === 'floorVS').length, enabled ? 1 : 0)
      if (enabled) {
        assert.ok(entries.indexOf('floorVS') < entries.indexOf('poolVS'))
        assert.equal(upload.size, sim.floor.cells.byteLength)
      } else if (upload) assert.ok(upload.disposed)
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('scour, transport and deposition conserve solid volume across a saved floor', () => {
  const sim = sheet(.18)
  const s = { ...still, floorErosion: 100 }
  const floor = sim.floor
  const c = floor.cells
  const centre = 40 * m.FLOOR_SIDE + 40
  for (let j = -4; j <= 4; j++)
    for (let i = -4; i <= 0; i++) c[4 * (centre + j * m.FLOOR_SIDE + i) + 2] = .6
  const balance = (bed) => {
    let height = 0
    for (let k = 0; k < bed.cells.length; k += 4) height += bed.cells[k]
    assert.ok(Math.abs(height * bed.spacing ** 2 + bed.sediment) < 1e-6)
  }
  tick(sim, s, 30)
  assert.ok(floor.sediment > 0 && c[4 * centre] < 0)
  balance(floor)
  assert.ok(floor.clarity(2) < 2)
  const mass = floor.sediment
  assert.equal(floor.clarity(2, 0), 2)
  assert.ok(floor.clarity(2, 4) < floor.clarity(2, 1))
  assert.equal(floor.sediment, mass)
  const before = floor.snapshot()
  for (const [offset, value] of [[14, .5], [18, -1], [18, NaN]]) {
    const bytes = Buffer.from(before, 'base64')
    bytes.writeFloatBE(value, 1 + offset)
    assert.throws(() => m.HardFloor.read(bytes.toString('base64')), /Invalid hard floor/)
  }
  const resized = floor.fork()
  resized.configure({ ...s, basin: s.basin * 1.1 })
  balance(resized)
  assert.ok(Math.abs(floor.sediment - resized.sediment) < 1e-6)
  const copy = sim.forkForPhoto()
  tick(copy, s, 2)
  assert.equal(floor.snapshot(), before)
  assert.notEqual(copy.floor.snapshot(), before)
  const next = new m.Simulation()
  const camera = new m.CameraRig()
  m.restoreScene(m.sceneJSON(s, camera, sim, 0), camera, next)
  assert.equal(next.floor.snapshot(), before)
  tick(sim, s, 12)
  tick(next, s, 12)
  assert.deepEqual(next.floor.cells, floor.cells)
  const suspended = floor.sediment
  for (let k = 0; k < c.length; k += 4) c.fill(0, k+1, k+4)
  tick(sim, s, 120)
  assert.ok(floor.sediment < .1 * suspended)
  assert.ok(c[4 * (centre + 1)] > 0)
  balance(floor)
  m.restoreScene(m.sceneJSON(s, camera, sim, 0), camera, next)
  assert.deepEqual(next.floor.cells, floor.cells)
})

test('the snow store releases a spring pulse, refreezes and never compounds on resampling', () => {
  const s = { ...still, hardFloor: false, seasonStrength: 100, seasonLength: 60, flow: 8,
    floodEnabled: false, freeze: 0, iceGrowth: 0, iceHours: 0 }
  const winter = m.weatherFrame(s, 0)
  const spring = m.weatherFrame(winter, 15)
  const summer = m.weatherFrame(spring, 30)
  const autumn = m.weatherFrame(summer, 45)
  assert.ok(winter.freeze > 75 && !summer.freeze && winter.frost > summer.frost)
  assert.ok(spring.floodBase > summer.floodBase && summer.floodBase > autumn.floodBase)
  assert.ok(spring.flow > s.flow && Math.abs(spring.flow + autumn.flow - 2*s.flow) < 1e-8)
  assert.equal(m.weatherFrame(autumn, 60).freeze, winter.freeze)
  assert.equal(m.renderSettings(s, { time: 15, signalTime: 15 }).flow, spring.flow)
  assert.equal(s.floodEnabled, false)
  assert.equal(s.freeze, 0)
})

test('floating debris travels with the channel and stops spawning at full freeze', () => {
  const sim = new m.Simulation()
  const s = { ...still, hardFloor: false, riverEnabled: true, riverLinked: true,
    riverSpeed: 1, fallDirection: 1, flow: 8, debrisRate: 60 }
  tick(sim, s, Math.round(1.1 / m.STEP))
  const crates = () => sim.bodies.filter(b => b.kind === 'Crate')
  assert.equal(crates().length, 1)
  const crate = crates()[0]
  const z = crate.p.z
  tick(sim, s, 20)
  assert.ok(crate.p.z > z)
  tick(sim, { ...s, freeze: 100 }, Math.round(1 / m.STEP))
  assert.equal(crates().length, 1)
})

test('shallow dye follows discharge through wet cells and waits for the floor to refill', () => {
  const sim = new m.Simulation()
  const floor = sim.syncFloor({ ...still, basin: 24 })
  const marker = { x: -1, z: 1 }
  floor.moveMarker(marker, 1)
  assert.deepEqual(marker, { x: -1, z: 1 })

  const fill = depth => {
    for (let k = 0; k < floor.cells.length; k += 4) {
      floor.cells[k + 1] = depth
      floor.cells[k + 2] = 2 * depth
      floor.cells[k + 3] = -depth
    }
  }
  fill(.125)
  const field = floor.cells.slice()
  floor.moveMarker(marker, .2)
  assert.ok(Math.hypot(marker.x + .6, marker.z - .8) < 1e-6)
  assert.deepEqual(floor.cells, field, 'markers never feed momentum back into the grid')
  const stopped = { ...marker }
  fill(0)
  floor.moveMarker(marker, .2)
  assert.deepEqual(marker, stopped)
  fill(.25)
  floor.moveMarker(marker, .2)
  assert.ok(Math.hypot(marker.x + .2, marker.z - .6) < 1e-6)
})

test('shallow dye cannot cross a wall even with a long step and a wet display field', () => {
  const sim = new m.Simulation()
  sim.terrain = { at: x => Math.abs(x) < .3 ? 1 : -1 }
  const floor = sim.syncFloor({ ...still, basin: 24 })
  for (let k = 0; k < floor.cells.length; k += 4) {
    floor.cells[k + 1] = .125
    floor.cells[k + 2] = .75
  }
  floor.displayField()
  const marker = { x: -1, z: 2 }
  floor.moveMarker(marker, 1)
  assert.ok(marker.x > -1 && marker.x <= -.3)
  assert.equal(marker.z, 2)
})
