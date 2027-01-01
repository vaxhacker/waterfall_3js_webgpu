import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'sim/city-design', 'sim/city-traffic', 'sim/mood-design', 'sim/mood-score', 'sim/config', 'sim/modulation', 'sim/settings', 'sim/mixer',
      'ui/instrument-catalog', 'ui/app-directory', 'ui/mixer-address',
    ].map(file => `export * from './packages/waterfall-core/src/${file}'`).join('\n'),
  },
  bundle: true, write: false, platform: 'node', target: 'es2022', format: 'esm',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const keys = Object.keys(m.city.defaults)
const state = { ...m.city.defaults, audioCity: 80 }

test('2815 is silent in old files and every control belongs to the same routable app', () => {
  const legacy = { ...m.defaults }
  for (const key of keys) {
    delete legacy[key]
    assert.deepEqual(m.controls[key], m.city.controls[key])
    assert.ok(m.assignable(key))
    assert.equal(m.instrumentFor(key), 'city')
    assert.deepEqual(m.mixerAddress(key), { track: 'City', device: 'Source' })
  }
  assert.equal(m.validateSettings(legacy).audioCity, 0)
  assert.equal(m.instrumentOn('City'), 'city')
  for (const term of ['2815', 'traffic', 'wet streets', 'synthwave', 'sirens'])
    assert.ok(m.findApps(term).ids.includes('city'), term)
  const presets = new Set()
  for (const { patch } of m.cityPresets) {
    assert.deepEqual(Object.keys(patch).sort(), keys.filter(k => k !== 'audioCity').sort())
    const edited = { ...m.defaults, audioCity: 53, audioPad: 16, ...patch }
    assert.deepEqual(m.validateSettings(edited), edited)
    presets.add(JSON.stringify(patch))
  }
  assert.equal(presets.size, m.cityPresets.length)
})

function sequence(span, chunk, s = state) {
  const clock = m.streetClock(0)
  const cars = [], calls = [], chords = []
  for (let now = 0; now < span; now += chunk)
    clock.schedule(s, now, Math.min(span, now + chunk + 0.1),
      car => cars.push(car), t => calls.push(t), (t, seconds, i) => chords.push([t, seconds, m.voicing(i)]))
  return { cars, calls, chords }
}

test('traffic, distant calls and drifting chords run in seconds and do not advance one another', () => {
  const journey = sequence(1200, 0.04)
  assert.deepEqual(journey, sequence(1200, 2.13))
  const empty = sequence(1200, 0.17, { ...state, audioCityTraffic: 0 })
  assert.equal(empty.cars.length, 0)
  assert.deepEqual(empty.calls, journey.calls)
  assert.deepEqual(empty.chords, journey.chords)
  const { cars, calls, chords } = journey
  assert.ok(cars.length > 155 && cars.length < 210)
  assert.equal(new Set(cars.map(c => c.lane)).size, 2)
  assert.equal(new Set(cars.map(c => c.puddle)).size, cars.length)
  assert.ok(calls[0] >= 13 && calls[0] <= 23)
  assert.ok(calls.length > 8)
  assert.ok(calls.every((t,i) => !i || (t - calls[i - 1] >= 72 && t - calls[i - 1] <= 130)))
  assert.ok(chords.every(([,duration]) => duration >= 30 && duration <= 60))
  assert.ok(new Set(chords.map(([, , notes]) => notes.join())).size >= 6)
})

test('a speed edit applies to the next car and leaves the passing car on its original path', () => {
  const clock = m.streetClock(0)
  const mix = { ...state, audioCityTraffic: 30, audioCitySpeed: 20 }
  const vehicles = []
  const advance = (now, until) => clock.schedule(mix, now, until, car => vehicles.push(car), () => {}, () => {})
  advance(0, .5)
  assert.equal(vehicles.length, 1)
  const original = { ...vehicles[0] }
  mix.audioCitySpeed = 88
  advance(.5, 4)
  assert.ok(vehicles[1].speed > original.speed)
  assert.deepEqual(vehicles[0], original)
  for (const t of [.5, .75, 1]) assert.deepEqual(m.crossing(vehicles[0], t), m.crossing(original, t))
})

test('car paths match both stereo directions and bend in pitch at the curb', () => {
  for (const settings of [state, ...m.cityPresets.map(item => item.patch)]) {
    const car = m.car(settings, 0, 1)
    const before = m.crossing(car, 0.25)
    const near = m.crossing(car, 0.5)
    const after = m.crossing(car, 0.75)
    assert.equal(near.pan, 0)
    assert.equal(near.frequency, car.motor)
    assert.equal(near.weight, car.level)
    assert.ok(before.frequency > near.frequency && after.frequency < near.frequency)
    assert.ok(before.pan * car.lane < 0 && after.pan * car.lane > 0)
    assert.ok(near.weight > before.weight && near.weight > after.weight)
    assert.ok(m.crossing(car, 0).weight < 1e-6 && m.crossing(car, 1).weight < 1e-6)
  }
  const fast = m.car({ ...state, audioCitySpeed: 88 }, 1, 0)
  const slow = m.car({ ...state, audioCitySpeed: 20 }, 1, 0)
  assert.ok(fast.duration < slow.duration)
})

test('traffic modulation across zero and wake from a suspended tab never cause a burst', () => {
  const clock = m.streetClock(0)
  const cars = []
  const schedule = (now, traffic) => clock.schedule({ ...state, audioCityTraffic: traffic },
    now, now + 0.14, c => cars.push(c), () => {}, () => {})
  for (let i = 0; i < 375; i++) schedule(i * 0.04, i % 2 ? 0 : 30)
  assert.ok(cars.length < 18)
  assert.ok(cars.every((c, i) => !i || c.start - cars[i - 1].start > 0.95))
  const before = cars.length
  schedule(9180, 30)
  assert.equal(cars.length, before + 1)
  assert.equal(cars.at(-1).start, 9180)
})

test('2815 separates collisions within a chord without retuning the bass or notes that fit', () => {
  const written = Object.freeze([0, 5, 12, 15, 19])
  const s = { audioMood: 1, moodChord: (1 << 2) | (1 << 4) | (1 << 9) }
  assert.deepEqual(written.map(n => m.chordStep(s, n)), [2, 4, 14, 14, 21])
  assert.deepEqual(m.citySteps(s, written), [2, 4, 14, 16, 21])
  assert.deepEqual(m.citySteps({ ...s, audioMood: 0 }, written), written)
  assert.deepEqual(m.citySteps(s, [0, 5, 12, 12, 19]), [2, 4, 14, 14, 21])
  // Sparse chords may leave no nearby alternative.
  assert.deepEqual(m.citySteps({ ...s, moodChord: 1 }, written), [0, 0, 12, 12, 24])

  const score = m.moodScore()
  const shapes = new Set(Array.from({ length: 256 }, (_, i) => m.voicing(i).join()))
  assert.equal(shapes.size, 12)
  for (const audioMood of m.moods.keys()) {
    const mix = score({ ...m.defaults, audioMood: audioMood + 1, audioSynth: 0, audioWf2080: 0 }, 0)
    for (const shape of shapes) {
      const notes = shape.split(',').map(Number)
      const targets = m.citySteps(mix, notes)
      assert.equal(new Set(targets).size, 5)
      for (const [i, n] of targets.entries()) {
        const original = m.chordStep(mix, notes[i])
        assert.equal(m.chordStep(mix, n), n)
        if (!i || original === notes[i]) assert.equal(n, original)
        if (n !== original) assert.ok(Math.abs(n - notes[i]) <= 3)
        if (i) assert.ok(n > targets[i - 1])
      }
    }
  }
})
