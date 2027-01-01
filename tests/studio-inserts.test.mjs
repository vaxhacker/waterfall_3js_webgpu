import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['settings', 'config', 'share', 'camera', 'dynamics', 'crossfader', 'modulation',
      'riptide-design', 'mistbank-design', 'undertow-design', 'effect-chains', 'insert-design', 'rack-edit', 'audio-timing']
      .map(name => `export * from './src/sim/${name}'`).join('\n') + "\nexport * from './src/ui/studio-options'\nexport * from './src/ui/mistbank-clock'",
  },
  bundle: true, minify: true, platform: 'node', format: 'esm', write: false,
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const tracks = [...m.channelIds, 'Master']
test('UNDERTOW buttons keep their readouts without creating two-choice menus', () => {
  for (const id of tracks) {
    const keys = m.deviceKeys(id)
    const buttons = ['audioTowLink', 'audioTowBypass', ...[1, 2, 3, 4].flatMap(i =>
      ['Solo', 'Mute', 'Side'].map(part => `audioTow${i}${part}`))]
    for (const field of buttons) {
      const key = keys[field]
      assert.equal(m.studioOptions(key), undefined, key)
      assert.deepEqual([0, 1].map(value => m.studioValue(key, value)), ['Off', 'On'], key)
    }
    assert.ok(m.studioOptions(keys.audioTow1Type).length > 2)
    assert.ok(m.studioOptions(keys.audioTow1Family).length > 1)
  }
})

const devices = [
  ['RIPTIDE', m.riptide, m.riptidePresets, m.riptideOptions],
  ['MISTBANK', m.mistbank, m.mistbankPresets, m.mistbankOptions],
  ['UNDERTOW', m.undertow, m.undertowPresets, m.undertowOptions],
]

test('the Add effect list keeps all three reverbs together on channels, returns and Main', () => {
  for (const track of tracks) {
    const choices = m.availableEffects(track)
    const first = choices.indexOf('Reverb')
    assert.deepEqual(choices.slice(first, first + 3), ['Reverb', 'BLKH0LE', 'MISTBANK'], track)
  }
})

test('MISTBANK puts Free first, then longer delays, keeping the saved index on every strip', () => {
  const { names, position } = m.mistScale
  assert.deepEqual(names, m.mistbankOptions.audioMistClock)
  assert.deepEqual(names.map((_, i) => names[position(i)]),
    ['Free', '16 per beat', '8 per beat', '4 per beat', '2 per beat', '1 beat', '2 beats', '1 bar'])
  for (const id of tracks) {
    const k = m.deviceKeys(id), key = k.audioMistClock
    const s = { ...m.defaults, audioTempo: 120, [k.audioMistPre]: 81, [key]: 0, [k.audioMistFeel]: 2 }
    assert.equal(m.mistDelay(key, s), 81)
    assert.equal(m.mistClockChanged(key, s, { ...s, audioTempo: 60 }), false)
    assert.equal(m.mistClockChanged(key, s, { ...s, [k.audioMistPre]: 35 }), true)
    s[key] = 4
    assert.equal(m.mistDelay(key, s), 375)
    assert.equal(m.mistClockChanged(key, s, { ...s, audioTempo: 60 }), true)
    assert.equal(m.mistClockChanged(key, s, { ...s, [k.audioMistFeel]: 1 }), true)
    assert.equal(m.mistClockChanged(k.audioMistFeel, s, { ...s, [key]: 0 }), true)
    for (const feel of [0, 1, 2]) {
      let previous = 0
      for (let step = 1; step < names.length; step++) {
        const value = position(step)
        assert.equal(position(value), step)
        const time = m.mistDelay(key, { ...s, [key]: value, [k.audioMistFeel]: feel })
        assert.ok(time > previous)
        previous = time
      }
    }
  }
})

