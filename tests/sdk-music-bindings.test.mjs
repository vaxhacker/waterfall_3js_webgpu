import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createMusicControllers, MusicProject, StepSequence } from './midi/workstation.mjs'

const key = 'waterfallmusic.bindings.v1'
const sceneKey = 'waterfallsim.bindings.v2'
const link = target => ({ target, amount: 78, shape: 'Linear', attack: 10, release: 125, mode: 'Hold' })

function desk(t) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const files = new Map([[sceneKey, 'untouched']])
  const storage = {
    getItem: name => files.get(name) ?? null,
    setItem: (name, value) => files.set(name, String(value)),
    removeItem: name => files.delete(name),
  }
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
    assert.equal(files.get(sceneKey), 'untouched')
  })
  const open = ({ score = true, apps = [], active = () => true, stop = () => {} } = {}) =>
    createMusicControllers({ playing: false, position: 0, duration: 1, stop }, () => {},
      score ? new StepSequence() : undefined, undefined, apps, active).devices
  const seed = edit => {
    const first = open()
    first.save()
    const saved = JSON.parse(files.get(key))
    edit(saved, first)
    files.set(key, JSON.stringify(saved))
    return files.get(key)
  }
  return { open, seed, raw: () => files.get(key) }
}

test('only retired Music links are replaced, including signed dials and former EQ programs', t => {
  const { open, seed, raw } = desk(t)
  const kept = [link('@transport.stop'), link('+@midi2.volume')]
  const old = seed(({ routes }) => {
    routes['pad:b2'] = [link('@track1.mute')]
    routes['pad:b6'] = [link('-@track2.level'), ...kept, link('+@track1.audioEqLowCut')]
    routes['key:e'] = [link('@open.eq')]
    routes['key:h'] = [link('@open.history')]
    routes['key:c'] = [link('@open.clips')]
    routes['key:t'] = [link('@track2.preset.20')]
    routes['midi:1:1:cc7'] = [link('-@midi1.pan')]
    delete routes['pad:b8']
  })
  const next = open()
  assert.equal(next.saveState, 'saved')
  assert.equal(raw(), old, 'opening a desk must not rewrite storage')
  assert.deepEqual(next.routes['pad:b2'], next.host.defaults['pad:b2'])
  assert.deepEqual(next.routes['pad:b6'], kept)
  for (const id of ['key:e', 'key:h', 'key:c', 'key:t', 'pad:b8']) assert.equal(next.routes[id], undefined)
  assert.deepEqual(next.routes['midi:1:1:cc7'], [link('-@midi1.pan')])
  next.save()
  assert.deepEqual(open().routes, next.routes)
})

test('factory pad mappings follow their own preset and named or edited layouts keep their labels', t => {
  const { open, seed } = desk(t)
  seed(({ controllers, routes }, first) => {
    Object.assign(controllers.base, { title: 'Equalizers', tip: 'Old controls' })
    routes['pad:b4'] = [link('@track1.eq')]
    const program = { ...first.program(), routes: { 'pad:b6': [link('+@track1.level')] } }
    controllers.slots = [
      [1, { ...program, title: 'Crossfade', tip: 'Old crossfade' }],
      [2, { ...program, title: 'Custom', tip: 'Keep this', edited: true }],
    ]
    controllers.saved = [{ ...program, title: 'Saved', tip: 'Named by player' }]
  })
  const next = open()
  assert.equal(next.saveState, 'saved')
  const [base, crossfade] = next.host.presets
  assert.equal(next.program().title, base.title)
  assert.equal(next.program().tip, base.tip)
  assert.deepEqual(next.program(1).routes['pad:b6'], crossfade.routes['pad:b6'])
  assert.equal(next.program(1).tip, crossfade.tip)
  assert.equal(next.program(2).title, 'Custom')
  assert.equal(next.program(2).tip, 'Keep this')
  const saved = next.book.saved.get('Saved')
  assert.equal(saved.tip, 'Named by player')
  assert.deepEqual(saved.routes['pad:b6'], base.routes['pad:b6'])
})

test('a scoreless host starts with valid defaults and cannot overwrite a full desk', t => {
  const { open, seed, raw } = desk(t)
  const small = open({ score: false })
  assert.equal(small.saveState, 'defaults')
  assert.ok(Object.values(small.routes).flat().every(r => !r.target.includes('midi')))
  const original = seed(() => {})
  const partial = open({ score: false })
  partial.save()
  assert.equal(partial.saveState, 'unreadable')
  assert.equal(raw(), original)
})

test('unrecognized links lock saves and a host can still provide a formerly retired destination', t => {
  const { open, seed, raw } = desk(t)
  seed(({ routes }) => { routes['key:e'] = [link('@open.eq')] })
  const custom = open({ apps: [{ id: 'eq', title: 'Custom EQ' }] })
  assert.deepEqual(custom.routes['key:e'], [link('@open.eq')])
  for (const unknown of ['@open.future', '+@track1.future', '@track2.preset.21', '@track3.mute']) {
    const stored = JSON.parse(raw())
    stored.routes['key:q'] = [link('@track1.solo'), link(unknown)]
    globalThis.localStorage.setItem(key, JSON.stringify(stored))
    const before = raw()
    const next = open()
    next.save()
    assert.equal(next.saveState, 'unreadable')
    assert.equal(raw(), before)
  }
})

test('a mapped hold reaches only the MIDI tracks that exist', t => {
  const project = new MusicProject()
  t.after(() => project.close())
  const { sequence } = project
  project.addMidiTrack()
  const { devices } = createMusicControllers({}, () => {}, sequence, project)
  const volume = n => sequence.channel(n).volume
  const before = [volume(1), volume(2)]
  devices.host.apply(new Map(), new Map([['@midi1.volume', -1], ['@midi2.volume', -1]]))
  assert.equal(volume(1), 0)
  assert.equal(volume(2), before[1])
  project.addMidiTrack()
  assert.equal(volume(2), before[1], 'a new strip must not inherit a previous hold')
  devices.host.apply(new Map(), new Map())
  assert.equal(volume(1), before[0])
})

test('a restored stop command still requires focus in MIDI Mixer', t => {
  const { open, seed } = desk(t)
  seed(({ routes }) => { routes['key:q'] = [link('@transport.stop'), link('@track1.undo')] })
  let active = false, stops = 0
  const next = open({ active: () => active, stop: () => { stops++ } })
  const [binding] = next.routes['key:q']
  next.host.invoke(binding.target)
  assert.equal(stops, 0)
  active = true
  next.host.invoke(binding.target)
  assert.equal(stops, 1)
})
