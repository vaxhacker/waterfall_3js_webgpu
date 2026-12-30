import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { m, setup, readGlobal, globalsLength } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

const high = { ...m.defaults, ...m.floodRecipes['High water'], ripple: 0, wind: 0, current: 0, whirlSpeed: 0 }
const low = { ...high, floodBase: 0 }
const close = (a, b, e = 1e-6) => assert.ok(Math.abs(a-b) <= e, a + ' vs ' + b)

test('Flood programs are reproducible, bounded and isolated from the lunar tide and other controls', () => {
  const keys = Object.keys(m.floodDefaults)
  assert.equal(keys.length, 11)
  assert.equal(Object.keys(m.floodRecipes).length, 6)
  for (const [name, recipe] of Object.entries(m.floodRecipes)) {
    assert.deepEqual(Object.keys(recipe).sort(), keys.toSorted())
    const s = m.validateSettings({ ...high, ...recipe })
    for (const [key, value] of Object.entries(recipe)) {
      assert.equal(s[key], value, name + ' ' + key)
      if (key !== 'floodEnabled') assert.ok(m.assignable(key), key)
    }
    assert.equal(m.floodLevel(s, 0), s.floodEnabled ? s.floodBase : 0)
    assert.equal(m.floodLevel({ ...s, hardFloor: true }, 12), 0)
    assert.equal(m.floodLimit({ ...s, hardFloor: true }), 0)
    assert.equal(m.floodLimit({ ...s, floodEnabled: false }), 0)
  }
  const legacy = { ...high }
  for (const key of keys) delete legacy[key]
  for (const [key, value] of Object.entries(m.floodDefaults)) assert.equal(m.validateSettings(legacy)[key], value)
})

test('Crest and trough have continuous speed for all hold times and remain stable across wraps', () => {
  for (const period of [4, 48, 300]) for (const hold of [0, 5, 35, 70]) {
    const s = { ...high, floodPeriod: period, floodHold: hold, floodBase: .75, floodPulse: 100 }
    const rise = period * .32 * (1 - hold / 100)
    const holdEnd = rise + period * hold / 100
    const end = period * (.8 + .002 * hold)
    for (const [t, y] of [[0, .75], [rise, 1.4], [holdEnd, 1.4], [end, .75], [period, .75]]) {
      close(m.floodLevel(s, t), y)
      for (const delta of [-1e-6, 1e-6]) close(m.floodLevel(s,t+delta), y, 1e-10)
    }
    for (let i = -200; i < 1000; i++) {
      const t = i * period / 637
      const y = m.floodLevel(s, t)
      assert.ok(y >= .75 && y <= m.floodLimit(s))
      close(m.floodLevel(s,t+period),y)
    }
  }
})

test('Soak and drying half-lives apply per height, pocket retention reaches 9× and partial bands are exact', () => {
  const s = { ...high, floodSoak: 1, floodDry: 2, floodPocket: 100 }
  const h = new m.FloodMemory()
  const mid = 2 * 9 // 30 cm
  const top = 2 * 35
  assert.equal(h.snapshot(), undefined)
  h.step(s, .6, 1)
  close(h.bands[mid], .5)
  close(h.bands[mid+1], .5)
  close(h.bands[top], 0)
  h.step(s, 0, 2)
  close(h.bands[mid], .25)
  close(h.bands[mid+1], .5 * 2 ** (-1/9))
  h.step(s, 0, 16)
  close(h.bands[mid+1], .25)
  close(h.bands[mid], .5 * 2 ** -9)
  for (const level of [-.3, .3, .315, .42, 1.798, 1.8]) {
    const a = new m.FloodMemory(), b = new m.FloodMemory()
    for (const stage of [1.4, level]) {
      for (let i = 0; i < 240; i++) a.step(s,stage,1/120)
      b.step(s,stage,2)
    }
    for (const [i, value] of a.bands.entries()) close(value,b.bands[i],5e-6)
    assert.ok(a.bands.every(value => Number.isFinite(value) && value >= 0 && value <= 1))
  }
  h.step({ ...s, hardFloor: true }, 0, 1)
  assert.equal(h.snapshot(), undefined)
  assert.ok(h.bands.every(value => value === 0))
})

test('Falling tide and flood pulse reach the same ray picking, skip origin, and wake height bounds', () => {
  const sim = new m.Simulation()
  const s = { ...high, floodBase: .75, floodPulse: 100, orreryEnabled: true, orreryTide: .4 }
  for (const time of [.04, 1.1, 4, 11.12, 16, 24, 31, 33, 46]) {
    sim.time = time
    const y = m.poolTide(s,time) + m.floodLevel(s,time)
    const p = sim.pickPool(new Ray(new Vector3(0,8,3), new Vector3(0,-1,0)),s)
    close(p.y, y, 2e-5)
    close(sim.poolLevel(s,0,3), y)
    assert.ok(Math.abs(y) <= m.displacementLimit(s,time,sim.rings))
    sim.skip(p, new Vector3(0,0,-1), s)
    close(sim.bodies.at(-1).p.y, y + s.skipHeight, 2e-5)
  }
})

