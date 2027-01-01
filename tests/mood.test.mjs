import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  banner: { js: `
    const window = new EventTarget(), addEventListener = window.addEventListener.bind(window)
    class HTMLInputElement extends EventTarget {}
    class KeyboardEvent extends Event {}
  ` },
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { presets, presetView } from './packages/waterfall-core/src/sim/settings'
      export { MoodDial } from './packages/waterfall-core/src/ui/mood-dial'
      export const input = () => new HTMLInputElement()
      export const key = repeat => Object.assign(new KeyboardEvent('keydown', { cancelable: true }), { key: 'ArrowRight', repeat })
    ` + ['concert-pitch', 'mood-design', 'audio-design', 'mood-score', 'percussion', 'steel-pan', 'grain-player',
      'wf33-design', 'wf33-score', 'wf33-kernel', 'brin-score', 'didgeridoo-design', 'pan-ford-score', 'pan-ford', 'wf2080-score', 'wf2080-design']
      .map((name) => `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n'),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', loader: { '.wgsl': 'text' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const scene = (patch = {}) => ({ ...m.audioDefaults, ...patch })
const pitchClass = (hz, root) => ((Math.round(12 * Math.log2(hz / root)) % 12) + 12) % 12

function moodFace() {
  const input = Object.assign(m.input(), {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }),
    focus() {}, setPointerCapture(id) { this.id = id }, hasPointerCapture(id) { return id === this.id },
    releasePointerCapture() { delete this.id },
  })
  const at = (degrees, radius = 50) => ({
    currentTarget: input, pointerId: 7, isPrimary: true, button: 0,
    clientX: 100 - radius * Math.sin(degrees * Math.PI / 180),
    clientY: 100 + radius * Math.cos(degrees * Math.PI / 180),
    preventDefault() {}, stopPropagation() {},
  })
  return { at, input }
}

test('each printed mood and a one-stop turn agree with the corresponding range value', () => {
  const stops = ['Off', ...m.moods.map(a => a.name)]
  const gap = 360 / stops.length
  for (const [target, name] of stops.entries()) {
    for (const method of ['label', 'turn', 'range']) {
      const { at } = moodFace()
      const dial = Object.assign(new m.MoodDial(), {
        setting: 'audioMood', stops, value: (target + stops.length - 1) % stops.length,
      })
      const edits = []
      dial.addEventListener('choose', e => edits.push(e.detail))
      if (method === 'range') {
        // Native arrow keys send the integer index through the input handler.
        dial.choose(target)
      } else {
        const radius = method === 'turn' ? 50 : 85
        const end = at(target * gap, radius)
        dial.press(method === 'turn' ? at(dial.value * gap, radius) : end)
        dial.turn(end)
        dial.letGo({ ...end, type: 'pointerup' })
      }
      assert.deepEqual(edits, [target], name + ' via ' + method)
      dial.gestures.hostDisconnected()
    }
  }
})

test('a turn restores only its own stop, even before Lit echoes a change', () => {
  const { at, input } = moodFace()
  for (const end of ['pointerup', 'lostpointercapture', 'pointercancel', 'Escape', 'new edit', 'new visit']) {
    const dial = new m.MoodDial()
    dial.stops = ['Off', ...m.moods.map(a => a.name)]
    dial.setting = 'audioMood'
    dial.value = 8
    const edits = [], holds = []
    dial.addEventListener('hold-setting', ({ detail }) => holds.push([detail.key, detail.hold.value]))
    dial.addEventListener('choose', e => edits.push(e.detail))
    dial.press(at(350))
    dial.turn(at(30))
    dial.turn(at(32))
    dial.letGo({ ...at(32), pointerId: 9, type: 'pointerup' })
    assert.deepEqual(holds, [['audioMood', 8]])
    if (end === 'new edit') dial.value = 4
    if (end === 'new visit') {
      dial.scene = {}
      dial.gestures.hostUpdate()
      dial.hands.hostUpdate()
      assert.equal(input.hasPointerCapture(7), false)
      dial.turn(at(170))
    }
    if (end === 'Escape') dial.key({ ...at(32), key: end })
    else dial.letGo({ ...at(32), type: end.startsWith('new') ? 'pointercancel' : end })
    dial.letGo({ ...at(32), type: 'lostpointercapture' })
    assert.deepEqual(edits, end === 'pointerup' || end.startsWith('new') ? [0] : [0, 8], end)
    assert.deepEqual(holds, [['audioMood', 8], ['audioMood', undefined]], end)
    dial.gestures.hostDisconnected()
  }
})

