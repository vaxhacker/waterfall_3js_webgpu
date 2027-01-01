import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: ['pulse-clock', 'sankyoku', 'sankyoku-rhythm', 'sankyoku-design', 'sankyoku-kernel', 'sankyoku-phrase', 'modulation', 'settings', 'config', 'mixer']
      .map(name => `export * from './src/sim/${name}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  write: false, bundle: true, platform: 'node', format: 'esm', target: 'es2022', minify: true,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const s = m.sankyoku.defaults

test('Sankyoku inherits silence, owns a strip and recalls only full local patches', () => {
  const scene = { ...m.defaults }
  const keys = Object.keys(s)
  for (const key of keys) {
    delete scene[key]
    assert.ok(m.assignable(key))
    assert.deepEqual(m.controls[key], m.sankyoku.controls[key])
  }
  assert.equal(m.validateSettings(scene).audioSankyoku, 0)
  assert.deepEqual(m.mixerBuses.find(strip => strip.id === 'Sankyoku').sources, ['audioSankyoku'])
  assert.equal(s.audioSankyokuDrumPulses, 0)
  assert.ok(m.sankyokuPresets.length >= 12)
  const patches = new Set()
  for (const { name, patch } of m.sankyokuPresets) {
    assert.deepEqual(Object.keys(patch).sort(), keys.filter(key => key !== 'audioSankyoku').sort())
    const validated = m.validateSettings({ ...m.defaults, audioSankyoku: 43, ...patch })
    assert.equal(validated.audioSankyoku, 43)
    for (const key of Object.keys(patch)) assert.equal(validated[key], patch[key], `${name} ${key}`)
    patches.add(JSON.stringify(patch))
  }
  assert.equal(patches.size, m.sankyokuPresets.length)
})

test('thirteen bridges transpose together and retain the re-entrant first string', () => {
  const pitches = Array.from({ length: 13 }, (_, i) => m.pitchName(m.kotoPitch(98, 0, i)))
  assert.deepEqual(pitches, ['D4','G3','A3','B♭3','D4','E♭4','G4','A4','B♭4','D5','E♭5','G5','A5'])
  for (const i of m.tunings.keys()) {
    assert.equal(m.kotoPitch(189, i, 0), m.kotoPitch(189, i, 4))
    for (let j = 1; j < 8; j++) {
      assert.ok(Math.abs(2 * m.kotoPitch(91, i, j) - m.kotoPitch(91, i, j + 5)) < 1e-9)
    }
  }
})

test('MIDI plucks follow the thirteen koto bridges with the automatic part resting', () => {
  const sources = []
  const param = () => ({
    setValueAtTime(value) { this.first ??= value }, linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {}, setTargetAtTime() {},
  })
  const node = () => ({
    connect(to) { this.to = to; return to }, gain: param(), pan: param(), frequency: param(), Q: param(),
  })
  const ctx = {
    currentTime: 1, sampleRate: 48000, createWaveShaper: node, createBuffer: () => ({ copyToChannel() {} }),
    createBufferSource() {
      const source = { ...node(), playbackRate: param(), detune: param(), start(at) { this.at = at }, stop(at) { this.end = at } }
      sources.push(source)
      return source
    },
  }
  const koto = m.createSankyoku({ ctx, lead: 0, gain: node, pan: node, filter: node, set() {} }, node())
  const settings = { ...s, audioRoot: 110, audioMood: 0, audioSankyoku: 80, audioSankyokuKotoPulses: 0 }
  koto.update(settings, 0)
  koto.perform(60, .4, 1.2, .1)
  koto.perform(64, .8, 1.3, .1)
  koto.perform(72, .8, 1.4, .1)
  koto.update(settings, 0)
  assert.deepEqual(sources.map(s => s.at), [1.2, 1.2, 1.3, 1.3, 1.4, 1.4])
  assert.equal(sources[0].buffer, sources[2].buffer, 'first and fifth strings share a tuning')
  assert.equal(sources[0].to.gain.first * 2, sources[2].to.gain.first)
  ctx.currentTime = 1.41
  assert.deepEqual(koto.read().points.map(([note]) => note), [0, 4, 12])
  koto.perform(61, 1, 1.6, .1)
  koto.cancelNotes(1.6)
  assert.equal(sources.at(-1).end, 1.6)
  assert.ok(sources[0].end > 1.6)
})

test('all four parts resolve true tuplets at the shared sixteenth clock, including negative phases', () => {
  const parts = [3, 5, 7, 11]
  const quartet = m.sankyokuPresets.find(p => p.name === 'Crossing tides').patch
  for (const cycle of [0, 1, 1_000_000]) {
    for (const [i, id] of m.players.entries()) {
      const line = m.sankyokuPattern(quartet, id, cycle)
      assert.equal(line.length, parts[i])
      assert.ok(line.every(m.sounds))
      for (const [index, pulse] of line.entries()) {
        assert.equal(pulse.position, index / parts[i])
        const tick = 0.125
        assert.ok(Math.abs(m.pulseTime(pulse, pulse.step * tick, tick, 4 / parts[i]) - index * 4 / parts[i]) < 1e-12)
      }
    }
  }
  for (const count of Array.from({ length: 24 }, (_, i) => i)) {
    for (const beats of [2, 3, 8, 11, 16]) {
      for (const offset of [-12, -1.01, -0.5, 0, 0.37, 1, 12]) {
        const patch = { ...s, audioSankyokuKotoPulses: count, audioSankyokuKotoOffset: offset, audioSankyokuCycle: beats }
        const line = m.sankyokuPattern(patch, 'Koto', 12)
        assert.equal(line.length, count)
        for (const [i, pulse] of line.entries()) {
          const previous = i ? line[i - 1].position : line.at(-1).position - 1
          assert.ok(Math.abs(pulse.position - previous - 1 / count) < 1e-10)
          assert.equal(pulse.step, Math.floor(pulse.step))
          assert.ok(pulse.fraction >= 0 && pulse.fraction < 1)
          assert.ok(Math.abs(pulse.position * beats * 4 - pulse.step - pulse.fraction) < 1e-10)
          assert.ok(pulse.string >= 0 && pulse.string < 13 && pulse.velocity > 0 && pulse.velocity <= 1)
        }
      }
    }
  }
})

test('rests and accents distribute exactly, ma leaves a gap and changing rhythm preserves the other parts', () => {
  for (let count = 0; count <= 23; count++) for (let rests = 0; rests <= 23; rests++) {
    const accents = (7 * rests + 5 * count) % 24
    const patch = { ...s, audioSankyokuKotoPulses: count, audioSankyokuKotoRests: rests, audioSankyokuKotoAccents: accents }
    const line = m.sankyokuPattern(patch, 'Koto', 3)
    const heard = Math.max(0, count - rests)
    assert.equal(line.filter(m.sounds).length, heard)
    assert.equal(line.filter(p => p.mark === 'accent').length, Math.min(heard, accents))
  }
  const other = { ...s, audioSankyokuKotoOffset: 3.25, audioSankyokuKotoRests: 5 }
  assert.deepEqual(m.sankyokuPattern(s, 'Flute', 17), m.sankyokuPattern(other, 'Flute', 17))
  const ending = m.sankyokuPattern({ ...s, audioSankyokuMa: 50 }, 'Koto', 3)
  assert.ok(ending.every(p => m.sounds(p) === (p.position < 0.5)))
})

test('phrasing, evolving contours, swing and phase drift stay independent and reproducible', () => {
  const fixed = { ...s, audioSankyokuHuman: 0, audioSankyokuEvolve: 0 }
  const line = (p, n) => m.sankyokuPattern(p, 'Shamisen', n)
  assert.deepEqual(line(fixed, 0), line(fixed, 112))
  assert.deepEqual(line(s, 71), line(s, 71))
  assert.notDeepEqual(line({ ...fixed, audioSankyokuSeed: 94 }, 0), line(fixed, 0))
  assert.notDeepEqual(line({ ...fixed, audioSankyokuEvolve: 100 }, 31), line(fixed, 0))
  assert.ok(line({ ...fixed, audioSankyokuRange: 0 }, 3).every(p=>p.string === 1))
  const drift = { ...fixed, audioSankyokuTurn: -25 }
  assert.notDeepEqual(line(drift, 1), line(drift, 0))
  assert.deepEqual(line(drift, 20), line(drift, 0))
  assert.equal(m.swungSpan(0, 0.125, 50), 0.1875)
  assert.equal(m.swungSpan(1, 0.125, 50), 0.0625)
  for (const pulse of line(s, 5)) {
    const time = m.pulseTime(pulse, 0, 0.05, 0.1)
    assert.ok(time >= 0.05 * pulse.fraction && time < 0.05)
  }
})

function partial(buffer, hz, start = 0) {
  let x = 0, y = 0
  const length = m.modelRate / 10
  for (let i = 0; i < length; i++) {
    const t = Math.PI * 2 * i * hz / m.modelRate
    x += buffer[i + start * m.modelRate] * Math.cos(t)
    y += buffer[i + start * m.modelRate] * Math.sin(t)
  }
  return 2 * Math.hypot(x, y) / length
}

test('modal synthesis separates ringing strings, bridge buzz, air noise, skin and rim', () => {
  const rms = (buf, start = 0) => Math.sqrt(buf.slice(start*m.modelRate, (start+0.1)*m.modelRate)
    .reduce((sum,x) => sum + x*x, 0) / (m.modelRate/10))
  const koto = m.renderLayer('Koto', 220)
  const lute = m.renderLayer('Shamisen', 220)
  const buzz = m.renderLayer('Buzz', 220)
  const flute = m.renderLayer('Flute', 220)
  const air = m.renderLayer('Breath', 220)
  const drum = m.renderLayer('Drum', 480)
  const rim = m.renderLayer('Rim', 480)
  assert.deepEqual(air, m.renderLayer('Breath', 220))
  assert.ok(partial(koto, 220) > 0.5 && partial(koto, 440) > 0.2)
  assert.ok(rms(koto, 0.5) > 2.5 * rms(lute, 0.5))
  assert.ok(partial(buzz, 2200) > 0.1 && partial(buzz, 3300) > 0.07 && partial(buzz, 220) < 0.002)
  assert.ok(partial(flute, 220, 1) > 0.5 && partial(air, 220) < 0.02 && rms(air, 0.5) > 0.04)
  assert.ok(partial(drum, 480) > 0.3 && partial(drum, 1132) < partial(rim, 1132) / 3)
  assert.ok(rms(drum, 0.2) > 40 * rms(rim, 0.2))
  for (const layer of ['Koto', 'Tsume', 'Shamisen', 'Bachi', 'Buzz', 'Flute', 'Harmonics', 'Breath', 'Drum', 'Rim']) {
    for (const hz of [55, 440, 1760, 3520]) {
      const samples = m.renderLayer(layer, hz)
      assert.ok(samples.every(Number.isFinite))
      assert.ok(samples[0] === 0)
    }
  }
})

test('radiating bodies emphasize different partials and impacts remain fixed under transposition', () => {
  const koto = m.renderLayer('Koto', 220)
  const shamisen = m.renderLayer('Shamisen', 124)
  const drum = m.renderLayer('Drum', 480)
  // The fourth and sixth partials should speak distinctly on the low koto.
  assert.ok(partial(koto, 880) > 0.8 * partial(koto, 220))
  assert.ok(partial(koto, 1320) > 0.5 * partial(koto, 220))
  assert.ok(partial(koto, 1980, 0.5) < 0.35 * partial(koto, 1980))
  for (const n of [6, 7, 10]) assert.ok(partial(shamisen, 124 * n) > 4 * partial(shamisen, 124))
  assert.ok(partial(drum, 480 * 1.77) > 0.75 * partial(drum, 480))
  for (const id of ['Tsume', 'Bachi', 'Rim']) {
    const hit = m.renderLayer(id, 110)
    assert.deepEqual(hit, m.renderLayer(id, 880))
    assert.ok(hit.some(sample => Math.abs(sample) > 0.25))
  }
})

test('shakuhachi breath leads and trails the core, head motion changes both pitch and colour', () => {
  const note = (life, yuri, air) => m.flutePhrase(life, 294, 1, 0.93, 0,
    { audioSankyokuYuri: yuri, audioSankyokuAir: air })
  const straight = note(3, 0, 100)
  const moving = note(3, 100, 100)
  assert.deepEqual(moving, note(3, 100, 100))
  assert.ok(moving.air[1] > moving.tone[1] && moving.air.at(-2) > moving.tone.at(-2))
  assert.ok(note(3, 100, 0).air.every(x => x === 0))
  for (const { tone, colour, air } of [moving, straight, note(0.056, 100, 100)]) {
    for (const envelope of [tone, colour, air]) {
      assert.equal(envelope[0], 0)
      assert.equal(envelope.at(-1), 0)
      assert.ok(envelope.every(x => Number.isFinite(x) && x >= 0))
    }
  }
  const sustain = curve => curve.subarray(40, 170)
  assert.ok(sustain(straight.pitch).every(cents => Math.abs(cents) < 6))
  assert.ok(Math.max(...sustain(moving.pitch)) > 40 && Math.min(...sustain(moving.pitch)) < -40)
  for (const component of ['tone', 'colour']) {
    assert.ok(sustain(moving[component]).some((x, i) => Math.abs(x - straight[component][40 + i]) > 0.12))
  }
  // The two periodic components loop over an integer number of cycles.
  for (const id of ['Flute', 'Harmonics']) {
    const wave = m.renderLayer(id, 277)
    const start = m.modelRate / 16
    for (let i = start; i < start + 128; i++) assert.ok(Math.abs(wave[i] - wave[i + m.modelRate]) < 1e-6)
  }
})