test('pool coordinates release a splash, a stone and a dropped object above the current waterline', () => {
  for (const pool of [low, high]) {
    const s = { ...pool, flow: 0, riverEnabled: false, force: 12, spray: 85, ball: 'Cork' }
    const sim = new m.Simulation()
    sim.splash(sim.poolPoint(s, -.5, 3.35), s)
    const emitted = sim.bodies.length
    assert.ok(emitted > 0)
    sim.tick(s)
    assert.equal(sim.bodies.length, emitted)
    sim.clear()
    sim.skip(sim.poolPoint(s, 0, s.skipReach), new Vector3(0, 0, -1), s)
    close(sim.bodies[0].p.y, s.floodBase + s.skipHeight)
    sim.tick(s)
    assert.equal(sim.skips, 0)
    sim.float(sim.poolPoint(s, 0, 3), s)
    close(sim.bodies.at(-1).p.y, s.floodBase + s.dropHeight)
  }
})

test('automatic throws clear a submerged altar but stop at exposed steps', () => {
  const s = { ...high, space: 'Gorge', altar: true, riverEnabled: false, flow: 0, floodBase: 1.4,
    autoSkip: true, skipWidth: 0, skipSpread: 0, skipHeight: .28 }
  const { vertices, solidCount } = m.landscape(s)
  const terrain = new m.Terrain(vertices, solidCount, s.basin, s.depth)
  const ledge = terrain.at(0, 4)
  assert.ok(ledge > 0 && ledge < s.floodBase)
  for (const [skipReach, floodBase, expected] of [[4, 0, false], [4, ledge + .01, false], [4, 1.4, true], [3.1, 1.4, false]]) {
    const sim = new m.Simulation()
    sim.terrain = terrain
    sim.tick({ ...s, skipReach, floodBase })
    const stone = sim.bodies.find(b => b.kind === 'stone')
    assert.equal(!!stone, expected)
    if (stone) assert.ok(stone.p.y > floodBase)
  }
})

test('a dropped cork keeps its pressure impulse through a full frame of rain or hail', () => {
  const contacts = (weather, frames) => {
    const sim = new m.Simulation()
    const s = { ...low, weather, rain: 100, fallSpeed: 3, flow: 0, riverEnabled: false, timeScale: 2,
      gravity: 9.81, ball: 'Cork', radius: .21, dropHeight: .4 }
    sim.float(sim.poolPoint(s, 0, 3), s)
    const solids = []
    for (let i = 0; i < frames; i++) {
      sim.advance(.1/frames, s)
      assert.ok(sim.impacts.length <= m.MAX_IMPACTS)
      if (frames === 1) assert.equal(sim.impacts.length, m.MAX_IMPACTS)
      solids.push(...sim.impacts.filter(hit => !hit.weather))
      sim.impacts.length = 0
    }
    assert.equal(solids.length, 1)
    return solids
  }
  for (const weather of ['Rain', 'Hail']) assert.deepEqual(contacts(weather, 1), contacts(weather, 6))
})

test('A duck can float over a submerged ledge, settle on it, then lift clear on reflooding', () => {
  const s = { ...high, ball: 'Rubber duck' }
  const sim = new m.Simulation()
  const ray = new Ray(new Vector3(0,4,3), new Vector3(0,-1,0))
  sim.terrain = { at: () => .16, normal: () => new Vector3(0,1,0) }
  assert.equal(sim.pickPool(ray,low),null)
  const hit = sim.pickPool(ray,s)
  close(hit.y,s.floodBase,2e-5)
  sim.float(hit, s, new Vector3())
  const duck = sim.bodies[0]
  const settle = state => {
    for (let i = 0; i < 840; i++) sim.tick(state)
    return duck.p.y - m.halfHeight(duck,state)
  }
  assert.ok(settle(s) > .16)
  close(settle({ ...s, floodBase: 0 }), .16, .004)
  assert.ok(settle(s) > .16)
})