test('RIPTIDE, MISTBANK and UNDERTOW preserve the released banks and the later Noise Machine rack', () => {
  const old = { ...m.preset(0), effectChains: {} }
  const ports = []
  for (const [device, bank, recipes, menus] of devices) {
    for (const id of tracks) {
      assert.ok(m.availableEffects(id).includes(device))
      assert.ok(!m.effectOrder(old, id).includes(device))
      for (const [field, value] of Object.entries(bank.defaults)) {
        const key = m.deviceKeys(id)[field]
        assert.deepEqual(m.insertOwners.get(key), { id, key: field, device })
        assert.ok(m.assignable(key) && m.insertAdvice[key])
        assert.deepEqual(m.controls[key].slice(1), bank.controls[field].slice(1))
        assert.equal(old[key], value)
        if (menus[field]) assert.deepEqual(m.studioOptions(key), menus[field])
        ports.push(key)
        delete old[key]
      }
    }
    for (const [name, patch] of Object.entries(recipes)) {
      for (const [key, value] of Object.entries(patch)) {
        const [, lo, hi] = bank.controls[key]
        assert.ok(value >= lo && value <= hi, name + ' · ' + key)
      }
      assert.ok(!Object.keys(patch).some(k => k.endsWith('Bypass')))
    }
  }
  assert.equal(new Set(ports).size, ports.length)
  // Noise Machine arrived with its complete rack. Inserting each device
  // among the earlier strips would renumber every subsequent saved key.
  const buildup = tracks.map(id => m.deviceKeys(id).audioMistBuildup)
  const voicing = tracks.flatMap(id => [m.deviceKeys(id).audioMistFocus, m.deviceKeys(id).audioMistMatch])
  const original = ports.filter(key => !m.towToneFields.has(m.insertOwners.get(key).key) && !buildup.includes(key) && !voicing.includes(key))
  const machine = original.filter(key => m.insertOwners.get(key).id === 'NoiseMachine')
  const released = original.filter(key => m.insertOwners.get(key).id !== 'NoiseMachine')
  const tone = tracks.flatMap(id => [...m.towToneFields].map(key => m.deviceKeys(id)[key]))
  assert.equal(tone.length, 34 * 4 * 6)
  assert.equal(machine.length, 162)
  assert.equal(released.length, 33 * machine.length)
  for (const table of [m.defaults, m.controls]) {
    const list = Object.keys(table)
    const start = list.indexOf('audioFxMasterEchoDecay') + 1
    const next = list.indexOf('audioFxNoiseMachineGateBypass') + 1
    assert.ok(start > 0 && next > start + released.length)
    assert.deepEqual(list.slice(start, start + released.length), released)
    assert.deepEqual(list.slice(next, next + machine.length), machine)
    // The tone controls follow the cliff surfaces of 1.27 and Avenue. The Gate's expander comes next.
    const after = list.indexOf(table === m.controls ? 'cliffLichen' : 'avenue') + 1
    assert.equal(after, table === m.controls ? 25117 : 25303)
    assert.deepEqual(list.slice(after, after + tone.length), tone)
    const expander = list.slice(after + tone.length).filter(key => m.expansionKeys.has(key))
    const end = list.indexOf('audioEqSideHFirm') + 1
    assert.ok(end > after)
    assert.deepEqual(list.slice(end, end + tracks.length + 1), [...buildup, 'audioReturnEchoStereo'])
    const voiceStart = list.indexOf(voicing[0])
    assert.ok(voiceStart > end + tracks.length)
    assert.deepEqual(list.slice(voiceStart, voiceStart + voicing.length), voicing)
    assert.equal(expander.length, m.expansionKeys.size)
    assert.deepEqual(list.slice(after + tone.length, after + tone.length + expander.length), expander)
  }
  delete old.audioReturnEchoStereo
  const restored = m.validateSettings(old)
  assert.equal(restored.audioReturnEchoStereo, 0)
  for (const key of ports) assert.equal(restored[key], m.defaults[key], key)
})

