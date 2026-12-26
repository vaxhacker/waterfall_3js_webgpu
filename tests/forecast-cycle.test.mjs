import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const front = {
  ...m.defaults, weatherCycle: true, weather: 'Rain', rain: 80, wind: 2, gust: 1, mist: 74,
  lightning: 46, stormRise: 1, stormHold: 1, stormClear: 1, stormBreak: 1, stormPhase: 0,
  timeScale: 1, gravity: 9.81, fallSpeed: 1, wetness: 28, routes: {},
}
const winter = {
  ...front, weather: 'Snow', airTemp: -8, snowCover: 75, frost: 12, pineSnow: .1,
  weatherCycle: false, lightning: 0, rain: 92, fluff: 83, flakes: 1.3,
}
const near = (x, y, epsilon = 1e-7) => assert.ok(Math.abs(x - y) <= epsilon, x + ' ≠ ' + y)

test('long fronts use scene seconds and preserve authored peaks, with or without a dry interval', () => {
  const long = { ...front, ...m.forecastPatterns['Overnight snow'], stormPhase: 0 }
  const saved = structuredClone(long)
  for (const [second, phase, fraction] of [
    [0, 'Building', 0], [600, 'Building', .5], [1200, 'Peak', 1], [3599, 'Peak', 1],
    [3600, 'Clearing', 1], [4050, 'Clearing', .5], [4500, 'Break', 0],
    [7199, 'Break', 0], [7200, 'Building', 0],
  ]) {
    const time = 86400 + second
    const f = m.forecastAt(long, time)
    assert.equal(f.period, 7200)
    assert.equal(f.phase, phase)
    near(f.intensity, fraction)
    const clock = { time, signalTime: 1.2 }
    const frame = m.liveSettings(long, clock)
    near(frame.rain, long.rain * fraction)
    assert.deepEqual(m.materializeFrame(m.renderSettings(long, clock)), frame)
  }
  assert.deepEqual(saved, long)
  const joined = { ...front, stormHold: 0, stormBreak: 0, stormPhase: 100 }
  assert.equal(m.forecastAt(joined, 1).intensity, 1)
  assert.equal(m.forecastAt(joined, 2).intensity, 0)
  for (const s of [{ ...front, weather: 'Clear' }, { ...front, weatherCycle: false }]) {
    assert.equal(m.liveSettings(s, new m.Simulation()), s)
    assert.equal(m.renderSettings(s, new m.Simulation()), s)
  }
  for (const patch of Object.values(m.forecastPatterns)) {
    assert.equal(patch.lightning, 0)
    assert.ok(!Object.keys(patch).some(key => key.startsWith('audio')))
    m.validateSettings({ ...m.defaults, ...patch })
    for (const [key, value] of Object.entries(patch)) {
      if (typeof value !== 'number') continue
      const [, min, , step] = m.controls[key]
      near(min + Math.round((value - min) / step) * step, value)
    }
  }
})

test('cloud cover tracks the live front, preserves dry panoramas and respects an open sky', () => {
  const storm = { ...front, backdrop: 'Alpine valley', lightning: 0, rain: 100, stormClouds: 100 }
  const dry = m.weatherFrame(storm, 3.5)
  const staticKey = s => m.staticSkyKey(s, 640, 1, 0)
  assert.ok(staticKey(dry))
  for (const [time, fraction] of [[0, 0], [.5, Math.SQRT1_2], [1, 1], [2.5, Math.SQRT1_2], [3, 0]]) {
    const live = m.weatherFrame(storm, time)
    near(m.stormCover(live), fraction)
    assert.equal(staticKey(live), fraction ? '' : staticKey(dry))
    assert.equal(m.precipitationCount(live), m.precipitationCount({ ...live, stormClouds: 0 }))
  }
  for (const edit of [{ weather: 'Clear' }, { stormClouds: 0 }, { rain: 0 }]) {
    assert.equal(staticKey({ ...storm, ...edit }), staticKey(dry))
    assert.deepEqual(m.stormSky({ ...storm, ...edit }, 50, new Float64Array(16)), [0, 0, 0, 0])
  }
  const sunny = m.weatherFrame({ ...front, ...m.forecastPatterns.Sunshower }, 0)
  const squall = m.weatherFrame({ ...front, ...m.forecastPatterns['Squall line'] }, 0)
  assert.ok(m.rainStrikes(sunny, 1) > 0 && m.stormCover(sunny) < .1)
  assert.ok(m.stormCover(squall) > .95)
  assert.equal(m.validateSettings(JSON.parse(JSON.stringify(storm))).stormClouds, 100)
})