test('Flood history survives paused photo, scene JSON and compact URL. Invalid history fails before import', async () => {
  const sim = new m.Simulation(), rig = new m.CameraRig()
  const s = { ...m.preset(0), ...m.floodRecipes['Flash flood'] }
  rig.frame(s)
  for (let i = 0; i < 520; i++) sim.tick(s)
  const memory = sim.floodMemory.snapshot()
  assert.equal(memory.length,72)
  assert.ok(memory.some(x => x > 0 && x < 1))
  sim.paused = true
  sim.advance(1, s)
  assert.deepEqual(sim.floodMemory.snapshot(),memory)
  const photo = sim.forkForPhoto()
  assert.deepEqual(photo.floodMemory.snapshot(),memory)
  photo.floodMemory.clear()
  assert.deepEqual(sim.floodMemory.snapshot(),memory)
  const json = m.sceneJSON(s,rig,sim,0)
  const url = await m.shareURL(json,'https://waterfall.test/')
  for (const saved of [json, await m.readShare(new URL(url).hash)]) {
    const copy = new m.Simulation()
    const {settings} = m.restoreScene(saved,new m.CameraRig(),copy)
    assert.deepEqual(copy.floodMemory.snapshot(),memory)
    assert.equal(settings.floodPulse,s.floodPulse)
    assert.equal(copy.paused,true)
    copy.clear()
    assert.equal(copy.floodMemory.snapshot(),undefined)
  }
  const corrupt = JSON.parse(json)
  for (const invalid of [new Array(72),{},[],[...memory,0],...[-.1,1.001,NaN,Infinity,'1'].map(value=>memory.with(9,value))]) {
    assert.throws(() => m.readFlood(invalid), /Invalid flood/)
    corrupt.physics.floodMemory = invalid
    assert.throws(() => m.restoreScene(JSON.stringify(corrupt),rig,sim), /Invalid flood/)
    assert.deepEqual(sim.floodMemory.snapshot(),memory)
  }
  delete corrupt.physics.floodMemory
  m.restoreScene(JSON.stringify(corrupt),rig,sim)
  assert.equal(sim.floodMemory.snapshot(), undefined)
})

test('Seasonal high water marks survive files and links without enabling the manual flood', async () => {
  for (const control of [
    { seasonStrength: 100, flow: 8 },
    { seasonStrength: 0, flow: 0, routes: { seasonStrength: 1, flow: 1 },
      shapeA: 'Square', depthA: 50, phaseA: 0, rateA: .05, syncA: false },
  ]) {
    const s = m.validateSettings({ ...m.preset(0), hardFloor: false, worksEnabled: false,
      floodEnabled: false, seasonLength: 12, ...control })
    const sim = new m.Simulation(), rig = new m.CameraRig()
    rig.frame(s)
    for (let i = 0; i < 90; i++) m.advanceLive(sim, 1 / 30, s)
    const memory = sim.floodMemory.snapshot()
    assert.ok(memory?.some(x => x > 0))
    assert.equal(s.floodEnabled, false)
    const json = m.sceneJSON(s, rig, sim, 0)
    const url = await m.shareURL(json, 'https://waterfall.test/')
    for (const file of [json, await m.readShare(new URL(url).hash)]) {
      const copy = new m.Simulation()
      const { settings } = m.restoreScene(file, new m.CameraRig(), copy)
      assert.equal(settings.floodEnabled, false)
      assert.equal(settings.seasonStrength, control.seasonStrength)
      assert.equal(settings.flow, control.flow)
      assert.deepEqual(copy.floodMemory.snapshot(), memory)
      const reference = sim.forkForPhoto()
      for (let i = 0; i < 10; i++) {
        m.advanceLive(copy, 1 / 30, settings)
        m.advanceLive(reference, 1 / 30, s)
      }
      assert.deepEqual(copy.floodMemory.snapshot(), reference.floodMemory.snapshot())
    }
    for (const off of [{ hardFloor: true }, { seasonStrength: 0, routes: {} }, { flow: 0, routes: {} }]) {
      const inactive = JSON.parse(m.sceneJSON({ ...s, ...off }, rig, sim, 0))
      assert.equal(inactive.physics.floodMemory, undefined)
      inactive.physics.floodMemory = memory
      const copy = new m.Simulation()
      m.restoreScene(JSON.stringify(inactive), new m.CameraRig(), copy)
      assert.equal(copy.floodMemory.snapshot(), undefined)
    }
  }
})

