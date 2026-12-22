import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: [
      ...['pan-ford-design', 'pan-ford-score', 'pan-ford-kernel', 'pan-ford-tour', 'reels', 'tours', 'settings', 'config', 'mixer', 'modulation']
        .map(name => `export * from './src/sim/${name}'`),
      "export { traceHeight, traceWindow } from './src/ui/pan-ford-trace'",
    ].join('\n'),
    resolveDir: process.cwd(),
  },
  write: false, bundle: true, platform: 'node', format: 'esm', target: 'es2022', minify: true,
  loader: { '.bin': 'binary', '.webp': 'dataurl' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const base = m.panFord.defaults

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
  assert.deepEqual(m.mixerBuses.at(-1), { id: 'PanFord', name: 'PAN•FORD', sources: ['audioPanFord'] })
  for (const { name, options } of m.presets)
    if (name !== 'Slack Tide') assert.ok(!options.audioPanFord, name)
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
  assert.ok(find('Standing water').audioPanFordHum > 0, 'the drone sustains')
  assert.equal(find('Low water dub').audioPanFordTail, 1, 'the dub uses the spring')
})

test('a phrase repeats exactly, stays in order and keeps its silence', () => {
  for (let interval = 0; interval < m.figures.length; interval++)
    for (const bars of [1, 4, 16])
      for (const count of [0, 1, 5, 12])
        for (const rest of [0, 40, 95]) {
          const s = { ...base, audioPanFordInterval: interval, audioPanFordBars: bars, audioPanFordNotes: count, audioPanFordRest: rest }
          const { steps, notes } = m.fordPhrase(s)
          assert.deepEqual(m.fordPhrase(s), { steps, notes })
          assert.equal(steps, bars * 16)
          assert.ok(notes.length <= count && (!count || notes.length))
          for (const [i, note] of notes.entries()) {
            assert.ok(Number.isInteger(note.step) && note.step >= 0 && note.step < steps)
            assert.ok(!i || note.step > notes[i - 1].step)
            assert.ok(note.hold >= 0)
          }
          // New notes stop where Silence begins.
          assert.ok(!notes.length || notes.at(-1).step <= steps * (1 - rest / 100) + 1)
        }
  const boom = m.fordPhrase({ ...base, audioPanFordBars: 8, audioPanFordNotes: 1, audioPanFordEntry: 88 })
  assert.deepEqual(boom.notes.map(note => note.step), [113])
})

test('the root always folds into the low octave, whatever the shared pitch', () => {
  for (const root of [20, 55, 98, 330, 440]) {
    const hz = m.fordRoot(root, 0)
    assert.ok(hz >= 41.2 && hz < 82.4, String(root))
    assert.ok(Math.abs(Math.log2(root / hz) % 1) < 1e-9)
    assert.ok(Math.abs(m.fordRoot(root, 12) / hz - 2) < 1e-9)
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
    assert.ok(fall > 24 && fall < 40, `${spring ? 'Spring' : 'Space'} fell ${fall.toFixed(1)} dB in half of its decay`)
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

test('synced returns follow the tempo and stay inside the delay line', () => {
  const s = { ...base, audioPanFordSync: 1, audioPanFordBeats: 1.5 }
  assert.equal(m.returnSeconds(s, 90), 1)
  assert.equal(m.returnSeconds({ ...s, audioPanFordBeats: 16 }, 40), m.longestReturn)
  assert.equal(m.returnSeconds({ ...s, audioPanFordSync: 0, audioPanFordTime: 0.33 }, 90), 0.33)
})

test('Sounding Line is appended, and its one boom comes just before the cut', () => {
  assert.equal(m.reels.at(-1).name, 'Sounding Line')
  assert.deepEqual(m.presets.slice(-2).map(preset => preset.name), ['Slack Tide', 'The Far Bank'])
  const { cues } = m.tours.find(tour => tour.name === 'Sounding Line')
  const [first, second] = cues.map(cue => m.cueSettings(cue, m.preset(0)))
  const { steps, notes } = m.fordPhrase(first)
  const step = 15 / first.audioTempo, at = notes[0].step * step
  assert.equal(notes.length, 1)
  assert.ok(cues[0].mode === 'Cut' && at < cues[0].hold - 1 && at > cues[0].hold - 5, `${at} of ${cues[0].hold}`)
  assert.ok(cues[0].hold < steps * step, 'the phrase must not come round again')
  assert.equal(second.audioPanFord, 0)
})

test('the display holds a wave still and shows its height in decibels', () => {
  const wave = Float32Array.from({ length: 8192 }, (_, i) => Math.sin(2 * Math.PI * 55 * i / 48000 + 1))
  const { from, length } = m.traceWindow(wave, 48000, 0.05, 0)
  assert.ok(wave[from - 1] < 0 && wave[from] >= 0)
  const slipped = m.traceWindow(wave, 48000, 0.05, 0.5)
  assert.ok(Math.abs(slipped.from - from - 48000 / 110) < 2)
  assert.ok(from + length < wave.length && slipped.from + slipped.length < wave.length)
  assert.deepEqual(m.traceWindow(new Float32Array(64), 48000, 1, 0.9).from, 0)
  assert.equal(m.traceHeight(0), 0)
  assert.equal(m.traceHeight(1e-5), 0)
  assert.ok(Math.abs(m.traceHeight(Math.SQRT1_2) - 1) < 1e-6)
  assert.ok(m.traceHeight(0.1) > m.traceHeight(0.01))
})
