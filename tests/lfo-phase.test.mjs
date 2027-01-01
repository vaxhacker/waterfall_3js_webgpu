import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    export {cycleName, cycleMs, cycleTime, cycleChanged} from './packages/waterfall-core/src/ui/lfo-clock'
    export {Crossfader} from './packages/waterfall-core/src/sim/crossfader'
    export {advanceLive, frequency, liveSettings, ownPace, renderSettings, retune, retuneEdit, snapshotLfo} from './packages/waterfall-core/src/sim/modulation'
    export {channels, preset, presets} from './packages/waterfall-core/src/sim/settings'
    export {keepBlend} from './packages/waterfall-core/src/sim/settings'
    export {SlideTrack} from './packages/waterfall-core/src/sim/slides'
    export {cueSettings, tours} from './packages/waterfall-core/src/sim/tours'
  `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', loader: { '.bin': 'binary' },
})
const { cycleName, cycleMs, cycleTime, cycleChanged, Crossfader, advanceLive, frequency, liveSettings, ownPace, renderSettings, retune, retuneEdit, snapshotLfo, channels, preset, presets, keepBlend, SlideTrack, cueSettings, tours } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const day = 86400, dt = 1 / 60
const away = presets.findIndex((p) => p.name === 'Lunar Falls')
/** A scene with a wave on the wind, and a second one on the height of the bow. */
const scene = (index, rateA, rateB = .4) => ({ ...preset(index), routes: { wind: 1, bowLift: 2 }, routeAmounts: {}, routeRanges: {}, chainLanes: {}, macroMap: [],
  shapeA: 'Sine', shapeB: 'Triangle', syncA: false, syncB: false, depthA: 30, depthB: 30, rateA, rateB })
const rounds = (s, t) => liveSettings(s, { signalTime: t, time: t }).lfoClock.cycles
/** The phases in every picture of a change, in rounds. */
const change = (from, to, start, seconds = 3, pictures = seconds * 60 - 1) => {
  const track = new SlideTrack(), options = { mode: 'Soft morph', hold: 0, out: seconds / 2, in: seconds / 2 }
  const path = [{ t: start, frame: from, cycles: rounds(from, start) }]
  for (let k = 1; k <= pictures; k++) {
    const t = start + k * dt, { settings: frame } = track.advance(dt, 0, from, options, away, to)
    path.push({ t, frame, cycles: rounds(frame, t) })
  }
  return path
}
const near = (a, b) => assert.ok(a.every((cycle, i) => Math.abs(cycle - b[i]) < 1e-6), `${a} rounds, not ${b}`)
const even = (path, most = 1e-6) => {
  for (let k = 1; k < path.length; k++) channels.forEach((id, i) => {
    const moved = path[k].cycles[i] - path[k - 1].cycles[i], speeds = [path[k - 1], path[k]].map(({ frame }) => frequency(frame, id) * dt)
    assert.ok(moved > Math.min(...speeds) - most && moved < Math.max(...speeds) + most, `${id}, picture ${k}: ${moved} rounds, not ${speeds[1]}`)
  })
}

test('a change of scene moves the speed of an LFO and never throws it ahead, whatever the age', () => {
  for (const start of [4, 3600, 7 * day]) {
    const path = change(scene(0, .05), scene(away, .25), start)
    assert.ok(Math.abs(path.at(-1).frame.rateA - .25) < .001)
    even(path)
  }
})

test('an LFO whose speed never moves gives the numbers it always gave', () => {
  for (const start of [4, 7 * day]) for (const { t, frame, cycles } of change(scene(0, .05), scene(away, .05), start)) {
    assert.deepEqual(cycles, channels.map((id, i) => frame.lfoClock.cycles[i] + (t - frame.lfoClock.time) * frequency(frame, id)))
    assert.equal(snapshotLfo(frame, t), frame)
  }
})

test('a scene that opens in the middle of a mix starts at the phase it always had', () => {
  const mix = new Crossfader({ index: 0, settings: scene(0, .05) }, away)
  mix.seek(1)
  mix.edit(scene(away, .25))
  mix.seek(.4)
  const { settings } = mix.frame(), t = 5000
  assert.ok(settings.rateA > .06)
  assert.deepEqual(rounds(settings, t), channels.map((id) => t * frequency(settings, id)))
})

test('the fader of a mix can go back and forth in an old scene, and a saved mix goes on from there', () => {
  const mix = new Crossfader({ index: 0, settings: scene(0, .05) }, away)
  mix.seek(1)
  mix.edit(scene(away, .25))
  mix.seek(0)
  for (const side of ['settings', 'target']) {
    const path = []
    for (let k = 0; k <= 240; k++) {
      mix.seek(.45 * Math.sin(k / 40) ** 2)
      const t = 2 * day + k * dt, frame = mix.frame()[side]
      path.push({ t, frame, cycles: rounds(frame, t) })
    }
    even(path)
    if (side === 'target') continue
    const { t, cycles } = path.at(-1), restored = Crossfader.restore(JSON.parse(JSON.stringify(mix.serialize(t))))
    near(rounds(restored.frame().settings, t), cycles)
  }
})

test('a change that is stopped on its way goes on from the same phase', () => {
  const { t, frame, cycles } = change(scene(0, .05), scene(away, .25), 7 * day, 3, 90).at(-1), kept = keepBlend(frame)
  assert.deepEqual(rounds(kept, t), cycles)
  for (const next of [retune(kept, { ...kept, rateA: 1.3 }, t), snapshotLfo(kept, t)])
    near(rounds(next, t), cycles)
})

test('moving the speed of an LFO by hand in an old scene does not throw it ahead either', () => {
  let s = scene(0, .05)
  const path = [{ t: 7 * day, frame: s, cycles: rounds(s, 7 * day) }]
  for (let k = 1; k <= 60; k++) {
    const t = 7 * day + k * dt
    // A drag gives a new speed before the picture is drawn.
    s = retune(s, { ...s, rateA: .05 + .02 * k }, t)
    path.push({ t, frame: s, cycles: rounds(s, t) })
  }
  even(path)
})

test('the rainbow no longer spins between Prism Motor and Moon Crossing the Spray', () => {
  const tour = tours.find(({ name }) => name === 'After Rain'), base = preset(0)
  const [from, to] = [4, 5].map((i) => cueSettings(tour.cues[i], base))
  assert.ok(from.routes.bowTurn && Math.abs(to.rateB - from.rateB) > .05)
  even(change(from, to, tour.cues[4].hold))
})

/** Pictures as the page draws them: the clock of the screen, cut to a tenth of a
 * millisecond, and the water on its own grid between two of them. */
const screen = (start, hertz = 59.97) => {
  const stamp = (k) => Math.round(k / hertz * 1e4) / 1e4
  const sim = { paused: false, time: start, signalTime: start, advance(seconds) { this.time += seconds; this.signalTime += seconds; return 0 } }
  let k = 0
  return { sim, draw(frame) {
    const seconds = stamp(k + 1) - stamp(k++), first = renderSettings(frame, sim)
    advanceLive(sim, seconds, frame, first)
    return { seconds, cycles: renderSettings(frame, sim).lfoClock.cycles }
  } }
}

test('an LFO keeps its round on a real screen too, where the water is a little behind the picture', () => {
  const from = scene(0, .05), to = scene(away, .25), options = { mode: 'Soft morph', hold: 0, out: 1.5, in: 1.5 }
  for (const hertz of [59.97, 143.9]) {
    const track = new SlideTrack(), { sim, draw } = screen(600.0031, hertz)
    let before = rounds(from, sim.signalTime), speeds = channels.map((id) => frequency(from, id))
    for (let k = 0; k < 170; k++) {
      const { settings: frame } = track.advance(dt, 0, from, options, away, to), { seconds, cycles } = draw(frame)
      const now = channels.map((id) => frequency(frame, id))
      cycles.forEach((cycle, i) => {
        const most = Math.max(now[i], speeds[i]) * seconds + 1e-6
        assert.ok(cycle > before[i] && cycle - before[i] < most, `${hertz} Hz, picture ${k}: ${cycle - before[i]} rounds, at most ${most}`)
      })
      ;[before, speeds] = [cycles, now]
    }
  }
})

test('in a mix the sound of each scene keeps the speed of its own LFOs', () => {
  const mix = new Crossfader({ index: 0, settings: scene(0, .05) }, away)
  mix.seek(1)
  mix.edit(scene(away, .25))
  mix.seek(0)
  const { sim, draw } = screen(600), heard = (id) => liveSettings(mix.slot(id).settings, sim, 0, ownPace).lfoClock.cycles[0]
  // The mix is open at one end first, where picture and sound of A are one.
  draw(mix.frame().settings)
  let before = { A: heard('A'), B: heard('B') }
  assert.ok(Math.abs(before.A - rounds(mix.slot('A').settings, sim.signalTime)[0]) < 1e-6)
  const step = (name) => {
    const { seconds } = draw(mix.frame().settings)
    for (const id of ['A', 'B']) {
      const cycle = heard(id), speed = mix.slot(id).settings.rateA
      assert.ok(Math.abs(cycle - before[id] - speed * seconds) < 1e-6, `${id}, ${name}: ${cycle - before[id]} rounds in ${seconds} s at ${speed} Hz`)
      before[id] = cycle
    }
  }
  for (let k = 0; k < 200; k++) {
    mix.seek(.4 * Math.min(1, k / 100))
    step(k < 100 ? 'the fader moves' : 'parked')
  }
  // A new speed for the side that is edited goes on from the phase that is heard.
  const { settings } = mix.slot('A')
  mix.slot('A').settings = retuneEdit(settings, { ...settings, rateA: .6 }, sim.signalTime)
  for (let k = 0; k < 60; k++) step('after an edit')
})

test('each ratio clock reports the sounding period and follows only its own tempo and Sync', () => {
  for (const id of channels) {
    const key = `division${id}`, sync = `sync${id}`
    const s = { ...preset(0), tempo: 90, audioTempo: 120, [sync]: true, [key]: 1.5 }
    assert.equal(cycleChanged(key, s, { ...s, tempo: 180 }), true)
    assert.equal(cycleChanged(key, s, { ...s, audioTempo: 180 }), false)
    assert.equal(cycleChanged(key, s, { ...s, [sync]: false }), true)
    assert.equal(cycleChanged(key, { ...s, [sync]: false }, { ...s, [sync]: false, tempo: 180 }), false)
    assert.equal(cycleMs(key, s), 1000)
    assert.equal(cycleMs(key, { ...s, tempo: 180 }), 500)
    assert.equal(cycleMs(key, { ...s, audioTempo: 180 }), 1000)
    assert.equal(cycleMs(key, { ...s, [sync]: false }), undefined)
    assert.equal(cycleMs(`rate${id}`, s), undefined)
    for (let i = 1; i <= 128; i++) {
      const beats = i / 4
      assert.ok(Math.abs(cycleMs(key, { ...s, [key]: beats }) - 60000 * beats / 90) < 1e-8)
    }
  }
  assert.equal(cycleName(.25), '4 per beat')
  assert.equal(cycleName(1.5), '1 beat + 2 steps')
  assert.equal(cycleName(1.375), '1.375 beats')
  assert.equal(cycleName(32), '8 bars')
  assert.equal(cycleTime(1000 / 3), '333 ms')
  assert.equal(cycleTime(16000), '16 s')
})
