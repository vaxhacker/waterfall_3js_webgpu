import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { captureMusic, compareMusic, serializeMusic } from './the-squirts/music-drift.mjs'

const file = new URL('./the-squirts/music-reference.json', import.meta.url)
const reference = JSON.parse(readFileSync(file, 'utf8'))

test('WaterfallMusic processors match the release sound measurements', async () => {
  const actual = await captureMusic()
  assert.deepEqual(compareMusic(reference, actual), [])
  assert.deepEqual(JSON.parse(serializeMusic(actual)), actual)
  // Independent geometry checks survive a deliberate refresh of the sound.
  const rows = actual.cases
  for (const rate of [44100, 48000, 96000]) {
    const base = rows[`MISTBANK/${rate}/pre-0`]
    const shifted = rows[`MISTBANK/${rate}/pre-19`]
    for (const side of ['l', 'r']) {
      const key = side + '_firstFrame'
      assert.ok(base[key] >= 0)
      assert.equal(shifted[key] - base[key], Math.round(.019 * rate))
    }
  }
  const masks = [1, 2, 4, 6, 1, 2, 4, 3, 6, 5, 7, 0]
  for (const [i, mask] of masks.entries()) {
    const row = rows['ME-201/selector-' + (i + 1)]
    for (let head = 1; head <= 3; head++) {
      const expected = mask & (1 << (head - 1)) ? 6864 * head : -1
      assert.equal(row['head' + head + 'Frame'], expected, `selector ${i + 1}, head ${head}`)
    }
  }
})

test('Sound changes identify the instrument, measurement, magnitude and limit', () => {
  const edited = structuredClone(reference)
  const probes = [
    ['MISTBANK/48000/pre-19', 'l_firstFrame', 1, 0],
    ['MISTBANK/44100/Lead in marble', 'medianMs', 2, 1.5],
    ['MISTBANK/48000/Lead in marble', 'earlyPercent', -.3, .25],
    ['MISTBANK/96000/Lantern choir', 't30_4000Ms', 26, 25],
    ['MISTBANK/long', 'lastSecondDb', 1, .4],
    ['ME-201/selector-11', 'head3Frame', -1, 0],
    ['SPACEDUB/Deep space · 1968', 'beforeReleaseDb', 1, .2],
    ['EQ+/Spillway/dip=10,lift=10,bass=60', '52.734375HzDb', .06, .05],
    ['AUDIOWARMER/bands-1', 'reentryDb', -.3, .2],
    ['Avenue/Next/sidechain-33Hz', 'downDb', .21, .2],
    ['Avenue/Stock/style-1', 'correlation', -.02, .01],
  ]
  for (const [name, metric, delta] of probes) edited.cases[name][metric] += delta
  edited.cases['Reverb/silk'].rmsDb += .2
  edited.cases['ME-201/selector-12'].lDb = -133
  const changes = compareMusic(reference, edited)
  assert.equal(changes.length, probes.length)
  for (const [id, metric, delta, tolerance] of probes) {
    assert.deepEqual(changes.find(c => c.id === id), {
      id, metric, delta, tolerance, before: reference.cases[id][metric], after: edited.cases[id][metric],
    })
  }
})

test('Music comparison rejects dropped probes, extra cases and invalid or absent readings', () => {
  const edited = structuredClone(reference)
  const room = edited.cases['Reverb/chamber']
  delete edited.cases['Reverb/silk']
  edited.cases.unreviewed = room
  assert.deepEqual(compareMusic(reference, edited).map(c => c.id), ['Reverb/silk', 'unreviewed'])
  for (const value of [undefined, NaN, null, Infinity]) {
    room.rmsDb = value
    assert.throws(() => compareMusic(reference, edited), /Reverb\/chamber rmsDb/)
  }
  delete room.rmsDb
  assert.throws(() => compareMusic(reference, edited), /Reverb\/chamber rmsDb/)
  assert.throws(() => compareMusic(reference, { ...reference, rate: 44100 }), /Incompatible/)
})
