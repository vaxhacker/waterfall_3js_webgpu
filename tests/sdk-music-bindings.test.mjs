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

test('unrecognized links lock saves, and a host can provide a destination of its own', t => {
  const { open, seed, raw } = desk(t)
  seed(({ routes }) => { routes['key:e'] = [link('@open.eq')] })
  const custom = open({ apps: [{ id: 'eq', title: 'Custom EQ' }] })
  assert.deepEqual(custom.routes['key:e'], [link('@open.eq')])
  for (const unknown of ['@open.future', '+@track1.future', '@track2.preset.21', '@track3.mute']) {
    const stored = JSON.parse(raw())
    stored.routes['key:q'] = [link('@transport.stop'), link(unknown)]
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
  seed(({ routes }) => { routes['key:q'] = [link('@transport.stop')] })
  let active = false, stops = 0
  const next = open({ active: () => active, stop: () => { stops++ } })
  const [binding] = next.routes['key:q']
  next.host.invoke(binding.target)
  assert.equal(stops, 0)
  active = true
  next.host.invoke(binding.target)
  assert.equal(stops, 1)
})
