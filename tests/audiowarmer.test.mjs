/** AUDIOWARMER: its place on every strip, what it adds to saved scenes, and the sound of its warmth. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'audiowarmer-design', 'audiowarmer-processor', 'insert-design', 'effect-chains', 'rack-edit', 'settings', 'config',
      'modulation', 'camera', 'dynamics', 'share',
    ].map(name => `export * from './src/sim/${name}'`).join('\n'),
  },
  bundle: true, minify: true, format: 'esm', platform: 'node', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const { defaults } = m.audiowarmer

test('AUDIOWARMER is an effect of its own on every strip, both returns and Master', () => {
  const scene = m.preset(0), seen = new Set()
  for (const id of [...m.channelIds, 'Master']) {
    assert.ok(m.availableEffects(id).includes('AUDIOWARMER'), id)
    assert.ok(!m.rackOrder(scene, id).includes('AUDIOWARMER'), id)
    for (const field of m.warmFields) {
      const key = m.deviceKeys(id)[field]
      assert.ok(!seen.has(key), key)
      seen.add(key)
      assert.equal(scene[key], defaults[field])
      assert.ok(m.assignable(key) && m.insertAdvice[key] && m.controls[key], key)
      assert.deepEqual(m.insertOwners.get(key), { id, device: 'AUDIOWARMER', key: field })
    }
  }
})

test('it works without the filter and with it in either order, and comes back from a file and a link', async () => {
  const camera = new m.CameraRig(), sim = new m.Simulation()
  assert.ok(!/audioFx\w+Warm/.test(m.sceneJSON(m.preset(0), camera, sim, 0)))
  const s = { ...m.preset(0), effectChains: { Bells: [], TapeA: [], Master: [] } }
  Object.assign(s, m.localPatch('Bells', m.warmPresets['Drums in hot water']), m.localPatch('Bells', { audioWarmMix: 0, audioWarmBypass: 1 }))
  for (const id of ['Bells', 'TapeA', 'Master']) {
    Object.assign(s, m.editRack(s, id, { add: 'AUDIOWARMER' }))
    assert.deepEqual(m.effectOrder(s, id), ['AUDIOWARMER'], id)
    assert.equal(m.editRack(s, id, { add: 'AUDIOWARMER' }), undefined)
  }
  assert.equal(s.audioFxBellsWarmMix, 100, 'an added effect is heard at once')
  assert.equal(s.audioFxBellsWarmBypass, 0)
  Object.assign(s, m.editRack(s, 'Bells', { add: 'FUMAR0LE' }))
  assert.deepEqual(m.effectOrder(s, 'Bells'), ['AUDIOWARMER', 'FUMAR0LE'])
  Object.assign(s, m.editRack(s, 'Bells', { move: 'FUMAR0LE', to: 0 }))
  assert.deepEqual(m.effectOrder(s, 'Bells'), ['FUMAR0LE', 'AUDIOWARMER'])

  const saved = m.sceneJSON(s, camera, sim, 0)
  const url = await m.shareURL(saved, 'https://example.org/')
  for (const copy of [m.restoreScene(saved, camera, sim), m.restoreScene(await m.readShare(new URL(url).hash), camera, sim)]) {
    assert.deepEqual(copy.settings.effectChains, s.effectChains)
    for (const field of m.warmFields) assert.equal(copy.settings[m.deviceKeys('Bells')[field]], s[m.deviceKeys('Bells')[field]], field)
  }
  Object.assign(s, m.editRack(s, 'Bells', { remove: 'FUMAR0LE' }))
  assert.deepEqual(m.effectOrder(s, 'Bells'), ['AUDIOWARMER'])
})

test('the starting sounds are complete, in range and leave Mix and power alone', () => {
  const live = ['audioWarmMix', 'audioWarmBypass']
  for (const [name, preset] of Object.entries(m.warmPresets)) {
    assert.deepEqual(Object.keys(preset).sort(), m.warmFields.filter(key => !live.includes(key)).sort(), name)
    for (const [field, value] of Object.entries(preset)) {
      const [, min, max] = m.audiowarmer.controls[field]
      assert.ok(value >= min && value <= max, `${name} ${field}`)
    }
  }
})

const plain = { ...defaults, audioWarmLow: 0, audioWarmHigh: 0, audioWarmCeiling: 0 }
function play(dsp, input, rate = 48000) {
  const L = new Float32Array(input.length), R = new Float32Array(input.length)
  for (let i = 0; i + 128 <= input.length; i += 128) {
    dsp.process(i / rate, input.subarray(i, i + 128), undefined, L.subarray(i, i + 128), R.subarray(i, i + 128))
  }
  return L
}
const blocks = seconds => Math.floor(seconds * 375) * 128
const tone = (hz, level, seconds = 4) => Float32Array.from({ length: blocks(seconds) }, (_, i) => level * Math.sin(2 * Math.PI * hz * i / 48000))
/** Level of one frequency in the last second. */
const part = (x, hz) => {
  let re = 0, im = 0
  const from = x.length - 48000
  for (let i = 0; i < 48000; i++) {
    re += x[from + i] * Math.cos(2 * Math.PI * hz * i / 48000)
    im += x[from + i] * Math.sin(2 * Math.PI * hz * i / 48000)
  }
  return Math.hypot(re, im) / 24000
}
const loudest = x => x.reduce((most, v) => Math.max(most, Math.abs(v)), 0)
function noise(seconds, level) {
  let seed = 7
  return Float32Array.from({ length: blocks(seconds) }, () => {
    seed = seed * 16807 % 2147483647
    return level * (seed / 1073741824 - 1)
  })
}

