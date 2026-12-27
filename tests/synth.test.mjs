import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['settings', 'config', 'sequencer', 'bass-waves', 'acid-patterns', 'modulation',
      'percussion', 'audio-nodes', 'audio-playback', 'pulse-clock', 'note-output']
      .map(name => `export * from './src/sim/${name}'`).join('\n'),
  },
  bundle: true, platform: 'node', format: 'esm', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const classics = [
  'Orchard dub', 'Rubber step', 'Contrary motion', 'Stutter acid', 'Tape chords',
  'Firefly keys', 'Quay steps', 'Negative space', 'Glass splice', 'Opal resolution',
  'Milkweed', 'Pocket sun', 'Bent aerial', 'Two panes', 'Hollow keys',
  'Distant dial', 'Plastic ocean', 'Soft reset', 'Last acetate', 'Half a mile', 'Slate dub',
]
const programs = m.acidPatterns.map(({ name }) => m.synthPresets[name])

test('Into K-Space keeps every pitch and drum layer over five minutes of queued attacks', t => {
  const s = Object.freeze(m.preset(m.presets.findIndex(p => p.name === 'Into K-Space')))
  // Count just the two players. A stopped source marks the entire path
  // busy through its scheduled end, including any later layer of a hit.
  function schedule(fresh) {
    const counts = { gain: 0, pan: 0, filter: 0, oscillator: 0, sample: 0, starts: 0 }
    const ctx = { currentTime: 0, sampleRate: 48000 }
    function make(kind) {
      counts[kind]++
      const idle = () => assert.ok(node.until < ctx.currentTime, `changed a playing or queued ${kind}`)
      const param = () => ({
        set value(x) { idle(); assert.ok(Number.isFinite(x)) },
        setValueAtTime: idle, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
        setValueCurveAtTime() {}, setTargetAtTime() {},
      })
      const node = {
        until: -1, gain: param(), pan: param(), frequency: param(), detune: param(), Q: param(),
        connect(to) {
          assert.ok(!this.to, 'old route still attached')
          this.to = to
          return to
        },
        disconnect(to) {
          idle()
          if (to) assert.equal(this.to, to)
          this.to = undefined
        },
        start() { counts.starts++ },
        stop(time) {
          for (let n = this; n; n = n.to) n.until = Math.max(n.until ?? -1, time)
        },
      }
      return node
    }
    ctx.createGain = () => make('gain')
    ctx.createStereoPanner = () => make('pan')
    ctx.createBiquadFilter = () => make('filter')
    ctx.createOscillator = () => make('oscillator')
    ctx.createBufferSource = () => make('sample')
    const nodes = m.audioNodes(ctx)
    const synth = m.createSequencer(nodes, {})
    const kit = m.createPercussion(nodes, { duration: 5 }, {})
    synth.update(s)
    kit.update(s)
    const clock = new m.PulseClock()
    clock.resume(0, 0.008)
    const length = 15 / s.audioTempo
    for (let i = 0; i < 7500; i++) {
      const t = 0.04 * i
      // Freeze only the reference device clock so no lane is ever available.
      if (!fresh) ctx.currentTime = t
      clock.schedule(t, t + 0.008 + m.scheduleAhead, length, s.audioSwing, p => {
        if (p.time >= 300) return
        synth.pulse(s, p.step, p.swung, p.seconds)
        kit.pulse(s, p.step, p.swung)
      })
    }
    return counts
  }
  const reference = schedule(true), pooled = schedule(false)
  t.diagnostic(JSON.stringify({ reference, pooled }))
  assert.ok(reference.starts > 9000)
  for (const key of ['starts', 'oscillator', 'sample', 'filter']) assert.equal(pooled[key], reference[key], key)
  assert.ok(pooled.pan <= 32 && pooled.gain < reference.gain / 6)
})

test('a full reserve lets an extra attack play and never reuses the current audio frame', () => {
  const ctx = { currentTime: 0 }
  const reserve = m.noteReserve(ctx, () => ({}))
  const batch = (key, until) => Array.from({ length: 24 }, () => reserve(key, until).path)
  const first = new Set(batch('glass', 1))
  assert.equal(first.size, 24)
  ctx.currentTime = 1
  assert.ok(batch('glass', 2).every(item => !first.has(item)))
  ctx.currentTime = 1.5
  assert.ok(batch('snare', 2).every(item => !first.has(item)))
  const next = batch('glass', 2)
  assert.equal(new Set(next).size, 24)
  assert.equal(next.filter(item => first.has(item)).length, 16)
})