test('clouds move with integrated wind and keep sub-tick motion across long clocks and wind edits', () => {
  const s = { ...front, weatherCycle: false, wind: -3, stormClouds: 76 }
  const air = new m.AirMotion()
  const week = 7 * 86400
  air.advance(s, 0, 0, 0, week)
  const travel = air.uniforms(s, week, 0, 0)
  const initial = m.stormSky(s, week, travel)
  const turned = { ...s, wind: 3.25 }
  assert.deepEqual(initial, m.stormSky(turned, week, travel))
  near(initial[2], (.048 * s.wind * week) % 512)
  near(initial[3], (.018 * week) % 512)
  const early = m.stormSky(turned, week, travel, m.STEP)
  air.advance(turned, m.STEP, 0, 0)
  const late = m.stormSky(turned, week + m.STEP, air.uniforms(turned, week + m.STEP, 0, 0))
  near(early[2], late[2])
  near(early[3], late[3])
  near(late[2] - initial[2], .048 * turned.wind * m.STEP)
})

test('the physics step, routed controls and display sample one forecast across different frame rates', () => {
  const play = (s, n) => {
    const sim = new m.Simulation()
    for (let i = 0; i < 480 / n; i++) m.advanceLive(sim, n * m.STEP, s)
    return sim
  }
  for (const routes of [{}, { rain: 1, stormPhase: 2, mist: 2, gust: 1 }]) {
    const s = { ...front, depthA: 12, rateA: .55, depthB: 11, rateB: .31, routes }
    const fast = play(s, 1)
    for (const n of [2, 4, 12]) {
      const slow = play(s, n)
      near(slow.time, fast.time)
      const a = slow.airMotion.snapshot(), b = fast.airMotion.snapshot()
      assert.equal(a.length, b.length)
      for (const [i, v] of a.entries()) near(v, b[i])
      assert.deepEqual(slow.impacts, fast.impacts)
    }
    const held = fast.airMotion.snapshot()
    fast.paused = true
    assert.equal(m.advanceLive(fast, .1, s), 0)
    assert.deepEqual(fast.airMotion.snapshot(), held)
  }
  const sim = new m.Simulation()
  sim.time = .5
  const frame = m.renderSettings(front, sim)
  near(frame.rain, 40)
  near(frame.lightning, 23)
  for (const copy of [frame, m.copySettings(frame), m.draftFrame(frame), m.materializeFrame(frame)]) {
    near(m.weatherFrame(copy, .5, sim.airMotion).rain, 40)
    near(m.weatherFrame(copy, 1, sim.airMotion).rain, 80)
    near(m.weatherFrame(copy, 3, sim.airMotion).rain, 0)
    near(copy.rain, 40)
  }
})

test('snow settles, caps, melts and wets the same plant sites without inventing rain contacts', () => {
  const sim = new m.Simulation()
  const air = sim.airMotion
  const blizzard = { ...winter, weather: 'Blizzard' }
  const other = new m.AirMotion()
  other.advance(blizzard, 18, 0, 0)
  air.advance(winter, 18, 0, 0)
  assert.ok(other.snow > air.snow && air.snow > 0)
  assert.equal(air.moisture, 0)
  const dust = m.liveSettings(winter, sim)
  near(dust.frost, winter.frost + (100 - winter.frost) * air.snow * .75)
  near(dust.pineSnow, winter.pineSnow + (1 - winter.pineSnow) * air.snow * .75)
  const muted = m.liveSettings({ ...winter, snowCover: 0 }, sim)
  assert.equal(muted.frost, winter.frost)
  assert.equal(muted.pineSnow, winter.pineSnow)
  const dry = new m.AirMotion()
  dry.advance({ ...winter, snowCover: 0 }, 300, 0, 0)
  assert.equal(dry.snow, 0)
  dry.advance({ ...winter, airTemp: 8 }, 60, 0, 0)
  assert.equal(dry.snow, 0)
  assert.ok(dry.moisture > 0)

  const clear = { ...winter, ...m.branchRecipes.Maidenhair, weather: 'Clear', airTemp: 14,
    branchForks: .8, branchThirst: .9, wetness: 28, wind: 0, growWave: 0, growFront: 0 }
  const before = air.snow
  const small = new m.AirMotion()
  small.restore(air.snapshot())
  for (let i = 0; i < 1200; i++) small.advance(clear, m.STEP, 0, 0)
  air.advance(clear, 10, 0, 0)
  near(small.snow, air.snow)
  near(small.moisture, air.moisture)
  const thaw = m.liveSettings(clear, sim)
  assert.ok(air.snow < before && thaw.frost > clear.frost)
  assert.ok(m.surfaceWater(thaw, air.moisture) > 0)
  assert.equal(thaw.wetness, clear.wetness, 'the wetness control remains the ceiling')
  assert.equal(m.liveSettings({ ...front, wetness: 0 }, sim).wetness, 0)
  const tail = m.liveSettings(front, { ...sim, time: 3.5 })
  assert.ok(tail.wetness > front.wetness / 2 && tail.wetness <= front.wetness)
  assert.equal(m.rainStrikes(thaw, 1), 0)
  assert.equal(m.rainSoak(thaw), 0)
  const site = { x: 2, y: 3, z: 0, ny: 1, nx: 0, nz: 0, depth: 8, priority: 0, phase: 0 }
  const supplied = s => {
    const data = new Float32Array(2)
    assert.equal(m.branchFrame(s, { time: 15, rings: sim.rings, terrain: { branches: [site] } }, data), 1)
    return data[1]
  }
  assert.ok(supplied(thaw) > supplied(clear))
  air.advance(clear, 2000, 0, 0)
  assert.equal(air.snow, 0)
  assert.equal(air.moisture, 0)
  assert.equal(m.liveSettings(clear, sim), clear)
})

