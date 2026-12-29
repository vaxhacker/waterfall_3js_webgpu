import { test } from 'node:test'
import assert from 'node:assert/strict'
import { m } from './gpu-commands.mjs'

test('paused sound edits skip rendering only when every key belongs to the sound graph', () => {
  const s = m.defaults
  const keys = Object.keys(s)
  const isolated = keys.filter((key) => m.isolatedAudioEdit(s, { [key]: s[key] }))
  assert.ok(isolated.length >= 3205)
  assert.deepEqual(
    isolated,
    keys.filter((key) => key.startsWith('audio')),
  )
  assert.equal(m.isolatedAudioEdit(s, { audioRoar: 44, audioFxTapeAGlueBypass: 0 }), true)
  assert.equal(m.isolatedAudioEdit(s, { audioTekherLoop: '' }), true)
  for (const patch of [{}, { audioFuture: 1 }, { audioRoar: 70, grain: 12 }, { audioRoar: 40, macro1: 65 }])
    assert.equal(m.isolatedAudioEdit(s, patch), false)
})

test('paused audio routes are isolated only while every destination belongs to the mixer', () => {
  const routes = { audioRoar: 1, audioSpray: 2, audioDrops: 4 }
  const s = { ...m.defaults, routes }
  const level = { audioLevel: 0 }
  assert.equal(m.isolatedAudioEdit(s, level), true)
  for (const target of ['flow', 'mist', 'macro1', 'audioFuture'])
    assert.equal(m.isolatedAudioEdit({ ...s, routes: { ...routes, [target]: 16 } }, level), false, target)
  assert.equal(m.isolatedAudioEdit({ ...s, px24: { on: true } }, level), false)
})

test('a scene route keeps the redraw path, including when a drum or grain lane could drive the image', () => {
  const s = { ...m.defaults, routes: { flow: 16 } }
  assert.equal(m.isolatedAudioEdit(s, { audioTempo: 144 }), false)
  assert.equal(m.isolatedAudioEdit(s, { audioGrains: 14, audioMixFallsDry: -4 }), false)
})

test('an idle Octopus leaves unrelated audio edits local to the paused mixer', () => {
  const octopus = { source: 'audioRoar', targets: [{ key: 'mist' }] }
  const s = { ...m.defaults, octopus }
  assert.equal(m.isolatedAudioEdit(s, { audioRoar: 72 }), false)
  assert.equal(m.isolatedAudioEdit(s, { audioGrains: 14 }), true)
})