test('studio inserts survive order edits, device removal, routing, links, scene files and A/B', async () => {
  const s = { ...m.preset(0), effectChains: {} }
  for (const id of ['Falls', 'TapeA', 'TapeB', 'Master']) {
    const initial = m.rackOrder(s, id)
    for (const [add] of devices) {
      Object.assign(s, m.editRack(s, id, { add }))
      assert.equal(m.editRack(s, id, { add }), undefined)
    }
    Object.assign(s, m.editRack(s, id, { move: 'MISTBANK', to: 0 }))
    assert.deepEqual(m.rackOrder(s, id), ['MISTBANK', ...initial, 'RIPTIDE', 'UNDERTOW'])
    Object.assign(s, m.localPatch(id, m.riptidePresets['Furnace spray']),
      m.localPatch(id, m.mistbankPresets['Dotted spill']), m.localPatch(id, m.undertowPresets['Glass canyon']))
    Object.assign(s, m.editRack(s, id, { remove: 'RIPTIDE' }))
    Object.assign(s, m.editRack(s, id, { add: 'RIPTIDE' }))
    assert.equal(s[m.deviceKeys(id).audioRipRoute], 2)
  }
  for (const [key, bit] of [['audioFxFallsTow2Gain', 2], ['audioFxFallsRipBHz', 1], ['audioFxTapeBMistLateMotion', 16]]) {
    Object.assign(s, m.editMapping(s, { key, bit, amount: -.33, lane: 3 }))
  }
  const falls = m.deviceKeys('Falls')
  s[falls.audioMistBuildup] = 359
  s.audioReturnEchoStereo = 1
  Object.assign(s, m.localPatch('Falls', { audioTow2Bass: 5, audioTow2Detector: 3, audioTow2Strike: -10,
    audioTow2Bite: 4.3, audioTowLow: 1800, audioTowMid: 1800, audioTow3Air: 8 }))
  Object.assign(s, m.editMapping(s, { key: falls.audioTow2Bite, bit: 4, amount: .42 }))
  assert.notEqual(s.routes[falls.audioTow2Bite], undefined)
  assert.equal(s[m.deviceKeys('TapeA').audioTow2Bite], 0)
  const camera = new m.CameraRig(), sim = new m.Simulation()
  const json = m.sceneJSON(s, camera, sim, 0)
  const url = await m.shareURL(json, 'https://example.org/')
  const link = m.restoreScene(await m.readShare(new URL(url).hash), camera, sim).settings
  const ab = m.Crossfader.restore(new m.Crossfader({ index: 0, settings: s }).serialize()).slot('A').settings
  for (const restored of [m.restoreScene(json, camera, sim).settings, link, ab]) {
    assert.deepEqual(restored.effectChains, s.effectChains)
    assert.equal(restored.audioReturnEchoStereo, 1)
    assert.deepEqual(restored.routes, s.routes)
    assert.deepEqual(restored.chainLanes, s.chainLanes)
    for (const key of m.insertKeys) assert.equal(restored[key], s[key], key)
  }
  assert.throws(() => m.validateSettings({ ...s, audioFxTapeARipRoute: 9 }))
  assert.throws(() => m.validateSettings({ ...s, audioFxMasterMistLateWidth: 20 }))
  assert.throws(() => m.readEffectChains({ TapeB: ['MISTBANK', 'MISTBANK'] }))
  const dry = { ...s, audioFxTapeATowMix: 0, audioFxTapeARipMix: 0, audioFxTapeAMistMix: 0, effectChains: { TapeA: [] } }
  for (const [add] of devices) Object.assign(dry, m.editRack(dry, 'TapeA', { add }))
  assert.ok(dry.audioFxTapeATowMix > 0 && dry.audioFxTapeARipMix > 0 && dry.audioFxTapeAMistMix > 0)
  assert.deepEqual(m.mixTiming(dry), { sources: 0, returns: 0 })
})