test('the heat adds harmonics that grow with the level, and keeps the loudness', () => {
  const rows = []
  for (const drive of [0, 12, 24, 36]) for (const level of [.02, .1, .4]) {
    const out = play(m.makeWarmth(48000, { ...plain, audioWarmDrive: drive }), tone(500, level))
    const own = part(out, 500), harmonics = Math.hypot(...[2, 3, 4, 5].map(n => part(out, 500 * n))) / own
    rows.push({ drive, level, harmonics, change: 20 * Math.log10(own / level) })
  }
  for (const { drive, level, change } of rows) assert.ok(Math.abs(change) < 1, `${drive} dB on ${level}: ${change} dB louder`)
  const at = (drive, level) => rows.find(row => row.drive === drive && row.level === level).harmonics
  assert.ok(at(0, .02) < .01, 'a quiet sound stays clean')
  for (const drive of [0, 12, 24]) assert.ok(at(drive, .4) > at(drive, .1) && at(drive, .1) > at(drive, .02), `drive ${drive}`)
  assert.ok(at(24, .4) > .08 && at(36, .4) < .5, JSON.stringify(rows))
})

test('nothing passes the ceiling, whatever comes in', () => {
  for (const bands of [0, 1]) for (const ceiling of [0, -6, -18]) for (const mix of [100, 40]) {
    const dsp = m.makeWarmth(48000, { ...defaults, audioWarmDrive: 30, audioWarmBands: bands, audioWarmCeiling: ceiling, audioWarmOutput: 18,
      audioWarmLow: 12, audioWarmHigh: 12, audioWarmMix: mix })
    const out = play(dsp, noise(1.5, 1.4)), limit = 10 ** (ceiling / 20)
    assert.ok(out.every(Number.isFinite))
    assert.ok(loudest(out) <= limit + 1e-6, `${loudest(out)} over ${limit}`)
  }
})

test('the lean of the bend leaves no offset behind the ceiling', () => {
  const dsp = m.makeWarmth(48000, { ...plain, audioWarmDrive: 36, audioWarmOutput: 12, audioWarmCeiling: -6 })
  const end = play(dsp, tone(200, 1)).subarray(-48000)
  assert.ok(Math.abs(end.reduce((a, b) => a + b, 0) / end.length) < .001)
})

