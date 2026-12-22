import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m } from './gpu-commands.mjs'

const covers = ['neonRidge', 'neonStone', 'neonFall', 'neonPool', 'neonSun', 'neonPalm']
const scene = (name) => m.preset(m.sceneIndex(name))

test('every neon dial reaches its own finite GPU lane and keeps the foundry independent', () => {
  const base = m.preset(0)
  const lanes = m.neonUniforms(base)
  const occupied = new Set()
  for (const key of Object.keys(m.neon.defaults)) {
    const [, lo, hi] = m.controls[key]
    const values = [lo, (lo + hi) / 2, hi].map((x) => m.neonUniforms({ ...base, [key]: x }))
    for (const data of values) assert.ok(data.every(Number.isFinite), key)
    const indices = lanes.flatMap((_, i) => (values[0][i] === values[2][i] ? [] : [i]))
    assert.equal(indices.length, 1, key)
    const [lane] = indices
    assert.ok(!occupied.has(lane), key + ' overwrote another dial')
    occupied.add(lane)
    assert.ok(values[0][lane] < values[1][lane] && values[1][lane] < values[2][lane], key)
    assert.ok(m.assignable(key), key)
  }
  assert.equal(occupied.size, lanes.length)
  for (const [title, patch] of Object.entries(m.neonRecipes)) {
    const s = m.validateSettings({ ...base, ...m.neon.defaults, ...patch })
    assert.equal(s.neonHue, base.neonHue, 'industrial lighting')
    assert.equal(
      covers.some((key) => s[key] > 0),
      title !== 'Natural surfaces',
      title,
    )
  }
})

test('Neon Current can be rebuilt and opened by scene link without a tour or an audio device', async () => {
  const tour = m.tours.find((t) => t.name === 'Neon Current')
  const names = [
    'Midnight Spillway',
    'Coast Road FM',
    'Sky Circuit',
    'Magnetic Coast',
    'A Slower Signal',
    'Brïn Éo',
    'Fields of Perihelion',
  ]
  assert.deepEqual(
    tour.cues.map(({ scene }) => scene),
    names,
  )
  for (const name of names) {
    const index = m.sceneIndex(name)
    const s = scene(name)
    assert.deepEqual(m.validateSettings(s), s, name)
    assert.ok(s.audioGrains && s.audioGrainLive === 100, name)
    assert.equal(m.macroPresets(s).length, 8)
    const link = new URL(m.presetURL(index))
    const json = JSON.parse(await m.readShare(link.hash))
    // Files leave out a later setting that is off. Reading them puts it back.
    assert.deepEqual(m.validateSettings(json.settings), s, name)
    const changed = new Set(m.sceneRecipe(s))
    for (const key of [...covers, 'shimmerAir'])
      if (s[key] !== m.defaults[key]) assert.ok(changed.has(key), name + ' · ' + key)
  }
  const rd = scene(names[1])
  assert.ok(rd.palms && rd.foliage && rd.neonPalm)
  assert.ok(scene(names[2]).neonCross > 0.7)
  assert.ok(scene(names[3]).bashTrail)
  const quiet = scene(names[5])
  assert.equal(quiet.audioSynth + quiet.audioBeat + quiet.audioEuclid, 0)
  assert.ok(quiet.audioPad && quiet.audioGrainHistory)
  const last = scene(names[6])
  assert.ok(last.macroRatio && last.pollen && last.shimmerAir)
  assert.ok(covers.every((k) => last[k] === 0))
})

test('scenes made before the video rack keep the old signal, while invalid power states still fail', () => {
  const before = m.preset(0)
  const legacy = { ...before }
  for (const key of [
    ...Object.keys(m.neon.defaults),
    'shimmerAir',
    'shimmerLine',
    'shimmerRate',
    'shimmerSize',
    ...m.bashKeys.filter((key) => key.startsWith('bash')),
  ])
    delete legacy[key]
  const s = m.validateSettings(legacy)
  assert.equal(s.bashBypass, false)
  assert.equal(s.shimmerAir, 0)
  assert.equal(s.bashFlip + s.bashJitter + s.bashTrail, 0)
  assert.ok(covers.every((key) => s[key] === 0))
  for (const bad of [-1, 0, 'Off', null, {}])
    assert.throws(() => m.validateSettings({ ...s, bashBypass: bad }), /bashBypass/)
})
