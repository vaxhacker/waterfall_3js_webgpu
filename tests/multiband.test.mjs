import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: [
      'settings', 'music-follow', 'music-motion', 'music-accent', 'music-looks', 'modulation',
      'sidechain', 'sidechain-presets', 'camera', 'config', 'dynamics', 'tours', 'share',
      'environmental-acoustics', 'environmental-design', 'crossfader', 'recipe', 'macro-sessions',
    ].map((name) => `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm', platform: 'node',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const near = (a, b, tolerance = 1e-8) => assert.ok(Math.abs(a - b) < tolerance, `${a} ≠ ${b}`)

// A pair of opposing stereo analyser histories. This also exercises the
// exact slicing used at non-integer multiples of the 6 ms analysis clock.
function detect(hz, db, fps, crowded, rate) {
  const s = { ...m.defaults, ...m.kickTest.patch }
  const left = new Float32Array(2 ** Math.ceil(Math.log2(rate * 0.155)))
  // Pad one silent window so the first readings use the same bulk copy as
  // later ones. Invert the rounded samples once, including the leading zeros.
  const historySamples = new Float32Array(left.length + 3 * rate)
  const signal = historySamples.subarray(left.length)
  const gain = 10 ** (db / 20)
  for (let i = 0; i < signal.length; i++) {
    const t = i / rate
    if (t >= 2.6) break
    const age = (t + 0.17) % 0.48
    const beat = age < 0.18 ? (1 - Math.exp(-age * 650)) * Math.exp(-age * 20) : 0
    const amplitude = crowded ? 0.6 + 0.23 * beat : 0.024 + 0.9 * beat
    signal[i] = gain * amplitude * Math.sin(t * Math.PI * 2 * hz)
  }
  let end = 0
  const meters = [historySamples, historySamples.map((x) => -x)].map((channel) => ({
    getFloatTimeDomainData(out) {
      const stop = left.length + end
      out.set(channel.subarray(stop - out.length, stop))
    },
  }))
  const history = new m.MusicWindow(rate, left.length)
  const accent = new m.AccentMeter()
  const combined = new m.ChainFollower(accent)
  const lanes = Array.from({ length: 3 }, () => new m.ChainFollower())
  const readings = []
  for (let i = 1; i <= fps * 3; i++) {
    const time = i / fps
    end = Math.round(time * rate)
    history.read(s, meters, left, time, 1 / fps, combined, lanes)
    if (time > 0.65 && time < 2.45) readings.push(lanes.map((f) => f.level))
  }
  const peak = lanes.map((_, i) => Math.max(...readings.map((levels) => levels[i])))
  const trough = lanes.map((_, i) => Math.min(...readings.map((levels) => levels[i])))
  return { peak, trough, rest: lanes.map((f) => f.level), count: accent.count }
}

test('three independent detectors resolve quiet and mastered beats across stereo and display rates', () => {
  for (const [lane, hz] of [61, 830, 8100].entries()) {
    for (const fps of [10, 24, 60, 120]) {
      const dense = fps === 24
      const peaks = []
      for (const db of [dense ? -39 : -46, -3]) {
        const r = detect(hz, db, fps, dense, dense ? 44100 : 48000)
        const info = JSON.stringify({ hz, fps, db, ...r })
        assert.ok(r.peak[lane] - r.trough[lane] > 0.49, info)
        assert.ok(r.peak.every((v, n) => n === lane || v < 0.28), info)
        assert.ok(r.rest.every((v) => v < 0.09), info)
        assert.ok(r.count >= 4 && r.count <= 6, info)
        peaks.push(r.peak[lane])
      }
      near(peaks[0], peaks[1], 0.08)
    }
  }
  const silent = detect(350, -95, 30, false, 44100)
  assert.deepEqual(silent.peak, [0, 0, 0])
  assert.equal(silent.count, 0)
})

test('the accent counter rejects steady beds, respects the floor and wraps only on a fresh edge', () => {
  const a = new m.AccentMeter()
  for (let i = 0; i < 100; i++) a.sample(0.2, false, 0.006)
  assert.equal(a.count, 0)
  a.sample(0.6, true, 0.006)
  for (let i = 0; i < 400; i++) a.sample(0.61 + 0.01 * Math.cos(i), true, 0.006)
  assert.equal(a.count, 1)
  a.reset()
  assert.equal(a.count, 1)
  a.count = 0xffffffff
  a.sample(0.62, true, 0.006)
  assert.equal(a.count, 0)
})

const water = {
  ...m.defaults, ...m.waterfallPresets['Whole falls'], senseReflections: 0, chainGain: 0,
  chainDepth: 100, chainAttack: 1, chainRelease: 5, pulse: 0, fallDelay: 1, fallSmoothing: 0,
  ...m.addChainRoutes(m.defaults, m.splitFalls),
}

async function hydraulic(s) {
  const sim = new m.Simulation()
  const chain = new m.Sidechain(() => assert.fail('Water cannot request an audio graph'))
  await chain.connect('Water')
  chain.area = m.areaResponse(s)
  chain.bindWater(sim)
  return { sim, chain }
}

test('a surge crosses Crest, airborne strands and Impact in flight order, with no change to Combined', async () => {
  const { sim, chain } = await hydraulic(water)
  const plain = await hydraulic(water)
  const original = { ...water, chainLanes: {} }
  sim.tick({ ...water, flow: 0 })
  plain.sim.tick({ ...original, flow: 0 })
  const first = []
  for (let i = 0; i < 280; i++) {
    sim.tick(water)
    plain.sim.tick(original)
    assert.equal(plain.chain.lanes, undefined)
    assert.equal(plain.chain.value, chain.value)
    chain.lanes.forEach((f, index) => {
      if (f.input > 0.001) first[index] ??= i
      assert.ok(f.level >= 0 && f.level <= 1)
    })
  }
  assert.ok(first[0] < first[2] && first[2] < first[1], first)
  const actual = m.modulate(water, sim.time, chain)
  for (const key of Object.keys(water.chainLanes)) {
    const routed = m.modulate(water, sim.time, chain.lane(water.chainLanes[key]))
    near(actual[key], routed[key])
  }
  sim.tick({ ...water, spray: 0 })
  assert.equal(chain.lanes[2].input, 0)
  assert.ok(chain.lanes[0].input && chain.lanes[1].input)
})

test('the airborne fan remains aloft after launch and settles without a live plunge', async () => {
  const s = { ...water, fallDelay: 0, senseSheet: 0, toeLift: 1.12 }
  const { sim, chain } = await hydraulic(s)
  for (let n = 0; n < 120; n++) sim.tick(s)
  const quiet = { ...s, flow: 0 }
  sim.tick(quiet)
  assert.equal(chain.lanes[1].input, 0)
  assert.ok(chain.lanes[2].input > 0.003)
  for (let n = 0; n < 280; n++) sim.tick(quiet)
  assert.equal(chain.lanes[2].input, 0)
  for (const off of [{ freeze: 100 }, { fallDirection: 0 }, { toeLift: 0 }, { senseRadius: 1, senseX: 11 }]) {
    const settings = { ...s, ...off }
    for (let n = 0; n < 240; n++) sim.tick(settings)
    assert.equal(chain.lanes[2].input, 0, JSON.stringify(off))
  }
})

test('room-only contact stays in Impact, pauses in flight and clears on replay and handoff', async () => {
  const s = {
    ...water, ...m.waterfallPresets['Contact echoes'], ...m.areaPresets['Stone chamber'],
    flow: 0, audioPredelay: 120, chainDepth: -50, chainHold: 130, chainThreshold: -50, chainAdsr: 36,
  }
  const { sim, chain } = await hydraulic(s)
  const earliest = chain.area.predelay + Math.min(...chain.area.taps.filter((tap) => tap.gain).map((tap) => tap.delay))
  chain.impact(s, 'senseDrops', 1, 0, 0)
  sim.tick(s)
  sim.paused = true
  for (let i = 0; i < 30; i++) sim.advance(0.1, s)
  near(chain.value, 0)
  sim.paused = false
  let first
  for (let i = 1; i < 100; i++) {
    sim.tick(s)
    if (chain.lane(2) < 0) first ??= i
    near(chain.lane(2), chain.value)
    near(chain.lane(1), 0)
    near(chain.lane(3), 0)
    assert.equal(chain.accent, 0)
  }
  near(first * m.STEP, earliest, m.STEP)
  chain.impact(s, 'senseStone', 1, 0, 0)
  sim.tick(s)
  sim.clear()
  near(chain.value, 0)
  for (let i = 0; i < 80; i++) sim.tick(s)
  assert.equal(chain.lanes[1].level, 0)
  chain.impact(s, 'senseSplash', 1, 0, 0)
  sim.tick({ ...s, senseFalls: 0 })
  assert.ok(chain.lane(2) < 0)
  chain.bindWater(new m.Simulation())
  near(chain.value, 0)
  assert.equal(chain.pickup, undefined)
  chain.disconnect()
  assert.equal(chain.lanes, undefined)
})

test('moving the receiver does not move the spray source or change a packet in flight', async () => {
  const s = { ...water, fallDelay: 0, senseSheet: 0, toeLift: 1.6 }
  const a = await hydraulic(s)
  const b = await hydraulic(s)
  for (let i = 0; i < 160; i++) {
    a.sim.tick(s)
    b.sim.tick({ ...s, senseRadius: 0.7, senseX: 7 * Math.cos(i), senseZ: -1 + 8 * Math.sin(i) })
  }
  const quiet = { ...s, flow: 0 }
  for (let i = 0; i < 100; i++) {
    a.sim.tick(quiet)
    b.sim.tick(quiet)
    near(a.chain.pickup.lanes[2].direct, b.chain.pickup.lanes[2].direct)
  }
})

test('only an active lane mapping, arriving world or visible monitor needs split analysis', async () => {
  const s = { ...water, routes: { ripple: 1 } }
  const { sim, chain } = await hydraulic(s)
  sim.tick(s)
  assert.equal(chain.lanes, undefined)
  const hide = chain.watchLanes()
  sim.tick(s)
  assert.ok(chain.lanes[0].input)
  hide()
  sim.tick(s)
  assert.equal(chain.lanes, undefined)
  const b = new m.Sidechain(() => undefined, () => s, () => water)
  await b.connect('Water')
  b.bindWater(sim)
  sim.tick(s)
  assert.ok(b.lanes[0].input)
})

test('changing the detector leaves signed amounts, absolute ranges, LFOs and macros intact', async () => {
  const range = { min: 4, max: 15, scale: 1.2, curve: 1.7 }
  const initial = { ...m.defaults, routes: { flow: 1 }, routeAmounts: { flow: { 1: -0.35 } } }
  const edit = (s, lane) => ({
    ...s, ...m.editMapping(s, { key: 'flow', bit: 16, amount: -0.61, range, lane }),
  })
  const s = edit(initial, 3)
  const signal = { value: 0.61, lane: (id) => 0.1 * id }
  for (const lane of [0, 1, 2, 3]) {
    const next = edit(s, lane)
    near(m.modulate(next, 0.21, signal).flow, m.modulate(next, 0.21, lane ? 0.1 * lane : 0.61).flow)
    assert.deepEqual(next.routeRanges.flow[16], range)
    assert.deepEqual(next.routeAmounts.flow, { 1: -0.35, 16: -0.61 })
  }
  assert.equal(s.chainLanes.flow, 3)
  const scene = m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0)
  const link = await m.shareURL(scene, 'https://example.org/')
  const json = await m.readShare(new URL(link).hash)
  assert.equal(m.restoreScene(json, new m.CameraRig(), new m.Simulation()).settings.chainLanes.flow, 3)
  const mix = new m.Crossfader({ index: 0, settings: s })
  const restored = m.Crossfader.restore(mix.serialize())
  assert.equal(restored.slot('A').settings.chainLanes.flow, 3)
  assert.deepEqual(restored.slot('B').settings.chainLanes, {})
  for (const bad of [null, [], { flow: 0 }, { flow: 1.5 }, { fake: 2 }, { flow: '2' }, { depth: 1 }])
    assert.throws(() => m.validateSettings({ ...s, chainLanes: bad }))
  const { chainLanes: _, ...legacy } = s
  assert.deepEqual(m.validateSettings(legacy).chainLanes, {})
  const master = { ...s, routes: { macro2: 16 }, chainLanes: { macro2: 1 } }
  near(m.modulate(master, 0.25, signal).macro2, 60)
  const performed = m.performMacros(master, { macro2: 25 }, 0.25, signal)
  assert.equal(performed.chainLanes.macro2, undefined)
})

test('visual looks replace one another cleanly and undo preserves manual routes, ranges and colour edits', () => {
  const original = {
    ...m.defaults, routes: { spray: 17, julia: 1 }, chainLanes: { spray: 2 },
    routeAmounts: { spray: { 1: 0.07, 16: -0.21 } },
    routeRanges: { spray: { 16: { min: 34, max: 90, scale: 2, curve: 0.65 } } },
  }
  const bank = new m.MusicAudition()
  let next = original
  for (const look of [...m.musicLooks, ...m.musicResponses, ...m.musicLooks]) {
    next = m.applyPatch(next, bank.apply(next, look))
    m.validateSettings(next)
    assert.equal(next.chainLanes.spray, 2)
    assert.deepEqual(next.routeRanges.spray, original.routeRanges.spray)
    assert.deepEqual(next.routeAmounts.spray, original.routeAmounts.spray)
    assert.equal(next.julia, original.julia)
    assert.equal(next.audioLevel, original.audioLevel)
  }
  next = { ...next, orbitHue: -94 }
  assert.deepEqual(m.applyPatch(next, bank.restore(next)), { ...original, orbitHue: -94 })
  const pending = { ...next, ...bank.apply(next, m.kickTest) }
  assert.equal(bank.restore({ ...pending, ...m.selectLane(pending.chainLanes, 'ripple', 1) }), undefined)
})

test('Music in Three Colours has seven saveable cues, editable intensity and all three lanes on every shot', async () => {
  const tour = m.tours.find((t) => t.name === 'Music in Three Colours')
  assert.equal(tour.cues.length, 7)
  assert.equal(tour.openMacros, true)
  for (const cue of tour.cues) {
    const s = m.cueSettings(cue, { ...m.defaults, audioLevel: 19 })
    assert.equal(s.audioLevel, 19)
    assert.equal(s.macroMap[0].label, 'Music intensity')
    assert.ok(s.macroMap.length >= 8 && s.macroMap.length <= 12)
    assert.equal(m.applyPatch(s, { macro1: 0 }).chainDepth, 0)
    assert.equal(m.applyPatch(s, { macro1: 100 }).chainDepth, 100)
    const quiet = m.modulate(s, 0, 0)
    for (const id of [1, 2, 3]) {
      const beat = m.modulate(s, 0, { value: 0, lane: (lane) => lane === id ? 0.53 : 0 })
      const changed = Object.keys(s.chainLanes).filter((key) => beat[key] !== quiet[key])
      assert.ok(changed.length && changed.every((key) => s.chainLanes[key] === id), cue.scene)
    }
  }
  const custom = { ...tour, name: 'My three colours' }
  const saved = new URL(await m.tourURL(custom))
  assert.deepEqual(await m.readTour(saved.hash), custom)
})

test('every gallery scene keeps legal picture values through all four looks and an undo', () => {
  for (const [index, preset] of m.presets.entries()) {
    const base = m.preset(index)
    const audition = new m.MusicAudition()
    let active = base
    for (const look of m.musicLooks) {
      active = m.applyPatch(active, audition.apply(active, look))
      for (const value of [0, 0.5, 1]) {
        const frame = m.modulate(active, 3.17, { value, lane: () => value })
        for (const key of [...Object.keys(active.chainLanes), ...Object.keys(look.picture ?? {})]) {
          const [, min, max] = m.controls[key]
          assert.ok(frame[key] >= min && frame[key] <= max, preset.name + ' · ' + look.name + ' · ' + key)
        }
      }
    }
    const restored = m.applyPatch(active, audition.restore(active))
    for (const key of ['routes', 'routeAmounts', 'chainLanes', 'routeRanges', 'julia', 'shutter', 'orbitLens',
      'glitter', 'audioLevel', 'chainDepth']) assert.deepEqual(restored[key], base[key], preset.name + ' · ' + key)
  }
})

test('public PCM and analyser windows agree on the combined and three band histories', () => {
  for (const rate of [32000, 44100, 48000]) {
    const s = { ...m.defaults, chainAdapt: 100 }
    const left = new Float32Array(512)
    const right = new Float32Array(512)
    const inputs = [left, right].map(ear => ({ getFloatTimeDomainData: target => target.set(ear) }))
    const capture = () => {
      const log = []
      const record = id => ({ sample(_, ...values) { log.push([id, ...values]) } })
      return { log, all:record(0), split:[1,2,3].map(record) }
    }
    const device = capture(), file = capture()
    const window = new m.MusicWindow(rate, left.length)
    const offline = new m.MusicWindow(rate, 0)
    for (let i=0; i<9; i++) {
      left.fill(0)
      right.fill(0)
      left[20 + 17 * i]=.21
      right[180-i]=-.36
      const dt=left.length/rate
      const t=(i+1)*dt
      window.read(s, inputs, new Float32Array(left.length), t, dt, device.all, device.split)
      offline.readPCM(s, left, right, t, dt, file.all, file.split)
    }
    assert.deepEqual(file.log, device.log)
    assert.deepEqual(new Set(file.log.map(row=>row[0])),new Set([0,1,2,3]))
    assert.throws(()=>offline.readPCM(s,left,right.subarray(1),1,1,file.all), RangeError)
  }
})
