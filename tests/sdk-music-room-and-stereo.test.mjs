import assert from 'node:assert/strict'
import {
  MusicDocuments, MusicHistory, MusicProject, MusicTransport, addStripDevice, programSource, stripDevices, test,
} from './midi/programs.mjs'

function desk(t) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  const docs = new MusicDocuments(project, transport)
  t.after(() => {
    transport.close()
    project.close()
  })
  const row = (effect, bus = 'Master') => stripDevices(project, bus).find(d => d.entry.key === 'strip:' + effect)
  const insert = (effect, bus = 'Master') => {
    if (!row(effect, bus)) addStripDevice(project, bus, 'strip:' + effect)
    return row(effect, bus)
  }
  return { project, docs, row, insert }
}

test('opening an older song restores immediate tails, folded taps and the previous delay circuit', t => {
  const { project, docs, row, insert } = desk(t)
  const strip = project.addAudioTrack()
  insert('MISTBANK').settings.write({ audioMistPre: 91 })
  insert('MISTBANK', strip).settings.write({ audioMistPre: 17 })
  insert('SPACEDUB').settings.write({ audioDubModel: 2, audioEchoMachine: 6 })
  project.tune({ audioReturnEchoMode: 1, audioReturnEchoTap3Pan: -79, audioReturnEchoPingPong: 1 })
  const older = docs.save()
  const saved = JSON.parse(older).settings
  assert.equal(saved.audioFxMasterEchoMachine, 6)
  assert.ok(!Object.hasOwn(saved, 'audioReturnEchoStereo'))
  assert.ok(!Object.keys(saved).some(key => /Mist(Buildup|Focus|Match)$/.test(key)))

  row('MISTBANK').settings.write({ audioMistBuildup: 700, audioMistFocus: 100, audioMistMatch: 71 })
  row('MISTBANK', strip).settings.write({ audioMistBuildup: 37, audioMistFocus: 64, audioMistMatch: 100 })
  row('SPACEDUB').settings.write({ audioEchoMachine: 7 })
  project.tune({ audioReturnEchoStereo: 1 })
  const newer = docs.save()
  const opened = desk(t)
  opened.docs.load(newer)
  const frame = opened.project.frame(0)
  assert.equal(frame.audioFxMasterMistBuildup, 700)
  assert.equal(frame.audioFxMasterMistFocus, 100)
  assert.equal(frame.audioFxMasterMistMatch, 71)
  assert.equal(frame['audioFx' + strip + 'MistFocus'], 64)
  assert.equal(frame['audioFx' + strip + 'MistMatch'], 100)
  assert.equal(frame['audioFx' + strip + 'MistBuildup'], 37)
  assert.equal(frame.audioFxMasterEchoMachine, 7)
  assert.equal(frame.audioReturnEchoStereo, 1)
  assert.ok(opened.docs.save() === newer, 'a fresh project writes the same song')

  for (const [field, value] of [
    ['audioFxMasterMistBuildup', 701],
    ['audioFxMasterMistFocus', -1],
    ['audioFxMasterMistMatch', 101],
    ['audioReturnEchoStereo', 2],
    ['audioFxMasterEchoMachine', 8],
  ]) {
    const damaged = JSON.parse(older)
    damaged.settings[field] = value
    assert.throws(() => opened.docs.load(JSON.stringify(damaged)), new RegExp(field))
    assert.ok(opened.docs.save() === newer, 'rejecting ' + field + ' leaves the current song alone')
  }

  opened.docs.load(older)
  const previous = opened.project.frame(0)
  assert.equal(previous.audioFxMasterMistBuildup, 0)
  assert.equal(previous.audioFxMasterMistFocus, 0)
  assert.equal(previous['audioFx' + strip + 'MistMatch'], 0)
  assert.equal(previous['audioFx' + strip + 'MistBuildup'], 0)
  assert.equal(previous.audioFxMasterMistPre, 91)
  assert.equal(previous['audioFx' + strip + 'MistPre'], 17)
  assert.equal(previous.audioFxMasterEchoMachine, 6)
  assert.equal(previous.audioReturnEchoStereo, 0)
  assert.equal(previous.audioReturnEchoTap3Pan, -79)
  assert.equal(previous.audioReturnEchoPingPong, 1)
  assert.ok(opened.docs.save() === older, 'resaving adds no settings to the older song')
})

test('a Master preset is one undo step and leaves the same device on another strip alone', t => {
  for (const [effect, accepts] of [
    ['MISTBANK', p => p.audioMistBuildup > 0],
    ['SPACEDUB', p => p.audioDubModel === 2 && p.audioEchoMachine === 7],
  ]) {
    const { project, docs, row, insert } = desk(t)
    const strip = project.addAudioTrack()
    const separate = insert(effect, strip).settings.read()
    const master = insert(effect)
    const choice = master.settings.factory.find(({ patch }) => accepts(patch))
    assert.ok(choice, effect)
    assert.equal(master.bypassed, false)
    const { id } = programSource(master).list().find(p => p.bank === 'Factory' && p.name === choice.name)
    const before = docs.save()
    const history = new MusicHistory(docs)
    try {
      programSource(master).load(id)
      assert.deepEqual(programSource(row(effect)).current(), { id, edited: false })
      assert.equal(row(effect).bypassed, false)
      assert.ok(accepts(row(effect).settings.read()))
      assert.deepEqual(row(effect, strip).settings.read(), separate)
      const after = docs.save()
      assert.ok(history.undo())
      assert.ok(docs.save() === before, effect + ' undo')
      assert.ok(history.redo())
      assert.ok(docs.save() === after, effect + ' redo')
      assert.deepEqual(programSource(row(effect)).current(), { id, edited: false })
    } finally {
      history.close()
    }
  }
})

test('the Master picker recalls full patches while keeping each insert bypassed', t => {
  const { row, insert } = desk(t)
  for (const effect of ['MISTBANK', 'SPACEDUB', 'RIPTIDE', 'UNDERTOW', 'Converter', 'Spectrum', 'Peak']) {
    insert(effect).setBypassed(true)
    const { factory } = row(effect).settings
    const first = { Spectrum: 'Unbroken taps', Peak: 'Close fence' }[effect]
    if (first) assert.ok(factory.some(p => p.name === first), effect)
    else assert.ok(factory.length > 1, effect)
    for (const { name, patch } of factory.toReversed()) {
      const source = programSource(row(effect))
      const choice = source.list().find(p => p.bank === 'Factory' && p.name === name)
      assert.ok(choice, effect + ' · ' + name)
      source.load(choice.id)
      const device = row(effect)
      assert.ok(device.bypassed, name)
      const recalled = device.settings.read()
      for (const [key, value] of Object.entries(patch)) assert.equal(recalled[key], value, name + ' · ' + key)
    }
  }
})
