import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

const empty = () => new m.Terrain(new Float32Array(), 0, 24, 2)
const sheet = (low, high, material = 6) => {
  const point = (x, y) => [x, y, 0, 0, 0, 1, material, 1]
  const a = point(-1, low), b = point(1, low), c = point(1, high), d = point(-1, high)
  return Float32Array.of(...a, ...b, ...c, ...a, ...c, ...d)
}
const wall = (...args) => {
  const t = empty()
  m.solidCells(t, sheet(...args), 6)
  return t
}

test('a support closes a current, a raised beam leaves room, a flood clears both', () => {
  const t = wall(-1, 1), z = -t.spacing
  assert.equal(t.at(0, 0), -2, 'bed underneath stays put')
  assert.ok(t.blocked(0, 0))
  assert.equal(t.copy().blocked(0, 0), true)
  assert.deepEqual(m.steer(t, 0, z, 0, 1, 2), { vx: 1, vz: 0 })
  assert.deepEqual(m.steer(t, 0, z, 0, 1, -2), { vx: 1, vz: -2 })
  assert.deepEqual(m.steer(t, 0, z, 2, 1, 2), { vx: 1, vz: 2 })
  const deck = wall(.5, 1)
  assert.equal(deck.blocked(0, 0), false)
  assert.equal(deck.blocked(0, 0, .7), true)
  for (const material of [5.15625, 5.1875, .01, 10.4]) assert.equal(wall(-1, 1, material).spans, undefined)
})

test('flow divides around the two shoulders, without gain or a one-sided push', () => {
  const t = empty(), dx = t.spacing
  t.heights[t.cell(0, 0)] = 1
  for (const side of [-1, 1]) {
    const { vx, vz } = m.steer(t, side * dx, -dx, 0, 0, 2)
    assert.ok(side * vx > 0 && vz > 0 && Math.hypot(vx, vz) <= 2)
  }
  const s = { ...m.defaults, current: 2, flow: 0, riverEnabled: false, freeze: 0, whirlSpeed: 0 }
  const transit = m.evenTransit(s), water = m.poolFlow(s, transit, 0, t)
  assert.deepEqual(water.velocity(0, 0), { vx: 0, vz: 0 })
  assert.deepEqual(water.velocity(0, -dx), { vx: 0, vz: 0 })
  assert.deepEqual(water.velocity(3, 3), m.poolFlow(s, transit, 0).velocity(3, 3))
  for (const space of ['Möbius strip', 'Klein bottle']) {
    assert.deepEqual(m.poolFlow({ ...s, space }, transit, 0, t).velocity(0, 0), m.poolFlow(s, transit, 0).velocity(0, 0))
  }
})

test('moving bodies displace water only on their own deck and release every previous cell', () => {
  const t = empty(), a = new m.WaterBodies(), b = new m.WaterBodies()
  a.disc(t, 0, 0, 1)
  assert.equal(m.blocked(t, t.cell(0, 0), 0, a), true)
  assert.equal(m.blocked(t, t.cell(0, 0), 0, b), false)
  a.clear()
  a.disc(t, 2, 0, .3)
  assert.equal(m.blocked(t, t.cell(0, 0), 0, a), false)
  assert.equal(m.blocked(t, t.cell(2, 0), 0, a), true)
  assert.equal(t.at(2, 0), -2)
})

test('widening CLIFFZ redirects current on the wet side of the new bank in Carmine Returns', () => {
  const s = m.preset(m.presets.findIndex(p => p.name === 'Carmine Returns'))
  const wide = { ...s, rockWidth: 1.45 }, tide = m.evenTransit(s)
  const a = m.prepare(s).terrain, b = m.prepare(wide).terrain
  const before = m.poolFlow(s, tide, 0, a), after = m.poolFlow(wide, tide, 0, b)
  let changed = 0
  for (let z = -3; z < 9; z += .25) for (let x = -6; x < 6; x += .25) {
    if (a.blocked(x, z) || b.blocked(x, z)) continue
    const u = before.velocity(x, z), v = after.velocity(x, z)
    if (Math.hypot(u.vx - v.vx, u.vz - v.vz) > .0001) changed++
  }
  assert.ok(changed > 5, changed + ' changed samples in open water')
})

