import assert from 'node:assert/strict'
import { test } from 'node:test'

// Share the real scene, route engine and codec with the existing macro suite.
export function octopusChecks(m) {
  const { addArm, editArm, setSource, applyPatch, modulate, readOctopus } = m
  const plain = () => ({
    ...m.preset(0), flow: 12, mist: 60, wind: 0, octopusInput: 50, macroMap: [],
    routes: {}, routeAmounts: {}, routeRanges: {}, chainLanes: {},
  })
  const connect = (scene, ...keys) => keys.reduce((s, key) => applyPatch(s, addArm(s, key)), scene)
  const driven = (...keys) => ({
    ...connect(plain(), ...keys), routes: { octopusInput: 16 }, routeAmounts: { octopusInput: { 16: .5 } },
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
    for (const key of ['terrainSeed', 'rateA', 'tempo', 'macro2', 'octopusInput'])
      invalid('flow', [{ key, low: 1, high: 2, at: 50, home: 1, curve: 1 }])
    for (const change of [{ curve: NaN }, { low: -1 }, { steps: 1 }, { scale: 'unknown' }])
      invalid('flow', [{ ...targets[0], ...change }])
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

  test('picture sensors cannot bypass the score restriction through a linked visual input', () => {
    const s = { ...driven('mist', 'audioTempo'), chainLanes: { octopusInput: 33 } }
    const live = modulate(s, 0, 1)
    assert.equal(live.mist, s.octopus.targets[0].high)
    assert.equal(live.audioTempo, s.audioTempo)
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
}
