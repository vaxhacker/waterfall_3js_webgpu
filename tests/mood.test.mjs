import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: "export { MoodDial } from './src/ui/mood-dial'\n" + ['mood-design', 'audio-design',
      'brin-score', 'didgeridoo-design', 'pan-ford-score', 'wf2080-score', 'wf2080-design']
      .map((name) => `export * from './src/sim/${name}'`).join('\n'),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', loader: { '.wgsl': 'text' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const scene = (patch = {}) => ({ ...m.audioDefaults, ...patch })
const pitchClass = (hz, root) => ((Math.round(12 * Math.log2(hz / root)) % 12) + 12) % 12

test('an interrupted turn restores the written stop even before Lit echoes a change', () => {
  const input = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }),
    focus() {}, setPointerCapture() {}, hasPointerCapture: () => false,
  }
  const at = (degrees, radius = 50) => ({
    currentTarget: input, pointerId: 7, isPrimary: true, button: 0,
    clientX: 100 - radius * Math.sin(degrees * Math.PI / 180),
    clientY: 100 + radius * Math.cos(degrees * Math.PI / 180),
    preventDefault() {}, stopPropagation() {},
  })
  for (const end of ['pointerup', 'lostpointercapture', 'pointercancel', 'Escape']) {
    const dial = new m.MoodDial()
    dial.stops = ['Off', ...m.moods.map(a => a.name)]
    dial.value = 8
    const edits = []
    dial.addEventListener('choose', e => edits.push(e.detail))
    dial.press(at(350))
    dial.turn(at(30))
    dial.turn(at(32))
    if (end === 'Escape') dial.escape({ ...at(32), key: end })
    else dial.letGo({ ...at(32), type: end })
    dial.letGo({ ...at(32), type: 'lostpointercapture' })
    assert.deepEqual(edits, end === 'pointerup' ? [0] : [0, 8], end)
  }
})

test('a scene without a mood is heard exactly as written', () => {
  const s = scene()
  assert.equal(m.audioDefaults.audioMood, 0)
  assert.equal(m.inMood(s), s)
  assert.equal(m.moodPitch(s, 431.7), 431.7)
  assert.equal(m.moodStep(s, 6), 6)
  assert.deepEqual(Object.keys(m.mood.controls), ['audioMood'])
})

test('every note lands in the mood, close to where it was, and stays there', () => {
  for (const [i, mood] of m.moods.entries()) {
    const s = scene({ audioMood: i + 1 })
    assert.ok(mood.notes.includes(0) && mood.notes.includes(7), `${mood.name} keeps the root and the fifth`)
    for (let step = -24; step <= 48; step++) {
      const moved = m.moodStep(s, step)
      assert.ok(mood.notes.includes(((moved % 12) + 12) % 12), `${mood.name} ${step}`)
      assert.ok(Math.abs(moved - step) <= 2, `${mood.name} moves ${step} to ${moved}`)
      assert.equal(m.moodStep(s, moved), moved)
    }
  }
})

test('the synth and a retuned harmonic agree exactly, and a pure fifth stays pure', () => {
  const calm = scene({ audioMood: 3, audioRoot: 100 })
  assert.equal(m.moodPitch(calm, 150), 150)
  assert.equal(m.moodPitch(calm, 375), 400)
  const sacred = m.inMood(scene({ audioMood: 5, audioRoot: 98 }))
  for (const [ratio, note] of [[3.75, 22], [5, 27]]) {
    const synth = sacred.audioRoot * 2 ** (note / 12)
    assert.equal(m.moodPitch(sacred, sacred.audioRoot * ratio), synth)
  }
})

test('all WF-2080 chord layers follow the same scale as the other instruments', () => {
  for (const [i, mood] of m.moods.entries()) {
    const s = m.inMood(scene({ audioMood: i + 1 }))
    for (const sound of m.wfSounds) for (let bar = 0; bar < 64; bar++) {
      for (const part of m.wfSteps(sound, s, bar)) {
        assert.equal(new Set(part).size, part.length)
        for (const step of part) assert.ok(mood.notes.includes(step % 12), mood.name + ' ' + sound.name)
      }
    }
  }
})

test('a mood never writes to the scene and stays inside every range', () => {
  const extremes = (end) => Object.fromEntries(Object.entries(m.audioControls).map(([key, range]) => [key, range[end]]))
  for (const s of [scene(), scene(extremes(1)), scene(extremes(2))]) for (let i = 1; i <= m.moods.length; i++) {
    const own = Object.freeze({ ...s, audioMood: i }), heard = m.inMood(own)
    for (const key of ['audioSynthTone', 'audioBrinLight', 'audioDensity', 'audioDrift']) {
      const [, low, high] = m.audioControls[key]
      assert.ok(heard[key] >= low && heard[key] <= high, `${m.moods[i - 1].name} ${key} ${heard[key]}`)
    }
    assert.equal(heard.audioLevel, own.audioLevel)
    assert.equal(heard.audioTempo, own.audioTempo)
  }
})

test('a swing laid over a mood keeps the mood, whatever is frozen', () => {
  const heard = Object.freeze(m.inMood(Object.freeze(scene({ audioMood: 7 }))))
  const swung = m.overlay(heard, { audioSwing: 40 })
  assert.equal(swung.audioSwing, 40)
  assert.equal(swung.audioRoot, heard.audioRoot)
  assert.equal(swung.audioMood, 7)
  assert.notEqual(heard.audioSwing, 40)
})

test('Brïn Éo follows the mood across all of its own scales', () => {
  for (let i = 1; i <= m.moods.length; i++) for (let scale = 0; scale < 4; scale++) {
    const s = scene({ audioMood: i, audioBrinScale: scale }), { notes } = m.moods[i - 1]
    for (let n = 0; n < 40; n++) {
      assert.ok(notes.includes(pitchClass(m.brinPitch(s, 'Felt', n), s.audioRoot)))
    }
  }
})

test('turning the dial moves an instrument by the key and never by most of an octave', () => {
  const moved = (a, b) => 12 * Math.log2(b / a)
  for (let root = 55; root <= 330; root++) for (const [i, { key, name }] of m.moods.entries()) {
    const s = scene({ audioRoot: root }), heard = m.inMood({ ...s, audioMood: i + 1 }), at = `${name} at ${root} Hz`
    const drone = moved(m.dronePitch(root, 0), m.dronePitch(heard.audioRoot, 0, m.writtenRoot(heard)))
    assert.ok(Math.abs(drone - key) < 1e-9, `didgeridoo, ${at}: ${drone}`)
    const bass = moved(m.fordRoot(root), m.fordRoot(heard.audioRoot, m.writtenRoot(heard)))
    assert.ok(Math.abs(bass - key) < 1e-9, `PAN•FORD, ${at}: ${bass}`)
    assert.equal(m.wfFold(m.writtenRoot(heard)), m.wfFold(root))
  }
})

test('PAN•FORD plays its phrase in the mood', () => {
  for (const [i, { notes, name }] of m.moods.entries()) for (let own = -12; own <= 12; own++) for (let step = -12; step <= 12; step++) {
    const s = m.inMood(scene({ audioMood: i + 1, audioPanFordRoot: own }))
    assert.ok(notes.includes(pitchClass(m.fordPitch(s, step), s.audioRoot)), `${name} ${own} ${step}`)
  }
})
