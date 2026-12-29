import assert from 'node:assert/strict'
import { test } from 'node:test'

export function stripOwnershipTests(m) {
  const tracks = [...m.channelIds, 'Master']
  const utility = m.soundPrograms.find(item => item.name === 'Reset strips and returns')
  const recall = (s, program = utility) => m.recallRecipe(program, s, { recipes: m.soundPrograms })

  test('mixer ownership covers every rack address, add operation and return tape preset', () => {
    const seen = new Set()
    for (const id of tracks) {
      const ports = m.deviceKeys(id)
      const local = new Set(Object.values(ports))
      for (const [field, key] of Object.entries(ports)) {
        assert.ok(!seen.has(key), `${id} shares ${key}`)
        seen.add(key)
        const [, min, max] = m.controls[key]
        assert.ok(m.defaults[key] >= min && m.defaults[key] <= max, key)
        assert.equal(m.bindingDefault(key), m.defaults[key], key)
        const owner = m.insertOwners.get(key)
        assert.equal(owner.id, id, key)
        assert.equal(owner.key, field, key)
        assert.deepEqual(m.mixerAddress(key), { track: id, device: owner.device }, key)
      }
      const s = { ...m.defaults, effectChains: { [id]: [] } }
      for (const add of m.availableEffects(id)) {
        const enabled = m.hostEnabled(id, add)
        assert.equal(enabled({}), enabled(s), `${id} ${add} defaults`)
        const { effectChains, ...changes } = m.editRack(s, id, { add })
        assert.deepEqual(effectChains, { [id]: [add] })
        assert.equal(enabled(changes), true, `${id} ${add} activated`)
        if (add === 'EQ+') {
          assert.deepEqual(Object.keys(changes), ['vintageFX'])
          assert.deepEqual(Object.keys(changes.vintageFX), [id])
          assert.deepEqual(Object.keys(changes.vintageFX[id]), ['EQ+'])
          assert.equal(changes.vintageFX[id]['EQ+'].on, true)
          assert.equal(m.processorRoute(id)(changes, add), true)
          assert.equal(m.processorRoute(id)(changes, add, false), false)
          continue
        }
        for (const [key, value] of Object.entries(changes)) {
          assert.ok(local.has(key), `${id} ${add} wrote ${key}`)
          assert.equal(m.insertOwners.get(key).device, add, key)
          const [, min, max] = m.controls[key]
          assert.ok(value >= min && value <= max, key)
        }
      }
      if (m.isReturn(id)) {
        assert.equal(ports.audioTapeMix, undefined)
        for (const { patch } of m.tapePresets) {
          const actual = m.localPatch(id, m.tapePatch('Tape', patch))
          assert.deepEqual(actual, { ...m.tapePatch(id, patch), [`audio${id}HeadBypass`]: 0 })
        }
      }
    }
    for (const key of m.insertOwners.keys()) assert.ok(seen.has(key), key)
  })

  test('mixer ownership restricts individual resets and their union to the exact registered defaults', () => {
    const s = m.defaults
    const all = {}
    for (const id of m.channelIds) {
      const expected = {}
      for (const [key, { id: owner }] of m.insertOwners) if (owner === id) expected[key] = s[key]
      for (const registry of [m.mixerOwners, m.analog.owners]) {
        for (const [key, owner] of registry) if (owner === id) expected[key] = s[key]
      }
      if (m.isReturn(id)) {
        for (const key of m.tapeKeys) if (m.tapeLane(key) === id) expected[key] = s[key]
        Object.assign(expected, m.resetReturn(id))
        if (id === 'TapeB') Object.assign(expected, m.reverbDefaults)
      }
      const { effectChains, vintageEQ, vintageFX, ...actual } = m.resetChannels(s, id)
      assert.deepEqual(actual, expected, id)
      Object.assign(all, expected)
    }
    assert.deepEqual(utility.patch, all)
    assert.deepEqual(recall(s), { ...all, effectChains: {}, vintageEQ: null, vintageFX: null })
    const master = new Set([...Object.values(m.deviceKeys('Master')), ...Object.values(m.analogKeys('Master')),
      ...Object.keys(m.limiter.defaults), 'audioLevel'])
    for (const program of m.soundPrograms) {
      for (const key of Object.keys(recall(s, program))) assert.ok(!master.has(key), `${program.name} wrote ${key}`)
    }
  })

  test('mixer ownership keeps linked controls outside the reset in place and leaves the arms usable', () => {
    const source = 'audioMixFieldPan'
    let s = { ...m.preset(0), [source]: -50, audioMixFieldMid: 4, audioMixBirdsMid: 3,
      audioEqCGain: 5, audioRoar: 30, macroMap: [], octopus: m.defaults.octopus }
    s = m.applyPatch(s, m.setSource(s, source))
    for (const key of ['audioEqCGain', 'audioMixFieldMid', 'audioMixBirdsMid', 'audioRoar'])
      s = m.applyPatch(s, m.addArm(s, key))
    assert.equal(s.octopus.targets.length, 4)
    assert.notEqual(m.applyPatch(s, { [source]: 0 }).audioEqCGain, 5)
    for (const single of [true, false]) {
      const patch = single ? m.resetChannels(s, 'Field') : recall(s)
      assert.ok(!Object.hasOwn(patch, 'audioEqCGain'))
      const result = m.applyPatch(s, patch)
      assert.equal(result[source], 0)
      assert.equal(result.audioEqCGain, 5)
      assert.equal(result.audioRoar, 30)
      assert.equal(result.audioMixFieldMid, 0)
      assert.equal(result.audioMixBirdsMid, single ? 3 : 0)
      assert.equal(result.octopus.targets.length, 4)
      assert.notEqual(m.applyPatch(result, { [source]: 50 }).audioEqCGain, 5)
    }
  })

  test('mixer ownership restores racks and room without reviving parked inserts or dropping Master boards', () => {
    const unit = m.vintageUnits[0]
    const board = { id: unit.id, on: true, values: m.starting(unit) }
    for (const Master of [[], ['EQ', 'Comb']]) {
      const s = {
        ...m.preset(0), audioRoom: 6, audioTail: 2.5, audioLowCut: 150, audioDamping: 2500,
        audioFxMasterCombPitch: 40, audioFxFieldVentBypass: 1, audioFxFieldVentMix: 0,
        audioFxTapeBMistBypass: 1, audioFxTapeBMistMix: 0, audioReturnReverbBypass: 1,
        effectChains: { Field: ['FUMAR0LE'], TapeB: ['MISTBANK'], Master },
        vintageEQ: { Field: board, Master: board }, vintageFX: { TapeB: { MISTBANK: board }, Master: { EQ: board } },
      }
      const single = m.resetChannels(s, 'Field')
      assert.deepEqual(single.effectChains, { TapeB: ['MISTBANK'], Master })
      assert.deepEqual(single.vintageEQ, { Master: board })
      assert.deepEqual(single.vintageFX, s.vintageFX)
      const result = m.applyPatch(s, recall(s))
      assert.deepEqual(result.effectChains, { Master })
      assert.deepEqual(result.vintageEQ, { Master: board })
      assert.deepEqual(result.vintageFX, { Master: { EQ: board } })
      assert.equal(result.audioFxMasterCombPitch, 40)
      assert.ok(!m.rackOrder(result, 'Field').includes('FUMAR0LE'))
      assert.ok(!m.rackOrder(result, 'TapeB').includes('MISTBANK'))
      for (const [key, value] of Object.entries(m.reverbDefaults)) assert.equal(result[key], value, key)
      assert.deepEqual(s.effectChains, { Field: ['FUMAR0LE'], TapeB: ['MISTBANK'], Master })
      assert.deepEqual(m.validateSettings(result).effectChains, { Master })
    }
  })
}
