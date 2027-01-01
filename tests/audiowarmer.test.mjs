/** AUDIOWARMER: its place on every strip, what it adds to saved scenes, and the sound of its warmth. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'audiowarmer-catalog', 'audiowarmer-processor', 'audiowarmer-color', 'insert-design', 'effect-chains', 'rack-edit', 'settings', 'config',
      'modulation', 'camera', 'dynamics', 'share',
    ].map(name => `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n'),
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

  Object.assign(s, m.localPatch('Bells', { audioWarmModel: 2 }), m.localPatch('TapeA', { audioWarmModel: 3 }),
    m.localPatch('Master', { audioWarmModel: 4 }))
  const saved = m.sceneJSON(s, camera, sim, 0)
  const url = await m.shareURL(saved, 'https://example.org/')
  for (const copy of [m.restoreScene(saved, camera, sim), m.restoreScene(await m.readShare(new URL(url).hash), camera, sim)]) {
    assert.deepEqual(copy.settings.effectChains, s.effectChains)
    assert.equal(copy.settings.audioFxTapeAWarmModel, 3)
    assert.equal(copy.settings.audioFxMasterWarmModel, 4)
    for (const field of m.warmFields) assert.equal(copy.settings[m.deviceKeys('Bells')[field]], s[m.deviceKeys('Bells')[field]], field)
  }
  Object.assign(s, m.editRack(s, 'Bells', { remove: 'FUMAR0LE' }))
  assert.deepEqual(m.effectOrder(s, 'Bells'), ['AUDIOWARMER'])
})

test('the starting sounds are complete, in range and leave model, Mix and power alone', () => {
  const live = ['audioWarmMix', 'audioWarmBypass', 'audioWarmModel']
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

test('all consoles rematch a loud entry, where the host asks for it, without carrying its gain back to the quiet bed', () => {
  const sound = tone(997, 1, 2.5)
  for (let i = 0; i < sound.length; i++) sound[i] *= i >= 48000 && i < 96000 ? .8 : .03
  // Two cycles per observation. Compare with the settled passage on
  // the same desk so the factory output trim stays in the measurement.
  function gain(out, ms) {
    const from = 48 * ms
    let dry = 0, wet = 0
    for (let i = from; i < from + 96; i++) {
      dry += sound[i] ** 2
      wet += out[i] ** 2
    }
    return 10 * Math.log10(wet / dry)
  }
  const desks = Object.values(m.warmPresets).filter(p => p.audioWarmMachine > 0)
  assert.equal(desks.length, 6)
  for (const patch of desks) {
    const frame = { ...defaults, ...patch }
    const out = play(m.makeWarmth(48000, { ...frame, followSteps: true }), sound)
    const held = gain(out, 1950)
    for (let ms = 1004; ms < 1120; ms++) {
      assert.ok(Math.abs(held - gain(out, ms)) < 1.1, `${patch.audioWarmMachine} at ${ms} ms`)
    }
    assert.ok(Math.abs(gain(out, 2400) - gain(out, 950)) < 1)
    // Without the option only the long average counts, and the entry comes out too low.
    const slow = play(m.makeWarmth(48000, frame), sound.subarray(0, 49024))
    assert.ok(held - gain(slow, 1004) > 8)
    assert.deepEqual(play(m.makeWarmth(48000, { ...frame, followSteps: false }), sound.subarray(0, slow.length)), slow)
  }
})

test('a single click does not count as a step for the loudness match', () => {
  const s = { ...defaults, ...m.warmPresets['CR-1604 · Red light'] }
  const x = tone(1000, .03, .2)
  x[4800] = 1
  assert.deepEqual(play(m.makeWarmth(48000, { ...s, followSteps: true }), x), play(m.makeWarmth(48000, s), x))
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

test('the five stages have different spectra with the same Heat and bands', () => {
  const input = tone(250, .22, 1.6)
  // Original HD is meant to sound like Original. Its own checks are in audiowarmer-hd.test.mjs.
  const shapes = m.warmModels.slice(0, 5).map((model, audioWarmModel) => {
    const out = play(m.makeWarmth(48000, { ...plain, audioWarmDrive: 20, audioWarmModel }), input)
    const base = part(out, 250)
    assert.ok(base > .11 && base < .36, model + ' level ' + base)
    const harmonics = [2, 3, 5].map(n => part(out, n * 250) / base)
    return { model, harmonics }
  })
  for (const [i, a] of shapes.entries()) for (const b of shapes.slice(i + 1)) {
    const distance = Math.hypot(...a.harmonics.map((v, j) => v - b.harmonics[j]))
    assert.ok(distance > .005, JSON.stringify([a, b]))
  }
  assert.ok(shapes[2].harmonics[0] > .03, 'Triode asymmetry')
  assert.ok(shapes[4].harmonics[1] > .03, 'diode clipping')
  assert.ok(shapes[4].harmonics[0] < .001, 'matched pair')
  console.log('Warmer stages, 2nd/3rd/5th relative to fundamental', JSON.stringify(shapes))
})

test('a sustained note drives the valve progressively harder without losing its second harmonic', () => {
  const note = tone(250, .22, 1.6)
  let previous = 0
  for (const audioWarmDrive of [8, 14, 20, 26, 32]) {
    const state = { ...plain, audioWarmDrive, audioWarmModel: m.warmModels.indexOf('Triode') }
    const out = play(m.makeWarmth(48000, state), note)
    const fundamental = part(out, 250), second = part(out, 500) / fundamental
    assert.ok(Math.abs(fundamental - .22) < .02, 'level at ' + audioWarmDrive)
    assert.ok(second > .02 && second > previous, audioWarmDrive + ' dB H2 ' + second)
    previous = second
  }
})

test('the tape head lifts the low end and transformer distortion follows flux', () => {
  // Measure the isolated stage before the common compressor and gain match.
  // An eighth of a second contains an exact number of cycles of every probe.
  const measure = (name, hz, amplitude) => {
    const rate = 192000, period = rate / 8, model = m.warmModels.indexOf(name)
    const stage = m.warmStage(rate, m.diodePair())
    const input = Float64Array.from({ length: period }, (_, i) => amplitude * Math.sin(2 * Math.PI * hz * i / rate))
    const out = new Float64Array(period)
    stage.render(model, input, out, period)
    stage.render(model, input, out, period)
    let a = 0, b = 0, c = 0, d = 0
    for (let i = 0; i < period; i++) {
      const phase = 2 * Math.PI * hz * i / rate
      const y = out[i]
      a += y * Math.sin(phase)
      b += y * Math.cos(phase)
      c += y * Math.sin(3 * phase)
      d += y * Math.cos(3 * phase)
    }
    const base = Math.hypot(a, b)
    return { db: 20 * Math.log10(2 * base / (period * amplitude)), third: Math.hypot(c, d) / base }
  }
  const tape = hz => measure('Studio 15', hz, .001).db
  const mid = tape(1000)
  assert.ok(tape(64) > mid + 1 && tape(12000) < mid - 2)
  assert.ok(measure('Line Iron', 64, .65).third > 2 * measure('Line Iron', 1000, .65).third)
})

test('model selection never changes the original defaults, stereo silence or ceiling', () => {
  const old = { ...defaults }
  delete old.audioWarmModel
  const input = noise(.16, .2)
  assert.deepEqual(play(m.makeWarmth(48000, old), input), play(m.makeWarmth(48000, defaults), input))
  for (const rate of [32000, 44100, 48000, 96000]) for (const audioWarmBands of [0, 1]) {
    const s = { ...defaults, audioWarmDrive: 36, audioWarmModel: 0, audioWarmBands, audioWarmOutput: 18, audioWarmCeiling: -6 }
    const kernel = m.makeWarmth(rate, s)
    const l = new Float32Array(128), r = new Float32Array(128), silent = new Float32Array(128)
    const ceiling = 10 ** (-6 / 20)
    for (let i = 0; i < 150; i++) {
      // Rapidly change the selected circuit, then let each stage run alone.
      if (i < 25 || i % 25 === 0) kernel.update({ ...s, audioWarmModel: i < 25 ? i % 5 : i / 25 % 5 })
      kernel.process(i * 128 / rate, input.subarray(0, 128), silent, l, r)
      assert.ok(l.every(x => Number.isFinite(x) && Math.abs(x) <= ceiling + 1e-6))
      assert.ok(r.every(x => Math.abs(x) < 1e-7), 'a silent ear must stay silent')
    }
  }
})

test('model changes interpolate the output instead of resetting the old stage mid-wave', () => {
  const state = { ...plain, audioWarmDrive: 24, audioWarmModel: 2 }
  const left = new Float32Array(128).fill(.3)
  const out = new Float32Array(128), other = new Float32Array(128)
  const a = m.makeWarmth(48000, state)
  for (let i = 0; i < 4; i++) a.process(i * 128 / 48000, left, left, out, other)
  const last = out[127]
  a.update({ ...state, audioWarmModel: 4 })
  a.process(4 * 128 / 48000, left, left, out, other)
  assert.ok(Math.abs(last - out[0]) < .002)
  for (let i = 1; i < out.length; i++) assert.ok(Math.abs(out[i] - out[i - 1]) < .01)
  assert.deepEqual(out, other)
})

test('a hard knee starts at the selected limit and soft knees are continuous at either end', () => {
  assert.equal(m.squeeze(-14, 0), 0)
  assert.equal(m.squeeze(-8, 0), 4)
  assert.equal(m.squeeze(-14, 24), 2)
  for (const knee of [0, .1, 1, 24, 36]) {
    for (const edge of [-14 - knee / 2, -14 + knee / 2]) {
      const increase = m.squeeze(edge + .0001, knee) - m.squeeze(edge - .0001, knee)
      assert.ok(increase >= 0 && increase < .0002)
    }
  }
})

test('AUDIOWARMER moves both splits and keeps a quiet blend flat across their range', () => {
  for (const [low, high] of [[45, 1000], [155, 3650], [600, 11000]]) {
    const s = { ...plain, audioWarmDrive: 0, audioWarmBands: 1, audioWarmMix: 50, audioWarmKnee: 0, audioWarmLowHz: low, audioWarmHighHz: high }
    for (const hz of [low, high, 600, 3000]) {
      const out = play(m.makeWarmth(48000, s), tone(hz, .004, 1.25))
      assert.ok(Math.abs(20 * Math.log10(part(out, hz) / .004)) < .6, JSON.stringify({ low, high, hz }))
    }
  }
})

test('band limits, releases and saturation move their own bands, and stay out of One band', () => {
  const s = { ...plain, audioWarmBands: 1, audioWarmDrive: 18, audioWarmKnee: 8 }
  for (const [index, range, hz] of [[0, 'Low', 55], [1, 'Mid', 650], [2, 'High', 9000]]) {
    const signal = tone(hz, .22, .16), quiet = tone(hz, .0001, .12)
    const playBand = patch => {
      const unit = m.makeWarmth(48000, { ...s, ...patch })
      const out = play(unit, signal), back = [...unit.meter.slice(2, 5)]
      play(unit, quiet)
      return { out, back, fall: unit.meter[2 + index] }
    }
    const key = 'audioWarm' + range
    const original = playBand({})
    const lower = playBand({ [key + 'Limit']: -8 })
    assert.ok(lower.back[index] > original.back[index] + 4, range)
    for (let i = 0; i < 3; i++) if (i !== index) assert.equal(lower.back[i], original.back[i], range)
    const shorter = playBand({ [key + 'Release']: .25 })
    const longer = playBand({ [key + 'Release']: 4 })
    assert.ok(shorter.fall < longer.fall - 1, range)
    assert.ok(playBand({ audioWarmRelease: .25 }).fall < playBand({ audioWarmRelease: 4 }).fall - 1, range)
    const color = playBand({ [key + 'Bend']: 18 })
    assert.ok(color.out.some((v, i) => Math.abs(v - original.out[i]) > .01), range)
    const single = playBand({ audioWarmBands: 0 })
    const changed = playBand({ audioWarmBands: 0, [key + 'Limit']: -8, [key + 'Release']: 4, [key + 'Bend']: 18 })
    assert.deepEqual(changed.out, single.out)
  }
})

test('Studio 15 stocks and the shared valves can be auditioned independently', () => {
  const signal = noise(.13, .23)
  const s = { ...plain, audioWarmModel: 1, audioWarmDrive: 18 }
  const render = patch => play(m.makeWarmth(48000, { ...s, ...patch }), signal)
  const original = render({})
  const magnetic = render({ audioWarmStock: 1 })
  const warmed = render({ audioWarmValve: 1 })
  const different = (a, b) => assert.ok(a.some((v, i) => Math.abs(v - b[i]) > 1e-5))
  different(original, magnetic)
  different(original, warmed)
  different(magnetic, render({ audioWarmStock: 2 }))
  different(magnetic, render({ audioWarmStock: 1, audioWarmBias: -90 }))
  different(magnetic, render({ audioWarmStock: 1, audioWarmFlux: 75 }))
  different(warmed, render({ audioWarmValve: 2 }))
  for (const [field, value] of [['Grid', 32], ['Cathode', 165], ['Sag', 0]]) {
    different(warmed, render({ audioWarmValve: 1, ['audioWarm' + field]: value }))
  }
  assert.deepEqual(original, render({ audioWarmStock: 1, audioWarmFlux: 0 }))
  assert.deepEqual(render({ audioWarmModel: 0 }), render({ audioWarmModel: 0, audioWarmStock: 2 }))
  const simple = Object.fromEntries(Object.entries(s).filter(([field]) => !(field in m.warmStation)))
  assert.deepEqual(original, play(m.makeWarmth(48000, simple), signal))
})

test('live mastering edits respect stereo silence and the sample ceiling from 8 to 192 kHz', () => {
  const s = { ...plain, ...m.warmPresets['Ember press'], audioWarmCeiling: -6, audioWarmModel: 1 }
  let seed = 93
  const roll = () => {
    seed = Math.imul(16807, seed) >>> 0
    return seed / 4294967296
  }
  for (const rate of [8000, 32000, 44100, 48000, 96000, 192000]) {
    const dsp = m.makeWarmth(rate, s)
    const src = new Float32Array(128), zero = new Float32Array(128), out = new Float32Array(128), right = new Float32Array(128)
    dsp.process(0, zero, zero, out, right)
    assert.equal(loudest(out), 0)
    for (let step = 0; step < 160; step++) {
      const patch = { ...s }
      for (const field of Object.keys(m.warmStation)) {
        const [, lo, hi] = m.audiowarmer.controls[field]
        patch[field] = lo + (hi - lo) * roll()
      }
      if (step % 20 === 0) patch.audioWarmModel = Math.round(4 * roll())
      dsp.update(patch)
      for (let i = 0; i < src.length; i++) src[i] = 2 * roll() - 1
      dsp.process(step * 128 / rate, src, zero, out, right)
      assert.ok(dsp.meter.every(Number.isFinite) && loudest(out) <= .50119, rate + ' / ' + step)
      assert.equal(loudest(right), 0, rate + ' / ' + step)
    }
  }
})

test('Three keeps its warmth after sleep even if the valve controls never send another frame', () => {
  const hit = tone(700, .22, .04)
  function recall(bend, edit) {
    const s = { ...plain, audioWarmModel: 0, audioWarmValve: 0, audioWarmBands: 1,
      audioWarmLowBend: bend, audioWarmMidBend: bend, audioWarmHighBend: bend, audioWarmGrid: 15 }
    const dsp = m.makeWarmth(48000, s)
    play(dsp, hit)
    play(dsp, new Float32Array(blocks(2)))
    // Grid is parked with Original. Its only effect here is delivering
    // another settings frame. Both boards should wake up already warm.
    if (edit) dsp.update({ ...s, audioWarmGrid: 21 })
    return play(dsp, hit)
  }
  for (const db of [0, 6, 24]) assert.deepEqual(recall(db, false), recall(db, true))
  assert.notDeepEqual(recall(0, false), recall(24, false))
})

test('a parked split or dry filter cannot store a strike for the next Mix or Bands edit', () => {
  for (const change of [{ audioWarmBands: 0 }, { audioWarmMix: 100 }]) {
    const s = { ...plain, audioWarmDrive: 24, audioWarmBands: 1, audioWarmMix: 37,
      audioWarmLowBend: 13, audioWarmMidBend: 18, audioWarmHighBend: 17, audioWarmLowHz: 45 }
    const dsp = m.makeWarmth(48000, s)
    const a = tone(78, .42, .1).subarray(0, 128), b = tone(440, .075, .1).subarray(0, 128)
    const l = new Float32Array(128), r = new Float32Array(128)
    function run(count) {
      let top = 0
      while (count--) {
        dsp.process(0, a, b, l, r)
        top = Math.max(top, loudest(l))
      }
      assert.ok(loudest(r) > .001)
      return top
    }
    assert.ok(run(26) > .001)
    dsp.update({ ...s, ...change })
    run(115) // Finish the 22 ms slew and park the branch with audio present.
    a.fill(0)
    run(750) // Two seconds of silence on just the left. The strip stays awake.
    dsp.update(s)
    assert.ok(run(34) < .00001, JSON.stringify(change))
  }
})