test('snow contacts supply the floor as liquid only when warm, with gradual thaw near zero', () => {
  const run = airTemp => {
    const sim = new m.Simulation()
    const s = { ...winter, weather: 'Blizzard', airTemp, hardFloor: true, rain: 100,
      flow: 0, riverEnabled: false, spray: 0, flakes: 1 }
    m.advanceLive(sim, .1, s)
    return sim
  }
  const cold = run(-8), mixed = run(1), warm = run(8)
  assert.equal(cold.impacts.length, Math.floor(m.rainStrikes({ ...winter, weather: 'Blizzard', rain: 100 }, .1)))
  assert.deepEqual(cold.impacts, warm.impacts)
  assert.equal(cold.floor.volume, 0)
  assert.ok(mixed.floor.volume > 0 && warm.floor.volume > mixed.floor.volume)
  assert.ok(cold.airMotion.snow > mixed.airMotion.snow && mixed.airMotion.snow > 0)
  assert.equal(warm.airMotion.snow, 0)
})

test('animation applies temperature and settled snow before surface response, even on an old clock', () => {
  const sim = new m.Simulation()
  sim.time = 3600
  const s = { ...winter, snowCover: 45, airTemp: 0, routes: { airTemp: 1, snowCover: 1 },
    rateA: 1, depthA: 25, phaseA: 0, shapeA: 'Sine', syncA: false }
  sim.signalTime = .75
  const cold = m.modulate(s, sim.signalTime)
  assert.ok(cold.airTemp < 0 && cold.snowCover < s.snowCover)
  m.advanceLive(sim, m.STEP, s)
  const expected = new m.AirMotion()
  expected.advance(cold, m.STEP, 0, 0)
  near(sim.airMotion.snow, expected.snow)
  assert.ok(sim.airMotion.snow > 0 && sim.airMotion.snow < .01, 'no retroactive pack for a late start')
  for (const t of [.75, 1.25]) {
    sim.signalTime = t
    const raw = m.modulate(s, t)
    const live = m.renderSettings(s, sim)
    near(live.frost, raw.frost + (100 - raw.frost) * sim.airMotion.snow * raw.snowCover / 100)
    assert.deepEqual(m.materializeFrame(live), m.liveSettings(s, sim))
  }
  const before = sim.airMotion.snow
  m.advanceLive(sim, .1, s)
  assert.ok(sim.airMotion.snow < before && sim.airMotion.moisture > 0)
})

test('weather histories round-trip through files, compressed links and photo forks, including the next contact', async () => {
  const sim = new m.Simulation(), rig = new m.CameraRig()
  const s = { ...m.preset(0), ...m.forecastPatterns.Whiteout, airTemp: -7, flow: 0, routes: {} }
  rig.frame(s)
  for (let i = 0; i < 17; i++) m.advanceLive(sim, .1, s)
  const history = sim.airMotion.snapshot()
  assert.equal(history.length, 20)
  assert.equal(sim.airMotion.uniforms(s, sim.time, 0, 0).length, 16)
  const file = m.sceneJSON(s, rig, sim, 0)
  const link = await m.readShare(new URL(await m.shareURL(file, m.playSite)).hash)
  const resume = json => {
    const copy = new m.Simulation()
    const result = m.restoreScene(json, new m.CameraRig(), copy)
    assert.equal(result.settings.rain, s.rain)
    assert.equal(result.settings.frost, s.frost)
    assert.deepEqual(copy.airMotion.snapshot(), history)
    return copy
  }
  const copies = [resume(file), resume(link), sim.forkForPhoto()]
  for (const stage of [sim, ...copies]) {
    stage.impacts.length = 0
    m.advanceLive(stage, .1, s)
    m.advanceLive(stage, .1, s)
  }
  assert.ok(sim.impacts.length > 0)
  for (const copy of copies) {
    assert.deepEqual(copy.airMotion.snapshot(), sim.airMotion.snapshot())
    assert.deepEqual(copy.impacts, sim.impacts)
  }
  const old = JSON.parse(file)
  old.physics.airMotion = history.slice(0, 16)
  for (const key of m.cycleKeys) delete old.settings[key]
  const legacy = new m.Simulation()
  const restored = m.restoreScene(JSON.stringify(old), new m.CameraRig(), legacy)
  assert.equal(restored.settings.weatherCycle, false)
  assert.equal(restored.settings.stormClouds, m.defaults.stormClouds)
  assert.deepEqual(legacy.airMotion.snapshot(), old.physics.airMotion)
  assert.deepEqual(m.readAirMotion(Float64Array.from(old.physics.airMotion)), old.physics.airMotion)
  for (const [index, bad] of [[16, 1.1], [17, -1], [18, 1], [19, .25], [19, 2 ** 32]]) {
    const broken = JSON.parse(file)
    broken.physics.airMotion[index] = bad
    assert.throws(() => m.restoreScene(JSON.stringify(broken), new m.CameraRig(), legacy), /weather history/)
    assert.deepEqual(legacy.airMotion.snapshot(), old.physics.airMotion)
  }
  legacy.clear()
  assert.equal(legacy.airMotion.snapshot(), undefined)
})