test('Shore life stays on the rock while an LFO, the tide and a morph move the water', () => {
  const s = { ...high, floodBase: .4, floodPulse: 50, floodLife: 60, orreryEnabled: true, orreryTide: .4, rateA: .3, routes: { floodBase: 1, floodPulse: 1 } }
  const { device, maps, output, renderer, sim, rig } = setup(s)
  const band = settings => {
    device.log.uniforms.length = 0
    renderer.render(output, rig, sim, settings, 0)
    return readGlobal(device.log.uniforms.find(u => u.length === globalsLength), 'shore').slice(0, 2)
  }
  try {
    const own = [.4, .9].map(Math.fround), levels = new Set()
    const other = { ...s, floodBase: 1.1, floodPulse: 90, routes: {} }
    const budget = new m.DeviceBudget()
    budget.limits = { ...budget.limits, quality: 'Low', shadows: false }
    for (const time of [0, .4, 1.3, 2.9]) {
      sim.time = sim.signalTime = time
      const drawn = m.renderSettings(s, sim), photo = m.liveSettings(s, sim)
      levels.add(drawn.floodBase)
      for (const settings of [drawn, photo, budget.render(photo), m.renderSettings(m.morph(s, other, .5, false), sim)])
        assert.deepEqual(band(settings), own)
    }
    assert.equal(levels.size, 4)
    const moved = m.applyPatch(m.liveSettings(s, sim), { floodBase: .2 })
    assert.equal(band(moved)[0], Math.fround(.2))
    // A blend that is kept is a scene of its own, like the same values loaded from a file.
    const kept = m.keepBlend(m.morph(s, other, .5, false))
    assert.deepEqual(band(kept), band({ ...kept }))
    assert.notDeepEqual(band(kept), own)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

test('Flood uniforms reach every pass and keep the full shader layout below the allocated capacity', () => {
  const {device, maps, output, renderer, sim, rig, s} = setup(high)
  try {
    assert.ok(globalsLength <= m.frameRoom)
    sim.floodMemory.step(s, .72, .25)
    renderer.render(output,rig,sim,s,0)
    const globals = device.log.uniforms.filter(u => u.length === globalsLength)
    assert.ok(globals.length > 1)
    for (const frame of globals) {
      assert.deepEqual(readGlobal(frame,'flood'), [s.floodBase,s.floodStain/100,s.floodMoss/100,1].map(Math.fround))
      assert.deepEqual(readGlobal(frame,'highWater'), sim.floodMemory.snapshot())
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

if (process.env.CASCADE_DAWN) test('GPU waves submerge exactly the terrain below the active shoreline, reversibly', async t => {
  const { gpu, globals } = nativeGpu()
  const adapter = await gpu.requestAdapter()
  // Dawn's Node binding needs its native instance to live through device
  // teardown, including asynchronous map and lost callbacks under GC.
  const owners = [gpu, adapter]
  t.after(() => { owners.length = 0 })
  const device = await adapter.requestDevice()
  const usage = { GPUBufferUsage: globalThis.GPUBufferUsage, GPUShaderStage: globalThis.GPUShaderStage }
  const B = globals.GPUBufferUsage
  const n = 256, bytes = n * n * 16
  let bed, read, grid
  try {
    Object.assign(globalThis, { GPUBufferUsage: B, GPUShaderStage: globals.GPUShaderStage })
    device.pushErrorScope('validation')
    const slab = Float32Array.from({ length: n*n }, (_, i) => (i%n - 102) / 100)
    bed = device.createBuffer({ size: slab.byteLength, usage: B.STORAGE | B.COPY_DST })
    device.queue.writeBuffer(bed, 0, slab)
    read = device.createBuffer({ size: bytes, usage: B.MAP_READ | B.COPY_DST })
    grid = new m.WaveGrid(device, n, bed)
    const sim = new m.Simulation()
    for (const [k, level] of [0, .13, .46, .74, .32, 0, .55, .22, 0].entries()) {
      const s = { ...high, ripple: 100, floodBase: level, space: k === 6 ? 'Möbius strip' : 'Gorge' }
      sim.tick(s)
      const cmd = device.createCommandEncoder()
      if (!k) grid.clear(cmd)
      sim.impacts.push({ x: 0, z: (s.basin - 24) / 2, radius: .21, strength: 1 })
      grid.advance(cmd,sim,s,1)
      cmd.copyBufferToBuffer(grid.current,0,read,0,bytes)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(globals.GPUMapMode.READ)
      try {
        const data = new Float32Array(read.getMappedRange())
        let wrong = 0
        for (let i = 0; i < slab.length; i++) {
          const solid = k !== 6 && slab[i] > Math.fround(level)
          if ((data[4*i+2] < 0) !== solid) wrong++
          if (solid && (data[4*i] || data[4*i+1])) wrong++
        }
        assert.equal(wrong,0,'Wrong fluid mask on frame ' + k)
        const speed = data[4 * (128 * n + 128) + 1]
        if (level > .26) assert.ok(Math.abs(speed) > .0001)
        else assert.equal(speed, 0)
      } finally {
        read.unmap()
      }
    }
    assert.equal(await device.popErrorScope(), null)
  } finally {
    Object.assign(globalThis,usage)
    await device.queue.onSubmittedWorkDone()
    grid?.destroy()
    read?.destroy()
    bed?.destroy()
    const lost = device.lost
    device.destroy()
    await lost
  }
})
