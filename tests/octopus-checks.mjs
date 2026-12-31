import assert from 'node:assert/strict'
import { test } from 'node:test'

// Share the real scene, route engine and codec with the existing macro suite.
export function octopusChecks(m) {
  test('an EQ selector as the input keeps every saved arm where it was', () => {
    // The gain moves from 0 dB at Classic to +18 dB at the fifth engine.
    const targets = [{ key: 'audioEqDGain', low: 0, high: 18, home: 0, at: 0, curve: 1 }]
    for (const [source, stops] of [
      ['audioEqEngine', [[1, 4.5], [2, 9], [4, 18], [5, 18], [9, 18]]],
      ['audioEqCType', [[5, 9], [10, 18], [11, 18], [29, 18]]],
    ]) for (const [value, gain] of stops) {
      const base = { ...m.defaults, [source]: 0, octopus: { source, targets } }
      const frame = { ...base, [source]: value }
      m.playOctopus(base, frame)
      assert.ok(Math.abs(frame.audioEqDGain - gain) < 1e-9, [source, value, frame.audioEqDGain].join(' '))
    }
  })

  const { addArm, editArm, setSource, applyPatch, modulate, readOctopus } = m
  const plain = () => ({
    ...m.preset(0), flow: 12, mist: 60, wind: 0, octopusInput: 50, macroMap: [],
    routes: {}, routeAmounts: {}, routeRanges: {}, chainLanes: {},
  })
  const connect = (scene, ...keys) => keys.reduce((s, key) => applyPatch(s, addArm(s, key)), scene)
  const driven = (...keys) => ({
    ...connect(plain(), ...keys), routes: { octopusInput: 16 }, routeAmounts: { octopusInput: { 16: .5 } },
  })

  const mix = (...sources) => ({ ...m.emptyMix, sources })
  const mixed = (inputs, targets = []) => ({
    ...plain(), octopus: { source: 'octopusInput', targets, mix: inputs },
  })
  const target = (key, low, high) => ({ key, low, high, curve: 1, at: 50, home: 50 })

  test('signal mixer weights, zero, mute, solo, subtraction order and multiplication', () => {
    const a = m.mixSource(7, 70), b = m.mixSource(30, 30)
    const s = mix(a, b)
    const result = (patch, values = [1, .5]) => m.combineSignals({ ...s, ...patch }, values)
    assert.equal(result({}), .85)
    assert.equal(result({ mode: 'Add' }, [1, 1]), 1)
    assert.ok(Math.abs(result({ mode: 'Subtract' }) - .55) < 1e-10)
    assert.equal(result({ mode: 'Multiply' }), .105)
    assert.equal(result({ solo: 1 }), .5)
    assert.equal(result({ sources: [{ ...a, mute: true }, b], mode: 'Subtract' }), .15)
    assert.equal(result({ sources: [m.mixSource(7, 0)] }), 0)
    assert.equal(result({ sources: [{ ...b, mute: true }] }), undefined)
  })

  test('mixed ranges drive live settings with no SC routes and bypass restores authored dials', () => {
    const s = mixed(mix(m.mixSource(5, 70), m.mixSource(7, 30)), [target('mist', 60, 20), target('spray', 40, 100)])
    const sensor = { value: 0, lane: id => id === 5 ? 1 : .5 }
    const frame = modulate(s, 1, sensor)
    assert.equal(m.mixReading(frame).value, .85)
    assert.equal(frame.mist, 26)
    assert.equal(frame.spray, 91)
    assert.equal(s.mist, 60)
    const edited = applyPatch(s, editArm(s, 'mist', target('mist', 20, 60)))
    assert.equal(edited.mist, 60)
    assert.equal(modulate(edited, 1, sensor).mist, 54)
    const bypass = mixed({ ...s.octopus.mix, bypass: true }, s.octopus.targets)
    assert.equal(modulate(bypass, 1, sensor).mist, s.mist)
    assert.equal(modulate(s, 1, { ...sensor, held: () => new Map([['mist', { valueIn: () => 41 }]]) }).mist, 41)
  })

  test('a source without arms wakes detectors and shares the score clock with live readout', () => {
    const s = mixed(mix(m.mixSource(7), m.mixSource(30), m.mixSource('A')))
    let ticks = 0
    const frame = modulate(s, 2, { value: 0, lane: () => .5, readTick() { ticks++; return 1 } })
    assert.equal(ticks, 1)
    assert.equal(m.sceneMask(s) & (1 << m.sensorIndex(7)), 1 << m.sensorIndex(7))
    assert.deepEqual(m.mixReading(frame).values,
      [.5, m.scoreSource(30).signal(s, 1, 30), (1 + frame.lfoClock.signals[0]) / 2])
  })

  test('mixed pictures never gate, normalize or invert a music control', () => {
    for (const mode of m.mixModes) {
      const mixBase = mix(m.mixSource(33), m.mixSource('Manual'))
      const s = mixed({ ...mixBase, mode }, [target('audioTekherFM', 0, 100), target('mist', 0, 100)])
      const frame = modulate(s, 1, 0)
      assert.equal(frame.audioTekherFM, 50)
      const only = mixed({ ...mixBase, solo: 0, mode }, s.octopus.targets)
      assert.equal(modulate(only, 1, .95).audioTekherFM, only.audioTekherFM)
      assert.equal(modulate(only, 1, .95).mist, 95)
    }
  })

  test('source smoothing handles repeat reads, transport rewind and separate decks', () => {
    const s = mixed(mix({ ...m.mixSource(1), attack: 100, release: 200 }))
    const value = (time, level, deck = s) => m.mixReading(modulate(deck, time, level)).value
    value(0, 0)
    const attack = value(.1, 1)
    assert.ok(Math.abs(attack - (1 - Math.exp(-1))) < 1e-10)
    assert.equal(value(.1, 0), attack)
    assert.equal(value(.098, 1), attack, 'short render-to-physics catch-up keeps the follower')
    const edit = m.retune(s, { ...s, mist: 33 }, .1)
    assert.equal(value(.1, 1, edit), attack)
    const clean = m.retune(s, mixed(mix({ ...m.mixSource(2), release: 200 })), .1)
    assert.equal(value(.1, 0, clean), 0)
    assert.equal(value(.2, 0, { ...s }), 0)
    assert.ok(Math.abs(value(.3, 0) - attack * Math.exp(-1)) < 1e-10)
    assert.equal(value(.01, 0), 0)
  })

  test('source-only scene and mapped scene round trip, reject invalid mixes and keep legacy assignments', () => {
    const row = m.mixSource(30)
    const s = mixed(mix(row, m.mixSource('B'), m.mixSource('Manual')))
    for (const scene of [s, connect(s, 'audioTekherFM'), connect(plain(), 'flow')]) {
      const json = value => JSON.parse(JSON.stringify(value))
      assert.deepEqual(m.validateSettings(json(scene)).octopus, scene.octopus)
      assert.deepEqual(m.readTourPatch(json(m.presetPatch(0, scene))).octopus, scene.octopus)
    }
    for (const bad of [null, mix(row, row, row, row), mix({ ...row, weight: NaN }), mix(m.mixSource(36)),
      mix({ ...row, attack: -1 }), { ...mix(row), solo: 1 }, { ...mix(row), mode: 'Invalid' }])
      assert.throws(() => readOctopus({ ...s.octopus, mix: bad }))
  })

  const bank = (...rows) => m.macroKeys.map((label, i) => ({ label, targets: rows[i] ?? [] }))
  const dial = { key: 'octopusInput', low: 0, home: 50, high: 100, at: 50, curve: 1 }

  test('a saved scene without Octopus assignments accepts edits before restore', () => {
    const saved = plain()
    delete saved.octopus
    Object.freeze(saved)
    const edit = { audioCarrierHz: 98.125 }
    assert.equal(m.isolatedAudioEdit(saved, edit), true)
    const changed = applyPatch(saved, edit)
    assert.deepEqual(changed, { ...saved, ...edit })
    assert.equal(Object.hasOwn(changed, 'octopus'), false)
    const linked = connect(plain(), 'mist').octopus
    assert.deepEqual(applyPatch(saved, { octopus: linked }).octopus, linked)
  })

  test('local Undo and Redo restore accepted arms and pivots without re-driving held destinations', () => {
    const base = connect(plain(), 'mist', 'wind')
    const links = new m.EditLinks()
    const edit = { octopusInput: 87 }
    const held = new Map([['mist', { valueIn: () => 116 }]])
    links.record(base, edit)
    assert.equal(links.matches(base), false)
    const changed = applyPatch(base, edit, held)
    assert.equal(changed.mist, base.mist)
    assert.notEqual(changed.wind, base.wind)
    assert.notEqual(changed.octopus, base.octopus, 'stationary arm took a new pivot')
    assert.ok(links.current(changed, edit))
    const other = applyPatch(changed, { flow: 7 })
    assert.ok(links.current(other, edit))
    const back = links.include({ octopusInput: 50 })
    assert.deepEqual(Object.keys(back).sort(), ['octopus', 'octopusInput', 'wind'])
    const undone = applyPatch(other, back)
    assert.deepEqual(undone, { ...base, flow: 7 })
    assert.ok(links.matches(undone, 'before'))
    assert.deepEqual(applyPatch(undone, links.include(edit, 'after')), other)
    assert.equal(links.matches({ ...other, mist: 61 }), false)
    assert.equal(links.matches({ ...other, wind: -.125 }), false)
    assert.equal(links.matches(applyPatch(other, addArm(other, 'gravity'))), false)
    assert.equal(links.matches(undone), false)
  })

  test('one XY undo survives either axis alternating between hand and linked follower', () => {
    for (const directFirst of [true, false]) {
      const base = connect(plain(), 'mist')
      const links = new m.EditLinks()
      const direct = {}
      let scene = base
      const move = patch => {
        links.record(scene, patch)
        scene = applyPatch(scene, patch)
        Object.assign(direct, patch)
        assert.ok(links.current(scene, direct))
      }
      if (directFirst) move({ mist: 32 })
      move({ octopusInput: 80 })
      move({ mist: 47 })
      move({ octopusInput: 15 })
      assert.notEqual(scene.mist, 47)
      assert.ok(links.current(scene, direct))
      const undo = links.include({ mist: 32, octopusInput: 50 })
      assert.deepEqual(applyPatch(scene, undo), base)
      assert.deepEqual(applyPatch(base, links.include(direct, 'after')), scene)
      assert.equal(links.current(applyPatch(scene, { mist: 81 }), direct), false)
    }
  })

  test('an arm that is also a macro target restores its exact pivot on either side', () => {
    const base = connect({ ...plain(), macro1: 50, macroMap: bank([{ ...dial, key: 'mist', home: 60 }]) }, 'mist')
    const links = new m.EditLinks()
    const edit = { octopusInput: 90 }
    links.record(base, edit)
    const driven = applyPatch(base, edit)
    assert.ok(links.current(driven, edit))
    const undo = links.include({ octopusInput: 50 })
    assert.equal(undo.macroMap, base.macroMap)
    assert.deepEqual(applyPatch(driven, undo), base)
    assert.deepEqual(applyPatch(base, links.include(edit, 'after')), driven)
    assert.equal(links.matches({ ...driven, macroMap: [] }), false)
  })

  test('cached editors track their linked values without repainting for unrelated settings', () => {
    const base = connect(plain(), 'mist', 'wind')
    const driven = new Set(['octopusInput']), child = new Set(['mist'])
    const deps = m.linkDependencies
    assert.deepEqual(deps(base, new Set(['gravity'])), [])
    assert.deepEqual(deps(base, driven), deps({ ...base, gravity: 21 }, driven))
    assert.notDeepEqual(deps(base, driven), deps({ ...base, mist: 17 }, driven))
    assert.notDeepEqual(deps(base, child), deps({ ...base, octopusInput: 12 }, child))
    assert.deepEqual(deps(base, child), deps({ ...base, wind: .32 }, child))
    const withBank = { ...base, macroMap: bank([{ ...dial, key: 'mist' }]) }
    for (const editor of [child, driven]) assert.notDeepEqual(deps(base, editor), deps(withBank, editor))
  })

  test('an unlinked edit cannot become a fresh input or destination on Undo', () => {
    const base = plain(), edit = { mist: 21 }, links = new m.EditLinks()
    links.record(base, edit)
    assert.equal(links.current(base, edit), false, 'a refused edit has no undo')
    const changed = applyPatch(base, edit)
    assert.ok(links.current(changed, edit))
    assert.deepEqual(links.include({ mist: base.mist }), { mist: 60 })
    assert.equal(links.matches(connect(changed, 'mist')), false)
    assert.equal(links.matches(connect(applyPatch(changed, setSource(changed, 'mist')), 'flow')), false)
    assert.ok(links.matches(connect(changed, 'wind')))
    assert.equal(links.matches({ ...changed, macroMap: bank([{ ...dial, key: 'mist' }]) }), false)
  })

  test('Octopus shares a trigger while an arm keeps a separate sidechain through input changes and removal', () => {
    const scene = {
      ...connect(plain(), 'mist', 'wind'),
      routes: { octopusInput: 16, mist: 16 },
      routeAmounts: { octopusInput: { 16: .4 }, mist: { 16: -.1 } },
      chainLanes: { octopusInput: 12, mist: 8 },
    }
    const sample = { value: 0, lane: id => id === 12 ? 1 : id === 8 ? .5 : 0 }
    const frame = modulate(scene, 0, sample)
    const shared = modulate({ ...scene, routes: { octopusInput: 16 } }, 0, sample)
    const [, low, high] = m.controls.mist
    const offset = (high - low) * .05
    assert.equal(frame.octopusInput, 90)
    assert.equal(frame.wind, shared.wind)
    assert.notEqual(shared.wind, scene.wind)
    assert.equal(frame.mist, shared.mist - offset)

    // A full-weight direct range replaces the arm movement at this target.
    const range = { min: 20, max: 60, scale: 1, curve: 1 }
    const absolute = modulate({ ...scene, routeRanges: { mist: { 16: range } },
      routeAmounts: { ...scene.routeAmounts, mist: { 16: 1 } } }, 0, sample)
    assert.equal(absolute.mist, 40)
    assert.equal(absolute.wind, shared.wind)

    const following = applyPatch(scene, setSource(scene, 'flow'))
    const removed = applyPatch(following, editArm(following, 'mist', null))
    for (const next of [following, removed]) {
      const live = modulate(next, 0, sample)
      assert.equal(live.octopusInput, 90)
      assert.equal(live.wind, scene.wind)
      assert.equal(live.mist, scene.mist - offset)
      assert.deepEqual(next.chainLanes, scene.chainLanes)
    }
  })


  test('Octopus wires eight unique arms without changing their current values', () => {
    const before = plain()
    const keys = ['mist', 'wind', 'gravity', 'elevation', 'flow', 'ambient', 'spray', 'viscosity']
    const s = connect(before, ...keys)
    assert.deepEqual(s.octopus.targets.map(t => t.key), keys)
    for (const key of keys) assert.equal(s[key], before[key])
    assert.equal(before.octopus.targets.length, 0)
    assert.deepEqual(addArm(s, 'audioSpray'), {})
    assert.deepEqual(setSource(s, 'mist'), {})
    const { targets } = s.octopus
    const invalid = (source, arms) => assert.throws(() => readOctopus({ source, targets: arms }))
    invalid('octopusInput', [...targets, targets[0]])
    invalid('wind', [targets[0], targets[0]])
    invalid('mist', [targets[0]])
    invalid('macro1', [])
    invalid('constructor', [])
    invalid('flow', Array(1))
    for (const key of ['terrainSeed', 'rateA', 'tempo', 'macro2', 'octopusInput'])
      invalid('flow', [{ key, low: 1, high: 2, at: 50, home: 1, curve: 1 }])
    for (const change of [{ curve: NaN }, { low: -1 }, { steps: 1 }, { scale: 'unknown' }])
      invalid('flow', [{ ...targets[0], ...change }])
  })

  test('every eligible dial survives attachment, source changes and travel in both directions', () => {
    const base = plain()
    const mist = addArm(base, 'mist').octopus
    const wind = addArm(base, 'wind').octopus
    let sources = 0, arms = 0
    for (const [key, [, low, high]] of Object.entries(m.controls)) {
      if (key !== 'octopusInput' && m.octopusSource(key)) {
        sources++
        // Provide only the fields the source change reads. Re-anchor at
        // both ends as well as the actual position of this dial.
        for (const value of [low, base[key], high]) {
          const scene = { mist: base.mist, wind: base.wind, [key]: value, octopus: key === 'mist' ? wind : mist }
          const wiring = readOctopus(setSource(scene, key).octopus)
          const [arm] = wiring.targets
          assert.equal(wiring.source, key)
          assert.equal(arm.home, scene[arm.key], key)
          assert.ok(Number.isFinite(arm.at) && arm.at >= 0 && arm.at <= 100, key)
        }
      }
      if (!m.octopusTarget(key, 'octopusInput')) continue
      arms++
      const [arm] = readOctopus(addArm(base, key).octopus).targets
      assert.equal(arm.home, base[key], key)
      for (const scale of m.macroScales) {
        const reversed = { ...arm, low: high, high: low, scale }
        const scene = { [key]: arm.home, octopusInput: 50, octopus: { source: 'octopusInput', targets: [reversed] } }
        for (const octopusInput of [0, 17, 50, 83, 100]) {
          const frame = { ...scene, octopusInput }
          m.playOctopus(scene, frame)
          const written = m.editOctopus(scene, { ...scene, octopusInput }, { octopusInput })
          const v = frame[key]
          assert.ok(Number.isFinite(v) && v >= low && v <= high, key + ' ' + scale)
          assert.equal(written[key], v, key + ' ' + scale)
          if (octopusInput === 50) assert.equal(v, arm.home, key)
        }
      }
    }
    assert.ok(sources > 0 && arms > 0)
    console.log('Octopus coverage', sources, 'scene inputs and', arms, 'destinations')
  })

  test('Octopus leaves listener volume alone in editors, files, deck patches and tour stops', () => {
    const s = plain()
    const master = { ...dial, key: 'audioLevel' }
    assert.deepEqual(setSource(s, master.key), {})
    assert.deepEqual(addArm(s, master.key), {})
    assert.ok(m.octopusSource('audioSpray') && m.octopusTarget('audioSpray', 'wind'))
    const mix = new m.Crossfader({ index: 0, settings: s }, 0).serialize()
    for (const octopus of [
      { source: 'audioLevel', targets: [] },
      { source: 'audioLevel', targets: [{ ...dial, key: 'mist' }] },
      { source: 'wind', targets: [master] },
    ]) {
      assert.throws(() => readOctopus(octopus))
      assert.throws(() => m.validateSettings({ ...s, octopus }))
      assert.throws(() => m.readTourPatch({ $mix: 1, octopus }))
      assert.throws(() => m.Crossfader.restore({ ...mix, b: { ...mix.b, patch: { ...mix.b.patch, octopus } } }))
    }
    // Published macro setups remain readable and editable on their own.
    const older = { ...s, macro1: 50, audioLevel: 50, macroMap: bank([master]) }
    delete older.octopus
    delete older.octopusInput
    const restored = m.validateSettings(older)
    assert.deepEqual(m.unpackMacros(m.packMacros(restored)).macroMap, older.macroMap)
    assert.equal(applyPatch(restored, { macro1: 100 }).audioLevel, 100)
  })

  test('one scene parameter drives reversed and forward arms, explicit edits set a new pivot', () => {
    const s = connect(plain(), 'mist', 'wind')
    const linked = applyPatch(s, setSource(s, 'flow'))
    const [mist, wind] = linked.octopus.targets
    const reverse = applyPatch(linked, editArm(linked, 'wind', { ...wind, high: wind.low, low: wind.high }))
    assert.equal(reverse.wind, s.wind)
    const high = applyPatch(reverse, { flow: 24 })
    assert.deepEqual([high.mist, high.wind], [mist.high, wind.low])
    const local = applyPatch(high, { flow: 12, mist: 88 })
    const back = applyPatch(applyPatch(local, { flow: 0 }), { flow: 12 })
    assert.equal(back.mist, 88)
    const hand = new Map([['mist', { valueIn: () => 113 }]])
    const held = applyPatch(back, { flow: 18 }, hand)
    assert.equal(held.mist, 88)
    assert.equal(held.octopus.targets[0].home, 88)
    assert.equal(held.octopus.targets[0].at, 75)
    const gone = applyPatch(back, editArm(back, 'mist', null))
    assert.equal(applyPatch(gone, { flow: 24 }).mist, 88)
    assert.equal(linked.mist, s.mist)
  })

  test('each arm keeps its own curve, steps and direction in edits and in playback', () => {
    let s = driven('mist', 'wind')
    const [mist, wind] = s.octopus.targets
    s = applyPatch(s, editArm(s, 'mist', { ...mist, curve: 2 }))
    s = applyPatch(s, editArm(s, 'wind', { ...wind, low: 4, high: -4, scale: 'Stairs', steps: 4 }))
    for (const [level, expected] of [[.5, [76, -2]], [.625, [85, -3]], [1, [124, -4]]]) {
      const saved = applyPatch(s, { octopusInput: 50 + 50 * level })
      const live = modulate(s, 0, level)
      assert.deepEqual([saved.mist, saved.wind], expected)
      assert.deepEqual([live.mist, live.wind], expected)
    }
  })

  test('detector, two LFOs, the child mapping and the manual hold each participate once', () => {
    const s = driven('mist')
    const [mist] = s.octopus.targets
    const peak = modulate(s, 0, 1)
    assert.equal(peak.mist, mist.high)
    assert.equal(s.mist, 60)
    assert.equal(m.hasMacroRoute(s, key => key === 'mist', 16), true)
    assert.equal(m.hasMacroRoute(s, key => key === 'mist', 1), false)
    const layered = {
      ...s, routes: { mist: 16, octopusInput: 3 }, routeAmounts: { mist: { 16: .1 }, octopusInput: { 1: .25, 2: .25 } },
      phaseA: 0, phaseB: 0, shapeA: 'Square', shapeB: 'Square', depthA: 100, depthB: 100,
      envelopeA: false, envelopeB: false, lfoClock: m.initialClock,
    }
    const expected = mist.high + 20
    assert.equal(modulate(layered, 0, 1).mist, expected)
    const hand = (key, amount) => ({ value: 1, held: () => new Map([[key, { valueIn: () => amount }]]) })
    assert.equal(modulate(layered, 0, hand('mist', 77)).mist, 77)
    assert.equal(modulate(layered, 0, hand('octopusInput', 50)).mist, 80)
    assert.equal(modulate(layered, 0, 1).mist, expected)
    assert.equal(m.renderSettings(layered, { signalTime: 0, time: 0 }, 1).mist, expected)
  })

  test('a macro feeding both input and arm gives the same result in an edit and in playback', () => {
    const s = {
      ...connect(plain(), 'mist', 'wind'), macro1: 50,
      macroMap: bank([dial, { ...dial, key: 'mist', home: 60, high: 10 }]),
      routes: { macro1: 16 }, routeAmounts: { macro1: { 16: .5 } },
    }
    const live = modulate(s, 0, 1)
    const edit = applyPatch(s, { macro1: 100 })
    assert.equal(edit.mist, s.octopus.targets[0].high)
    assert.deepEqual([edit.mist, edit.wind], [live.mist, live.wind])
    assert.equal(applyPatch(s, { macro1: 100, mist: 31 }).mist, 31)
    assert.equal(m.hasMacroRoute(s, key => key === 'wind', 16), true)
    const hand = new Map([['octopusInput', { valueIn: () => 83 }]])
    const held = applyPatch(s, { macro1: 100 }, hand)
    assert.equal(held.octopusInput, 50)
    assert.equal(held.wind, s.wind)
    assert.equal(held.mist, 10, 'the direct macro assignment still works')
  })

  test('a grain figure arm resolves before both direct and macro pitch followers', () => {
    const start = connect({ ...plain(), audioGrainStride: 1, audioGrainFigure: 0, spray: 0, mist: 0 }, 'audioGrainFigure')
    const s = {
      ...applyPatch(start, editArm(start, 'audioGrainFigure', { ...start.octopus.targets[0], high: 1 })),
      macro1: 0, macro2: 50, macroMap: bank([{ ...dial, key: 'mist', at: 0, home: 0 }], [dial]),
      chainLanes: { mist: 23, spray: 23, macro1: 23, macro2: 23 },
      routeAmounts: { spray: { 16: .5 }, octopusInput: { 16: .5 } },
    }
    // Figure 0 has a pitch at step 1, figure 1 has a rest. A macro feeding
    // the input reads the first, then both followers must read the second.
    for (const routes of [{ spray: 16, macro1: 16, octopusInput: 16 }, { macro2: 16, macro1: 16, spray: 16 }]) {
      const input = { value: 1, readTick: () => 1 }
      const out = modulate({ ...s, routes }, 0, input)
      assert.equal(out.audioGrainFigure, 1)
      assert.deepEqual([out.mist, out.spray], [0, 0])
      const held = modulate({ ...s, routes }, 0, {
        ...input, held: () => new Map([['audioGrainFigure', { valueIn: () => 0 }]]),
      })
      assert.deepEqual([held.mist, held.spray], [79, 79])
    }
  })

  test('a reused control frame releases the previous arm output when the source returns home', () => {
    const s = driven('mist')
    const values = []
    let reads = 0
    const sim = {
      time: 0, signalTime: 0,
      advance(dt, frame) {
        values.push(frame.mist)
        this.time += dt
        this.signalTime += dt
        return 1
      },
    }
    m.advanceLive(sim, .035, s, s, { get value() { return reads++ ? 0 : 1 } })
    assert.ok(values.includes(s.octopus.targets[0].high))
    assert.equal(values.at(-1), s.mist)
  })

  test('rock holds the live lip on either side of Octopus, leaving hand edits and other arms free', () => {
    const rock = {
      ...plain(), space: 'Gorge', region: 'Cedar ravine', pattern: 'None', waterfallShape: 'Curtain',
      hardFloor: false, riverEnabled: false, slideRun: 3, lip: 1, audioBreakKick: 50,
    }
    const fromLip = connect(applyPatch(rock, setSource(rock, 'lip')), 'wind', 'audioBreakKick')
    const routed = {
      ...fromLip, shapeA: 'Square', depthA: 100, phaseA: 0, envelopeA: false, lfoClock: m.initialClock,
      routes: { lip: 17 }, chainLanes: { lip: 33 },
    }
    // Neither the pictured width nor its pre-picture LFO can move an arm.
    const readings = s => [s.lip, s.wind, s.audioBreakKick]
    assert.deepEqual(readings(modulate(routed, 0, 1)), [1, 0, 50])
    const manual = applyPatch(fromLip, { lip: m.controls.lip[2] })
    assert.ok(manual.wind > 0 && manual.audioBreakKick > 50)
    assert.deepEqual(readings(modulate({ ...routed, slideRun: 0 }, 0, 1)), readings(manual))

    // Cutting the last route while the input is pressed keeps the sibling
    // moving at the captured value, without lifting the lip off its rock.
    const toLip = connect(rock, 'lip', 'wind')
    const held = { held: () => new Map([['octopusInput', { valueIn: () => 100 }]]) }
    const end = applyPatch(toLip, { octopusInput: 100 })
    assert.ok(end.lip > 1 && end.wind > 0)
    const clock = { time: 0, signalTime: 0 }
    for (const s of [toLip, { ...toLip, routes: { octopusInput: 1 } }]) {
      const frame = m.renderSettings(s, clock, held)
      assert.deepEqual([frame.octopusInput, frame.lip, frame.wind], [100, 1, end.wind])
    }
    assert.equal(modulate({ ...toLip, slideRun: 0 }, 0, held).lip, end.lip)
  })

  test('picture sensors cannot bypass the score restriction through a linked visual input', () => {
    const s = { ...driven('mist', 'audioTempo'), chainLanes: { octopusInput: 33 } }
    const live = modulate(s, 0, 1)
    assert.equal(live.mist, s.octopus.targets[0].high)
    assert.equal(live.audioTempo, s.audioTempo)
    assert.equal(m.automated(s, 'audioTempo'), false)
    assert.equal(m.automated(s, 'mist'), true)
  })

  test('all four oscillators reach a score arm independently of a picture on the same input', () => {
    const s = connect({ ...plain(), audioTempo: 100, lfoClock: m.initialClock }, 'mist', 'audioTempo')
    for (const id of m.channels) Object.assign(s, {
      ['shape' + id]: 'Square', ['phase' + id]: 0, ['depth' + id]: 100, ['envelope' + id]: false,
    })
    s.routes = { octopusInput: 31 }
    s.chainLanes = { octopusInput: 33 }
    s.routeAmounts = { octopusInput: { 1: .0625, 2: .0625, 4: .0625, 8: .0625, 16: -.25 } }
    let reads = 0
    const both = modulate(s, 0, { value: 0, lane: () => { reads++; return 1 } })
    const alone = modulate({ ...s, routes: { octopusInput: 15 } }, 0)
    assert.equal(reads, 1)
    assert.equal(both.octopusInput, 50, 'the picture cancels the LFOs on the visual input')
    assert.equal(both.mist, s.mist)
    assert.equal(alone.octopusInput, 75)
    assert.equal(both.audioTempo, alone.audioTempo)
    assert.ok(both.audioTempo > s.audioTempo)
  })

  test('a silent arm stays automated when choosing an instrument sound or editing its rack', () => {
    const base = { ...plain(), effectChains: {}, audioCity: 0, audioGlueMix: 0 }
    const s = connect(base, 'audioCity', 'audioGlueMix')
    const routed = { ...s, routes: { octopusInput: 16 } }
    assert.equal(m.silent(s, 'audioCity'), true)
    assert.deepEqual(m.arrive(routed, 'audioCity', '', { audioCityTone: 25 }), { audioCityTone: 25 })
    assert.ok(m.editRack(routed, 'Master', { add: 'Reverb' }).effectChains.Master.includes('Glue'))
    const blocked = { ...routed, chainLanes: { octopusInput: 33 } }
    assert.equal(m.silent(blocked, 'audioCity'), true)
    assert.ok(!m.rackOrder(blocked, 'Master').includes('Glue'))
    const detector = connect(plain(), 'audioGlueSource')
    const next = editArm(detector, 'audioGlueSource', { ...detector.octopus.targets[0], home: 1.5 })
    assert.equal(next.audioGlueSource, 2)
    assert.deepEqual(m.validateSettings(applyPatch(detector, next)).octopus, next.octopus)
  })

  test('scene warnings follow a routed lightning arm through a macro or a morph', () => {
    const s = connect({ ...plain(), lightning: 0, depthA: 0 }, 'lightning')
    assert.equal(m.sceneFlashes(s), false)
    assert.equal(m.sceneFlashes({ ...s, routes: { octopusInput: 16 } }), true)
    assert.equal(m.sceneFlashes({ ...s, routes: { macro1: 1 }, macroMap: bank([dial]) }), true)
    const still = { ...s, routes: { octopusInput: 1 } }
    assert.equal(m.sceneFlashes(still), false)
    assert.equal(m.morphFlashes(still, { ...s, depthA: 60 }), true)
  })

  test('a quiet route cannot round a fractional input into lightning or a restricted score arm', () => {
    const arm = { key: 'lightning', at: .5, low: 100, high: 0, home: 0, curve: 1 }
    const to = { ...plain(), mist: 0, lightning: 0, depthA: 0, phaseA: 0, shapeA: 'Square', envelopeA: false }
    const from = { ...to, mist: 1, routes: { mist: 1 }, octopus: { source: 'mist', targets: [arm] } }
    assert.equal(m.morphFlashes(from, to), false)
    const frame = m.morph(from, to, .75, false)
    assert.equal(frame.mist, .15625)
    const range = (min, max) => ({ min, max, scale: 1, curve: 1 })
    const fixed = range(frame.mist, frame.mist)
    for (const s of [
      frame,
      { ...frame, depthA: 100, routeAmounts: { mist: { 1: 0 } } },
      { ...frame, routes: { mist: 3 }, routeRanges: { mist: { 1: fixed, 2: fixed } },
        routeAmounts: { mist: { 1: .4, 2: .8 } } },
    ]) {
      assert.equal(m.sceneFlashes(s), false)
      const live = modulate(s, 0)
      assert.deepEqual([live.mist, live.lightning], [frame.mist, 0])
    }
    // At zero depth an absolute range still selects its midpoint.
    assert.equal(modulate({ ...frame, routeRanges: { mist: { 1: range(0, 5) } } }, 0).mist, 3)
    assert.equal(modulate({ ...frame, depthA: 100, routeAmounts: { mist: { 1: .01 } } }, 0).mist, 2)
    const picture = {
      ...frame, audioBreakKick: 0, routes: { mist: 16 }, chainLanes: { mist: 33 },
      octopus: { source: 'mist', targets: [{ ...arm, key: 'audioBreakKick' }] },
    }
    const live = modulate(picture, 0, 1)
    assert.deepEqual([live.mist, live.audioBreakKick], [200, 0])
  })

  test('a shared A/B mix keeps both devices and modulation starts at the blended arm value', async () => {
    const a = driven('wind')
    const b = connect({ ...plain(), wind: 2, octopusInput: 80 }, 'mist')
    const mix = new m.Crossfader({ index: 0, settings: a }, 0)
    mix.seek(1)
    mix.edit(b)
    mix.seek(.5)
    const frame = mix.frame().settings
    const live = modulate(frame, 0, .001)
    assert.ok(live.wind > frame.wind && live.wind - frame.wind < .01)
    assert.equal(live.wind, applyPatch(frame, { octopusInput: live.octopusInput }).wind)
    const file = m.sceneJSON(frame, new m.CameraRig(), new m.Simulation(), 0, mix.serialize())
    const hash = new URL(await m.shareURL(file, m.playSite)).hash
    const loaded = m.Crossfader.restore(JSON.parse(await m.readShare(hash)).crossfader)
    assert.deepEqual(loaded.slot('A').settings.octopus, a.octopus)
    assert.deepEqual(loaded.slot('B').settings.octopus, b.octopus)
    assert.equal(modulate(loaded.slot('A').settings, 0, 1).wind, a.octopus.targets[0].high)
  })

  test('Octopus follows the published 1.16 settings and keeps its two fields together', () => {
    // Measured against 771da54d2. Other releases can add fields before the
    // device ships, so reserve the published prefix without fixing the tail.
    const settings = m.settingNames, dials = Object.keys(m.controls)
    const input = settings.indexOf('octopusInput')
    assert.ok(input >= 12_138)
    assert.equal(settings[input + 1], 'octopus')
    assert.ok(dials.indexOf('octopusInput') >= 11_976)
    assert.ok(!dials.includes('octopus'))
  })

  test('exporting a tour treats a fresh copy of the empty Octopus like the default', () => {
    const exportSettings = octopus => JSON.parse(JSON.stringify({ settings: { octopus } }, m.skipUnused)).settings
    const empty = structuredClone(m.defaults.octopus)
    assert.deepEqual(exportSettings(empty), exportSettings(m.defaults.octopus))
    assert.deepEqual(exportSettings(empty), {})
    for (const octopus of [{ ...empty, source: 'flow' }, connect(plain(), 'mist', 'wind').octopus]) {
      assert.deepEqual(exportSettings(octopus), { octopus })
    }
  })

  test('scene and tour settings round-trip the input and all assignments, old scenes get an empty device', () => {
    const s = applyPatch(connect(plain(), 'mist', 'wind'), { octopusInput: 74 })
    const json = value => JSON.parse(JSON.stringify(value))
    for (const restored of [m.validateSettings(json(s)), m.readTourPatch(json(m.presetPatch(0, s)))]) {
      assert.deepEqual(restored.octopus, s.octopus)
      assert.equal(restored.octopusInput, 74)
    }
    const older = json(s)
    delete older.octopus
    delete older.octopusInput
    const restored = m.validateSettings(older)
    assert.equal(restored.octopusInput, 50)
    assert.deepEqual(restored.octopus, { source: 'octopusInput', targets: [] })
    assert.throws(() => m.readTourPatch({ $mix: 1, octopus: { source: 'mist', targets: s.octopus.targets } }))
  })

  test('both direct and macro followers hear the held or routed drum accent in the same sample', () => {
    const start = connect({
      ...plain(), audioBreakKick: 100, audioBreakShift: 0, audioBreakPattern: 0, audioBreakVelocity1: 100,
      mist: 0, spray: 0, macro1: 0, macro2: 50,
    }, 'audioBreakKick')
    const s = {
      ...applyPatch(start, editArm(start, 'audioBreakKick', { ...start.octopus.targets[0], high: 0 })),
      macroMap: bank([{ ...dial, key: 'mist', home: 0, at: 0 }], [dial]),
      chainLanes: { macro1: 30, macro2: 30, spray: 30 },
      routeAmounts: { spray: { 16: .5 }, macro2: { 16: .5 }, audioBreakKick: { 1: .1 } },
      shapeA: 'Square', depthA: 100, phaseA: 0, envelopeA: false, lfoClock: m.initialClock,
    }
    // The initial kick opens the input. The arm then closes the kick,
    // leaving only the trim's own LFO (+12 on a 0–120 scale).
    for (const routes of [{ macro1: 16, macro2: 16, spray: 16, audioBreakKick: 1 },
      { audioBreakKick: 1, spray: 16, macro2: 16, macro1: 16 }]) {
      let reads = 0
      const input = { value: 0, readTick: () => { reads++; return 0 } }
      const live = modulate({ ...s, routes }, 0, input)
      assert.equal(reads, 1)
      assert.deepEqual([live.octopusInput, live.audioBreakKick, live.mist, live.spray], [100, 12, 12, 12])
      const held = modulate({ ...s, routes }, 0, {
        ...input, held: () => new Map([['audioBreakKick', { valueIn: () => 67 }]]),
      })
      assert.deepEqual([held.audioBreakKick, held.mist, held.spray], [67, 67, 67])
      assert.equal(s.audioBreakKick, 100)
    }
  })

  const scores = () => ({
    ...plain(), audioTempo: 120, audioGrainFigure: 0, audioGrainStride: 1, mist: 0, macro1: 0,
    audioBreakPattern: 0, audioBreakKick: 100, audioBreakShift: 0, audioBreakVelocity1: 100, audioBreakFall: 100,
    shapeA: 'Square', phaseA: 0, depthA: 100, envelopeA: false, lfoClock: m.initialClock,
  })

  test('a kick edit redraws a paused picture when its sidechain reaches mist through a sound control', () => {
    const base = { ...scores(), audioRoar: 25, mist: 50 }
    const source = applyPatch(base, setSource(base, 'audioRoar'))
    const s = {
      ...connect(source, 'mist'), routes: { audioRoar: 16 }, chainLanes: { audioRoar: 30 },
      routeAmounts: { audioRoar: { 16: .5 } },
    }
    const patch = { audioBreakKick: 0 }
    const loud = modulate(s, 0)
    const quiet = modulate(applyPatch(s, patch), 0)
    assert.ok(loud.audioRoar > quiet.audioRoar)
    assert.ok(loud.mist > quiet.mist)
    assert.equal(m.isolatedAudioEdit(s, patch), false)
    assert.equal(m.isolatedAudioEdit({ ...s, routes: {} }, patch), true)
    const sound = connect(source, 'audioSpray')
    assert.equal(m.isolatedAudioEdit({ ...s, octopus: sound.octopus }, patch), true)
  })

  test('a kick closed by an arm leaves the grain figure alone, through a route or a master', () => {
    const start = connect(scores(), 'audioBreakKick')
    const closed = applyPatch(start, editArm(start, 'audioBreakKick', { ...start.octopus.targets[0], high: 0 }))
    for (const key of ['audioGrainFigure', 'macro1']) {
      const s = {
        ...closed, macroMap: bank([{ ...dial, key: 'audioGrainFigure', at: 0, home: 0, high: 1 }]),
        chainLanes: { [key]: 30, mist: 23 }, routeAmounts: { mist: { 16: .5 }, audioGrainFigure: { 16: .2 } },
      }
      for (const routes of [{ [key]: 16, mist: 16, octopusInput: 1 }, { octopusInput: 1, mist: 16, [key]: 16 }]) {
        const frame = modulate({ ...s, routes }, 0)
        assert.deepEqual([frame.audioBreakKick, frame.audioGrainFigure, frame.mist], [0, 0, 50])
        const held = modulate({ ...s, routes }, 0, { held: () => new Map([['audioBreakKick', { valueIn: () => 100 }]]) })
        assert.deepEqual([held.audioBreakKick, held.audioGrainFigure, held.mist], [100, 1, 79])
      }
    }
  })

  test('a deferred master still precedes an overlapping arm and the figure’s own LFO', () => {
    let start = connect(scores(), 'audioBreakKick', 'audioGrainFigure')
    for (const [i, high] of [0, 2].entries()) {
      const target = start.octopus.targets[i]
      start = applyPatch(start, editArm(start, target.key, { ...target, high }))
    }
    const s = {
      ...start, macroMap: bank([{ ...dial, key: 'audioGrainFigure', at: 0, home: 0, high: 1 }]),
      routes: { audioGrainFigure: 1, macro1: 16, octopusInput: 1, mist: 16 },
      chainLanes: { macro1: 30, mist: 23 }, routeAmounts: { audioGrainFigure: { 1: .2 }, mist: { 16: .5 } },
    }
    const live = modulate(s, 0)
    // The closed kick puts the macro at zero. The arm selects figure
    // two, then the direct route adds one. Figure three opens at −12.
    assert.deepEqual([live.macro1, live.audioGrainFigure, live.mist], [0, 3, 0])
  })

  test('grain pitch can drive the kit, but a reciprocal pair reads the two written scores', () => {
    const base = scores()
    const open = modulate({
      ...base, audioBreakKick: 0, routes: { mist: 16, audioBreakKick: 16, audioGrainFigure: 1 },
      chainLanes: { audioBreakKick: 23, mist: 30 }, routeAmounts: { audioGrainFigure: { 1: .2 }, mist: { 16: .5 } },
    }, 0)
    // Figure one starts seven semitones up. Its pitch lane is 19/24.
    assert.deepEqual([open.audioGrainFigure, open.audioBreakKick, open.mist], [1, 95, 95])
    for (const routes of [{ audioGrainFigure: 16, audioBreakKick: 16 }, { audioBreakKick: 16, audioGrainFigure: 16 }]) {
      const live = modulate({
        ...base, routes, chainLanes: { audioGrainFigure: 30, audioBreakKick: 23 },
        routeAmounts: { audioGrainFigure: { 16: .12 }, audioBreakKick: { 16: -.5 } },
      }, 0)
      assert.deepEqual([live.audioGrainFigure, live.audioBreakKick], [1, 70])
    }
  })

  test('a score dial on Octopus only closes a feedback loop when the score feeds it', () => {
    const base = {
      ...scores(), audioPitch: 0, macro1: 50,
      macroMap: bank([{ ...dial, key: 'audioPitch', low: -24, home: 0, high: 24 }]),
      octopus: { source: 'audioPitch', targets: [{ ...dial, key: 'audioBreakKick', home: 100, high: 0 }] },
      chainLanes: { audioGrainFigure: 30 },
      routeAmounts: { audioGrainFigure: { 16: .2 }, audioBreakKick: { 1: -1 } },
    }
    // An idle Transpose leaves the kick to its own LFO. A moving
    // Transpose can close the kick through the arm instead.
    for (const key of ['audioBreakKick', 'audioPitch', 'macro1']) {
      for (const routes of [{ [key]: 1, audioGrainFigure: 16 }, { audioGrainFigure: 16, [key]: 1 }]) {
        const live = modulate({ ...base, routes }, 0)
        assert.deepEqual([live.audioBreakKick, live.audioGrainFigure], [0, 0], key)
      }
    }
    for (const key of ['audioPitch', 'macro1']) {
      // A zeroed sidechain on the same dial leaves the LFO in charge.
      const quiet = modulate({
        ...base, routes: { [key]: 17, audioGrainFigure: 16 }, chainLanes: { ...base.chainLanes, [key]: 30 },
        routeAmounts: { ...base.routeAmounts, [key]: { 16: 0 } },
      }, 0)
      assert.deepEqual([quiet.audioPitch, quiet.audioBreakKick, quiet.audioGrainFigure], [24, 0, 0], key)
      // Now the kick itself drives Transpose, directly or via the fader.
      // That return edge hears the written strike. Mist hears the closed kit.
      const live = modulate({
        ...base, routes: { [key]: 16, mist: 16 }, chainLanes: { [key]: 30, mist: 30 },
      }, 0)
      assert.deepEqual([live.audioPitch, live.audioBreakKick, live.mist], [24, 0, 0], key)
    }
  })

  test('a reciprocal score link through an arm reads written notes, but followers hear the result', () => {
    for (const [arm, high, other, lane, amount, inputLane, result] of [
      ['audioBreakKick', 0, 'audioGrainFigure', 30, .12, 23, [75, 50, 1, 79, 50]],
      ['audioGrainFigure', 5, 'audioBreakKick', 23, -.5, 30, [100, 70, 5, 50, 70]],
    ]) {
      const start = connect({ ...scores(), spray: 0, macro1: 50, macroMap: bank([dial]) }, arm)
      const base = applyPatch(start, editArm(start, arm, { ...start.octopus.targets[0], high }))
      // At step zero the written kick is 100% and grain pitch is 12/24.
      // Both the dial itself and a macro feeding it must read those values.
      for (const key of ['octopusInput', 'macro1']) for (const routes of [
        { [key]: 16, [other]: 16, mist: 16, spray: 16 },
        { spray: 16, mist: 16, [other]: 16, [key]: 16 },
      ]) {
        const scene = {
          ...base, routes, chainLanes: { [other]: lane, [key]: inputLane, mist: 23, spray: 30 },
          routeAmounts: { [other]: { 16: amount }, [key]: { 16: .5 }, mist: { 16: .5 }, spray: { 16: .5 } },
        }
        let reads = 0
        const live = modulate(scene, 0, { readTick(surface) { assert.equal(surface, scene); reads++; return 0 } })
        assert.equal(reads, 1)
        assert.deepEqual([live.octopusInput, live.audioBreakKick, live.audioGrainFigure, live.mist, live.spray], result)
      }
    }
  })

  test('only the return path reads written notes when a macro and the input follow different scores', () => {
    const start = connect({ ...scores(), macro1: 50, macroMap: bank([dial]) }, 'audioBreakKick')
    const base = applyPatch(start, editArm(start, 'audioBreakKick', { ...start.octopus.targets[0], high: 0 }))
    for (const [macro1, octopusInput] of [[23, 30], [30, 23]]) {
      const scene = {
        ...base, routes: { audioGrainFigure: 16, macro1: 16, octopusInput: 16 },
        chainLanes: { audioGrainFigure: 30, macro1, octopusInput },
        routeAmounts: { audioGrainFigure: { 16: .12 }, macro1: { 16: .25 }, octopusInput: { 16: .25 } },
      }
      const live = modulate(scene, 0, { held: () => new Map([['audioBreakVelocity1', { valueIn: () => 50 }]]) })
      // The grain return hears written pitch 12/24. The kick path hears
      // the held half-strength beat. Each adds 12.5 to the input.
      assert.deepEqual([live.macro1, live.octopusInput, live.audioBreakKick], [62.5, 75, 50])
    }
  })

  test('a delayed frame walks direct and macro score followers from the first interval', () => {
    const s = {
      ...scores(), spray: 0, macroMap: bank([{ ...dial, key: 'mist', at: 0, home: 0 }]),
      routes: { spray: 16, macro1: 16 }, chainLanes: { spray: 30, macro1: 30 }, routeAmounts: { spray: { 16: .5 } },
    }
    const trace = (first, input) => {
      const values = []
      const sim = { time: 0, signalTime: 0, advance(dt, frame) {
        values.push([frame.spray, frame.mist])
        this.time += dt
        this.signalTime += dt
        return 1
      } }
      m.advanceLive(sim, .1, s, first, input)
      return values
    }
    let reads = 0
    const end = modulate(s, .1)
    const heard = trace(end, { readTick: () => { reads++; return .8 } })
    assert.equal(reads, 1)
    assert.deepEqual(heard[0], [100, 100])
    assert.ok(heard.at(-1)[0] < 5)
    assert.deepEqual(heard, trace())

    // Playback already queued the last pair at 60 BPM. The scene says
    // 120 now, but a changing tap must not move the clock between arms.
    let captures = 0
    const scheduled = trace(end, {
      readPulse(scene) {
        assert.equal(scene, s)
        captures++
        return ago => .4 - 4 * ago
      },
      readTick: () => assert.fail('do not poll the transport twice'),
    })
    assert.equal(captures, 1)
    assert.equal(scheduled.length, heard.length)
    for (const [i, pair] of scheduled.entries()) {
      const live = modulate(s, i / 120, { readTick: () => i / 30 })
      assert.ok(Math.abs(pair[0] - live.spray) < 1e-8)
      assert.ok(Math.abs(pair[1] - live.mist) < 1e-8)
    }
    assert.ok(scheduled.at(-1)[0] > heard.at(-1)[0])
    const partial = trace(end, { readPulse: () => ago => ago > .05 ? undefined : .8 - 4 * ago })
    assert.deepEqual(partial[0], heard[0], 'the oldest interval predates the audio history')
    assert.notDeepEqual(partial.at(-1), heard.at(-1))
  })

  test('a drum or grain lane clocking an LFO integrates every interval, including a single late frame', () => {
    for (const lane of [23, 30]) {
      const patch = {
        ...plain(), audioTempo: 120, audioGrainStride: 1, audioGrainFigure: 1,
        audioBreakPattern: 0, audioBreakKick: 100, audioBreakVelocity1: 100, audioBreakShift: 0, audioBreakFall: 100,
        lfoClock: m.initialClock, syncA: false, rateA: 1, routes: { rateA: 16 },
        chainLanes: { rateA: lane }, routeAmounts: { rateA: { 16: .25 } },
      }
      const byTick = { ...patch }
      for (let tick = 0; tick < 30; tick++) modulate(byTick, tick / 120)
      const expected = modulate(byTick, .25).lfoClock.cycles[0]
      assert.ok(expected > .25)
      for (const input of [0, { value: 0, readTick: () => 2 }]) {
        const out = modulate({ ...patch }, .25, input)
        assert.ok(Math.abs(out.lfoClock.cycles[0] - expected) < 1e-10, 'lane ' + lane)
      }
      const sim = { time: 0, signalTime: 0, advance(dt) { this.time += dt; this.signalTime += dt; return 1 } }
      const delayed = { ...patch }
      for (const end of [.1, .2, .25]) {
        m.advanceLive(sim, end - sim.signalTime, delayed, delayed, { value: 0, readTick: () => end * 8 })
      }
      assert.ok(Math.abs(modulate(delayed, .25).lfoClock.cycles[0] - expected) < 1e-10, 'control grid ' + lane)
    }

    const clock = () => ({
      ...scores(), syncA: false, rateA: 1, routes: { rateA: 16 },
      chainLanes: { rateA: 30 }, routeAmounts: { rateA: { 16: .25 } },
    })
    // At .1 the straight beat is .4. Extrapolating with the new 120 BPM
    // tempo would miss the first half of the sounding kick.
    const played = modulate(clock(), .1, { readPulse: () => ago => .4 - 4 * ago })
    const estimated = modulate(clock(), .1, { readTick: () => .4 })
    assert.ok(played.lfoClock.cycles[0] > estimated.lfoClock.cycles[0])
  })

  test('feedback catch-up never resamples a detector connected only to a direct macro', () => {
    const s = {
      ...connect(plain(), 'mist'), macroMap: bank([dial]), macro1: 50, lfoClock: m.initialClock,
      routes: { rateA: 1, macro1: 16 }, routeAmounts: { macro1: { 16: .5 } },
    }
    let reads = 0
    const out = modulate(s, 1, { get value() { reads++; return 1 } })
    assert.equal(reads, 1)
    assert.equal(out.mist, s.octopus.targets[0].high)
  })
}
