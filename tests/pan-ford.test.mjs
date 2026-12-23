import assert from 'node:assert/strict'
import { readdir, readFile, stat } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: [
      ...['pan-ford-design', 'pan-ford-score', 'pan-ford-takes', 'pan-ford-kernel', 'pan-ford-tour', 'reels', 'tours', 'settings', 'config', 'mixer', 'modulation']
        .map(name => `export * from './src/sim/${name}'`),
      "export { traceHeight } from './src/ui/pan-ford-trace'",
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
  assert.ok(find('Standing water').audioPanFordHum > 40, 'the drone sustains')
  assert.equal(m.panFordPresets[0].name, 'Slow ford')
  for (const key of keys) assert.equal(m.panFordPresets[0].patch[key], base[key], `a new scene starts on the first preset: ${key}`)
  assert.equal(base.audioPanFordHum, 0, 'the default leaves its silences empty')
  // Nothing is busier than the first preset: two notes in 30 seconds at 96 BPM.
  for (const { name, patch } of m.panFordPresets) {
    const { steps, notes } = m.fordPhrase(patch)
    assert.ok(notes.length * 30 <= 2 * steps * 15 / m.defaults.audioTempo, name)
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
            assert.ok(note.stroke in m.takeSeconds)
          }
          // New notes stop where Silence begins.
          assert.ok(!notes.length || notes.at(-1).step <= steps * (1 - rest / 100) + 1)
        }
  const boom = m.fordPhrase({ ...base, audioPanFordInterval: 1, audioPanFordBars: 8, audioPanFordNotes: 1, audioPanFordEntry: 88 })
  assert.deepEqual(boom.notes.map(note => note.step), [113])
})

test('the first preset plays the approved 30 seconds at the default tempo', () => {
  const { steps, notes } = m.fordPhrase(base)
  assert.equal(m.defaults.audioTempo, 96)
  assert.equal(steps * 15 / 96, 30)
  const played = notes.map((note, i) => {
    const { late, velocity, take, echo } = m.touchOf(base, notes, i, 0)
    return { at: +(note.step * 15 / 96 + late).toFixed(6), string: m.lowString(110, base.audioPanFordRoot + note.semitone), stroke: note.stroke, velocity, take, echo }
  })
  const low = { string: 3, velocity: 1, take: 0, echo: false }
  assert.deepEqual(played, [{ at: 15.016, stroke: 'full', ...low }, { at: 19.22475, stroke: 'stopped', ...low }])
})

test('each repeat is another pluck, a little loose, and one note in four escapes', () => {
  const { notes } = m.fordPhrase(base)
  const passes = Array.from({ length: 8 }, (_, cycle) => notes.map((_, i) => m.touchOf(base, notes, i, cycle)))
  assert.deepEqual(passes.map(([full]) => full.take), [0, 1, 2, 3, 4, 5, 6, 7])
  assert.deepEqual(passes.flat().map(({ echo }) => +echo).join(''), '0001000100010001')
  for (const { late, velocity } of passes.flat()) assert.ok(late >= 0 && late < 0.03 && velocity > 0.89 && velocity <= 1)
  assert.ok(new Set(passes.map(([full]) => full.late)).size > 6)
  const strict = { ...base, audioPanFordDrift: 0 }
  for (let cycle = 0; cycle < 4; cycle++) assert.equal(m.touchOf(strict, notes, 0, cycle).late, 0.016)
  for (const share of [0, 100]) for (let cycle = 0; cycle < 3; cycle++)
    assert.equal(m.touchOf({ ...base, audioPanFordEcho: share }, notes, 1, cycle).echo, share === 100)
})

test('every note stays on the lowest strings, whatever the shared pitch', () => {
  assert.equal(m.lowString(110, 5), 3, 'D')
  for (const root of [20, 55, 98, 110, 330, 440]) for (let up = -12; up <= 12; up++) {
    const string = m.lowString(root, up)
    assert.ok(Number.isInteger(string) && string >= 0 && string < 12)
    const steps = 12 * Math.log2(m.lowestHz * 2 ** (string / 12) / root) - up
    assert.ok(Math.abs(steps - 12 * Math.round(steps / 12)) <= 0.5, `${root} ${up}`)
  }
})

test('the shipped takes match their list and stay small', async () => {
  const takes = JSON.parse(await readFile('src/sim/pan-ford-takes.json', 'utf8'))
  assert.deepEqual((await readdir('public/audio/pan-ford')).sort(), takes.map(({ file }) => `${file}.flac`).sort())
  let total = 0, first = 0
  for (const { file } of takes) {
    const { size } = await stat(`public/audio/pan-ford/${file}.flac`)
    total += size
    if (file.startsWith('d-')) first += size
  }
  assert.ok(total < 750_000 && first < 200_000, `${total} bytes, ${first} for the first preset`)
  const notices = await readFile('public/THIRD-PARTY-NOTICES.txt', 'utf8')
  assert.match(notices, /Karoryfer.*Black And Blue Basses.*CC0 1\.0/s)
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

test('Sounding Line plays three notes, and only the last one crosses the cut', () => {
  assert.equal(m.reels.at(-1).name, 'Sounding Line')
  assert.deepEqual(m.presets.slice(-2).map(preset => preset.name), ['Slack Tide', 'The Far Bank'])
  const { cues } = m.tours.find(tour => tour.name === 'Sounding Line')
  const [first, second] = cues.map(cue => m.cueSettings(cue, m.preset(0)))
  const { steps, notes } = m.fordPhrase(first), step = 15 / first.audioTempo
  const heard = [0, 1].flatMap(cycle => notes.map((note, i) => ({
    at: (cycle * steps + note.step) * step, stroke: note.stroke, ...m.touchOf(first, notes, i, cycle),
  }))).filter(({ at }) => at < cues[0].hold)
  assert.deepEqual(heard.map(({ stroke, echo }) => `${stroke} ${echo}`), ['full false', 'stopped false', 'full true'])
  const rest = cues[0].hold - heard[2].at
  assert.ok(cues[0].mode === 'Cut' && rest > m.takeSeconds.full && rest < 4, `${rest} s before the cut`)
  assert.equal(second.audioPanFord, 0)
})

test('the display shows a height in decibels', () => {
  assert.equal(m.traceHeight(0), 0)
  assert.equal(m.traceHeight(1e-5), 0)
  assert.ok(Math.abs(m.traceHeight(Math.SQRT1_2) - 1) < 1e-6)
  assert.ok(m.traceHeight(0.1) > m.traceHeight(0.01))
})