test('a repeating key on the mood dial cannot edit the next visit', () => {
  const dial = Object.assign(new m.MoodDial(), { setting: 'audioMood', value: 3 })
  const holds = []
  dial.addEventListener('hold-setting', ({ detail }) => holds.push(detail.hold.value))
  dial.key(m.key(false))
  dial.scene = {}
  dial.hands.hostUpdate()
  const repeat = m.key(true)
  dial.key(repeat)
  assert.equal(repeat.defaultPrevented, true)
  assert.deepEqual(holds, [3, undefined])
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

test('all eight moods leave every instrument, level, texture and timing choice intact in every scene', () => {
  for (const [index, { name }] of m.presets.entries()) {
    const scene = m.presetView(index)
    assert.equal(m.inMood(scene), scene, name)
    for (const [i, mood] of m.moods.entries()) {
      const written = Object.freeze(m.overlay(scene, { audioMood: i + 1 }))
      const heard = m.inMood(written)
      assert.equal(Object.getPrototypeOf(heard), written, name)
      assert.deepEqual(Reflect.ownKeys(heard).sort(), ['audioRoot', 'writtenRoot'], name)
      assert.equal(heard.writtenRoot, scene.audioRoot)
      assert.equal(heard.audioRoot, scene.audioRoot * 2 ** (mood.key / 12))
    }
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

test('held accompaniment follows the sounding WF-2080 chord across bars, including a change of guide', () => {
  const score = m.moodScore()
  const authored = Object.freeze(scene({
    audioMood: 5, audioRoot: 98, audioWf2080: 52, audioWf2080Sound: 2, audioPad: 59,
    audioCarrier: 40, audioCarrierHz: 369, audioCarrierOffset: 2, audioCarrierSweep: 0.4,
  }))
  const chords = new Set()
  for (const bar of [0, 3, 6, 0]) {
    const s = score(authored, bar)
    const notes = new Set(m.wfSteps(m.soundOf(s), s, bar)[0].map(n => n % 12))
    chords.add(m.chordOf(s))
    for (const ratio of [1, 1.5, 2, 2.25, 3.75]) {
      assert.ok(notes.has(pitchClass(m.chordPitch(s, s.audioRoot * ratio), s.audioRoot)))
    }
    assert.ok(notes.has(pitchClass(s.audioCarrierHz, s.audioRoot)))
    assert.equal(s.audioCarrierOffset, 2)
    assert.equal(s.audioCarrierSweep, 0.4)
    assert.equal(m.chordOf(m.overlay(s, { audioSwing: 20 })), m.chordOf(s))
  }
  assert.ok(chords.size > 1)
  const muted = score({ ...authored, audioMixWf2080Mute: 1 }, 3)
  assert.equal(m.chordOf(muted), m.chordOf(score({ ...authored, audioWf2080: 0 }, 3)))
  assert.equal(authored.audioCarrierHz, 369)
  const off = Object.freeze({ ...authored, audioMood: 0 })
  assert.equal(score(off, 3), off)
})

test('the bass guides the backing without erasing passing tones or forcing the noise layers into tune', () => {
  const score = m.moodScore()
  const s = scene({ audioMood: 5, audioSynth: 50, audioSynthPattern: 0, audioSynthKeys: 0, audioSynthTune: 2 })
  const heard = score(s, 0)
  assert.equal(m.chordStep(heard, 2), 2)
  assert.notEqual(m.chordOf(heard), m.chordOf(score({ ...s, audioMixSynthMute: 1 }, 0)))
  assert.equal(m.moodStep(heard, 0), 0)
  for (const key of ['audioFieldTake', 'audioPitch', 'audioRoar', 'audioApollo', 'audioScripture', 'audioMetalRatio']) {
    assert.equal(heard[key], s[key], key)
  }
})

test('carrier centre stays in the mood across the dial and at both frequency limits', () => {
  const score = m.moodScore()
  for (const [i, mood] of m.moods.entries()) for (const hz of [45, 369, 3600]) {
    const s = score(scene({ audioRoot: 123, audioMood: i + 1, audioCarrier: 38, audioCarrierHz: hz }), 0)
    assert.ok(s.audioCarrierHz >= 45 && s.audioCarrierHz <= 3600)
    assert.ok(mood.notes.includes(pitchClass(s.audioCarrierHz, s.audioRoot)))
  }
})

// Capture actual player instructions, including the order of transposition,
// filtering and playback-rate changes. No browser or audio device needed.
function players() {
  const starts = [], bands = [], rates = []
  const node = () => ({
    connect: target => target, disconnect() {}, pan: {}, Q: {},
    gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setValueCurveAtTime() {} },
  })
  const ctx = {
    sampleRate: 48000, currentTime: 0,
    createWaveShaper: node,
    createOscillator: () => ({
      ...node(), start() {}, stop() {},
      frequency: { setValueAtTime(hz) { starts.push(hz) }, exponentialRampToValueAtTime() {} },
    }),
    createBuffer: (_, length) => ({ getChannelData: () => new Float32Array(length) }),
    createBufferSource: () => ({
      ...node(), playbackRate: {}, stop() {},
      start(_time, offset = 0) {
        assert.ok(Number.isFinite(offset), 'The source offset must be in seconds')
        rates.push(this.playbackRate.value)
      },
    }),
  }
  const nodes = { ctx, gain: node, pan: node, set() {}, filter(_, hz) { bands.push(hz); return node() } }
  return { nodes, node, starts, bands, rates }
}

test('free grains retain their octave when the mood crosses a recording bank boundary', t => {
  t.mock.method(Math, 'random', () => 0) // First harmonic in the bank.
  for (const [audioRoot, audioPitch] of [[55, -12], [110, 0], [220, 12], [120, 0]]) {
    for (const audioMood of [0, 1, 7]) {
      const s = m.inMood(scene({ audioMood, audioRoot, audioPitch, audioGrains: 65, audioGrainBurst: 0,
        audioGrainLive: 0, audioResonance: 100, audioReverse: 0 }))
      const { nodes, node, bands, rates } = players()
      const grains = m.createGrains(nodes, node(), node(), () => ({ duration: 4, sampleRate: 44100 }), {})
      grains.schedule(s, 0, 0.001)
      assert.deepEqual(rates, [2 ** (audioPitch / 12)])
      assert.deepEqual(bands, [s.audioRoot * (audioRoot === 120 ? 3 : 6)])
    }
  }
})

test('ringing and queued PAN•FORD notes track the mood and phrase root without a new attack', () => {
  const tones = [], starts = []
  const param = () => ({ setValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} })
  const node = () => ({
    connect: target => target, gain: param(), frequency: param(), detune: {}, Q: {},
    start(at) { starts.push(at) }, stop() {}, setPeriodicWave() {}, addEventListener() {},
  })
  const ctx = {
    currentTime: 0.5, sampleRate: 48000, createPeriodicWave() {},
    createConstantSource() {
      const offset = param()
      return { offset, start() {}, connect(target) { target.line = offset } }
    },
    createOscillator() {
      const source = node()
      tones.push(source)
      return source
    },
  }
  const set = (p, v) => { p.value = v }
  const nodes = { ctx, lead: 0.01, gain: node, filter: node, oscillator: node, layer: () => () => {},
    track: x => x, slowly: x => x, initialize: set, set }
  const ford = m.createPanFord(nodes, node())
  // Start in a mood that moves the first note. Off must recover the written
  // interval, even if the player already fitted it at the original attack.
  const base = scene({ audioPanFord: 45, audioRoot: 110, audioPanFordRoot: 0, audioMood: 3 })
  ford.update(m.inMood(base))
  ford.play(5, 1)
  ctx.currentTime = 1
  ford.play(-3, 1)
  const attacks = starts.slice()
  assert.ok(attacks[0] < ctx.currentTime && attacks[5] > ctx.currentTime)
  for (const [audioMood, audioPanFordRoot] of [[3, 0], [3, 1], [7, -3], [0, 0]]) {
    const s = m.inMood({ ...base, audioMood, audioPanFordRoot })
    ford.update(s)
    assert.equal(tones.length, 10)
    assert.deepEqual(starts, attacks)
    for (const [i, step] of [5, -3].entries()) {
      const expected = m.fordPitch(s, step)
      for (const [j, tone] of tones.slice(i * 5 + 1, i * 5 + 5).entries()) {
        const cents = j < 2 ? -2.5 : 2.5
        const hz = tone.frequency.value * 2 ** ((tone.detune.line.value + tone.detune.value - cents) / 1200)
        assert.ok(Math.abs(hz - expected) < 1e-10)
      }
    }
  }
})

test('Glass and Sonar fit after the lane shift, leaving the glass transient and frame drum intact', () => {
  const score = m.moodScore()
  function strike(voice, pitch, mood) {
    const { nodes, node, starts } = players()
    const s = score(scene({ audioRoot: 98, audioMood: mood, audioRing1Voice: voice, audioRing1Pitch: pitch,
      audioRing2Level: 0, audioRing3Level: 0 }), 0)
    m.createPercussion(nodes, { duration: 4 }, node()).pulse(s, 0, 0)
    return { s, starts }
  }
  for (const shift of [-12, -5, 0, 7, 12]) {
    const { s, starts } = strike(7, shift, 7)
    assert.equal(starts.length, 2)
    assert.ok(m.moodOf(s).notes.includes(pitchClass(starts[0], s.audioRoot)))
    assert.equal(starts[1], s.audioRoot * 14.1 * 2 ** (shift / 12))
    for (const hz of strike(8, shift, 7).starts) assert.ok(m.moodOf(s).notes.includes(pitchClass(hz, s.audioRoot)))
    assert.deepEqual(strike(1, shift, 7).starts, strike(1, shift, 0).starts)
    assert.equal(strike(7, shift, 0).starts[0], 98 * 6 * 2 ** (shift / 12))
  }
})

test('hand strikes and pitched grain pads follow the dial without retiming the water', () => {
  const score = m.moodScore()
  for (const mood of [0, 3]) {
    const s = score(scene({ audioMood: mood, audioSteel: 60, audioGrains: 60, audioPitch: 0,
      audioGrainLive: 0, audioReverse: 0, audioGrainRoll: 1 }), 0)
    const { nodes, node, bands, rates } = players()
    const pan = m.createSteelPan(nodes, node())
    pan.update(s)
    pan.play(1, 1)
    nodes.ctx.currentTime = 0.01
    assert.equal(pan.read().note, mood ? 0 : 1)
    const grains = m.createGrains(nodes, node(), node(), () => ({ duration: 4, sampleRate: 44100 }), {})
    grains.hold(s, 1)
    assert.equal(rates.at(-1), 2 ** (1 / 12))
    assert.equal(bands[0], 4 * s.audioRoot * (mood ? 1 : 2 ** (1 / 12)))
  }
})

test('WF-33 retains its octave, chord sizes, attack times, accents and tails when the disc turns', () => {
  for (const audioRoot of [45, 46, 90, 92, 185]) for (const [i, mood] of m.moods.entries()) {
    const s = m.inMood(scene({ audioRoot, audioMood: i + 1 }))
    const shift = 12 * Math.log2(m.wf33Frame(s).root / m.wf33Low(audioRoot))
    assert.ok(Math.abs(shift - mood.key) < 1e-10)
  }
  for (const { part } of m.wf33Sounds) for (let step = 0; step < m.wf33Span * 8; step++) {
    for (const written of [m.wf33Notes(part, step), m.wf33UnderWay(part, step)]) {
      assert.equal(m.wf33Pitches({ audioMood: 0 }, written), written)
      for (const [i, mood] of m.moods.entries()) {
        const heard = m.wf33Pitches({ audioMood: i + 1 }, written)
        assert.equal(heard.length, written.length)
        for (const [n, [pitch, velocity, duration]] of heard.entries()) {
          assert.ok(mood.notes.includes(pitch % 12))
          assert.equal(velocity, written[n][1])
          assert.equal(duration, written[n][2])
        }
      }
    }
  }
})

test('the carrier takes the closest playable chord tone when the dial runs out of range', () => {
  const score = m.moodScore()
  for (const audioRoot of [55, 110, 123, 225, 330]) {
    for (const audioCarrierHz of [45, 45.1, 46, 50, 60, 3200, 3599.9, 3600]) {
      for (let audioMood = 1; audioMood <= m.moods.length; audioMood++) {
        const base = scene({ audioRoot, audioCarrierHz, audioMood, audioCarrier: 55,
          audioWf2080: 0, audioSynth: 0, audioCarrierOffset: 3 })
        const heard = score(base, 0)
        const target = 12 * Math.log2(audioCarrierHz / heard.audioRoot)
        const rounded = Math.round(target)
        const mask = m.chordOf(heard)
        let best = Infinity, chosen = 0
        for (let step = -48; step <= 84; step++) {
          const hz = heard.audioRoot * 2 ** (step / 12)
          if (hz < 45 || hz > 3600 || !(mask & (1 << ((step % 12 + 12) % 12)))) continue
          const distance = Math.abs(step - rounded)
          if (distance < best) {
            best = distance
            chosen = hz
          }
        }
        assert.equal(heard.audioCarrierHz, chosen)
        assert.equal(heard.audioCarrierOffset, 3)
        assert.equal(base.audioCarrierHz, audioCarrierHz)
      }
    }
  }
})

test('one concert A retunes both decks, carrier and sample pitches without changing the written score', () => {
  const scores = [m.moodScore(), m.moodScore()]
  const sources = [0, 5].map(audioMood => Object.freeze(scene({
    audioMood, audioRoot: 120, audioCarrier: 40, audioCarrierHz: 440, audioCarrierOffset: 2,
    audioWf2080: 52, audioWf2080Sound: 2, audioPanFordRoot: 3,
  })))
  const frequencies = s => [s.audioRoot, s.audioCarrierHz, m.wf33Frame(s).root, m.fordPitch(s, 5),
    m.grainPitch(s.audioRoot, 1, .25, m.writtenRoot(s)), ...m.wfNotes(m.soundOf(s), s, 0).flat()]
  const base = scores.map((score, i) => frequencies(score(sources[i], 0)))
  assert.equal(scores[0](sources[0], 0), sources[0])
  try {
    for (const hz of [432, 415.3, 480, 400, 440]) {
      m.setConcertA(hz)
      for (const [i, score] of scores.entries()) {
        const s = score(sources[i], 0)
        assert.equal(m.writtenRoot(s), 120)
        assert.equal(s.audioTempo, sources[i].audioTempo)
        assert.equal(s.audioCarrierOffset, 2)
        assert.equal(sources[i].audioRoot, 120)
        for (const [j, f] of frequencies(s).entries()) assert.ok(Math.abs(f / base[i][j] - hz / 440) < 1e-10)
      }
      assert.ok(Math.abs(440 * 2 ** (m.pitchShift / 12) - hz) < 1e-10)
    }
    for (const bad of [NaN, 0, Infinity, 399, 481]) m.setConcertA(bad)
    assert.equal(m.concertA, 440)
    assert.equal(scores[0](sources[0], 0), sources[0])
  } finally {
    m.setConcertA(440)
  }
})