test('Tiny Acid appends four programs without replacing a classic score or starting the Synth', () => {
  assert.equal(m.defaults.audioSynth, 0)
  assert.equal(m.defaults.audioSynthPattern, 0)
  assert.equal(programs.length, 4)
  const read = m.synthReader()
  const variation = { audioSynthSeed: 999, audioSynthRests: 1, audioSynthSlides: 8, audioSynthAccents: 8 }
  for (const [i, name] of classics.entries()) {
    const score = m.synthPatterns[i]
    assert.equal(score.name, name)
    assert.equal(m.synthPresets[name].audioSynthPattern, i)
    assert.equal(read({ ...m.synthPresets[name], ...variation }), score)
    const saved = m.restorePatch(0, { audioSynthPattern: i }, () => Error('invalid old patch'))
    assert.equal(read(saved), score)
  }
  for (const patch of programs) {
    assert.ok(patch.audioSynthPattern >= classics.length)
    const source = { ...m.preset(0), ...patch, ...variation, audioSynth: 29 }
    const restored = m.restorePatch(0, m.presetPatch(0, source), () => Error('invalid new patch'))
    assert.deepEqual(m.validateSettings(restored), restored)
    assert.deepEqual(read(restored), m.synthReader()(source))
  }
})

test('bass wave is saved separately from the notes and absent on old links', () => {
  const read = m.synthReader()
  const legacy = m.restorePatch(0, { audioSynthPattern: 21 }, () => Error('invalid old patch'))
  assert.equal(legacy.audioSynthWave, 0)
  assert.ok(m.assignable('audioSynthWave'))
  const phrase = read(legacy)
  for (let i = 0; i < 6; i++) {
    const patch = m.presetPatch(0, { ...legacy, audioSynthWave: i })
    const restored = m.restorePatch(0, patch, () => Error('invalid wave patch'))
    assert.equal(restored.audioSynthWave, i)
    assert.equal(read(restored), phrase)
  }
})

test('the card builds each periodic wave once per context and leaves internal oscillators alone', () => {
  const context = () => ({ createPeriodicWave: (real, sine) => ({ real, sine }) })
  const carrier = { context: context(), setPeriodicWave(wave) { this.wave = wave } }
  m.setBassWave(carrier, 0)
  assert.equal(carrier.type, 'sawtooth')
  m.setBassWave(carrier, 0, true)
  assert.equal(carrier.type, 'triangle')
  m.setBassWave(carrier, 1)
  assert.equal(carrier.type, 'square')
  assert.equal(carrier.wave, undefined)
  m.setBassWave(carrier, 1.9)
  const first = carrier.wave
  assert.equal(first.sine[0], 0)
  assert.ok(first.real.every(x => x === 0))
  assert.ok(Math.abs(Math.hypot(...first.sine) - 0.78) < 1e-6)
  m.setBassWave(carrier, 3)
  assert.notEqual(carrier.wave, first)
  m.setBassWave(carrier, 2)
  assert.equal(carrier.wave, first)
  carrier.context = context()
  m.setBassWave(carrier, 2)
  assert.notEqual(carrier.wave, first)
})

test('every variation has an anchored root, the requested counts and legal ties even at maximum rests', () => {
  const read = m.synthReader()
  for (const patch of programs) {
    for (let seed = 1; seed <= 999; seed += 13) {
      for (const [rests, slides, accents] of [[0, 0, 0], [16, 8, 8], [seed % 17, seed % 9, (seed + 3) % 9]]) {
        const s = { ...patch, audioSynthSeed: seed, audioSynthRests: rests, audioSynthSlides: slides, audioSynthAccents: accents }
        const phrase = read(s)
        assert.deepEqual(phrase.bass[0].slice(0, 2), [0, 0])
        assert.equal(phrase.bass.length, 32 - rests)
        assert.equal(phrase.acid.slides.size, slides)
        assert.equal(phrase.bass.filter(hit => hit[3] === 1).length, accents)
        let previous = -1
        for (const [i, [at, pitch, gate, strength]] of phrase.bass.entries()) {
          assert.ok(at > previous && at < 32)
          assert.ok(pitch >= -12 && pitch <= 12 && strength > 0 && strength <= 1)
          assert.ok(0 < m.acidGate(gate, 0.2) && m.acidGate(gate, 0.2) < m.acidGate(gate, 1))
          assert.ok(m.acidGate(gate, 1) < m.acidGate(gate, 2) && m.acidGate(gate, 2) < 1)
          if (phrase.acid.slides.has(at)) {
            const target = phrase.bass[i + 1]
            assert.equal(target[0], at + 1)
            assert.notEqual(target[1], pitch)
            assert.ok(target[3] < 1)
            assert.ok(!phrase.acid.slides.has(at + 1))
          }
          previous = at
        }
      }
    }
  }
})

