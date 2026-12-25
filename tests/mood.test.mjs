import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: "export { MoodDial } from './src/ui/mood-dial'\n" + ['mood-design', 'mood-answer', 'mood-route', 'mood-fit', 'sequencer', 'audio-design',
      'brin-score', 'strike-input', 'didgeridoo-design', 'pan-ford-score', 'wf2080-score', 'wf2080-design']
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
    dial.stops = ['As written', ...m.moods.map(a => a.name)]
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
  assert.equal(m.moodReply(s, 3), undefined)
  assert.equal(s.audioMoodBacking, 0)
  const parked = scene({ audioMoodBacking: 1 })
  assert.equal(m.inMood(parked), parked)
  assert.equal(m.backingPitch(parked, 3.75), parked.audioRoot * 3.75)
})

test('Backing only matches the synth without moving its notes, tone, key or tempo', () => {
  const written = Object.freeze(scene({ ...m.synthPresets['Slate dub'], audioRoot: 98, audioPad: 32, audioBells: 22 }))
  const suggest = m.moodSuggestion()
  const fit = suggest(written)
  assert.equal(fit.name, 'Sacred')
  const backing = Object.freeze({ ...written, audioMood: fit.audioMood, audioMoodBacking: 1 })
  const lead = m.inMood(backing)
  for (const key of Object.keys(written)) if (key !== 'audioMoodBacking') assert.equal(lead[key], written[key], key)
  for (const n of [3, 4, 10, 11]) assert.equal(m.moodStep(lead, n), n)
  for (const r of [1, 1.5, 2, 2.25, 3, 4, 4.5, 6]) assert.equal(m.backingPitch(backing, r), 98 * r)
  assert.equal(m.backingPitch(backing, 3.75), 98 * 2 ** (22 / 12))
  assert.equal(m.backingPitch(backing, 5), 98 * 2 ** (27 / 12))
  for (const patch of [{ audioSynth: 0 }, { audioMixSynthMute: 1 }, { audioMixSynthSolo: 1 },
    { audioMixSynthDry: -60 }, { audioPad: 0, audioBells: 0 }, { audioMixBellsMute: 1, audioMixDroneMute: 1 }]) {
    assert.equal(suggest({ ...written, ...patch }), undefined)
  }
  const whole = m.inMood({ ...backing, audioMoodBacking: 0 })
  assert.notEqual(whole.audioRoot, 98)
  assert.equal(m.backingPitch(whole, 3.75), m.moodPitch(whole, whole.audioRoot * 3.75))
})

test('the bell switch restores Combined and custom sources independently of other routes', () => {
  const k = 'audioMoodStrike'
  const change = s => ({ ...s, ...m.toggleBell(s) })
  const empty = { routes: {}, routeAmounts: {}, routeRanges: {}, chainLanes: {} }
  const first = change(empty)
  assert.equal(first.chainLanes[k], 12)
  assert.equal(first.routeAmounts[k][16], 1)
  const range = { min: 6, max: 77, scale: 1, curve: 0.8 }
  for (const lane of [0, 8, 15, 30]) for (const amount of [undefined, 0, -0.6, 1]) for (const absolute of [false, true]) {
    const s = {
      routes: { [k]: 21, audioMood: 2 },
      chainLanes: { audioSynth: 11, ...(lane ? { [k]: lane } : {}) },
      routeAmounts: { [k]: { 1: -0.3, ...(amount === undefined ? {} : { 16: amount }) } },
      routeRanges: absolute ? { [k]: { 16: range } } : {},
    }
    const copy = structuredClone(s)
    const off = change(s)
    assert.equal(off.routes[k], 5)
    const on = change(JSON.parse(JSON.stringify(off)))
    assert.deepEqual(s, copy)
    assert.deepEqual(on.routes, s.routes)
    assert.deepEqual(on.routeRanges, s.routeRanges)
    assert.deepEqual(on.chainLanes, s.chainLanes)
    assert.equal(on.routeAmounts[k][1], -0.3)
    assert.equal(on.routeAmounts[k][16] ?? 1, amount ?? 1)
    assert.equal(m.bellRoute(on).lane, lane)
  }
  const legacy = { ...empty, routes: { [k]: 16 } }
  const restored = change(change(legacy))
  assert.equal(m.bellRoute(restored).lane, 0)
  assert.deepEqual(restored.chainLanes, {})
  const socket = { ...empty, ...m.bellWiring(empty, { [k]: 16 }) }
  assert.equal(m.bellRoute(socket).lane, 0)
  const removed = { ...socket, ...m.bellWiring(socket, {}) }
  assert.deepEqual(removed.routeAmounts, { [k]: { 16: 1 } })
  assert.deepEqual(change(removed), restored)
  assert.deepEqual(change({ ...empty, routeRanges: { [k]: { 16: range } } }).chainLanes, {})
})

test('a pending bell waits for the eighth, rests, and never follows an old source', () => {
  const sensor = { count: 0, age: 0.01 }
  const s = scene({ audioLevel: 50, audioMood: 5, audioTempo: 120, routes: { audioMoodStrike: 16 }, chainLanes: { audioMoodStrike: 12 } })
  const queued = () => {
    const answer = m.moodAnswer(() => sensor)
    answer.update(s, true)
    sensor.count++
    answer.update(s, false)
    assert.equal(answer.take(s, 1, 0.125), undefined)
    return answer
  }
  const a = queued()
  assert.equal(a.take(s, 2, 0.25).hz, m.moodReply(s, 0))
  sensor.count++
  a.update(s, false)
  assert.equal(a.take(s, 4, 0.5), undefined)
  assert.equal(a.take(s, 14, 1.75), undefined)
  for (const patch of [{ routes: {} }, { chainLanes: { audioMoodStrike: 15 } }, { audioMood: 0 },
    { audioMixBellsMute: 1 }, { audioLevel: 0 }, { routeAmounts: { audioMoodStrike: { 16: -1 } } }]) {
    const pending = queued()
    pending.update({ ...s, ...patch }, false)
    pending.update(s, false)
    assert.equal(pending.take(s, 2, 0.25), undefined)
  }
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