if (process.env.CASCADE_DAWN) test('native wave solver opens under a beam and closes over a moving or fixed solid', async () => {
  const { gpu, globals } = nativeGpu()
  const device = await (await gpu.requestAdapter()).requestDevice()
  const old = { GPUBufferUsage: globalThis.GPUBufferUsage, GPUShaderStage: globalThis.GPUShaderStage }
  const { GPUBufferUsage: B, GPUShaderStage } = globals
  Object.assign(globalThis, { GPUBufferUsage: B, GPUShaderStage })
  device.pushErrorScope('validation')
  const n = 64, sim = new m.Simulation()
  const bed = device.createBuffer({ size: m.waterBuffer(empty()).byteLength, usage: B.STORAGE | B.COPY_DST })
  const read = device.createBuffer({ size: 16, usage: B.MAP_READ | B.COPY_DST })
  const grid = new m.WaveGrid(device, n, bed)
  try {
    for (const [terrain, body, closed] of [[wall(-1, 1), false, true], [wall(.6, 1), false, false], [empty(), true, true], [empty(), false, false]]) {
      const packed = m.waterBuffer(terrain)
      if (body) new Uint8Array(packed.buffer, 12 * m.waterCells)[terrain.cell(0, 0)] = 1
      device.queue.writeBuffer(bed, 0, packed)
      const cmd = device.createCommandEncoder()
      grid.advance(cmd, sim, m.defaults, 1)
      cmd.copyBufferToBuffer(grid.current, 16 * (n * n / 2 + n / 2), read, 0, 16)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(globals.GPUMapMode.READ)
      const values = new Float32Array(read.getMappedRange().slice(0))
      read.unmap()
      assert.ok(values.every(Number.isFinite))
      assert.equal(values[2] < 0, closed)
    }
    const error = await device.popErrorScope()
    assert.equal(error, null, error?.message)
  } finally {
    bed.destroy()
    grid.destroy()
    read.destroy()
    device.destroy()
    Object.assign(globalThis, old)
  }
})

test('an outlet finds the nearest wet shoulder or dissipates on a shelf', () => {
  const land = empty(), outlet = new Float32Array(4)
  land.heights.fill(2)
  assert.equal(m.seatOutlet(land, outlet, 0, 0), false)
  land.heights[land.cell(0, -land.spacing)] = -1
  assert.equal(m.seatOutlet(land, outlet, 0, 0), false, 'no upstream jump')
  land.heights[land.cell(land.spacing, 0)] = -1
  assert.ok(m.seatOutlet(land, outlet, 0, 0))
  assert.ok(Math.abs(outlet[0] - land.spacing) < 1e-6)
  assert.equal(outlet[1], 0)
  assert.ok(m.seatOutlet(land, new Float32Array(4), 0, 3))
})

test('natural runoff reaches dye and the plunge microphone with spray off, without sharing results across decks', () => {
  const preset = m.preset(m.presets.findIndex(p => p.name === 'Carmine Returns'))
  const s = { ...preset, rockWidth: 1.45, rockSpray: 0, sideJets: 0 }
  const land = m.prepare(s).terrain, transit = m.evenTransit(s)
  const water = m.contactsFor(s, land, transit, 0)
  assert.equal(water.main.placedShare, 0)
  const hits = water.strikes.slice()
  assert.equal(hits[3], 1)
  let k = 0
  for (let i = 0; i < hits.length; i += 4) {
    assert.ok(hits[i + 2] >= 0 && hits[i + 2] <= 1)
    if (hits[i + 2]) assert.equal(land.blocked(hits[i], hits[i + 1]), false)
    if (hits[i + 2] > hits[k + 2]) k = i
  }
  assert.ok(hits[k + 2] > .2)
  const x = hits[k], z = hits[k + 1]
  const stream = m.dyeCurrent(s, transit, 0, s, land)
  const u = Math.ceil(k * 33 / 32) / 33 - .5 + .00001
  assert.deepEqual(stream.touch(u), { x, z })
  assert.deepEqual(m.contactsFor({ ...s, rockSpray: 1 }, land, transit, 0).strikes, hits)
  assert.notEqual(m.contactsFor(s, land, m.evenTransit(s), 0), water)
  assert.equal(m.contactsFor({ ...s, hardFloor: true }, land, transit, 0), undefined)
  assert.notDeepEqual(m.contactsFor(preset, m.prepare(preset).terrain, transit, 0).strikes, hits)
  assert.deepEqual(stream.touch(u), { x, z }, 'sample survives a second survey')
  const listen = terrain => {
    const sim = new m.Simulation()
    sim.terrain = terrain
    sim.transit.profile.set(transit.profile)
    const ear = new m.WaterfallPickup(sim)
    const patch = { ...s, senseX: x, senseZ: z, sensePlunge: 100, senseRadius: .1 }
    ear.sample(patch, m.areaResponse(patch), 0, 0)
    return ear.levels.sensePlunge
  }
  assert.ok(listen(land) > listen(undefined))
})

test('CLIFFZ surveys the current landscape and the real placed crowns even with spray off', () => {
  const preset = m.preset(m.presets.findIndex(p => p.name === 'Miners Falls'))
  const s = { ...preset, rockSpray: 0 }
  const t = m.prepare(s).terrain, transit = m.evenTransit(s)
  const placed = m.placeRocks(m.seatRocks(s), t).terrain
  const view = m.survey(s, placed, transit, 0)
  assert.ok(view.contact.placedShare > 0)
  assert.match(view.status, /of 33 paths hit rock/)
  const frozen = m.survey({ ...s, freeze: 100 }, placed, transit, 0)
  assert.equal(frozen.falling, false)
  assert.equal(frozen.contact, undefined)
  assert.equal(m.survey({ ...s, space: 'Möbius strip' }, t, transit, 0), undefined)
  const cove = { ...s, cliffBelly: 100 }
  const fresh = m.prepare(cove).terrain
  let changed = 0
  for (let z = -2.5; z < 1.5; z += .25) for (let x = -6.5; x < 5.5; x += .25)
    if (fresh.blocked(x, z) !== t.blocked(x, z)) changed++
  assert.ok(changed > 10)
})