test('seed, rests, slides and accents are independent, repeatable bass edits', () => {
  const read = m.synthReader()
  for (const patch of programs) {
    const original = read(patch)
    assert.equal(read({ ...patch, audioSynthTone: 8800, audioSynthKeys: 0 }), original)
    const seed = read({ ...patch, audioSynthSeed: 751 })
    assert.notDeepEqual(seed.bass, original.bass)
    assert.equal(seed.upper, original.upper)
    assert.deepEqual(read(patch), original)
    assert.deepEqual(m.synthReader()(patch), original)
    const full = read({ ...patch, audioSynthRests: 0 })
    for (const hit of original.bass) assert.deepEqual(full.bass[hit[0]], hit)
    assert.deepEqual(full.acid.slides, original.acid.slides)
    const flat = read({ ...patch, audioSynthAccents: 0 })
    assert.deepEqual(flat.acid.slides, original.acid.slides)
    assert.deepEqual(flat.bass.map(hit => hit.slice(0, 3)), original.bass.map(hit => hit.slice(0, 3)))
    const detached = read({ ...patch, audioSynthSlides: 0 })
    assert.deepEqual(detached.bass, original.bass)
    for (const variation of [full, flat, detached]) assert.equal(variation.upper, original.upper)
  }
})

test('acid dials share normal mapping and the positive Synth scene route alone selects impact timing', () => {
  for (const [key, value] of Object.entries(m.acid.defaults)) {
    assert.equal(m.defaults[key], value)
    assert.ok(m.assignable(key))
    assert.deepEqual(m.controls[key], m.acid.controls[key])
    assert.ok(m.acid.advice[key])
  }
  const s = { ...m.defaults, ...programs[0], routes: { audioSynth: 16 }, chainLanes: { audioSynth: 12 } }
  assert.equal(m.synthTrigger(s), 12)
  for (const off of [{ sceneDepth: 0 }, { routes: { audioSynth: 1 } }, { chainLanes: { audioSynth: 5 } },
    { routeAmounts: { audioSynth: { 16: -0.1 } } }]) {
    assert.equal(m.synthTrigger({ ...s, ...off }), undefined)
  }
})

test('SPICE leaves the original groove at centre and always keeps the keys, pitches and beat order', () => {
  const read = m.synthReader()
  for (const patch of Object.values(m.synthPresets)) {
    assert.equal(patch.audioSynthSpice, 50)
    const home = read(patch)
    if (!home.acid) assert.equal(home, m.synthPatterns[patch.audioSynthPattern])
    let count = 0
    for (let audioSynthSpice = 0; audioSynthSpice <= 100; ++audioSynthSpice) {
      const s = { ...patch, audioSynthSpice }
      const phrase = read(s)
      assert.equal(read({ ...s, audioSynthTone: 8800 }), phrase)
      assert.equal(phrase.upper, home.upper)
      assert.deepEqual(phrase.bass[0].slice(0, 2), home.bass[0].slice(0, 2))
      assert.ok(phrase.bass.length >= count)
      count = phrase.bass.length
      let previous = -1
      for (const [i, [at, pitch, length, strength]] of phrase.bass.entries()) {
        assert.ok(Number.isInteger(at) && at > previous && at < 32)
        assert.ok(length > 0 && strength > 0 && strength <= 1)
        const original = home.bass.find(hit => hit[0] === at)
        if (original) assert.equal(pitch, original[1])
        else if (!phrase.acid) assert.equal(pitch, phrase.bass[i - 1][1])
        if (phrase.acid?.slides.has(at)) assert.equal(phrase.bass[i + 1][0], at + 1)
        previous = at
      }
      if (audioSynthSpice === 0) assert.notDeepEqual(phrase.bass, home.bass)
    }
    assert.ok(count > home.bass.length, home.name)
    assert.deepEqual(read(patch), home)
  }
})

test('old scenes open at the original groove and a saved remix recalls the same bass on another deck', () => {
  const old = { ...m.preset(0), ...programs[1], audioSynthSeed: 827, audioSynthRests: 13 }
  delete old.audioSynthSpice
  const original = m.validateSettings(old)
  assert.equal(original.audioSynthSpice, 50)
  assert.equal(m.synthReader()(original).bass.length, 19)
  const read = m.synthReader()
  for (const audioSynthSpice of [0, 36, 77, 100]) {
    const remix = { ...original, audioSynthSpice }
    const patch = m.presetPatch(0, remix)
    const restored = m.restorePatch(0, patch, () => Error('invalid SPICE patch'))
    assert.equal(restored.audioSynthSpice, audioSynthSpice)
    assert.deepEqual(m.synthReader()(restored), read(remix))
    assert.equal(read(original).bass.length, 19)
  }
})
