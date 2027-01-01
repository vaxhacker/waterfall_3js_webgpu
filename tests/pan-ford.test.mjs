import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: [
      ...['pan-ford-design', 'pan-ford-score', 'pan-ford-kernel', 'bass-headroom', 'settings', 'config', 'mixer', 'modulation', 'collections']
        .map(name => `export * from './src/sim/${name}'`),
      "export { createPanFord } from './src/sim/pan-ford'",
      "export { audioNodes } from './src/sim/audio-nodes'",
      "export { phraseCurves, traceHeight } from './src/ui/pan-ford-trace'",
    ].join('\n'),
    resolveDir: process.cwd(),
  },
  write: false, bundle: true, platform: 'node', format: 'esm', target: 'es2022', minify: true,
  loader: { '.bin': 'binary', '.webp': 'dataurl' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const base = m.panFord.defaults

test('PAN•FORD follows timed keys, keeps the release and takes back only queued attacks and echo sends', () => {
  const sources = [], gains = [], lines = []
  const param = () => ({
    events: [],
    setValueAtTime(value, at) { this.events.push({ value, at }) },
    setTargetAtTime(value, at) { this.events.push({ value, at }) },
    cancelScheduledValues(at) { this.events = this.events.filter(e => e.at < at) },
  })
  const node = () => Object.assign(new EventTarget(), {
    connect(to) { return to }, disconnect() {}, setPeriodicWave() {}, getFloatTimeDomainData() {},
    start(at) { this.startTime = at }, stop(at) { this.endTime = at },
  })
  const ctx = {
    sampleRate: 48000, currentTime: 0,
    createGain() { const gain = param(); gains.push(gain); return Object.assign(node(), { gain }) },
    createOscillator() {
      const source = Object.assign(node(), { frequency: param(), detune: param() })
      sources.push(source)
      return source
    },
    createConstantSource() { const offset = param(); lines.push(offset); return Object.assign(node(), { offset }) },
    createBiquadFilter: () => Object.assign(node(), { frequency: param(), Q: {} }),
    createChannelSplitter: node, createAnalyser: node, createPeriodicWave: node,
  }
  let keys = true
  const voice = m.createPanFord(m.audioNodes(ctx), node(), undefined, () => keys)
  const s = { ...m.defaults, audioRoot: 108, audioPanFord: 73, audioPanFordEcho: 50 }
  voice.update(s, 0)
  assert.equal(voice.read().sounding, false)
  assert.ok(!gains.some(g => g.events.some(e => e.value > 0)), 'no hum between notes')
  const [pitch, , echo] = lines
  sources.length = 0
  voice.perform(45, 0.5, 1, 0.125)
  voice.perform(57, 1, 2, 1.5)
  const hz = source => source.frequency.value * 2 ** (pitch.value / 1200)
  assert.equal(hz(sources[1]), 108)
  assert.equal(hz(sources[6]), 216)
  assert.equal(sources[1].startTime, 1)
  assert.equal(sources[6].startTime, 2)
  const envelopes = gains.filter(g => g.events.some(e => e.value > 0))
  assert.equal(envelopes[0].events[1].value * 2, envelopes[1].events[1].value)
  assert.deepEqual(envelopes.map(g => g.events.at(-1).at), [1.125, 3.5])
  assert.ok(sources[1].endTime > 1.125)
  assert.deepEqual(echo.events.filter(e => e.value).map(e => e.at), [2])
  ctx.currentTime = 1.25
  voice.cancelNotes(2)
  assert.ok(!echo.events.some(e => e.value))
  assert.deepEqual(voice.read().points, [[108, 1]])
  assert.ok(sources[1].endTime > 2.5)
  assert.ok(!envelopes[1].events.some(e => e.value), 'cancel includes the first replaced attack')
  voice.perform(69, 1, 2.5, 0.4)
  assert.deepEqual(echo.events.filter(e => e.value).map(e => e.at), [2.5])
  ctx.currentTime = 2.6
  assert.deepEqual(voice.read().points, [[432, 2.5]])
  voice.update({ ...s, audioMood: 3, audioPanFordRoot: 3 }, 2.6)
  voice.perform(46, 0.8, 3, 0.3)
  ctx.currentTime = 3.1
  assert.deepEqual(voice.read().points, [[108 * 2 ** (2 / 12), 3]])
  assert.equal(sources.at(-1).detune.value, 2.5, 'written accidentals bypass the mood scale')
  keys = false
  voice.update(s, 3.1)
  assert.equal(voice.read().note, undefined)
  assert.ok(voice.begin())
  voice.close()
})

test('PAN•FORD is silent in older scenes, owns one strip and leaves Return B closed', () => {
  const old = { ...m.defaults }
  for (const key of Object.keys(base)) {
    delete old[key]
    assert.ok(m.assignable(key), key)
  }
  delete old.audioMixPanFordTapeB
  const opened = m.validateSettings(old)
  assert.equal(opened.audioPanFord, 0)
  assert.equal(opened.audioMixPanFordTapeB, -60)
  assert.deepEqual(m.mixerBuses.find(({ id }) => id === 'PanFord'), { id: 'PanFord', name: 'PAN•FORD', sources: ['audioPanFord'] })
  // Only scenes that were written for it start with it playing.
  const written = new Set(['bank13', 'bank14'].flatMap((bank) => Object.keys(m.collections[bank] ?? {})))
  for (const { name, options } of m.presets) assert.ok(!options.audioPanFord || written.has(name), name)
})

test('every preset recalls the whole instrument but not its level', () => {
  const keys = Object.keys(base).filter(key => key !== 'audioPanFord').sort()
  const seen = new Set()
  for (const { name, patch } of m.panFordPresets) {
    assert.deepEqual(Object.keys(patch).sort(), keys, name)
    const scene = m.validateSettings({ ...m.defaults, audioPanFord: 41, ...patch })
    assert.equal(scene.audioPanFord, 41)
    for (const key of keys) assert.equal(scene[key], patch[key], `${name} ${key}`)
    seen.add(JSON.stringify(patch))
  }
  assert.equal(seen.size, m.panFordPresets.length)
  const find = name => m.panFordPresets.find(preset => preset.name === name).patch
  assert.ok(find('Standing water').audioPanFordHum > 40, 'the drone sustains')
  assert.equal(m.panFordPresets[0].name, 'Slow ford')
  for (const key of keys) assert.equal(m.panFordPresets[0].patch[key], base[key], `a new scene starts on the first preset: ${key}`)
  // Nothing is busier than the first preset: eight notes in 30 seconds at
  // 96 BPM. All of them open on their first note.
  for (const { name, patch } of m.panFordPresets) {
    const { steps, notes } = m.fordPhrase(patch)
    assert.ok(notes.length * 30 <= 8 * steps * 15 / m.defaults.audioTempo, name)
    assert.equal(notes[0].step, 0, name)
  }
})

test('a phrase repeats exactly, stays in order and keeps its silence', () => {
  for (let interval = 0; interval < m.figures.length; interval++)
    for (const bars of [1, 4, 16])
      for (const count of [0, 1, 5, 12])
        for (const rest of [0, 40, 95]) {
          const s = { ...base, audioPanFordInterval: interval, audioPanFordBars: bars, audioPanFordNotes: count, audioPanFordEntry: 0, audioPanFordRest: rest }
          const { steps, notes } = m.fordPhrase(s)
          assert.deepEqual(m.fordPhrase(s), { steps, notes })
          assert.equal(steps, bars * 16)
          assert.ok(notes.length <= count && (!count || notes.length))
          for (const [i, note] of notes.entries()) {
            assert.ok(Number.isInteger(note.step) && note.step >= 0 && note.step < steps)
            assert.ok(!i || note.step > notes[i - 1].step)
            assert.ok(note.length > 0 && note.velocity > 0 && note.velocity <= 1)
          }
          // New notes stop where Silence begins.
          assert.ok(!notes.length || notes.at(-1).step <= steps * (1 - rest / 100) + 1)
        }
  const boom = m.fordPhrase({ ...base, audioPanFordInterval: 1, audioPanFordBars: 8, audioPanFordNotes: 1, audioPanFordEntry: 88 })
  assert.deepEqual(boom.notes.map(note => note.step), [113])
})

test('the first preset plays the approved notes and never waits longer than six seconds', () => {
  const { steps, notes } = m.fordPhrase(base), step = 15 / m.defaults.audioTempo
  assert.equal(steps * step, 30)
  assert.deepEqual(notes.map(note => note.semitone), [0, -5, 0, -2, -5, 0, -5, -7])
  assert.deepEqual(notes.map(note => note.velocity), [0.9, 0.6, 0.8, 0.5, 0.65, 0.85, 0.55, 0.75])
  assert.equal(m.fordPitch({ ...base, audioRoot: 110 }).toFixed(1), '123.5', 'the root is the B of the approved clip')
  const at = Array.from({ length: 6 }, (_, cycle) => notes.map((note, i) =>
    (cycle * steps + note.step) * step + m.touchOf(base, notes, i, cycle).late)).flat()
  const gaps = at.slice(1).map((time, i) => time - at[i])
  assert.ok(Math.max(...gaps) < 6 && Math.min(...gaps) > 1.5, `${gaps}`)
  assert.ok(new Set(notes.map((note, i) => (notes[i + 1]?.step ?? steps) - note.step)).size > 5, 'uneven gaps')
})

test('repeats are a little loose, and Echoes sends its share of the notes', () => {
  const { notes } = m.fordPhrase({ ...base, audioPanFordNotes: 2 })
  const passes = s => Array.from({ length: 8 }, (_, cycle) => notes.map((_, i) => m.touchOf(s, notes, i, cycle)))
  assert.equal(passes({ ...base, audioPanFordEcho: 25 }).flat().map(({ echo }) => +echo).join(''), '0001000100010001')
  for (const share of [0, 100]) for (const { echo } of passes({ ...base, audioPanFordEcho: share }).flat()) assert.equal(echo, share === 100)
  for (const { late } of passes(base).flat()) assert.ok(late >= 0 && late < 0.03)
  assert.ok(new Set(passes(base).map(([first]) => first.late)).size > 6)
  for (const [first] of passes({ ...base, audioPanFordDrift: 0 })) assert.equal(first.late, 0.016)
})

test('the root follows Root and folds the shared pitch into one octave', () => {
  for (const root of [20, 55, 98, 110, 330, 440]) {
    const hz = m.fordRoot(root), octaves = Math.log2(hz / root)
    assert.ok(hz >= 73.4 && hz < 146.8 && Math.abs(octaves - Math.round(octaves)) < 1e-9, `${root}`)
    assert.ok(Math.abs(m.fordPitch({ audioRoot: root, audioPanFordRoot: 12 }) - 2 * hz) < 1e-9)
  }
})

test('a scene saved while the bass was recorded still opens', () => {
  // The bounds that changed: Root was 0 to 11 and Length ended at 100.
  for (const [root, figure] of [[0, 0], [11, 5]]) {
    const s = m.validateSettings({ ...m.defaults, audioPanFord: 60, audioPanFordRoot: root, audioPanFordInterval: figure, audioPanFordLength: 100, audioPanFordTouch: 80 })
    assert.deepEqual([s.audioPanFordRoot, s.audioPanFordInterval, s.audioPanFordTouch], [root, figure, 80])
  }
})

const rate = 24000
function run(shape, seconds, source) {
  const kernel = m.tailKernel(rate, shape, m.longestReturn)
  const blocks = Math.ceil(seconds * rate / 128), left = new Float32Array(blocks * 128), right = new Float32Array(blocks * 128)
  for (let b = 0; b < blocks; b++) {
    const input = Float32Array.from({ length: 128 }, (_, i) => source((b * 128 + i) / rate))
    kernel.process(input, input, left.subarray(b * 128, (b + 1) * 128), right.subarray(b * 128, (b + 1) * 128))
  }
  const level = (from, to) => {
    let sum = 0
    for (let i = Math.round(from * rate); i < to * rate; i++) sum += left[i] ** 2 + right[i] ** 2
    return 10 * Math.log10(sum / (2 * (to - from) * rate) + 1e-20)
  }
  let peak = 0
  for (const x of [...left, ...right]) peak = Math.max(peak, Math.abs(x))
  return { kernel, level, peak }
}
const boom = t => t < 1.5 ? 0.3 * Math.exp(-t / 0.3) * Math.sin(2 * Math.PI * 55 * t) : 0

test('both tails fall at the chosen rate and then stop working', () => {
  for (const spring of [false, true]) {
    const decay = 5
    const { kernel, level } = run({ spring, decay, damp: 2400, time: 0.5 }, 22, boom)
    // Compare whole repeats. Damping can only make the fall steeper.
    const fall = level(2.5, 4) - level(5, 6.5)
    assert.ok(fall > 24 && fall < 40, `${spring ? 'Spring' : 'Room'} fell ${fall.toFixed(1)} dB in half of its decay`)
    assert.ok(kernel.idle, 'an exhausted tail is asleep')
  }
})

test('no input makes either tail run away, and it falls as soon as the input stops', () => {
  const square = t => t < 12 ? Math.sign(Math.sin(2 * Math.PI * 50 * t)) : 0
  for (const spring of [false, true]) for (const time of [0.08, 1]) {
    const { level, peak } = run({ spring, decay: 30, damp: 5200, time }, 18, square)
    assert.ok(peak < 8 * m.tailCeiling && Number.isFinite(peak), `peak ${peak}`)
    assert.ok(level(10, 12) < level(4, 6) + 2, 'it settles')
    assert.ok(level(16, 18) < level(10, 12) - 4, 'it falls')
  }
})

test('a bass too loud for the output fits in what the water leaves, and nothing else changes it', () => {
  const rate = 48000, ahead = 240, size = 128, seconds = 3
  // The kernel runs from its text, as in the audio thread.
  const kernel = new Function(`return ${m.headroomKernel.toString()}`)()
  const run = (bass, water, floor) => {
    const process = kernel(rate, ahead, m.room), gains = new Float32Array(rate * seconds)
    const at = (sound, i) => Float32Array.from({ length: size }, (_, k) => sound((i + k) / rate))
    for (let i = 0; i + size <= gains.length; i += size) process([at(bass, i)], [at(water, i)], floor, gains.subarray(i, i + size))
    return gains
  }
  const note = level => t => t < 0.3 || t > 1.5 ? 0 : level * Math.sin(2 * Math.PI * 55 * t)
  const hiss = t => 0.15 * Math.sin(2 * Math.PI * 1310 * t) * Math.sin(2 * Math.PI * 3.1 * t)
  const loud = run(note(1.4), hiss, 0.3)
  let peak = 0, step = 0
  for (let i = ahead; i < loud.length; i++) {
    peak = Math.max(peak, Math.abs(note(1.4)((i - ahead) / rate) * (1 + loud[i]) + hiss(i / rate)))
    step = Math.max(step, Math.abs(loud[i] - loud[i - 1]))
  }
  assert.ok(peak < m.room + 0.02 && peak > 0.5, `peak ${peak}`)
  assert.ok(step < 0.005, `the gain moves by ${step} in one frame`)
  assert.ok(Math.abs(loud.at(-1)) < 0.01, 'it comes back after the note')
  assert.ok(run(note(0.5), hiss, 0.3).some(gain => gain < 0), 'bass yields when the sum reaches the guard')
  assert.ok(run(note(m.room - 0.15), hiss, 0.3).every(gain => gain === 0), 'a bass that fits is untouched')
  assert.ok(run(note(1.4), hiss, 1).every(gain => gain === 0), 'so is every bass at the usual Master')
  assert.ok(run(note(1.4), () => 0.66, 0.3).every(gain => gain > -0.701), 'it never gives way altogether')
})

test('synced returns follow the tempo and stay inside the delay line', () => {
  const s = { ...base, audioPanFordSync: 1, audioPanFordBeats: 1.5 }
  assert.equal(m.returnSeconds(s, 90), 1)
  assert.equal(m.returnSeconds({ ...s, audioPanFordBeats: 16 }, 40), m.longestReturn)
  assert.equal(m.returnSeconds({ ...s, audioPanFordSync: 0, audioPanFordTime: 0.33 }, 90), 0.33)
})

test('the drawn Spring repeats are as far apart as the ones that sound', () => {
  const seconds = 60, s = { ...base, audioPanFordBars: 24, audioPanFordTail: 1, audioPanFordTailDecay: 30, audioTempo: 96 }
  const drawn = patch => [...m.phraseCurves({ ...s, ...patch }, seconds).tail]
  // Sixteen beats would be ten seconds.
  assert.equal(m.returnSeconds({ ...s, audioPanFordSync: 1, audioPanFordBeats: 16 }, 96), 8)
  assert.deepEqual(drawn({ audioPanFordSync: 1, audioPanFordBeats: 16 }), drawn({ audioPanFordSync: 0, audioPanFordTime: 8 }))
  assert.notDeepEqual(drawn({ audioPanFordSync: 1, audioPanFordBeats: 8 }), drawn({ audioPanFordSync: 0, audioPanFordTime: 8 }))
})

test('the display shows a height in decibels', () => {
  assert.equal(m.traceHeight(0), 0)
  assert.equal(m.traceHeight(1e-5), 0)
  assert.ok(Math.abs(m.traceHeight(Math.SQRT1_2) - 1) < 1e-6)
  assert.ok(m.traceHeight(0.1) > m.traceHeight(0.01))
})