test('the first loud sound after a quiet part is not swallowed', () => {
  const sound = tone(400, 1, 2)
  for (let i = 0; i < sound.length; i++) sound[i] *= i < 48000 ? .003 : .5
  const out = play(m.makeWarmth(48000, { ...plain, audioWarmDrive: 24 }), sound)
  const early = loudest(out.subarray(48000 + 1440, 48000 + 2880))
  assert.ok(Math.abs(20 * Math.log10(early / .5)) < 3, `${early} for .5`)
  // Out of silence, a quiet sound does not start with a click, and a loud one is there after a moment.
  for (const level of [.01, .1, .5]) {
    const start = play(m.makeWarmth(48000, { ...plain, audioWarmDrive: 24 }), tone(1500, level, .2))
    assert.ok(loudest(start.subarray(0, 1200)) < 1.5 * level, `${loudest(start.subarray(0, 1200))} for ${level}`)
    assert.ok(loudest(start.subarray(360, 600)) > .5 * level, `${loudest(start.subarray(360, 600))} for ${level}`)
  }
})

test('the volume in front of Master changes neither the warmth nor the ceiling', () => {
  const dials = { ...plain, audioWarmDrive: 24, audioWarmCeiling: -6 }
  const full = play(m.makeWarmth(48000, { ...dials, loudness: 1 }), tone(400, .3))
  assert.deepEqual(full, play(m.makeWarmth(48000, dials), tone(400, .3)), 'other strips say nothing')
  for (const volume of [.1, .5]) {
    const low = play(m.makeWarmth(48000, { ...dials, loudness: volume }), tone(400, .3 * volume))
    const off = low.subarray(24000).reduce((most, v, i) => Math.max(most, Math.abs(v / volume - full[24000 + i])), 0)
    assert.ok(off < 1e-3, `volume ${volume}: ${off} apart`)
  }
  const loud = play(m.makeWarmth(48000, { ...dials, loudness: 1.8 }), tone(400, .3 * 1.8))
  assert.ok(loudest(loud) <= 10 ** (-6 / 20) + 1e-6)
  // Turned down and up again while it plays: no jump
  const dsp = m.makeWarmth(48000, { ...dials, loudness: 1 }), moved = tone(400, .3, 3)
  play(dsp, moved.subarray(0, 48000))
  dsp.update({ ...dials, loudness: .05 })
  const down = play(dsp, moved.subarray(48000, 96000).map((v, i) => v * (.05 + .95 * Math.exp(-i / 1056))))
  dsp.update({ ...dials, loudness: 1 })
  const up = play(dsp, moved.subarray(96000).map((v, i) => v * (1 - .95 * Math.exp(-i / 1056))))
  assert.ok(loudest(down) < .4 && loudest(up) < .4, `${loudest(down)} and ${loudest(up)}`)
})

test('three bands add up to the whole when nothing is pressed, also blended with the original', () => {
  for (const mix of [100, 50]) for (const hz of [60, 170, 700, 2800, 9000]) {
    const out = play(m.makeWarmth(48000, { ...plain, audioWarmDrive: 0, audioWarmBands: 1, audioWarmMix: mix }), tone(hz, .01, 3))
    assert.ok(Math.abs(20 * Math.log10(part(out, hz) / .01)) < .6, `${hz} Hz at Mix ${mix}: ${part(out, hz) / .01}`)
  }
})

test('it lets go fast after a hit and slowly after a long loud part', () => {
  const back = seconds => {
    const dsp = m.makeWarmth(48000, { ...plain, audioWarmDrive: 24 })
    play(dsp, tone(300, .5, seconds))
    // The needle, read while a quiet sound follows
    let time = 0
    const quiet = tone(300, .001, .02)
    while (dsp.meter[1] > 3 && time < 9) {
      play(dsp, quiet)
      time += quiet.length / 48000
    }
    return time
  }
  const hit = back(.04), long = back(4)
  // The needle itself takes a moment on top.
  assert.ok(hit < .7 && long > 2 * hit && long < 5, `${hit} s and ${long} s`)
})

test('a broken sample does not stay, and silence stays silent', () => {
  const sound = new Float32Array(12800).fill(.1)
  sound[300] = NaN
  const out = play(m.makeWarmth(48000, defaults), sound)
  assert.ok(out.every(Number.isFinite) && loudest(out.subarray(1280, 6400)) > 0)
  assert.equal(loudest(play(m.makeWarmth(48000, defaults), new Float32Array(4800))), 0)
})
