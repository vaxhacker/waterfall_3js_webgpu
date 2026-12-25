import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: ['settings/settings', 'modulation/modulation', 'instruments/chant/chant-score', 'instruments/chant/chant']
      .map(module => `export * from './src/simulation/${module}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', minify: true, target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('Chant never quantizes a vowel sweep to the five vowel labels', () => {
  const second = Array.from({ length: 401 }, (_, i) => m.chantFormants(i / 4)[1])
  for (let i = 1; i < second.length; i++) assert.ok(second[i] > second[i - 1])
  for (const lower of [0, 25, 50, 75]) {
    const a = m.chantFormants(lower), b = m.chantFormants(lower + 25)
    const middle = m.chantFormants(lower + 12.5)
    for (let i = 0; i < 4; i++) assert.ok(Math.abs(middle[i] - Math.sqrt(a[i] * b[i])) < 1e-8)
  }
})

test('Changing a sustained vowel recovers the original motion even from a clipped endpoint', () => {
  for (const patch of Object.values(m.chantPresets)) {
    const s = { audioTempo: 96, audioRoot: 110, ...patch, audioChantMotion: 100 }
    for (let line = 0; line < 8; line++) {
      const held = m.chantLine({ ...s, audioChantMouth: 0 }, line)
      const changed = m.chantLine({ ...s, audioChantMouth: 100 }, line)
      const fresh = m.chantLine(s, line)
      for (const [i, event] of fresh.events.entries()) {
        assert.equal(m.chantVowel(s, held.events[i].shape), event.vowel)
        assert.equal(m.chantVowel(s, changed.events[i].shape), event.vowel)
        assert.equal(m.chantVowel({ ...s, audioChantMotion: 0 }, event.shape), s.audioChantMouth)
        assert.equal(held.events[i].duration, changed.events[i].duration)
        assert.equal(event.pitch, held.events[i].pitch)
      }
    }
  }
})

test('All Chant settings are routable and sidechain vowel motion keeps a silent singer silent', () => {
  const keys = Object.keys(m.chantControls)
  for (const key of keys) {
    assert.ok(m.assignable(key))
    assert.deepEqual(m.controls[key], m.chantControls[key])
  }
  for (const patch of Object.values(m.chantPresets)) assert.deepEqual(Object.keys(patch).sort(), keys.toSorted())
  const patch = m.editMapping(m.defaults, { key: 'audioChantMouth', bit: 16, amount: 0.6 })
  const quiet = m.modulate({ ...m.defaults, ...patch }, 0, 0)
  const loud = m.modulate({ ...m.defaults, ...patch }, 0, 1)
  assert.notEqual(quiet.audioChantMouth, loud.audioChantMouth)
  assert.equal(loud.audioChant, 0)
})

test('The answer waits for the chosen pause without moving a note or the next question', () => {
  for (const patch of Object.values(m.chantPresets)) {
    const s = { audioTempo: 96, audioRoot: 110, ...patch }
    assert.equal(s.audioChantPause, 1)
    for (let line = 0; line < 8; line++) {
      const written = m.chantLine(s, line)
      for (const audioChantPause of [0.25, 4, 8]) {
        const held = m.chantLine({ ...s, audioChantPause }, line)
        assert.deepEqual(held.events, written.events)
        assert.equal(held.pause, written.pause * (line % 2 ? 1 : audioChantPause))
        assert.ok(held.pause > 0, 'a rest always closes the question')
      }
    }
  }
})
