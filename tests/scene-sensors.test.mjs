import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { nativeGpu } from './native-gpu.mjs'
import { deferred } from './deferred.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: [
      'settings', 'arrival', 'strip-catalog', 'recipe', 'px24', 'sidechain', 'sidechain-presets', 'scene-signals', 'scene-sensors', 'config', 'tours',
      'sequencer', 'modulation', 'dynamics', 'environmental-acoustics', 'environmental-design', 'audio-water', 'forge-bell', 'strike-input', 'strike-design',
      'environment', 'thermal', 'camera', 'share', 'music-motion', 'music-looks', 'picture-signals', '../gpu/picture-reader',
    ].map((name) => `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n') + "\nexport { Vector3 } from 'three'",
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm', platform: 'node',
  loader: { '.wgsl': 'text' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const near = (v, target, epsilon = 1e-6) => assert.ok(Math.abs(v - target) < epsilon, `${v} ≠ ${target}`)
const setup = (lanes, patch) => {
  const s = {
    ...m.defaults, sceneAttack: 1, sceneRelease: 5, sceneDecay: 200, sceneCooldown: 100,
    chainDepth: -50, senseReflections: 0, flow: 0, ...patch, chainLanes: lanes,
    routes: Object.fromEntries(Object.keys(lanes).map((key) => [key, 16])),
  }
  const chain = new m.Sidechain(() => assert.fail('An internal source must not arm audio'), () => s)
  const sim = new m.Simulation()
  chain.syncWater(sim, s)
  const tick = (n = 1) => { for (let i = 0; i < n; i++) sim.tick(s) }
  return { s, sim, chain, tick }
}

test('the opening falls respond to flow, gusts and a falling cork without connecting Input', () => {
  const s = m.preset(0)
  assert.deepEqual(s.chainLanes, { audioRoar: 4, audioSpray: 8, audioDrops: 12 })
  assert.deepEqual(s.routes, { audioRoar: 16, audioSpray: 16, audioDrops: 16 })
  const sim = new m.Simulation()
  const chain = new m.Sidechain(() => assert.fail('No audio input needed'), () => s)
  chain.syncWater(sim, s)
  const bubbles = []
  const plunk = m.impactBubbles(id => chain.scene.trigger(id), (...args) => bubbles.push(args))
  const advance = n => {
    for (let i = 0; i < n; i++) sim.tick(s)
    const live = m.modulate(s, sim.time, chain)
    plunk(live, false)
    return live
  }
  plunk(s, true)
  const breeze = advance(180)
  assert.ok(breeze.audioRoar > s.audioRoar && breeze.audioRoar < 100)
  assert.ok(breeze.audioSpray > s.audioSpray && breeze.audioSpray < 100)
  assert.equal(breeze.audioDrops, s.audioDrops)
  sim.float(new m.Vector3(0, 0, 2), s)
  assert.equal(advance(24).audioDrops, s.audioDrops)
  assert.equal(bubbles.length, 0, 'neither startup nor release is a splash')
  let landed
  for (let i = 0; i < 60 && !bubbles.length; i++) landed = advance(1)
  assert.equal(bubbles.length, 2, 'one pair of bubbles at the waterline')
  assert.ok(landed.audioDrops > s.audioDrops)
  assert.equal(bubbles[0][0], 0)
  assert.ok(bubbles[1][0] > 0 && bubbles[0][4] > bubbles[1][4])
  assert.ok(advance(60).audioDrops < landed.audioDrops)
  assert.equal(bubbles.length, 2)
  const bypass = { ...s, sceneDepth: 0 }
  sim.tick(bypass)
  const still = m.modulate(bypass, sim.time, chain)
  assert.deepEqual([still.audioRoar, still.audioSpray, still.audioDrops], [s.audioRoar, s.audioSpray, s.audioDrops])
  const calm = { ...s, flow: 0, wind: 0 }
  for (let i = 0; i < 240; i++) sim.tick(calm)
  const quiet = m.modulate(calm, sim.time, chain)
  assert.deepEqual([quiet.audioRoar, quiet.audioSpray], [s.audioRoar, s.audioSpray])
  assert.equal(chain.mode, undefined)
  assert.deepEqual(s, m.preset(0))
})

test('Falls power overrides mapped water sounds without changing recording, tide, mixer or links', async () => {
  const owner = {}, strip = m.fallsStrip
  const base = { ...m.preset(0), audioSwell: 37, audioField: 51, audioMixFallsDry: -7 }
  const levels = s => strip.sources.map(key => s[key])
  const off = m.applyPatch(base, m.sourcePower(base, strip, false, owner))
  m.copyParkedLevels(base, off, owner)
  const sim = new m.Simulation()
  const chain = new m.Sidechain(() => assert.fail('No input needed'), () => off)
  chain.syncWater(sim, off)
  const notes = []
  const play = m.impactBubbles(id => chain.scene.trigger(id), (...args) => notes.push(args))
  play(off, true)
  for (let i = 0; i < 180; ++i) sim.tick(off)
  const muted = m.renderSettings(off, sim, chain)
  assert.deepEqual(levels(muted), [0, 0, 0])
  assert.equal(m.sourceOn(off, strip), false)
  assert.deepEqual([muted.audioSwell, muted.audioField, muted.audioMixFallsDry, muted.audioMixFallsMute], [37, 51, -7, 0])
  sim.float(new m.Vector3(0, 0, 2), off)
  for (let i = 0; i < 84; ++i) {
    sim.tick(off)
    const live = m.renderSettings(off, sim, chain)
    play(live, false)
    assert.deepEqual(levels(live), [0, 0, 0])
  }
  assert.ok(chain.scene.trigger(12).count > 0)
  assert.equal(notes.length, 0)
  const on = m.applyPatch(off, m.sourcePower(off, strip, true, owner))
  assert.deepEqual(on, base)
  play(on, false)
  assert.equal(notes.length, 0, 'restoring power does not replay a parked impact')
  assert.ok(m.modulate(on, sim.time, chain).audioRoar > base.audioRoar)
  assert.deepEqual(levels(m.modulate(m.preset(0), sim.time, chain)), levels(m.modulate(on, sim.time, chain)))
  const file = m.sceneJSON(off, new m.CameraRig(), new m.Simulation(), 0)
  const link = await m.shareURL(file, 'https://example.test/')
  for (const text of [file, await m.readShare(new URL(link).hash)]) {
    const restored = m.restoreScene(text, new m.CameraRig(), new m.Simulation()).settings
    assert.deepEqual(levels(m.modulate(restored, sim.time, chain)), [0, 0, 0])
    for (const key of ['routes', 'chainLanes', 'routeAmounts']) assert.deepEqual(restored[key], base[key])
    const started = m.applyPatch(restored, m.sourcePower(restored, strip, true, {}))
    assert.ok(m.modulate(started, sim.time, chain).audioRoar > 0)
  }
})

test('zero-based automated Falls remain playable until explicitly powered off', () => {
  const strip = m.fallsStrip, owner = {}
  const s = m.preset(0)
  const zero = { ...s, audioRoar: 0, audioSpray: 0, audioDrops: 0, audioMixFallsMute: 1 }
  assert.ok(m.modulate(zero, 1, 1).audioRoar > 0)
  assert.ok(m.sourceOn(zero, strip))
  const off = m.applyPatch(zero, m.sourcePower(zero, strip, false, owner))
  m.copyParkedLevels(zero, off, owner)
  assert.equal(m.modulate(off, 1, 1).audioRoar, 0)
  assert.equal(m.sourceOn(off, strip), false)
  const on = m.applyPatch(off, m.sourcePower(off, strip, true, owner))
  assert.deepEqual(on, zero)
  const disconnected = { ...off, routes: {} }
  m.copyParkedLevels(off, disconnected, owner)
  const started = m.applyPatch(disconnected, m.sourcePower(disconnected, strip, true, owner))
  assert.ok(started.audioRoar > 0)
  const raised = m.applyPatch(off, { audioSpray: 28 })
  assert.ok(m.sourceOn(raised, strip))
  assert.ok(m.modulate(raised, 1, 1).audioRoar > 0)
  assert.equal(raised.audioMixFallsMute, 1)
})

test('Falls power also gates a user PX-24 lane and preserves the pattern', () => {
  const px24 = m.initialPattern(), strip = m.fallsStrip, owner = {}
  px24.on = true
  Object.assign(px24.lanes[0], { key: 'audioDrops', low: 40, high: 90 })
  const base = m.validateSettings({ ...m.defaults, routes: {}, px24 })
  const off = m.applyPatch(base, m.sourcePower(base, strip, false, owner))
  m.copyParkedLevels(base, off, owner)
  assert.equal(m.modulate(off, 0).audioDrops, 0)
  const on = m.applyPatch(off, m.sourcePower(off, strip, true, owner))
  assert.ok(m.modulate(on, 0).audioDrops >= 40)
  assert.deepEqual(on, base)
  assert.throws(() => m.validateSettings({ ...base, fallsOff: 'true' }), /Falls power/)
})

test('a plunk follows only fresh contacts on the playing deck and respects Matrix edits and mute', () => {
  const s = m.preset(0)
  const sensor = new m.SceneSensor()
  const notes = []
  const play = m.impactBubbles(id => id === 12 ? sensor : undefined, (...args) => notes.push(args))
  const hit = (patch = {}, strength = 1, restart = false) => {
    sensor.sample(s, 0.2, 1, 0.1, 1, strength)
    play({ ...s, ...patch }, restart)
    play(s, false)
  }
  hit({}, 1, true)
  hit({ audioMixFallsMute: 1 })
  hit({ audioLevel: 0 })
  hit({ sceneDepth: 0 })
  hit({ routes: {} })
  hit({ chainLanes: { audioDrops: 5 } })
  hit({ routeAmounts: { audioDrops: { 16: -1 } } })
  hit({ routeRanges: { audioDrops: { 16: { min: 0, max: 0, scale: 1, curve: 1 } } } })
  assert.equal(notes.length, 0)
  hit({}, 0.25)
  hit()
  assert.equal(notes.length, 4)
  assert.ok(notes[0][1] > notes[2][1] && notes[0][4] < notes[2][4], 'heavier entries are lower and louder')
  sensor.sample(s, 0.2, 1, 0.1, 1, 1)
  sensor.sample(s, 0.2, 1, 0.1, 1, 0)
  play(s, false)
  assert.equal(notes.length, 4, 'no backlog after a stall')
})

test('Natural falls adds only free sidechains and keeps other automation intact', () => {
  const s = { ...m.defaults, routes: { audioRoar: 2, audioDrops: 16 },
    chainLanes: { audioDrops: 14 }, routeAmounts: { audioRoar: { 2: -0.4 }, audioDrops: { 16: -0.8 } } }
  const program = m.sceneSuggestions.find(p => p.title === 'Natural falls')
  const patch = m.addChainRoutes(s, program)
  assert.deepEqual(patch.routes, { audioRoar: 18, audioSpray: 16, audioDrops: 16 })
  assert.deepEqual(patch.chainLanes, { audioRoar: 4, audioSpray: 8, audioDrops: 14 })
  assert.deepEqual(patch.routeAmounts.audioRoar, { 2: -0.4, 16: m.preset(0).routeAmounts.audioRoar[16] })
  assert.deepEqual(patch.routeAmounts.audioDrops, { 16: -0.8 })
  assert.deepEqual(m.addChainRoutes(patch, program), patch)
  assert.deepEqual(s.routes, { audioRoar: 2, audioDrops: 16 })
})

test('Rinse Until Blue keeps the flock one beat apart in both Colourfast shots', () => {
  const index = m.presets.findIndex(p => p.name === 'Rinse Until Blue')
  const scene = m.preset(index)
  const visits = m.tours.find(t => t.name === 'Colourfast').cues.filter(c => c.scene === m.presets[index].name)
  assert.equal(visits.length, 2)
  for (const s of [scene, ...visits.map(c => m.cueSettings(c, scene))]) {
    const interval = 1.27 * s.spacing / (4 * s.flight * s.timeScale)
    assert.equal(s.birds, 12)
    assert.ok(Math.abs(interval - 60 / s.audioTempo) * (s.birds - 1) < .005)
  }
  const old = m.restorePatch(index, { $mix: 1, spray: 42 }, assert.fail)
  assert.deepEqual([old.spacing, old.flight], [1.2, .5])
})

test('factory scenes store editable SC paths and never reconnect a removed route', () => {
  for (const [name, key, sensor, port] of [
    ['The Drowned Forge', 'audioHammerStrike', m.forgeSensor, 'trigger'],
    ['Nine Tons on the One', 'audioHammerStrike', m.forgeSensor, 'trigger'],
    ['Macaw Crossing', 'audioMacawStrike', m.flockSensor, 'trigger'],
    ['The Other Side of the Lilies', 'audioDiveInput', m.depthSensor, 'level'],
    ['Flood Stage', 'audioWaterInput', m.flowSensor, 'level'],
  ]) {
    const index = m.presets.findIndex(p => p.name === name)
    const s = m.preset(index)
    const roundTrip = settings => {
      const json = m.sceneJSON(settings, new m.CameraRig(), new m.Simulation(), index)
      return m.restoreScene(json, new m.CameraRig(), new m.Simulation()).settings
    }
    assert.equal(s.routes[key], 16, name)
    assert.equal(s.chainLanes[key], sensor[port], name)
    assert.equal(s.routeAmounts[key][16], 1)
    assert.equal(m.defaults.routes[key], undefined)
    const restored = roundTrip(s)
    assert.equal(restored.chainLanes[key], sensor[port])
    delete restored.routes[key]
    delete restored.chainLanes[key]
    delete restored.routeAmounts[key]
    const reopened = roundTrip(restored)
    assert.equal(reopened.routes[key], undefined, name)
    assert.equal(m.modulate(reopened, 1, 1)[key], 0, name)
  }
})

test('edited links and tour stops distinguish old wiring from the new factory score', () => {
  const inputs = ['audioHammerStrike', 'audioMacawStrike', 'audioDiveInput', 'audioWaterInput']
  const wiring = ({ routes, routeAmounts, chainLanes }) => ({ routes, routeAmounts, chainLanes })
  let checked = 0
  for (const [index, { name, options }] of m.presets.entries()) {
    const input = inputs.find(key => options.routes?.[key] & 16)
    if (!input) continue
    checked++
    const current = m.preset(index)
    const prior = m.earlierWiring(index)
    const unpatched = structuredClone(wiring(current))
    for (const table of Object.values(unpatched)) delete table[input]
    const restore = patch => m.restorePatch(index, patch, () => Error(name), name)
    // Before these four inputs existed, a Spray-only edit omitted all three tables.
    const edit = { $mix: 1, spray: 123 }
    assert.deepEqual(wiring(restore(edit)), prior, name)
    assert.deepEqual(wiring(m.readTourPatch(edit, name)), prior, name)
    // Changes to just one table must not import the other two from the new preset.
    const lanes = { ...prior.chainLanes, spray: 8 }
    assert.deepEqual(wiring(restore({ ...edit, chainLanes: lanes })), { ...prior, chainLanes: lanes }, name)
    for (const patch of [m.presetPatch(index, current), m.sparsePatch(index, { spray: 123 })]) {
      assert.deepEqual(wiring(restore(patch)), wiring(current), name)
      assert.deepEqual(wiring({ ...current, ...m.readTourPatch(patch, name) }), wiring(current), name)
    }
    const disconnected = { ...current, ...unpatched }
    const reopened = restore(m.presetPatch(index, disconnected))
    assert.deepEqual(wiring(reopened), unpatched, name)
    assert.deepEqual(wiring(m.preset(index)), wiring(current), name)
  }
  assert.equal(checked, 30)
})

test('tour cues carry their own editable SC assignments', () => {
  for (const [tour, scene, key, lane] of [
    ['One Heat', 'Nine Tons on the One', 'audioHammerStrike', m.forgeSensor.trigger],
    ['Under New Management', 'No Lifeguard on Duty', 'audioMacawStrike', m.flockSensor.trigger],
    ['Everything Under the Boat', 'A Boat on Nothing', 'audioDiveInput', m.depthSensor.level],
    ['The Night the Sun Went Missing', 'The Sun, According to Jellyfish', 'audioDiveInput', m.depthSensor.level],
  ]) {
    const matching = m.tours.find(t => t.name === tour).cues.filter(c => c.scene === scene)
    // The return to the baths adds calls. The opening shot stays quiet.
    if (scene === 'No Lifeguard on Duty') assert.equal(m.cueSettings(matching[0], m.defaults).routes[key], undefined)
    const s = m.cueSettings(matching.at(-1), m.defaults)
    assert.equal(s.routes[key], 16, scene)
    assert.equal(s.chainLanes[key], lane, scene)
    assert.equal(s.routeAmounts[key][16], 1, scene)
  }
})

test('Flock, Dive and Flow are measured by Sens0R and use ordinary routed amounts', () => {
  const { s, chain, tick } = setup({ audioMacawStrike: m.flockSensor.trigger, audioDiveInput: m.depthSensor.level,
    audioWaterInput: m.flowSensor.level }, { birds: 8, flight: 1, spacing: 1, flow: 17, sceneDepth: 100 })
  chain.observeListener(1, { active: true, depth: 1, immersion: .6 })
  tick(180)
  assert.ok(chain.scene.trigger(m.flockSensor.trigger).count > 0)
  const live = m.modulate(s, 1, chain)
  near(live.audioDiveInput, 60)
  assert.ok(live.audioWaterInput > 0)
  chain.observeListener(1, { active: false })
  s.freeze = 100
  tick(120)
  near(chain.lane(m.depthSensor.level), 0)
  near(chain.lane(m.flowSensor.level), 0)
})

test('Forge measures fresh contacts only while the wheel drives the hammer', () => {
  const { s, chain, tick } = setup({ audioHammerStrike: m.forgeSensor.trigger }, { oreForge: 1, tideWheel: 1.5, tideDrive: 15 })
  tick(360)
  const input = chain.scene.trigger(m.forgeSensor.trigger)
  assert.ok(input.count > 0)
  s.tideDrive = 0
  tick(60)
  assert.equal(chain.lane(m.forgeSensor.trigger), 0)
  const count = input.count
  tick(60)
  assert.equal(input.count, count)
})

test('every strike input respects its own route for every scene trigger', () => {
  const keys = Object.keys(m.strikes.controls).filter(key => key.endsWith('Strike'))
  assert.ok(keys.includes('audioHammerStrike') && keys.includes('audioMacawStrike'))
  for (const key of keys) for (const { name, trigger } of m.sceneSensors) {
    const label = name + ' → ' + key
    const event = { count: 1, age: 0, hit: 1 }
    let reads = 0
    const read = m.strikeReader(key, id => {
      assert.equal(id, trigger, label)
      reads++
      return event
    })
    // Another destination is listening. Even stale lane and amount metadata
    // on this input cannot open a connection or consume the other route.
    const frame = { [key]: 0, routes: { bloom: 16 }, sceneDepth: 80,
      chainLanes: { bloom: trigger, [key]: trigger }, routeAmounts: { [key]: { 16: .5 } } }
    assert.equal(read(frame, true), undefined, label)
    event.count++
    assert.equal(read(frame, false), undefined, label)
    assert.equal(reads, 0, label)
    frame.routes[key] = 16
    assert.equal(read(frame, false), undefined, label)
    event.count++
    const permitted = !m.isPictureLane(trigger)
    assert.equal(read(frame, false), permitted ? 40 : undefined, label)
    assert.equal(read(frame, false), undefined, label)
    if (!permitted) assert.equal(reads, 0, label)
    const before = reads
    delete frame.routes[key]
    event.count++
    assert.equal(read(frame, false), undefined, label)
    assert.equal(reads, before, label)
    frame.routes[key] = 16
    assert.equal(read(frame, false), undefined, 'no catch-up on reconnect: ' + label)
    event.count++
    assert.equal(read(frame, false), permitted ? 40 : undefined, label)
  }
})

test('a real forge contact can reach Belfry only through its own connected input', () => {
  const index = m.presets.findIndex(p => p.name === 'The Drowned Forge')
  const lane = m.forgeSensor.trigger
  function play(tideWheel, distance) {
    const factory = m.preset(index)
    // A second destination keeps the detector running after Belfry disconnects.
    const shared = m.addChainRoutes(factory, { suggestions: { bloom: .5 }, lanes: { bloom: lane } })
    let scene = { ...factory, ...shared, tideWheel, tideDrive: 15, audioLevel: 50 }
    const chain = new m.Sidechain(() => assert.fail('no external audio input'), () => scene)
    const sim = new m.Simulation()
    const tones = []
    const ring = m.forgeBell((...tone) => tones.push(tone), id => chain.scene?.trigger(id))
    const frame = () => {
      chain.syncWater(sim, scene)
      chain.observeListener(distance, { active: false })
      ring(m.liveSettings(scene, sim, chain), false)
    }
    frame()
    function contact() {
      const trigger = chain.scene.trigger(lane)
      const old = trigger.count
      for (let i = 0; i < 360 && trigger.count === old; ++i) sim.tick(scene)
      assert.equal(trigger.count, old + 1)
      frame()
      frame()
    }
    contact()
    assert.equal(tones.length, 4, 'one blow, four partials, no replay on the second frame')
    for (const table of [scene.routes, scene.chainLanes, scene.routeAmounts]) delete table.audioHammerStrike
    frame()
    contact()
    scene = m.restorePatch(index, m.presetPatch(index, scene), () => Error('invalid forge patch'))
    assert.equal(scene.routes.audioHammerStrike, undefined)
    assert.equal(scene.chainLanes.bloom, lane)
    frame()
    contact()
    assert.equal(tones.length, 4, 'a live detector cannot strike a disconnected instrument')
    Object.assign(scene, m.addChainRoutes(scene, { suggestions: { audioHammerStrike: 1 }, lanes: { audioHammerStrike: lane } }))
    frame()
    assert.equal(tones.length, 4, 'reconnecting must not replay a recent contact')
    contact()
    assert.equal(tones.length, 8)
    return tones
  }
  assert.deepEqual(play(.8, 3), play(2, 30), 'wheel scale and camera distance cannot tune or pan Belfry')
})

test('a dormant mapping has no contact callback, room, bank or playback cost', () => {
  const { s, sim, chain, tick } = setup({})
  chain.syncWater(sim, { ...s, chainLanes: { audioEarly: 16 }, routes: { audioEarly: 1 } })
  tick()
  assert.equal(sim.waterInput, undefined)
  assert.equal(chain.scene, undefined)
  assert.equal(chain.pickup, undefined)
  s.audioGlueMix = 100
  s.audioGlueSource = 17
  chain.syncWater(sim, s)
  tick()
  assert.equal(chain.mode, undefined)
  assert.equal(chain.pickup, undefined)
  assert.equal(chain.keyLevel(17), 0)
  assert.equal(chain.scene.channels.filter(Boolean).length, 1)
  chain.syncWater(sim, { ...s, audioGlueMix: 0 })
  assert.equal(chain.scene, undefined)
  assert.equal(chain.keyLevel(17), undefined)
  assert.equal(sim.waterInput, undefined)
})

test('a disconnected scene listens to the whole falls alongside the original Water contacts mode', async () => {
  const lanes = { audioSynthTone: 4, audioEarly: 5, audioTapeBLevel: 6 }
  const { s, sim, chain, tick } = setup(lanes, { flow: 12, senseFalls: 0 })
  tick(120)
  const before = m.modulate(s, 0, 0)
  const live = m.modulate(s, 0, chain)
  for (const [key, id] of Object.entries(lanes)) {
    assert.ok(chain.lane(id) > 0.04, key)
    assert.ok(live[key] > before[key], key)
  }
  const bank = chain.scene
  await chain.connect('Water')
  tick()
  near(chain.value, 0)
  assert.equal(chain.scene, bank)
  assert.ok(chain.lane(4) > 0.04)
  chain.impact(s, 'senseSplash', 1, 0, 0)
  tick()
  assert.ok(chain.value < 0 && chain.lane(5) > 0)
  chain.disconnect()
  assert.equal(chain.scene, bank)
  assert.equal(chain.value, 0)
  assert.ok(chain.lane(4) > 0)
  const next = new m.Simulation()
  chain.syncWater(next, s)
  assert.notEqual(chain.scene, bank)
  assert.equal(chain.lane(5), 0)
  sim.waterInput = undefined
  next.tick(s)
  assert.ok(chain.lane(4) > 0)
})

test('one-shot impacts share no cooldown with other sensors, re-arm after a fixed delay and clear on replay', () => {
  const { s, sim, chain, tick } = setup({ audioSynth: 12, audioTapeBLevel: 5, audioEarly: 17 }, { sceneDepth: 72 })
  const strike = () => { chain.impact(s, 'senseSplash', 1, 0, 0); tick() }
  tick(3)
  near(chain.lane(12), 0)
  strike()
  near(chain.lane(12), 0.72)
  near(chain.keyLevel(13), 1)
  assert.ok(chain.lane(5) > 0.2)
  tick(5)
  s.fire = true
  s.firePower = 2
  strike()
  near(chain.lane(17), 0.72)
  near(chain.lane(12), 0.72 * 0.05 ** 0.25)
  assert.equal(chain.scene.trigger(12).count, 1)
  tick(5)
  strike()
  near(chain.lane(12), 0.72)
  assert.equal(chain.scene.trigger(12).count, 2)
  sim.paused = true
  sim.advance(1, s)
  near(chain.lane(12), 0.72)
  sim.paused = false
  tick(24)
  near(chain.lane(12), 0.036)
  sim.clear()
  near(chain.lane(12), 0)
  tick()
  near(chain.lane(12), 0)
  s.sceneThreshold = -1
  chain.impact(s, 'senseSplash', 0.1, 0, 0)
  tick()
  near(chain.lane(12), 0)
  s.senseRadius = 1
  s.senseX = 9
  strike()
  near(chain.lane(12), 0)
})

test('room-only triggers wait for the actual return, including scene pre-delay', () => {
  const { s, chain, tick } = setup({ audioSynth: 12, audioTapeBLevel: 5 }, {
    ...m.areaPresets['Stone chamber'], audioPredelay: 170, sceneThreshold: -64, senseReflections: 100,
  })
  chain.area = m.areaResponse(s)
  const first = chain.area.predelay + Math.min(...chain.area.taps.filter((tap) => tap.gain).map((tap) => tap.delay))
  chain.impact(s, 'senseSplash', 1, 0, 0)
  let arrival
  for (let i = 1; i < 180; i++) {
    tick()
    if (chain.lane(12) > 0) {
      arrival = i * m.STEP
      break
    }
    near(chain.lane(5), 0)
  }
  near(arrival, first, m.STEP)
})

test('rain follows the actual precipitation budget while only pool contacts fire a trigger', () => {
  const { s, chain, tick } = setup({ audioGrains: 7, audioEarly: 14 }, {
    weather: 'Clear', rain: 12, fallSpeed: 1, gravity: 9.81, senseRain: 0,
  })
  tick(180)
  assert.equal(chain.lane(7), 0)
  assert.equal(chain.lane(14), 0)
  s.weather = 'Drizzle'
  tick(600)
  near(chain.lane(7), m.rainStrikes(s, 1) / 170)
  assert.equal(chain.scene.trigger(14).count, Math.floor(m.rainStrikes(s, 5)))
  s.weather = 'Hail'
  tick(120)
  near(chain.lane(7), 0.12)
  const hits = chain.scene.trigger(14).count
  assert.ok(hits > 24 && hits <= 30)
  s.weather = 'Snow'
  tick(120)
  near(chain.lane(7), m.rainStrikes(s, 1) / 170)
  assert.ok(chain.lane(7) > 0 && chain.lane(7) < .12)
  assert.equal(chain.scene.trigger(14).count, hits, 'soft flakes fall below the default strike threshold')
  s.sceneThreshold = -30
  tick(120)
  assert.ok(chain.scene.trigger(14).count > hits)
  s.weather = 'Clear'
  tick(120)
  near(chain.lane(7), 0)
  assert.equal(chain.pickup, undefined)
})

test('gust phase, lightning cycle, flame strength, individual drum heat and quenching match the scene', () => {
  const { s, sim, chain, tick } = setup({
    audioToneGrainsHigh: 8, audioDamping: 9, audioEarly: 16, audioChoir: 10, audioVowel: 17,
  }, {
    breeze: 1, wind: -2, gust: 0.5, gustPeriod: 1, pi: Math.PI, lightning: 78, boltRate: 1,
    fire: true, firePower: 1.5, flame: 1.5, sceneRelease: 5,
  })
  tick()
  near(chain.lane(16), 1)
  near(chain.lane(17), 1)
  near(chain.scene.channels[5].input, m.flash(s, sim.time).power)
  tick(29)
  near(chain.scene.channels[4].input, 0.75)
  near(chain.lane(10), 0.5)
  sim.quench.water(s, 0.05)
  tick()
  assert.ok(chain.lane(10) < 0.5)
  sim.quench.douse(s)
  tick(59)
  near(chain.scene.channels[4].input, 0.25)
  near(chain.lane(10), 0)
  sim.quench.relight()
  tick(32)
  assert.equal(chain.scene.trigger(17).count, 2)
  assert.equal(chain.scene.trigger(16).count, 2)
  s.fire = false
  s.wind = 0
  s.lightning = 0
  s.barrelCount = 2
  s.barrelFlame = 0.8
  s.barrelScale = 1
  tick(180)
  near(chain.lane(8), 0)
  near(chain.lane(9), 0)
  near(chain.lane(10), Math.SQRT2 * 0.32)
  sim.drumFires.heat[0] = 0
  tick(35)
  near(chain.lane(10), 0.32)
  assert.equal(chain.scene.trigger(16).count, 2)
})

test('scene notes advance the score once per edge, skip muted history and retain the grid for signed dips', () => {
  let hit = { age: 0, count: 1 }
  const notes = []
  const clock = new m.SceneClock((id) => id === 12 ? hit : undefined)
  const s = { ...m.defaults, routes: { audioSynth: 16 }, chainLanes: { audioSynth: 12 } }
  const update = () => clock.update(s, (n) => notes.push(n))
  assert.ok(update())
  assert.deepEqual(notes, [])
  s.audioSynth = 23
  assert.ok(update() && update())
  hit.count = 2
  assert.ok(update())
  hit = { age: 1, count: 10 }
  assert.ok(update())
  hit = { age: 0.02, count: 12 }
  assert.ok(update())
  assert.deepEqual(notes, [0, 1, 11])
  s.routeAmounts = { audioSynth: { 16: -0.4 } }
  assert.equal(update(), false)
  s.routeAmounts = {}
  s.chainLanes = { audioSynth: 5 }
  assert.equal(update(), false)
})

test('all scene choices survive links and preset auditions with independent depth and ranges', async () => {
  const lanes = { audioRoar: 4, audioSpray: 8 }
  const destinations = ['flow', 'audioSynth', 'audioGrains', 'audioPad', 'audioToneGrainsHigh', 'audioTapeBLevel', 'audioMixGrainsTapeA',
    'audioDamping', 'audioChoir', 'audioVowel', 'audioTempo', 'audioBells', 'audioDrops', 'audioSynthTone']
  for (const [index, key] of destinations.entries()) lanes[key] = index + m.firstSceneLane
  const { s } = setup(lanes)
  assert.equal(m.sceneMask(s), 127)
  const audition = new m.MusicAudition()
  const look = { ...s, ...audition.apply(s, m.kickTest) }
  for (const key of destinations) assert.equal(look.chainLanes[key], lanes[key])
  for (const preset of m.sceneSuggestions) assert.deepEqual(m.addChainRoutes(s, preset).chainLanes, lanes)
  const link = await m.shareURL(m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0), 'https://example.org/')
  const saved = await m.readShare(new URL(link).hash)
  const restored = m.restoreScene(saved, new m.CameraRig(), new m.Simulation()).settings
  assert.deepEqual(restored.chainLanes, lanes)
  for (const id of [999, -1, 6.5, '5', {}, null]) assert.throws(() => m.validateSettings({ ...s, chainLanes: { flow: id } }))
  const range = { min: 3, max: 10, curve: 1, scale: 1 }
  const absolute = { ...s, ...m.editMapping(s, { key: 'flow', bit: 16, amount: 1, lane: 4, range }) }
  near(m.modulate(absolute, 0, { value: -0.6, lane: () => 0 }).flow, 3)
  near(m.modulate(absolute, 0, { value: -0.6, lane: () => 0.5 }).flow, 6.5)
})

test('Sens0R meters idle lanes without arming routes, opening audio or warming a later trigger', () => {
  const { s, sim, chain, tick } = setup({}, {flow: 13, wind: 3})
  const release = chain.watchScene()
  chain.syncWater(sim, s)
  tick(40)
  assert.ok(chain.monitoredWater.levels.senseSheet > 0)
  assert.ok(chain.sensorReading(m.sensorIndex(4)).level > 0)
  assert.ok(chain.sensorReading(m.sensorIndex(8)).level > 0)
  assert.ok(chain.sensorReading(m.sensorIndex(15)).count > 0)
  assert.equal(chain.mode, undefined)
  assert.equal(chain.scene, undefined)
  assert.equal(chain.pickup, undefined)
  assert.equal(chain.lane(4), 0)
  assert.equal(chain.keyLevel(5), undefined)
  s.chainLanes = { audioSynth: 15 }
  s.routes = { audioSynth: 16 }
  chain.syncWater(sim, s)
  assert.equal(chain.scene.trigger(15).count, 0)
  tick()
  assert.equal(chain.scene.trigger(15).count, 1)
  const running = chain.scene.trigger(15)
  release()
  chain.syncWater(sim, s)
  tick()
  assert.equal(chain.scene.trigger(15), running)
  assert.equal(chain.sensorReading(m.sensorIndex(4)), undefined)
  assert.equal(chain.monitoredWater, undefined)
  chain.syncWater(sim, { ...s, routes: {} })
  assert.equal(sim.waterInput, undefined)
})

test('a visible monitor preserves routed water, triggers and detector history across swaps', async () => {
  for (const [lanes, falls] of [[{ mist: 12, tintWaterHue: 8 }, 0], [{ mist: 1 }, 70], [{}, 0]]) {
    const make = () => setup(lanes, { senseFalls: falls, flow: 8, wind: 2, senseReflections: 36 })
    const a = make(), b = make()
    for (const { chain } of [a,b]) await chain.connect('Water')
    let release
    for (let n=0;n<200;n++) {
      if (n === 15) release = b.chain.watchScene()
      if (n === 125) release()
      for (const { chain, sim, s, tick } of [a,b]) {
        chain.syncWater(sim,s)
        if (n % 27 === 0) chain.impact(s,'senseDrops',.83,0,0)
        tick()
      }
      assert.equal(b.chain.value, a.chain.value)
      for (const id of Object.values(lanes)) assert.equal(b.chain.lane(id), a.chain.lane(id))
      assert.equal(b.chain.scene?.trigger(12)?.count, a.chain.scene?.trigger(12)?.count)
    }
  }
})

test('Synesthesia arms only for listeners and ignores a held color, elapsed score time and stale pictures', () => {
  const {chain, sim, s, tick} = setup({ mist: 43, audioRoar: 41, audioSpray: 33 }, { pictureHue: 359, pictureBand: 12 })
  const red = frame(255,0,0), gray = frame(127,127,127)
  const bank = chain.scene, picture = bank.picture
  assert.ok(picture)
  const pulse = bank.trigger(43)
  picture.receive(red, s)
  tick(24)
  assert.equal(pulse.count, 0)
  assert.equal(chain.lane(41), 0)
  near(chain.lane(33),.2126,.001)
  for(let i=0;i<12;i++) { picture.receive(red,s); tick(10) }
  assert.equal(pulse.count,0)
  picture.receive(gray,s)
  tick(12)
  near(chain.lane(41),128/255,.001)
  picture.receive(red,s)
  tick()
  assert.equal(pulse.count,1)
  assert.equal(chain.lane(43),1)
  assert.ok(m.modulate(s,0,chain).mist>s.mist)
  tick(24)
  near(chain.lane(43),.05)
  tick(50)
  assert.equal(chain.lane(33),0)
  picture.receive(red,s)
  tick(2)
  assert.equal(pulse.count,1)
  const unlinked = {...s,routes:{}}
  chain.syncWater(sim,unlinked)
  assert.equal(chain.scene,undefined)
  assert.equal(sim.waterInput,undefined)
  chain.syncWater(sim,s)
  assert.notEqual(chain.scene.picture,picture)
  picture.receive(gray,s)
  tick(1)
  assert.equal(chain.lane(33),0)
  assert.equal(chain.mode,undefined)
})

function frame(r,g,b) {
  const bytes = new Uint8Array(64*36*4)
  for(let i=0;i<bytes.length;i+=4) bytes.set([r,g,b,255],i)
  return bytes
}

test('the Synesthesia loop follows five different pictures with the water mix alone', async () => {
  const tour = m.tours.find(t => t.name === 'Synesthesia')
  const link = new URL(await m.tourURL(tour))
  assert.ok(link.hash.startsWith('#t='))
  const { loop, cues } = await m.readTour(link.hash)
  assert.ok(loop && cues.every(c => c.keepVolume))
  const examples = {
    Light:  [frame(255, 255, 255), 'audioRoar'],
    Hue:    [frame(0, 235, 255), 'audioRoar'],
    Warmth: [frame(255, 96, 0), 'audioSpray'],
    Change: [frame(255, 255, 255), 'audioField'],
    Chroma: [frame(42, 255, 0), 'audioRoar'],
  }
  const seen = []
  for (const { scene } of cues) {
    const s = m.validateSettings(m.preset(m.sceneIndex(scene)))
    const chain = new m.Sidechain(() => assert.fail('No audio input needed'), () => s)
    const sim = new m.Simulation()
    chain.syncWater(sim, s)
    const lanes = Object.values(s.chainLanes)
    const source = m.pictureSensors.find(row => lanes.includes(row.level))
    assert.ok(source && lanes.every(id => id === source.level || id === source.trigger), scene)
    seen.push(source.name)
    for (const [key, mask] of Object.entries(s.routes)) {
      if (key.startsWith('audio')) assert.equal(mask, 16, key)
      if (mask & 16) assert.ok(m.pictureTarget(key), key)
    }
    assert.equal(m.synthTrigger(s), undefined)
    for (const key of ['audioSynth', 'audioBeat', 'audioGrains', 'audioPad', 'audioDrops'])
      assert.equal(s[key], 0, scene + ' ' + key)
    const [pixels, duck] = examples[source.name]
    const observe = image => {
      chain.scene.picture.receive(image, s)
      for (let i = 0; i < 10; i++) sim.tick(s)
      return m.modulate(s, sim.signalTime, chain)
    }
    const rest = observe(frame(0, 0, 0))
    assert.equal(rest[duck], s[duck])
    assert.equal(chain.scene.trigger(source.trigger).count, 0)
    const hit = observe(pixels)
    assert.ok(hit[duck] < rest[duck], scene)
    if (source.name === 'Change') {
      assert.ok(hit.audioSpray > rest.audioSpray && hit.mist > rest.mist)
      assert.equal(chain.scene.trigger(source.trigger).count, 1)
      for (let i = 0; i < 16; i++) observe(pixels)
      assert.equal(chain.scene.trigger(source.trigger).count, 1)
      assert.ok(m.modulate(s, sim.signalTime, chain).audioField > hit.audioField)
    }
    if (source.name === 'Chroma') {
      assert.ok(s.audioGlueMix > 0 && hit.audioWidth > rest.audioWidth)
      assert.equal(m.detectorLanes[s.audioGlueSource], source.level)
      assert.ok(chain.keyLevel(s.audioGlueSource) > 0)
    }
    assert.equal(chain.mode, undefined)
    chain.disconnect()
  }
  assert.deepEqual(seen.sort(), Object.keys(examples).sort())
})

test('pixel region, hue wrap, gray, brightness, chroma, polarity and cooldown', () => {
  const {chain,s,tick} = setup({ audioRoar:33, audioDrops:34, mist:35, ripple:37, spray:42, flow:43 },
    {pictureSize:25, pictureX:0, pictureHue:0,pictureBand:24})
  const pic=chain.scene.picture, pulse=chain.scene.trigger(43)
  const split=frame(0,0,255)
  for(let y=0;y<36;y++) for(let x=0;x<32;x++) split.set([255,0,0,255],4*(64*y+x))
  pic.receive(split,s); tick(5)
  near(chain.lane(42),1)
  near(chain.lane(34),1)
  near(chain.lane(35),1)
  s.pictureX=100
  pic.receive(split,s); tick(12)
  near(chain.lane(42),0)
  near(chain.lane(35),0)
  near(chain.lane(33),.0722)
  assert.equal(chain.lane(37),0)
  for(const rgb of [[255,0,0],[0,0,0],[255,0,0]]) { pic.receive(frame(...rgb),s); tick() }
  assert.equal(pulse.count,1)
  pic.receive(frame(200,200,200),s); tick(18)
  near(chain.lane(34),0)
  pic.receive(frame(255,0,0),s); tick()
  assert.equal(pulse.count,2)
  s.routeAmounts={flow:{16:-.15}}
  s.flow=10
  assert.ok(m.modulate(s,0,chain).flow < s.flow)
})

test('the preview outlines the actual sampled cells and owns the pixels after WebGPU releases them', () => {
  const { chain, tick, s } = setup({ mist: 42 }, { pictureSize: 2, pictureX: 100, pictureY: 100, pictureHue: 359 })
  const data = frame(0, 0, 0)
  const picture = chain.scene.picture
  assert.equal(picture.image, undefined)
  assert.deepEqual(m.pictureBounds(s), { left: 63, top: 35, w: 1, h: 1 })
  assert.deepEqual(m.pictureBounds({ ...s, pictureSize: 100 }), { left: 0, top: 0, w: 64, h: 36 })
  data.set([255, 0, 4, 255], data.length - 4)
  picture.receive(data, s, 9/16)
  data.fill(0)
  tick(3)
  assert.equal(picture.aspect, 9/16)
  assert.equal(picture.revision, 1)
  assert.equal(m.pickedHue(...picture.image.slice(-4)), 359)
  assert.equal(m.pickedHue(255, 0, 1), 0)
  assert.equal(m.pickedHue(10, 10, 10), undefined)
  assert.ok(chain.lane(42) > .99)
  tick(61)
  assert.equal(picture.image, undefined)
})

test('retuning Hue keeps a separate light trigger and change detector running', () => {
  const { chain, tick, s } = setup({ mist: 38, audioEarly: 43, audioRoar: 41 }, { pictureHue: 240 })
  const bank = chain.scene
  bank.picture.receive(frame(0, 0, 0), s)
  tick(15)
  bank.picture.receive(frame(255, 0, 0), s)
  tick(2)
  assert.ok(chain.lane(38) > 0)
  s.pictureHue = 0
  bank.picture.receive(frame(200, 0, 0), s)
  tick(2)
  assert.ok(chain.lane(38) > 0)
  assert.equal(bank.trigger(43).count, 0)
  near(bank.trigger(37).input, 55/255)
})

test('moving the sample and setting the threshold on a held image do not manufacture pulses', () => {
  const { chain, tick, s } = setup({ audioRoar: 33, mist: 38 }, { pictureSize: 10, sceneThreshold: -3, sceneAttack: 180 })
  const bank = chain.scene
  const gray = frame(48, 48, 48)
  for (let i = 0; i < 14; i++) {
    s.pictureX = i * 7
    bank.picture.receive(gray, s)
    tick(8)
  }
  near(chain.lane(33), 48/255, .002)
  s.sceneThreshold = -25
  tick(5)
  bank.picture.receive(gray, s)
  tick(10)
  assert.equal(bank.trigger(38).count, 0)
  bank.picture.receive(frame(0, 0, 0), s)
  tick(10)
  bank.picture.receive(gray, s)
  tick(1)
  assert.equal(bank.trigger(38).count, 1)
})

test('a picture can key Bus glue without a route, an audio input or a sequencer', () => {
  const key = m.detectorLanes.indexOf(42)
  const { chain, sim, tick, s } = setup({}, { audioGlueSource: key, audioGlueMix: 60, pictureHue: 120, sceneDepth: 0 })
  assert.ok(key > 0)
  chain.scene.picture.receive(frame(0, 255, 0), s)
  tick(8)
  near(chain.keyLevel(key), 1)
  assert.equal(chain.lane(42), 0)
  assert.equal(chain.mode, undefined)
  assert.equal(m.synthTrigger(s), undefined)
  chain.syncWater(sim, { ...s, audioGlueBypass: 1 })
  assert.equal(chain.scene, undefined)
  assert.equal(chain.keyLevel(key), undefined)
})

test('color triggers cannot run a score or strikes, including fixed spans and indirect destinations', () => {
  for(const id of [33,34,35,37,38,39,40,41,42,43]){
    for(const key of ['audioSynth','audioSynthPattern','audioSteelStrike','audioSankyokuStrike','audioPanFordStrike',
      'audioDidgeridooStrike','audioPitch','audioTempo','macro1','depthA','sceneThreshold']){
      const s={...m.defaults,audioSynth:32,routes:{[key]:16},chainLanes:{[key]:id},
        routeRanges:{[key]:{16:{min:m.controls[key][1],max:m.controls[key][2],scale:1,curve:1}}}}
      assert.equal(m.synthTrigger(s),undefined)
      assert.throws(()=>m.validateSettings(s),/sidechain lane/)
      assert.throws(()=>m.editMapping(s,{key,bit:16,lane:id,amount:1}),/visual control/)
      assert.equal(m.modulate(s,0,1)[key],s[key])
    }
  }
  for(const id of [18,19,20,21,36,44,1000]) assert.throws(()=>m.validateSettings({...m.defaults,chainLanes:{mist:id}}))
})

test('color source mappings survive scene serialization and retain other channels', () => {
  const s={...m.defaults, routes:{mist:1},pictureX:3,pictureHue:357,pictureSize:42}
  const patch=m.editMapping(s,{key:'mist',bit:16,lane:43,amount:.5})
  const rig=new m.CameraRig(), sim=new m.Simulation()
  const saved=m.sceneJSON({...s,...patch},rig,sim,0)
  const {settings}=m.restoreScene(saved,rig,sim)
  assert.equal(settings.chainLanes.mist,43)
  assert.equal(settings.routes.mist,17)
  assert.equal(settings.pictureX,3)
  assert.equal(settings.pictureHue,357)
  assert.equal(settings.pictureSize,42)
  assert.equal(settings.audioTempo,s.audioTempo)
  assert.equal(settings.audioSynth,s.audioSynth)
})

test('only a visible color panel or a color destination requests readback, and preview counts cannot leak', () => {
  const {chain,s,sim,tick}=setup({})
  const endWater=chain.watchScene()
  chain.syncWater(sim,s)
  assert.equal(chain.previewPicture,undefined)
  const endPicture=chain.watchScene(true)
  chain.syncWater(sim,s)
  const preview=chain.previewPicture
  const red=frame(255,0,0), black=frame(0,0,0)
  assert.ok(preview)
  preview.receive(black,s);tick(15);preview.receive(red,s);tick()
  assert.equal(chain.lane(40),0)
  assert.equal(chain.sensorReading(m.sensorIndex(40)).count,1)
  const active={...s,routes:{spray:16},chainLanes:{spray:40}}
  chain.syncWater(sim,active)
  assert.equal(chain.scene.trigger(40).count,0)
  assert.notEqual(chain.scene.picture,preview)
  const live=chain.scene.picture
  live.receive(red,s);tick()
  assert.equal(chain.lane(40),0)
  live.receive(black,s);tick(16);live.receive(red,s);tick()
  assert.equal(chain.scene.trigger(40).count,1)
  chain.syncWater(sim,{...active,routes:{spray:16,mist:16},chainLanes:{spray:40,mist:43}})
  assert.equal(chain.scene.picture, live)
  tick()
  assert.ok(chain.lane(40)>.5)
  assert.equal(chain.lane(43),0)
  endPicture()
  chain.syncWater(sim,active)
  assert.equal(chain.previewPicture,undefined)
  assert.equal(chain.scene.picture,live)
  endWater()
  chain.syncWater(sim,s)
  assert.equal(chain.scene,undefined)
})

test('a constant picture never makes an event even through tempo changes and a pause', () => {
  const {chain,s,sim,tick}=setup({flow:37,audioEarly:43,spray:40},{pictureHue:0,pictureBand:15})
  const still=frame(221,40,31)
  for(let i=0;i<96;i++){
    s.audioTempo=i%3===0?72:135
    chain.scene.picture.receive(still,s)
    tick(10)
    if(i===30){sim.paused=true;sim.advance(1,s);sim.paused=false}
  }
  for(const lane of [37,40,43]){
    assert.equal(chain.lane(lane),0)
    assert.equal(chain.scene.trigger(lane).count,0)
  }
})

test('the original Glue key ordinals and all stored scene routes survive adding picture ids', () => {
  assert.deepEqual(m.detectorLanes.slice(0,25),[-1,0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,24,25,26,27,28,29])
  let examined=0
  for(let i=0;i<m.presets.length;i++){
    const start=m.preset(i)
    if(!Object.keys(start.chainLanes).length)continue
    const copy=m.validateSettings(start)
    assert.deepEqual(copy.chainLanes,start.chainLanes)
    assert.deepEqual(copy.routes,start.routes)
    examined++
  }
  assert.ok(examined>10)
})

test('resuming a held picture starts a new baseline even if simulation time stood still', () => {
  const { chain, tick, s } = setup({ mist: 40, spray: 37 })
  const picture = chain.scene.picture
  picture.receive(frame(0, 0, 0), s)
  tick(2)
  picture.reset()
  picture.receive(frame(255, 0, 0), s)
  tick(2)
  assert.equal(chain.scene.trigger(37).count, 0)
  assert.equal(chain.scene.trigger(40).count, 0)
  picture.receive(frame(0, 0, 0), s)
  tick(16)
  picture.receive(frame(255, 0, 0), s)
  tick()
  assert.equal(chain.scene.trigger(40).count, 1)
})

if (process.env.CASCADE_DAWN) test('WebGPU picture sampling keeps orientation, sends a single event and cancels pending reads', async () => {
  const { gpu, globals } = nativeGpu()
  const keys = ['GPUTextureUsage', 'GPUBufferUsage', 'GPUMapMode']
  const saved = keys.map(key => globalThis[key])
  const errors = []
  const { s, chain, tick } = setup({ spray: 40, mist: 37 }, { pictureX: 0, pictureY: 0, pictureSize: 20 })
  try {
    for (const key of keys) globalThis[key] = globals[key]
    // The canvas may use RGBA or BGRA. Replace the device between the two.
    for (const format of ['rgba8unorm', 'bgra8unorm']) {
      const device = await (await gpu.requestAdapter()).requestDevice()
      device.addEventListener('uncapturederror', event => errors.push(event.error.message))
      device.pushErrorScope('validation')
      const picture = device.createTexture({
        size: [256, 144], format, usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
      })
      const reader = new m.PictureReader(device, await m.PictureReader.prepare(device))
      const mosaic = chain.scene.picture
      mosaic.reset()
      const read = async (red) => {
        const full = new Uint8Array(256 * 144 * 4)
        for (let y = 0; y < 144; y++) for (let x = 0; x < 256; x++) {
          const left = red && x < 128 && y < 72
          const i = (y * 256 + x) * 4
          full[i + (left === (format === 'rgba8unorm') ? 0 : 2)] = 255
          full[i + 3] = 255
        }
        device.queue.writeTexture({ texture: picture }, full, { bytesPerRow: 1024 }, [256, 144])
        const { promise, resolve } = deferred()
        assert.ok(reader.read(picture, pixels => resolve(pixels.slice())))
        assert.equal(reader.read(picture, () => errors.push('second read')), false)
        const pixels = await promise
        assert.equal(pixels.length, 64 * 36 * 4)
        assert.deepEqual([...pixels.slice(0, 4)], red ? [255, 0, 0, 255] : [0, 0, 255, 255])
        assert.deepEqual([...pixels.slice(-4)], [0, 0, 255, 255])
        mosaic.receive(pixels, s)
        tick(3)
      }
      try {
        const count = chain.scene.trigger(40).count
        await read(false)
        assert.equal(chain.scene.trigger(40).count, count)
        await read(true)
        await read(true)
        assert.equal(chain.scene.trigger(40).count, count + 1)
        assert.equal(chain.scene.trigger(37).count, count + 1)
        assert.ok(reader.read(picture, () => errors.push('late read')))
        reader.destroy()
        assert.equal(reader.read(picture, () => errors.push('read after shutdown')), false)
        await device.queue.onSubmittedWorkDone()
        assert.equal(await device.popErrorScope(), null)
        assert.deepEqual(errors, [])
      } finally {
        picture.destroy()
        device.destroy()
      }
    }
  } finally {
    for (const [index, key] of keys.entries()) {
      if (saved[index] === undefined) delete globalThis[key]
      else globalThis[key] = saved[index]
    }
  }
})

test('stone playtest requires a fresh Impact edge on the contact tick', () => {
  const { s, chain, tick } = setup({ mist: 12 })
  let hits = 0
  const stone = { kind: 'stone' }
  chain.onStoneTrigger = body => {
    assert.equal(body, stone)
    hits++
  }
  const hit = kind => { chain.impact(s, kind, 1, 0, 0, stone); tick() }
  tick(3)
  hit('senseSplash')
  hit('senseStone')
  assert.equal(hits, 0, 'splash and stone during cooldown')
  tick(15)
  hit('senseStone')
  assert.equal(hits, 1)
  tick(15)
  chain.impact(s, 'senseStone', .00001, 0, 0, stone)
  hit('senseSplash')
  assert.equal(hits, 1, 'a strong splash cannot supply the missing stone strength')
  tick(15)
  s.senseStone = 0
  hit('senseStone')
  assert.equal(hits, 1)
})