test('the precipitation follower routes a complete storm to audio without opening an audio input', () => {
  const s = { ...front, audioToneFallsLow: -4, sceneAttack: 1, sceneRelease: 5, sceneThreshold: -30,
    senseRain: 0, lightning: 0, routes: { audioToneFallsLow: 16 }, chainLanes: { audioToneFallsLow: 7 } }
  const chain = new m.Sidechain(() => assert.fail('unexpected audio activation'), () => s)
  const sim = new m.Simulation()
  chain.syncWater(sim, s)
  const start = s.audioToneFallsLow
  const readings = []
  for (let i = 0; i < 40; i++) {
    m.advanceLive(sim, .1, s, undefined, chain)
    readings.push(m.liveSettings(s, sim, chain).audioToneFallsLow)
  }
  assert.ok(readings[14] > readings[4] && readings[4] > start)
  assert.ok(readings[14] > readings[24] && readings[24] > start)
  near(readings[39], start)
  assert.equal(s.audioToneFallsLow, start)
  assert.equal(chain.mode, undefined)
})

test('the renderer shares forecast values, surface film and snow with the live frame without enlarging the motion block', () => {
  const { renderer, output, rig, sim, device, maps, s } = setup({
    ...m.forecastPatterns.Whiteout, stormPhase: 0, stormRise: 2, stormHold: 1, stormClear: 2, stormBreak: 5,
    airTemp: -9, pineSnow: .1, frost: 18, pines: 3, leafFall: 0,
  })
  try {
    const check = (input, expected) => {
      device.log.uniforms.length = 0
      device.log.draws.length = 0
      renderer.render(output, rig, sim, input, 0)
      const data = device.log.uniforms.find(u => u.length === globalsLength)
      near(readGlobal(data, 'storm')[1], expected.rain / 100)
      const [cover, shade] = readGlobal(data, 'stormSky')
      near(cover, m.stormCover(expected))
      near(shade, .48 * cover)
      near(readGlobal(data, 'droplet')[3], expected.sunlight * (1 - shade), 1e-6)
      near(readGlobal(data, 'optics')[2], expected.shafts / 100 * (1 - cover) ** 2)
      near(readGlobal(data, 'physics')[1], expected.wind)
      near(readGlobal(data, 'fx')[0], expected.wetness / 100)
      near(readGlobal(data, 'weather')[2], m.surfaceWater(expected, sim.airMotion.moisture))
      near(readGlobal(data, 'ice')[2], expected.frost / 100)
      near(readGlobal(data, 'fir')[3], expected.pineSnow)
      const phase = ['stormTravel', 'gasPhase', 'sparkPhase'].flatMap(key => readGlobal(data, key))
      assert.deepEqual(phase, Array.from(Float32Array.from(sim.airMotion.snapshot().slice(0, 16))))
      const calls = device.log.draws.filter(([vs]) => vs === 'weatherVS')
      const count = m.precipitationCount(expected)
      assert.equal(calls.length, count ? 1 : 0)
      if (count) assert.equal(calls[0][3], count)
    }
    sim.time = 1
    sim.airMotion.advance(winter, 45, 0, 0)
    const live = m.liveSettings(s, sim)
    near(live.rain, s.rain / 2)
    check(s, live)
    check(m.renderSettings(s, sim), live)
    check(live, live)
    sim.time = 7
    sim.airMotion.advance({ ...winter, weather: 'Clear', airTemp: 14 }, 15, 0, 0)
    const clearing = m.liveSettings(s, sim)
    assert.equal(clearing.rain, 0)
    assert.ok(sim.airMotion.moisture > 0)
    check(s, clearing)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
    assert.equal(device.log.live, 0)
  }
})
