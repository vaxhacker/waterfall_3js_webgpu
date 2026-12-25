import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['mood-design', 'audio-design', 'brin-score', 'strike-input', 'didgeridoo-design', 'pan-ford-score', 'wf2080-score', 'wf2080-design']
      .map((name) => `export * from './src/sim/${name}'`).join('\n'),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', loader: { '.wgsl': 'text' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const scene = (patch = {}) => ({ ...m.audioDefaults, ...patch })
const pitchClass = (hz, root) => ((Math.round(12 * Math.log2(hz / root)) % 12) + 12) % 12

test('a scene without a mood is heard exactly as written', () => {
  const s = scene()
  assert.equal(m.audioDefaults.audioMood, 0)
  assert.equal(m.inMood(s), s)
  assert.equal(m.moodPitch(s, 431.7), 431.7)
  assert.equal(m.moodStep(s, 6), 6)
  assert.equal(m.moodReply(s, 3), undefined)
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

test('a pure interval that fits keeps its tuning, and one that does not moves by whole semitones', () => {
  const calm = scene({ audioMood: 3, audioRoot: 100 })
  assert.equal(m.moodPitch(calm, 150), 150)
  // The major seventh of the drone becomes the octave in a five-note mood.
  assert.ok(Math.abs(m.moodPitch(calm, 375) / 375 - 2 ** (1 / 12)) < 1e-12)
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

test('Brïn Éo and the splash bells play in the mood', () => {
  for (let i = 1; i <= m.moods.length; i++) for (let scale = 0; scale < 4; scale++) {
    const s = scene({ audioMood: i, audioBrinScale: scale }), { notes } = m.moods[i - 1]
    for (let n = 0; n < 40; n++) {
      assert.ok(notes.includes(pitchClass(m.brinPitch(s, 'Felt', n), s.audioRoot)))
      assert.ok(notes.includes(pitchClass(m.moodReply(s, n), s.audioRoot)))
    }
  }
})

test('one splash asks for one bell', () => {
  let sensor = { count: 4, age: 5 }
  const read = m.strikeReader('audioMoodStrike', () => sensor)
  const s = { ...scene({ audioMood: 1 }), routes: { audioMoodStrike: 16 }, chainLanes: { audioMoodStrike: 12 }, routeAmounts: { audioMoodStrike: { 16: 1 } }, sceneDepth: 100 }
  assert.equal(read(s, true), undefined)
  sensor = Object.assign(sensor, { count: 5, age: 0.01 })
  assert.equal(read(s, false), 100)
  assert.equal(read(s, false), undefined)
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
