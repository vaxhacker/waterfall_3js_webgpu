import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['settings', 'config', 'sequencer', 'acid-patterns', 'modulation']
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
