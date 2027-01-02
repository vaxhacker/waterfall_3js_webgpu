import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'

const manifest = (dir) => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const { outputFiles } = await build({
  stdin: {
    contents: ['model', 'engine', 'strip', 'routing']
      .map((name) => "export * from '@waterfallmusic/sdk/four-" + name + "'")
      .concat("export { stereoMeters } from '@waterfallmusic/sdk/tape-meters'")
      .concat("export { mixerBuses } from '@waterfallsim/studio/scene/strip-catalog'")
      .join('\n'),
    resolveDir: resolve('examples/mixer'),
  },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  bundle: true,
  write: false,
  format: 'esm',
  target: 'es2022',
})
const {
  stereoMeters, tapePeaks, appendPeaks, writeTape, previousTape, overdub, paste, punch, FourEngine, renderFour, Strip, studioStock, warmStock,
  makeBank, makeConfig, RATE, BLOCK, Mods, fourPeakModule, magneticDelay,
  mixerBuses, fourRoutes, routeFour, fourOccupant, onFourRoutes, liveTapeEdit, longerTape,
} = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const peakModule = await fourPeakModule()
const side = () => new Float32Array(BLOCK)
const data = Array.from({ length: 4 }, (_, i) =>
  Float32Array.from(
    { length: RATE * 4 },
    (_, n) => 0.12 * Math.sin(n * (0.025 + i * 0.0023)) + 0.03 * Math.sin(n * n * 0.0000011),
  ),
)
function setup(messages = []) {
  const engine = new FourEngine((message) => messages.push(message), peakModule)
  const cfg = makeConfig()
  const bank = makeBank(false).map((s) => ({ ...s, a: 0, b: 0, comp: 0, level: 0.75 }))
  engine.command({ data, cfg, bank, seek: 1.5, run: true })
  engine.motor = 1
  const l = side(),
    r = side()
  return { engine, cfg, bank, l, r, block: () => engine.process(l, r) }
}

test('Four magnets follow nearby attacks across delayed tracks and ignore sustained audio', () => {
  const traces = Array.from({ length: 4 }, () => ({ peaks: new Float32Array(140), source: new Float32Array(RATE) }))
  const offsets = [0, 0, 0, 40, 20]
  const snap = (lane, value, head = 500) => magneticDelay(lane, value, head, 500, offsets, traces)
  assert.equal(snap(0, 7), 7)
  traces[0].peaks[48] = .5
  traces[0].source[48 * 480] = .5
  assert.equal(snap(0, 7), 0)
  assert.equal(snap(0, 13), 13)
  assert.equal(snap(4, 27), 20)
  traces[3].peaks[49] = .25
  traces[3].source[49 * 480] = .25
  assert.equal(snap(0, 44), 50)
  traces[3].source[49 * 480] = 0
  traces[3].source[49 * 480 + 240] = .25
  assert.equal(snap(0, 44), 55)
  assert.equal(snap(0, 44, 1100), 44)
  traces[0].peaks.fill(.6)
  assert.equal(snap(0, 44), 44)
})

test('Four auditions only a moving parked head and keeps the transport parked', () => {
  const { engine, cfg, block } = setup()
  engine.command({ run: false, seek: 1 })
  cfg.delay[2] = -400
  engine.command({ cfg })
  block()
  const loud = i => engine.tr[i].x[0].some(v => Math.abs(v) > .001)
  assert.equal(loud(2), false)
  engine.resting = 11 * RATE
  engine.command({ cfg, scrub: { lane: 2, from: 0 } })
  block()
  assert.equal(engine.t, RATE)
  assert.equal(engine.running, false)
  assert.equal(loud(2), true)
  assert.ok([0, 1, 3].every(i => !loud(i)))
  for (let i = 0; i < 60; i++) block()
  assert.equal(loud(2), false)
  cfg.delay[4] = 30
  engine.command({ cfg, scrub: { lane: 4 } })
  block()
  assert.ok([0, 1, 2, 3].every(loud))
  assert.equal(engine.t, RATE)
})

test('Four lands a moving parked head smoothly on Sync and rewind', () => {
  const tape = Array.from({ length: 4 }, (_, i) => new Float32Array(2 * RATE).fill(i === 2 ? .25 : 0))
  for (const lane of [2, 4]) for (const rewind of [false, true]) {
    const { engine, cfg, bank, block } = setup()
    const dry = bank.map(s => ({ ...s, level: 1, pan: -1, eq: 0, tape: 0, tube: 0, mute: false }))
    engine.command({ data: tape, cfg, bank: dry, run: false, seek: 1 })
    const moved = { ...cfg, delay: cfg.delay.map((_, i) => i === lane ? -30 : 0) }
    engine.command({ cfg: moved, scrub: { lane, from: 0 } })
    block()
    const left = engine.tr[2].x[0]
    assert.ok(left[BLOCK - 1] > .2)
    engine.command({ cfg: { ...moved } })
    block()
    const before = left[BLOCK - 1]
    assert.ok(before > .2)
    engine.command(rewind ? { run: false, seek: 0 } : { cfg })
    block()
    assert.ok(Math.abs(left[0] - before) < .001)
    block()
    block()
    assert.equal(engine.t, rewind ? 0 : RATE)
    assert.ok(left.slice(-32).every(x => x === 0))
  }
})

function tapeProject(count) {
  const audio = mixerBuses.slice(0, count).map(bus => bus.id)
  const owners = new Map([...audio, 'Master'].map(bus => [bus, bus]))
  return Object.assign(new EventTarget(), { tracks: { audio }, owners, trackId: bus => owners.get(bus) })
}

test('Four Tape To checks every socket layout, including Main on 1/2 and a fifth strip competing for a full deck', () => {
  // Model the four physical sockets independently of the SDK's strip-to-track map.
  // Five strips cover all role permutations. Also visit every named assignment
  // on a full 16-strip mixer. FOUR_STRESS=1 tries every action in each layout.
  const exhaustive = process.env.FOUR_STRESS === '1'
  for (const count of [5, 16]) {
    const project = tapeProject(count)
    const strips = project.tracks.audio
    const choices = strips.flatMap(bus => [0, 1, 2, 3, 4].map(lane => [bus, lane]))
    choices.push(['Master', 0], ['Master', 1])
    const sockets = Array(4).fill(null)
    let changes = 0, states = 0, actions = 0, seed = 0x4f5552
    const release = onFourRoutes(project, () => changes++)
    function verify() {
      const actual = fourRoutes(project)
      const expected = new Map()
      for (let i = 0; i < 4; i++) {
        const owner = sockets[i]
        if (owner && !expected.has(owner)) expected.set(owner, i + 1)
      }
      assert.deepEqual(actual, expected)
      return actual
    }
    function attempt(routes, [bus, lane]) {
      actions++
      const old = sockets.indexOf(bus) + 1
      const targets = lane === 0 ? [] : bus === 'Master' ? [0, 1] : [lane - 1]
      const busy = targets.map(i => sockets[i]).filter(source => source && source !== bus)
      if (lane) {
        const owner = fourOccupant(routes, bus, lane)
        assert.ok(busy.length ? busy.includes(owner) : owner === undefined, 'menu must identify a real blocker')
      }
      const before = changes
      assert.equal(routeFour(project, bus, lane), !busy.length)
      const changed = !busy.length && old !== lane
      assert.equal(changes - before, Number(changed))
      if (!changed) return assert.deepEqual(fourRoutes(project), routes)
      const saved = sockets.slice()
      for (let i = 0; i < 4; i++) if (sockets[i] === bus) sockets[i] = null
      for (const i of targets) sockets[i] = bus
      verify()
      assert.equal(routeFour(project, bus, old), true)
      sockets.splice(0, 4, ...saved)
      assert.deepEqual(fourRoutes(project), routes)
    }
    function visit(index) {
      if (index === 4) {
        states++
        const routes = verify()
        if (count === 5 || exhaustive) for (const choice of choices) attempt(routes, choice)
        else {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          attempt(routes, choices[seed % choices.length])
        }
        return
      }
      visit(index + 1) // An empty input is a valid choice.
      for (const bus of strips) {
        if (sockets.includes(bus)) continue
        sockets[index] = bus
        assert.equal(routeFour(project, bus, index + 1), true)
        visit(index + 1)
        assert.equal(routeFour(project, bus, 0), true)
        sockets[index] = null
      }
    }
    visit(0)
    sockets[0] = sockets[1] = 'Master'
    assert.equal(routeFour(project, 'Master', 1), true)
    visit(2)
    release()
    assert.equal(states, count === 5 ? 532 : 58898)
    assert.equal(actions, states * (count === 5 || exhaustive ? choices.length : 1))
  }
})

test('Four ignores stale occupants on slot reuse, rejects invalid patches and clears Main with the song', () => {
  const project = tapeProject(2)
  const [a, b] = project.tracks.audio
  routeFour(project, 'Master', 1)
  routeFour(project, a, 3)
  const open = fourRoutes(project)
  assert.equal(fourOccupant(open, a, 4), undefined)
  routeFour(project, b, 4)
  assert.equal(routeFour(project, a, 4), false, 'a menu opened before another patch cannot steal it')
  for (const lane of [-1, 0.5, 5, NaN, Infinity, '1', undefined])
    assert.throws(() => routeFour(project, b, lane), RangeError)
  assert.throws(() => routeFour(project, 'Master', 2), RangeError)
  project.tracks.audio.pop()
  project.dispatchEvent(new Event('tracks'))
  assert.throws(() => routeFour(project, b, 3), RangeError)
  project.tracks.audio.push(b)
  project.owners.set(a, 'replacement')
  project.dispatchEvent(new Event('audio-name'))
  assert.deepEqual([...fourRoutes(project)], [['Master', 1]])
  assert.deepEqual([...open], [[a, 3], ['Master', 1]])
  routeFour(project, b, 3)
  for (const bus of project.owners.keys()) project.owners.set(bus, 'next song ' + bus)
  project.dispatchEvent(new Event('tracks'))
  assert.equal(fourRoutes(project).size, 0)
})

test('Four keeps a parked cassette asleep during fader bursts until Play', () => {
  const messages = []
  const { engine, bank, block } = setup(messages)
  engine.command({ run: false, seek: 0 })
  // Park just before the last block of the existing ten-second effects tail.
  engine.resting = RATE * 10 - BLOCK
  let jobs = 0
  for (const strip of engine.tr) {
    const run = strip.run.bind(strip)
    strip.run = () => { jobs++; run() }
  }
  const fader = i => engine.command({ strip: {
    index: 0, settings: { level: i / 100, a: 0, b: 0, pan: 0, mute: false },
  } })
  fader(0)
  block()
  assert.equal(jobs, 7, 'the last block of the tail must still run')
  jobs = 0
  messages.length = 0
  for (let i = 0; i < 500; i++) {
    fader(i % 100)
    block()
  }
  assert.equal(jobs, 0)
  assert.equal(messages.length, 0)
  assert.equal(bank[0].level, .99)
  engine.command({ run: true })
  block()
  assert.equal(jobs, 7)
  assert.equal(engine.tr[0].c.level, .99)
})

test('Four resumes a parked tape at the new mute, send and solo targets', () => {
  const { engine, cfg, block } = setup()
  for (let i = 0; i < 10; i++) block()
  assert.ok(engine.tr[0].x[0].some(Boolean))
  engine.command({ run: false, seek: 1 })
  engine.resting = RATE * 10
  block()
  engine.command({ strip: { index: 0, settings: { level: 1, a: .35, b: .6, pan: 0, mute: true } } })
  engine.command({ cfg: { ...cfg, solo: 1 } })
  engine.command({ run: true })
  block()
  for (const side of engine.tr[0].x) assert.ok(!side.some(Boolean))
  assert.equal(engine.tr[0].a.value, .35)
  assert.equal(engine.tr[0].b.value, .6)
  assert.equal(engine.dryGain, 0)
  assert.equal(engine.parallelGain, 0)
})

test('Four starts with the selected return solo and no dry attack', () => {
  const { cfg, engine, block, l, r } = setup()
  engine.command({ cfg: { ...cfg, solo: 1 } })
  for (let i = 0; i < 32; i++) {
    block()
    assert.ok(!l.some(Boolean) && !r.some(Boolean))
  }
})

test('Four Master silences a held Stutter and opens it smoothly again', () => {
  for (const mute of [true, false]) {
    const { cfg, engine, block, l, r } = setup()
    for (let i = 0; i < 60; i++) block()
    engine.command({ cfg: { ...cfg, mods: true, rep: true, repeat: 40 } })
    for (let i = 0; i < 30; i++) block()
    assert.ok(engine.mods.once && l.some(Boolean) && r.some(Boolean))
    const master = (level, mute) => engine.command({ strip: { index: 6, settings: { level, pan: 0, a: 0, b: 0, mute } } })
    master(mute ? .75 : 0, mute)
    for (let i = 0; i < 36; i++) block()
    assert.ok(!l.some(Boolean) && !r.some(Boolean), 'the held slice must follow Master')
    master(.75, false)
    for (let i = 0; i < 36; i++) block()
    assert.ok(engine.mods.once && l.some(Boolean) && r.some(Boolean))
  }
})

test('a held Stutter follows partial Master cuts, quiet reopening and stereo balance', () => {
  const { cfg, engine, bank, block } = setup()
  const clean = bank.map(s => ({ ...s, eq: 0, tape: 0, tube: 0, pan: 0, level: .25 }))
  engine.command({ bank: clean })
  for (let i = 0; i < 60; i++) block()
  engine.command({ cfg: { ...cfg, mods: true, rep: true, repeat: 40 } })
  const peaks = (level, pan = 0) => {
    engine.command({ strip: { index: 6, settings: { level, pan, a: 0, b: 0, mute: false } } })
    for (let i = 0; i < 45; i++) block()
    assert.ok(engine.mods.once)
    const peak = [0, 0]
    // One whole 40 ms cycle after the glides settle, before the final limiter.
    for (let i = 0; i < 15; i++) {
      block()
      engine.tr[6].x.forEach((ear, j) => {
        for (const x of ear) peak[j] = Math.max(peak[j], Math.abs(x))
      })
    }
    return peak
  }
  const full = peaks(.25)
  assert.ok(full.every(x => x > .001))
  for (const [level, pan] of [[.025, 0], [0, 0], [.001, 0], [.25, -1], [.25, 1]]) {
    const [l, r] = peaks(level, pan)
    assert.ok(Math.abs(l / full[0] - level * 4 * Math.min(1, 1 - pan)) < 1e-5)
    assert.ok(Math.abs(r / full[1] - level * 4 * Math.min(1, 1 + pan)) < 1e-5)
  }
})

test('a longer held Slice uses only the history captured at the press', () => {
  const mods = new Mods(), cfg = { ...makeConfig(), mods: true, repeat: 40 }
  const write = value => mods.process(cfg, [side().fill(value), side().fill(value)])
  for (let i = 0; i < 30; i++) write(.25)
  const { filled, cur } = mods
  cfg.rep = true
  write(.5)
  cfg.repeat = 300
  for (let i = 0; i < 32; i++) write(.75)
  assert.ok(mods.once)
  assert.equal(mods.cur, cur)
  assert.equal(mods.slice, filled)
  assert.ok(mods.mem[0].every(x => x === 0 || x === .25))
  cfg.repeat = 40
  for (let i = 0; i < 32; i++) write(.5)
  assert.equal(mods.slice, RATE * .04)
  cfg.rep = false
  write(.5)
  assert.equal(mods.once, false)
  assert.equal(mods.cur, cur + BLOCK)
})

test('Four follows its mono equal-power and stereo balance laws throughout a fast pan', () => {
  for (const index of [0, 4, 6]) {
    const strip = new Strip(index)
    const c = { ...makeBank(false)[index], eq: 0, comp: 0, tape: 0, tube: 0, level: 1, pan: -1 }
    strip.set(c)
    const run = () => { for (const side of strip.x) side.fill(.5); strip.run() }
    run()
    strip.mix({ ...c, pan: 1 })
    for (let i = 0; i < 8; i++) {
      run()
      for (let n = 0; n < BLOCK; n++) {
        const l = strip.x[0][n], r = strip.x[1][n]
        if (index < 4) assert.ok(Math.abs(l*l + r*r - .25) < 1e-6)
        else assert.equal(Math.max(l, r), .5)
      }
    }
  }
})

test('Four single-strip messages preserve the sound of a whole bank without rebuilding other strips', () => {
  const target = setup(), reference = setup()
  const configured = []
  const limiter = target.engine.crush
  target.engine.tr.forEach((strip, i) => {
    const set = strip.set.bind(strip)
    strip.set = (...args) => { configured.push(i); set(...args) }
  })
  function compare(n) {
    for (let i = 0; i < n; i++) {
      target.block()
      reference.block()
      assert.deepEqual(target.l, reference.l)
      assert.deepEqual(target.r, reference.r)
    }
  }
  function change(index, settings) {
    target.engine.command({ strip: { index, settings } })
    Object.assign(reference.bank[index], settings)
    reference.engine.command({ bank: reference.bank })
  }
  compare(2)
  const mix = { level: .4, pan: .2, a: 1, b: .5, mute: false }
  change(0, mix)
  compare(1)
  change(0, { ...mix, mute: true, pan: -.8, a: .3 })
  change(5, { ...mix, level: .6 })
  compare(2)
  change(0, { ...mix, a: 0 })
  compare(24)
  assert.deepEqual(configured, [])
  assert.equal(target.engine.crush, limiter)
  change(5, { ...reference.bank[5], push: 8 })
  assert.deepEqual(configured, [5])
  assert.equal(target.engine.crush.gainDb, 8)
  compare(22)
})

test('Four cannot carry a muted head across a tape swap during a rewind', () => {
  const blank = () => Array.from({ length: 4 }, () => new Float32Array(2 * RATE))
  for (const started of [false, true]) {
    const { engine, cfg, bank, block, l, r } = setup()
    const dry = bank.map(s => ({ ...s, level: 1, pan: -1, eq: 0, tape: 0, tube: 0, mute: false }))
    const tape = blank()
    tape[0].fill(.25)
    engine.command({ data: tape, bank: dry.map(s => ({ ...s, mute: true })), cfg, seek: 1, run: true })
    engine.motor = 1
    block()
    engine.command({ run: false, seek: 0 })
    if (started) block()
    engine.command({ data: blank(), bank: dry, cfg, seek: 1, run: true })
    engine.motor = 1
    for (let i = 0; i < 24; i++) {
      block()
      assert.ok(engine.tr[0].x[0].every(x => x === 0))
      assert.ok(l.every(x => x === 0) && r.every(x => x === 0))
    }
  }
})

test('Four starts each cassette at the last requested mix, without carrying a previous ramp', () => {
  const { engine, block } = setup()
  block()
  const mix = { level: 1, pan: -1, a: .1, b: .2, mute: true }
  engine.command({ strip: { index: 0, settings: mix } })
  block()
  assert.ok(engine.tr[0].x[0].some(x => x))
  engine.command({ data, seek: 1, run: true })
  engine.motor = 1
  block()
  assert.ok(engine.tr[0].x.every(channel => channel.every(x => x === 0)))
  engine.command({ data, bank: makeBank(false), seek: 1, run: true })
  engine.command({ strip: { index: 0, settings: { ...mix, mute: false } } })
  engine.motor = 1
  block()
  assert.deepEqual(engine.tr[0].x[0], data[0].slice(RATE, RATE + BLOCK))
  assert.ok(engine.tr[0].x[1].every(x => x === 0))
})

// Measure the real stereo strip with the motor still. Discard the settling
// interval and project over a whole number of cycles, including the harmonics.
function tapeProbe(tape, stock, hz, level, second = 0) {
  const strip = new Strip(6)
  strip.set({ ...makeBank(true)[6], tape, stock, level: 1, wow: 0, eq: 0, comp: 0 })
  const signal = new Float32Array(RATE / 2)
  const phase = 2 * Math.PI / RATE
  const peak = 10 ** (level / 20)
  for (let i = 0; i < signal.length; i += BLOCK) {
    for (let j = 0; j < BLOCK; j++) {
      const t = phase * (i + j)
      strip.x[0][j] = strip.x[1][j] = peak * (Math.sin(t * hz) + Math.sin(t * second))
    }
    strip.run()
    signal.set(strip.x[0].subarray(0, signal.length - i), i)
  }
  return frequency => {
    const n = RATE / 5
    let x = 0,
      y = 0
    for (let i = signal.length - n; i < signal.length; i++) {
      x += signal[i] * Math.cos(phase * frequency * i)
      y += signal[i] * Math.sin(phase * frequency * i)
    }
    return 20 * Math.log10(2 * Math.hypot(x, y) / n) - level
  }
}

test('Four keeps light signals clean and saturates Warm earlier than Studio at 15 ips', () => {
  const h3 = (stock, level) => {
    const gain = tapeProbe(1, stock, 1000, level)
    return gain(3000) - gain(1000)
  }
  const soft = h3(studioStock, -12)
  const hot = h3(studioStock, 0)
  assert.ok(soft > -58 && soft < -52 && hot > -33 && hot < -28)
  assert.ok(Math.abs((hot - soft) - 24) < 2)
  assert.ok(Math.abs(h3(warmStock, -12) - soft - 10) < 2)
  assert.ok(Math.abs(h3(warmStock, 0) - hot - 10) < 3)
  const pair = tapeProbe(1, studioStock, 12865, -7, 15705)
  assert.ok(pair(3725) - pair(12865) < -50, 'third order sum folded below 4 kHz')
})

test('Four on a slow cassette preserves quiet treble and rounds off hot peaks with noise reduction engaged', () => {
  const master = makeBank(true)[6]
  assert.equal(master.tape, 5)
  assert.equal(master.stock, studioStock)
  const treble = (stock, level) => tapeProbe(5, stock, 10000, level)(10000)
  const hot = treble(studioStock, 0)
  assert.ok(Math.abs(treble(studioStock, -36) + 1) < 0.6)
  assert.ok(hot > -5 && hot < -3)
  assert.ok(treble(warmStock, 0) < hot - 1)
  assert.ok(treble(0, 0) < hot - 6, 'Auto keeps the previous machine voicing')
})

test('Four keeps both channels playing through rapid stock changes and preserves the DAT path', () => {
  const strip = new Strip(6)
  const cfg = { ...makeBank(true)[6], wow: 0, tape: 1 }
  let previous = 0
  for (let block = 0; block < 32; block++) {
    const stock = block < 10 || block === 11 || block >= 15 ? studioStock : 0
    strip.set({ ...cfg, stock })
    for (let n = 0; n < BLOCK; n++) {
      strip.x[0][n] = strip.x[1][n] = 0.25 * Math.sin((2 * Math.PI * (block * BLOCK + n)) / 48)
    }
    strip.run()
    assert.deepEqual(strip.x[0], strip.x[1])
    if (block >= 10) {
      assert.ok(strip.x[0].some(x => Math.abs(x) > 0.15))
      assert.ok(strip.x[0].every((x, i, a) => Math.abs(x - (i ? a[i - 1] : previous)) < 0.045))
    }
    previous = strip.x[0].at(-1)
  }
  strip.set({ ...cfg, tape: 6 })
  const dat = strip.deck
  strip.set({ ...cfg, tape: 6, stock: 0 })
  assert.ok(dat)
  assert.equal(strip.deck, dat)
})

test('Four changes levels, machines, EQs and compressors under a tone without a click', () => {
  const plain = { ...makeBank(false)[0], eq: 0, comp: 0, sq: 0.5, tape: 0, wow: 0, level: 0.8, pan: 0, lo: 6, mid: -5, hi: 4 }
  for (const [from, to, via, gap] of [
    [{}, { mute: true }], [{ mute: true }, {}], [{}, { level: 0.3 }], [{}, { pan: -1 }],
    [{}, { tape: 1 }], [{ tape: 1 }, {}], [{ tape: 1 }, { tape: 5 }], [{ tape: 3 }, { tape: 6 }],
    [{}, { eq: 1 }], [{ eq: 1 }, { eq: 2 }], [{ eq: 3 }, {}],
    [{}, { comp: 2 }], [{ comp: 2 }, {}], [{ comp: 2 }, { comp: 3 }],
    // Knobs of one EQ, and the double-click that resets one.
    [{ eq: 3, hi: 10 }, { eq: 3, hi: 0 }], [{ eq: 3, mid: 12, mf: 1000 }, { eq: 3, mid: 12, mf: 2000 }],
    // A third choice comes together with the second one, or while that fades in.
    [{}, {}, { tape: 5 }, 0], [{}, { tape: 1 }, { tape: 5 }, 1], [{}, { comp: 3 }, { comp: 2 }, 3], [{ eq: 3 }, { eq: 2 }, { eq: 1 }, 2],
  ]) for (const phase of [0, 1, 2, 3]) {
    const strip = new Strip(0)
    let [before, last] = [0, 0]
    for (let block = 0; block < 100; block++) {
      if (block === 60 && via) strip.set({ ...plain, ...via })
      strip.set({ ...plain, ...(block < 60 ? from : via && block < 60 + gap ? via : to) })
      for (let n = 0; n < BLOCK; n++)
        strip.x[0][n] = strip.x[1][n] = 0.5 * Math.sin((2 * Math.PI * 60 * (block * BLOCK + n)) / RATE + phase)
      strip.run()
      for (const x of strip.x[0]) {
        // The tone bends by 0.00003 from one frame to the next, a cut in the sound by up to 0.4.
        if (block > 50) assert.ok(Math.abs(x - 2 * last + before) < 0.002, JSON.stringify([from, to]))
        before = last
        last = x
      }
    }
  }
})

test('Four ends on the last of several quick choices, and one taken back changes no sample', () => {
  const plain = { ...makeBank(false)[0], eq: 0, comp: 0, tape: 0, wow: 0 }
  const play = (...choices) => {
    const strip = new Strip(0), out = []
    for (let block = 0; block < 40; block++) {
      for (const [at, choice] of choices) if (at === block) strip.set({ ...plain, ...choice })
      for (let n = 0; n < BLOCK; n++) strip.x[0][n] = strip.x[1][n] = 0.3 * Math.sin(0.02 * (block * BLOCK + n))
      strip.run()
      out.push(...strip.x[0])
    }
    return { strip, out }
  }
  const alone = play([0, {}])
  assert.deepEqual(play([0, {}], [9, { tape: 1 }], [9, { tape: 5 }], [9, {}]).out, alone.out)
  // Before the first sound there is nothing to fade from.
  assert.deepEqual(play([0, { tape: 5, mute: true }], [0, {}]).out, alone.out)
  const last = play([0, {}], [9, { tape: 1 }], [10, { tape: 5 }], [11, { tape: 3 }], [12, { tape: 2 }]).strip
  assert.equal(last.tape.now.program.Machine, 2)
  assert.equal(last.tape.previous, undefined)
})

/** One track with nothing but the EQ on it. Sound is a function of the frame, for the left side. */
function equalized(settings) {
  const plain = { ...makeBank(false)[0], eq: 3, comp: 0, tape: 0, tube: 0, lo: 0, mid: 0, hi: 0, level: 1, pan: -1, ...settings }
  const strip = new Strip(0)
  strip.set(plain)
  return {
    strip,
    set: change => strip.set({ ...plain, ...change }),
    block(sound) {
      for (let n = 0; n < BLOCK; n++) strip.x[0][n] = strip.x[1][n] = sound(n)
      strip.run()
      return strip.x[0].reduce((most, x) => Math.max(most, Math.abs(x)), 0)
    },
  }
}

// Four low tones on tape. From one frame to the next they bend by up to 0.0006 altogether. A sound
// that is cut off bends by as much as the level it had, which is 0.35 here.
const lows = [83, 131, 197, 271].map((hz, i) =>
  Float32Array.from({ length: RATE * 4 }, (_, n) => 0.2 * Math.sin((2 * Math.PI * hz * n) / RATE + i)))
/** Plays from 1.5 s on. `steps` has the commands that come in before a block. */
function bend(steps, { blocks = 420, from = 300, bank = makeBank(false) } = {}) {
  const engine = new FourEngine(() => {}, peakModule)
  engine.command(structuredClone({ data: lows, cfg: makeConfig(), bank, seek: 1.5, run: true }))
  const l = side(), r = side()
  let [before, last, most, level] = [0, 0, 0, 0]
  for (let block = 0; block < blocks; block++) {
    for (const command of steps[block] ?? []) engine.command(structuredClone(command))
    engine.process(l, r)
    for (const x of l) {
      if (block >= from - 10 && block < from) level = Math.max(level, Math.abs(x))
      if (block >= from - 10) most = Math.max(most, Math.abs(x - 2 * last + before))
      before = last
      last = x
    }
  }
  assert.ok(level > 0.1, 'the tape plays before the change')
  return most
}

test('Four changes cassettes, returns to the start and edits under a head without a click', () => {
  // Several places in the wave, since a cut that happens to hit a zero makes no click.
  for (const at of [300, 301, 302, 303]) {
    for (const data of [lows, []])
      assert.ok(bend({ [at]: [{ run: false }, { data, cfg: makeConfig(), bank: makeBank(false), seek: 0 }] }) < 0.01)
    // A second press of Stop rewinds while the motor still turns.
    for (const gap of [1, 8, 15, 30])
      assert.ok(bend({ [at]: [{ run: false }], [at + gap]: [{ run: false, seek: 0 }] }) < 0.01, gap + ' blocks')
    const start = Math.round(1.5 * RATE) + (at - 20) * BLOCK
    for (let lane = 0; lane < 4; lane++)
      assert.ok(bend({ [at]: [{ edits: paste(lows, new Float32Array(9000), lane, start) }] }) < 0.01, 'paste on ' + lane)
    // Two long jumps of a head, the second in the middle of the first.
    const jump = ms => [{ cfg: { ...makeConfig(), delay: [ms, 0, 0, 0, 0] } }]
    assert.ok(bend({ [at]: jump(500), [at + 1]: jump(1000) }) < 0.01)
  }
})

test('Stutter goes over to a new slice length without a click', () => {
  const stutter = repeat => [{ cfg: { ...makeConfig(), rep: true, repeat } }]
  const turn = (from, by) => Object.fromEntries(Array.from({ length: 20 }, (_, i) => [300 + 5 * i, stutter(from + by * i)]))
  // The ends of a slice fade in a millisecond, so this one bends more than a tape that plays on.
  assert.ok(bend(turn(95, 7)) < 0.02)
  assert.ok(bend(turn(300, -9)) < 0.02)
})

test('the reverb goes over to a new decay and tone without a click', () => {
  const wet = makeBank(false).map(strip => ({ ...strip, a: strip.a && 1 }))
  const room = { strip: { index: 4, settings: { ...wet[4], decay: 0.25, tone: 0.9 } } }
  const long = wet.map((strip, i) => (i === 4 ? { ...strip, decay: 0.93, tone: 0.2 } : strip))
  assert.ok(bend({ 300: [room] }, { bank: long }) < 0.002)
})

test('a silent EQ stays silent, in whatever rhythm its knobs move', () => {
  // With the coefficients of a biquad on a straight line, both of these grow until they overflow.
  for (const rhythm of [
    [525, 30, 30, 30, 30, 30, 30],
    [193, 31, 30, 31, 30, 31, 30, 31, 30, 31, 30, 31, 30],
  ]) {
    const { set, block } = equalized({ mid: 12, mf: 30, q: 6 })
    const click = block(n => (n ? 0 : 1 / 64))
    for (let i = 0; i < 1500; i++) {
      set({ mf: rhythm[i % rhythm.length] })
      assert.ok(block(() => 0) <= 2 * click, 'block ' + i)
    }
  }
})

test('each band of the EQ plays the gain that its knob shows', () => {
  // A shelf reaches half its decibels at its own frequency, the bell all of them. Odd
  // frequencies, so that some sample falls on the top of the wave.
  for (const [settings, hz, decibels] of [
    [{ lo: 10 }, 100, 5], [{ lo: -8, lf: 251 }, 251, -4], [{ hi: 10, hf: 9973 }, 9973, 5], [{ hi: -6, hf: 3989 }, 3989, -3],
    [{ mid: 12, mf: 997 }, 997, 12], [{ mid: -12, mf: 2999, q: 4 }, 2999, -12],
    [{ lo: 10 }, 14983, 0], [{ hi: 10 }, 53, 0],
  ]) {
    const { block } = equalized(settings)
    const level = gain => {
      let most = 0
      for (let i = 0; i < 400; i++) {
        const peak = block(n => gain * Math.sin((2 * Math.PI * hz * (i * BLOCK + n)) / RATE))
        if (i >= 200) most = Math.max(most, peak)
      }
      return 20 * Math.log10(most / gain)
    }
    assert.ok(Math.abs(level(0.1) - decibels) < 0.05, JSON.stringify(settings))
  }
})

test('a choice that waits keeps its settings, and one that nobody heard does not wait', () => {
  const { strip, set, block } = equalized({ eq: 0 })
  const sound = n => 0.2 * Math.sin(n / 9)
  block(sound)
  set({ eq: 0, tape: 1 })
  block(sound)
  block(sound)
  const first = strip.deck
  const queued = { ...makeBank(false)[0], eq: 0, comp: 0, tape: 5 }
  strip.set(queued)
  queued.tape = 0
  for (let i = 0; i < 12; i++) block(sound)
  assert.ok(strip.deck && strip.deck !== first)

  const quick = equalized({ eq: 0 })
  quick.block(sound)
  quick.set({ eq: 0, tape: 1 })
  quick.block(sound)
  const unheard = quick.strip.deck
  quick.set({ eq: 0, tape: 5 })
  assert.notEqual(quick.strip.deck, unheard)
})

test('a strip that starts with a setting which is no number plays once it gets a valid one', () => {
  const { strip, set, block } = equalized({ eq: 0, level: NaN, b: NaN })
  block(() => 0.5)
  set({ eq: 0, level: 1, b: 0.5 })
  let level = 0
  for (let i = 0; i < 40; i++) level = block(() => 0.5)
  assert.ok(Math.abs(level - 0.5) < 1e-6)
  assert.ok(Math.abs(strip.b.value - 0.5) < 1e-6)
})

test('a muted track stays silent when its cassette comes back after a blank one', () => {
  const { engine, cfg, bank, l, r } = setup()
  const muted = bank.map(s => ({ ...s, mute: true }))
  engine.command({ data: [], bank, cfg, run: false })
  engine.command({ data, bank: muted, cfg, seek: 1.5, run: true })
  engine.motor = 1
  for (let block = 0; block < 20; block++) {
    engine.process(l, r)
    assert.ok([...l, ...r].every(x => x === 0), 'block ' + block)
  }
})

test('Four keeps its gains when a setting is no number, and its mono meters follow the gliding fader', () => {
  const strip = new Strip(0), c = { ...makeBank(false)[0], eq: 0, comp: 0, tape: 0, pan: 0, level: 0.8, b: 1 }
  const run = () => { strip.x[0].fill(0.5); strip.x[1].fill(0.5); strip.run(); return strip.x[0][BLOCK - 1] ** 2 + strip.x[1][BLOCK - 1] ** 2 }
  strip.set({ ...c, mute: true })
  for (let block = 0; block < 10; block++) run()
  strip.set(c)
  const before = strip.energy
  assert.ok(Math.abs(run() - strip.hist[11 * BLOCK - 1]) < 1e-6)
  assert.ok(strip.energy - before < 0.1 * BLOCK * 0.16)
  strip.set({ ...c, b: NaN, level: NaN })
  strip.set(c)
  for (let block = 0; block < 40; block++) run()
  for (let n = 0; n < RATE / 20; n++) strip.b.next()
  assert.equal(strip.b.value, 1)
  assert.ok(Math.abs(run() - 0.16) < 1e-6)
})

test('Four returns to the exact fader and send settings after they have glided there', () => {
  const strip = new Strip(0), c = makeBank(false)[0]
  strip.set({ ...c, a: 0.4 })
  strip.set({ ...c, a: 0.1 })
  assert.equal(strip.a.next(), 0.1, 'a strip that has not played starts where it is set')
  strip.set({ ...c, a: 0.9 })
  const first = strip.a.next()
  assert.ok(first > 0.1 && first < 0.101)
  for (let n = 0; n < RATE / 20; n++) strip.a.next()
  assert.equal(strip.a.value, 0.9)
})

test('Four meters distinguish channels, hold peaks and reset on a cassette change', () => {
  const fields = {}
  const lookup = id => fields[id] ??= {
    style: {}, hidden:true, setAttribute(name,value) { this[name]=value },
  }
  const meters = stereoMeters(lookup)
  const quiet = { rms: [0,0], peak: [0,0], tp: 0, limit: 0, parallel: 0 }
  meters.draw(100, { ...quiet, rms: [1,10 ** (-12/20)], peak:[1,.5], tp:1 })
  assert.equal(fields.needleL.transform, 'rotate(40 118 150)')
  assert.equal(fields.needleR.transform, 'rotate(0 118 150)')
  assert.equal(fields.holdL.style.left, '100%')
  assert.equal(fields.holdL.hidden, false)
  assert.equal(meters.draw(1100,quiet), true)
  assert.equal(fields.needleL.transform, 'rotate(-40 118 150)')
  assert.equal(fields.peakL.style.transform, 'scaleX(1)')
  assert.equal(fields.holdL.style.left, '100%')
  assert.equal(meters.draw(2100,quiet), true)
  assert.ok(parseFloat(fields.holdL.style.left)<100 && !fields.holdL.hidden)
  meters.reset()
  assert.equal(meters.draw(2200,quiet), false)
  assert.ok(fields.holdL.hidden && fields.holdR.hidden)
})

test('Four moves any one playback head without changing a sample of the other three', () => {
  const base = setup(),
    take = setup()
  let compared = 0
  function run(delay, unchanged = []) {
    take.engine.command({ cfg: { ...take.cfg, delay } })
    for (let j = 0; j < (unchanged.length ? 22 : 55); j++) {
      base.block()
      take.block()
      assert.equal(take.engine.t, base.engine.t)
      for (const i of unchanged) {
        for (const side of [0, 1]) assert.deepEqual(take.engine.tr[i].x[side], base.engine.tr[i].x[side])
        compared += BLOCK * 2
      }
    }
    for (let i = 0; i < 4; i++)
      for (const side of [0, 1])
        for (let n = 0; n < BLOCK; n++) {
          const frame = take.engine.t - BLOCK + n - Math.round((RATE * (delay[i] + delay[4])) / 1000)
          const strip = take.engine.tr[i]
          assert.equal(strip.x[side][n], Math.fround(data[i][frame] * strip.gains[side].value))
        }
  }
  for (let i = 0; i < 4; i++)
    for (const delta of [25, -35, 1200, -800, 0]) {
      const offsets = [0, 0, 0, 0, 0]
      offsets[i] = delta
      run(
        offsets,
        [0, 1, 2, 3].filter((k) => k !== i),
      )
    }
  assert.equal(compared, 337920)
  run([25, 0, -10, 80, 50])
  run([25, 0, -10, 80, -120])
})
test('Four resolves to source samples at 1x after spin-up without snapping manual or pitched playback', () => {
  for (const start of [0, .5]) {
    const engine = new FourEngine(() => {}, peakModule)
    const cfg = { ...makeConfig(), mods: false }
    engine.command({ data, bank: makeBank(false), cfg, seek: start / RATE, run: true })
    // Examine the head before strip colour or gain. Use the real motor ramp.
    for (let i = 0; i < Math.ceil(.5 * RATE / BLOCK); i++) engine.play()
    const end = engine.t
    assert.ok(Number.isInteger(end))
    assert.deepEqual(engine.tr[0].x[0], data[0].slice(end - BLOCK, end))
    engine.command({ cfg: { ...cfg, hand: 1 }, seek: (end + .5) / RATE })
    engine.play()
    assert.ok(Math.abs(engine.t - (end + BLOCK + .5)) < 1e-6)
    engine.command({ cfg: { ...cfg, speed: .75 } })
    engine.motor = .75
    engine.play()
    assert.ok(Math.abs(engine.t - (end + BLOCK * 1.75 + .5)) < 1e-6)
  }
})

test('Four rejects an unreachable tape end before rendering a block', async t => {
  const tape = Array.from({ length: 4 }, side)
  const bank = makeBank(false)
  const { signal } = new AbortController()
  const render = (strips, patch) => renderFour(tape, strips, { ...makeConfig(), ...patch }, signal, () => {})
  t.mock.method(FourEngine.prototype, 'process', () => assert.fail('invalid export reached playback'))
  await assert.rejects(render([], {}), /strip count/)
  for (const delay of [NaN, Infinity, 1e12])
    await assert.rejects(render(bank, { delay: [0, 0, 0, 0, delay] }), /tape delay/)
  for (const sag of [NaN, Infinity, 2])
    await assert.rejects(render(bank, { mods: true, motor: true, sag }), /motor depth/)
})

test('Four refuses a damaged export even if the original tape is repaired after starting', async t => {
  const tape = Array.from({ length: 4 }, side)
  const { signal } = new AbortController()
  t.mock.method(FourEngine.prototype, 'process', () => assert.fail('damaged tape reached playback'))
  for (const sample of [NaN, Infinity, -Infinity]) {
    const lane = tape[3], last = lane.length - 1
    lane[last] = sample
    const pending = renderFour(tape, makeBank(false), makeConfig(), signal, () => {})
    lane[last] = 0
    await assert.rejects(pending, /Invalid Four tape sample.*No file was saved/)
  }
})

test('Four stops allocating audio if the motor stalls during export', async t => {
  const tape = Array.from({ length: 4 }, side)
  const { signal } = new AbortController()
  let blocks = 0
  t.mock.method(FourEngine.prototype, 'process', () => assert.equal(++blocks, 1))
  await assert.rejects(renderFour(tape, makeBank(false), makeConfig(), signal, () => {}), /stopped advancing/)
})

test('Four exports from the start with the same samples as playback and reads fresh settings', async t => {
  const previous = globalThis.AudioBuffer
  t.after(() => {
    if (previous) globalThis.AudioBuffer = previous
    else delete globalThis.AudioBuffer
  })
  globalThis.AudioBuffer = class {
    constructor(options) {
      Object.assign(this, options)
      this.channels = [new Float32Array(this.length), new Float32Array(this.length)]
    }
    getChannelData(i) { return this.channels[i] }
  }
  const tape = data.map(track => track.slice(0, RATE/4))
  const bank = makeBank(true)
  const cfg = { ...makeConfig(), delay: [25, 0, -10, 80, 50] }
  const live = new FourEngine(() => {}, peakModule)
  live.command({ data: tape, bank, cfg, run: true })
  const controller = new AbortController()
  const exportTape = () => renderFour(tape, bank, cfg, controller.signal, () => {})
  // Hidden tabs may suspend timers. Progress and cancellation must still work.
  const timer = t.mock.method(globalThis, 'setTimeout', () => assert.fail('timer-based audio render'))
  const file = await exportTape()
  timer.mock.restore()
  assert.equal(file.sampleRate, RATE)
  assert.equal(file.numberOfChannels, 2)
  assert.ok(file.length > tape[0].length)
  const l=side(), r=side()
  for (let i=0; i+BLOCK<=file.length; i+=BLOCK) {
    live.process(l, r)
    assert.deepEqual(file.getChannelData(0).subarray(i,i+BLOCK), l)
    assert.deepEqual(file.getChannelData(1).subarray(i,i+BLOCK), r)
  }
  assert.ok(file.getChannelData(0).some(x=>Math.abs(x)>.001))
  // Stutter holds the moment in which it is pressed. The file starts with the take and plays on.
  cfg.rep = true
  const held = await exportTape()
  assert.deepEqual(held.getChannelData(0), file.getChannelData(0))
  cfg.rep = false
  bank[6].mute = true
  const muted = await exportTape()
  assert.ok(muted.getChannelData(0).every(x=>x===0))
  controller.abort()
  await assert.rejects(exportTape(), { name: 'AbortError' })
})
test('Four stays at zero on a second Stop while the motor and scrub heads are still moving', () => {
  const messages = []
  const { engine, cfg, block } = setup(messages)
  engine.command({ cfg: { ...cfg, delay: [100,0,0,0,25] }, turn: 1, run: false })
  block()
  assert.ok(engine.t >= RATE * 1.5)
  engine.command({ turn: 2, run: false, seek: 0 })
  for (let n = 0; n < 48; n++) block()
  assert.equal(engine.t, 0)
  assert.ok(messages.length > 1)
  for (const m of messages) {
    assert.equal(m.turn, 2)
    assert.equal(m.t, 0)
    assert.equal(m.v, 0)
    assert.deepEqual(m.lag, [100,0,0,0,25])
  }
  engine.command({ turn: 3, run: true })
  block()
  assert.ok(engine.t > 0 && engine.t < BLOCK)
})

test('Four starts Cycle tracks on the track that an export plays at the same place on the tape', () => {
  const messages = []
  const { engine, cfg, block } = setup(messages)
  // Stop twice or seek while it coasts, then Play. The first reading comes after 30 ms,
  // long before the next track is due. Another 0.6 s then leave the cycle on a later one.
  const play = (rate, seek) => {
    engine.command({ run: false })
    block()
    engine.command({ cfg: { ...cfg, selector: true, rate }, run: false, seek })
    messages.length = 0
    engine.command({ run: true })
    while (!messages.length) block()
    const { picked } = messages[0]
    for (let n = 0; n < 234; n++) block()
    return picked
  }
  assert.equal(play(4, 0), 0)
  assert.equal(play(4, 0), 0, 'A rewind starts the cycle again')
  // 0.375 s into the tape the file is 1.5 tracks on, and 2.6 at seven tracks a second.
  assert.equal(play(4, .375), 1)
  assert.equal(play(7, .375), 2)
  // A motor that still coasts takes its cycle along, since a jump would click.
  engine.command({ run: false })
  block()
  const { v } = engine.mods
  engine.command({ run: true })
  assert.ok(engine.motor > .5)
  assert.equal(engine.mods.v, v)
})

test('Four can park and resume while the last delayed track is still playing', () => {
  const messages = []
  const { engine, cfg, block } = setup(messages)
  engine.command({ cfg: { ...cfg, delay: [750,0,0,0,0] }, seek: 4.25 })
  block()
  engine.command({ turn: 1, run: false })
  for (let n = 0; n < 200; n++) block()
  const parked = engine.t
  assert.ok(parked > 4.25 * RATE && parked < 4.75 * RATE)
  engine.command({ turn: 2, run: true })
  block()
  assert.ok(engine.t > parked)
  assert.ok(!messages.some(m => m.end))
})

test('Four reports the beginning when a moving reel crosses zero backwards', () => {
  const messages = []
  const { engine, cfg, block } = setup(messages)
  engine.command({ cfg: { ...cfg, hand: -1 }, seek: 0 })
  engine.motor = -1
  block()
  assert.equal(messages.find(m => m.end)?.t, 0)
})

test('Four shares peaks across page boundaries and rescans only touched bins on edits', () => {
  const source = new Float32Array(2053)
  source[959] = .125
  source[1023] = -.75
  source[1024] = .25
  source[2052] = .5
  const trace = new Float32Array(5)
  for (let from = 0; from < source.length; from += 1024) {
    const page = source.slice(from, from + 1024)
    appendPeaks(trace, page, from, page.length)
  }
  const peaks = tapePeaks(source, trace)
  assert.deepEqual([...peaks], [0, .125, .75, 0, .5])
  writeTape([source], [{ lane: 0, start: 959, samples: new Float32Array(65) }])
  assert.equal(tapePeaks(source), peaks)
  assert.deepEqual([...peaks], [0, 0, .25, 0, .5])
  const extended = longerTape([source], 3200)
  writeTape(extended, [{ lane: 0, start: source.length, samples: Float32Array.of(.125) }])
  assert.deepEqual(tapePeaks(extended[0]), tapePeaks(extended[0].slice()))
  assert.deepEqual([...peaks], [0, 0, .25, 0, .5], 'the shorter tape remains ready for Undo')
})

test('Four plays the last delayed samples before reporting the end', () => {
  const messages = []
  const { engine, cfg, block } = setup(messages)
  engine.command({ cfg: { ...cfg, delay: [750, 0, 0, 0, 250] }, seek: 4 - BLOCK / RATE })
  for (let i = 0; i < 1 + RATE / BLOCK; i++) block()
  assert.ok(!messages.some(m => m.end))
  assert.ok(engine.tr[0].x[0].some(x => Math.abs(x) > .001))
  assert.ok(engine.tr[1].x[0].every(x => x === 0))
  block()
  assert.equal(messages.filter(m => m.end).length, 1)
})

test('Four stops once at the end, handles extreme head offsets and clears a blank tape', () => {
  const messages = []
  const a = setup(messages)
  a.engine.command({
    cfg: { ...a.cfg, delay: [6000, -6000, 1, 5, -6000] },
    seek: 3.99,
  })
  for (let i = 0; i < 90; i++) {
    a.block()
    assert.ok(a.l.every(Number.isFinite) && a.r.every(Number.isFinite))
  }
  assert.equal(messages.filter(m => m.end).length, 1)
  assert.equal(a.engine.t, data[0].length - 1)
  a.engine.command({ data: [] })
  a.block()
  assert.deepEqual(a.l, side())
  assert.deepEqual(a.r, side())
})
test('Four overdrive finishes releasing and leaves both ears alone until another boost', t => {
  const tanh = t.mock.method(Math, 'tanh')
  for (const off of [{ od: false }, { mods: false }, { grind: 0 }]) {
    const mods = new Mods()
    const on = { ...makeConfig(), mods: true, od: true, grind: 30, ladder: false, sub: false }
    const bypass = { ...on, ...off }
    const block = cfg => {
      const output = [new Float32Array(BLOCK).fill(.25), new Float32Array(BLOCK).fill(-.25)]
      mods.process(cfg, output)
      return output
    }
    block(on)
    assert.notEqual(block(bypass)[0][0], .25, 'do not cut off the release')
    for (let i = 0; i < 100; i++) block(bypass)
    tanh.mock.resetCalls()
    const [left, right] = block(bypass)
    assert.equal(tanh.mock.callCount(), 0)
    assert.ok(left.every(x => x === .25) && right.every(x => x === -.25))
    block(on)
    assert.equal(tanh.mock.callCount(), 2 * BLOCK)
  }
})

test('PHATCAMP rolls off at 50 Hz and the fully closed filter silences both sides', () => {
  function measure(freq, patch) {
    const mods = new Mods(),
      cfg = { ...makeConfig(), ...patch }
    let total = 0,
      count = 0
    for (let j = 0; j < 85; j++) {
      const input = Float32Array.from(
        { length: BLOCK },
        (_, i) => 0.01 * Math.sin((2 * Math.PI * freq * (j * BLOCK + i)) / RATE),
      )
      const pair = [input, input.slice()]
      mods.process(cfg, pair)
      if (j > 48)
        for (const out of pair)
          for (const x of out) {
            total += x * x
            count++
          }
    }
    return 10 * Math.log10((2 * total) / count / 0.0001)
  }
  assert.ok(measure(10, { sub: true }) < -24)
  assert.ok(Math.abs(measure(50, { sub: true }) + 3) < 0.22)
  assert.ok(Math.abs(measure(1000, { sub: true })) < 0.1)
  assert.equal(measure(200, { od: true, ladder: true, freq: 0 }), -Infinity)
})

test('Four consumes private capture pages without mutating borrowed clips or the tape before commit', () => {
  for (const layer of [true, false]) {
    const take = [new Float32Array(4096).fill(.25)]
    const input = new Float32Array(2048).fill(.5)
    const borrowed = liveTapeEdit(0, 800, input, take[0], layer)
    assert.ok(input.every(x => x === .5))
    const owned = liveTapeEdit(0, 800, input, take[0], layer, true)
    assert.equal(owned.samples.buffer, input.buffer)
    assert.deepEqual(owned.samples, borrowed.samples)
    const alias = liveTapeEdit(0, 800, take[0].subarray(0, 2048), take[0], layer, true)
    assert.notEqual(alias.samples.buffer, take[0].buffer)
    assert.ok(take[0].every(x => x === .25))
    const undo = previousTape(take, [owned])
    writeTape(take, [owned])
    assert.equal(take[0][1800], layer ? .75 : .5)
    writeTape(take, undo)
    assert.ok(take[0].every(x => x === .25))
  }
})

test('a recording past the end of a tape meets the old takes without a click on any lane', () => {
  // 100 Hz in whole periods, so both takes start and stop at the top of a wave.
  const tone = frames => Float32Array.from({ length: frames }, (_, n) => .5 * Math.cos((2 * Math.PI * 100 * n) / RATE))
  const take = Array.from({ length: 4 }, () => tone(12000))
  const before = structuredClone(take)
  // From the very end, and from 100 frames ahead of it.
  for (const start of [12000, 11900]) {
    const tape = longerTape(take, start + 9600)
    writeTape(tape, [liveTapeEdit(0, start, tone(9600), tape[0], false)])
    for (const [i, lane] of tape.entries()) {
      assert.equal(lane.length, start + 9600)
      // The old takes change in their last 5 ms only.
      assert.deepEqual(lane.slice(0, 11760), take[i].slice(0, 11760))
      // The tone itself moves by .0065 from one frame to the next.
      for (let n = 1; n < lane.length; n++)
        assert.ok(Math.abs(lane[n] - lane[n - 1]) < .02, `track ${i + 1}, frame ${n}`)
    }
    assert.deepEqual(tape[0].slice(12240), tone(9600).slice(12240 - start))
  }
  // Undo goes back to the old tape as it was.
  assert.deepEqual(take, before)
})

test('tape edits isolate lanes, retain headroom and undo against the samples that were replaced', () => {
  const take = Array.from({length:4}, (_, i) => Float32Array.of(i, .5, .25, -.25, 0))
  const before = structuredClone(take)
  const copy = take[0].slice(1, 3)
  const paste = [{lane: 2, start: 2, samples: copy}]
  const undo = previousTape(take, paste)
  writeTape(take, paste)
  assert.deepEqual(Array.from(take[2]), [2, .5, .5, .25, 0])
  writeTape(take, undo)
  assert.deepEqual(take, before)
  assert.throws(() => writeTape(take, [...paste, {lane:0, start:4, samples:copy}]), RangeError)
  assert.deepEqual(take, before)
  const input = [1, 1, 0, 1].map(v => new Float32Array(5).fill(v))
  const range = {lane:1, start:1, end:3}
  const add = overdub(take, input, range)
  assert.equal(add.length, 1)
  const revert = previousTape(take, add)
  writeTape(take, add)
  assert.deepEqual(Array.from(take[1]), [1, 1.5, 1.25, -.25, 0])
  writeTape(take, revert)
  assert.deepEqual(take, before)
  assert.deepEqual(overdub(take, input, {...range, lane:2}), [])
  assert.deepEqual(overdub(take, input).map(part => part.lane), [0,1,3])
  assert.deepEqual(input.map(lane => lane[1]), [1,1,0,1])
})

test('the audio thread edits a span without stopping or rewinding the other heads', () => {
  const { engine, block } = setup()
  const lanes = structuredClone(data)
  engine.command({data: lanes, seek: .25, run: true})
  block()
  const at = engine.t
  engine.command({edits: [{lane:3, start:0, samples:Float32Array.of(.125, -.25)}]})
  assert.equal(engine.t, at)
  assert.equal(engine.running, true)
  assert.equal(lanes[3][0], .125)
  assert.equal(lanes[3][1], -.25)
  for (const i of [0, 1, 2]) assert.deepEqual(lanes[i], data[i])
  block()
  assert.ok(engine.t > at)
})

test('Four punches only the marked track, blends inside the edges and undoes bit-for-bit', () => {
  const take = data.map(track => track.slice(0, 4096))
  const before = structuredClone(take)
  const input = take.map(track => new Float32Array(track.length).fill(.7))
  const mark = { lane: 2, start: 500, end: 3300 }
  const edits = punch(take, input, mark)
  const undo = previousTape(take, edits)
  writeTape(take, edits)
  for (const i of [0,1,3]) assert.deepEqual(take[i], before[i])
  const track = take[2], old = before[2]
  assert.deepEqual(track.slice(0,501), old.slice(0,501))
  assert.deepEqual(track.slice(3299), old.slice(3299))
  assert.deepEqual(track.slice(740,3060), input[2].slice(740,3060))
  assert.ok(Math.abs(track[620] - (old[620] + .7)/2) < 1e-6)
  writeTape(take, undo)
  assert.deepEqual(take, before)
  assert.deepEqual(punch(take, input, { ...mark, end: 500 }), [])
  assert.deepEqual(punch(take, input, { ...mark, end: 5000 }), [])
  assert.deepEqual(punch(take, input, { ...mark, end: 501 })[0].samples, input[2].slice(500,501))
  input[2].fill(0,500,3300)
  assert.deepEqual(punch(take, input, mark), [])
  assert.deepEqual(take, before)
})

test('a pasted clip blends into the take at both of its edges and undoes bit-for-bit', () => {
  const take = [new Float32Array(RATE).fill(.5), new Float32Array(RATE).fill(-.25)]
  const clip = take[0].slice(2000, 6000)
  const edits = paste(take, clip, 1, 12000)
  const undo = previousTape(take, edits)
  writeTape(take, edits)
  const [from, lane] = take
  assert.ok(clip.every(x => x === .5) && from.every(x => x === .5), 'the clip and its source stay as they are')
  assert.equal(lane[11999], -.25)
  assert.equal(lane[16000], -.25)
  assert.ok(lane.subarray(12240, 15760).every(x => x === .5))
  for (let n = 11999; n <= 16000; n++) assert.ok(Math.abs(lane[n] - lane[n-1]) < .006)
  writeTape(take, undo)
  assert.ok(lane.every(x => x === -.25))
  // At either end of the tape there is nothing to blend with.
  const [whole] = paste(take, take[0], 1, 0)
  assert.deepEqual(whole.samples, take[0])
})

test('Four blends a marked overdub inside the cut without fading a full take', () => {
  const take = [new Float32Array(RATE).fill(.25)]
  const input = [new Float32Array(RATE).fill(.5)]
  const mark = {lane:0, start:12000, end:24000}
  const edit = overdub(take, input, mark)
  const undo = previousTape(take, edit)
  writeTape(take, edit)
  const [lane] = take
  assert.equal(lane[12000], .25)
  assert.equal(lane[23999], .25)
  assert.equal(lane[18000], .75)
  for (let n=12000; n<=24000; n++) assert.ok(Math.abs(lane[n] - lane[n-1]) < .004)
  writeTape(take, undo)
  assert.ok(lane.every(x=>x===.25))
  assert.ok(overdub(take, input)[0].samples.every(x=>x===.75))
})

test('Four isolates a damaged tape frame before interpolation, live edits, filters and meters', () => {
  for (const damage of [NaN, Infinity, -Infinity]) {
    const meters = [], clean = setup(), broken = setup(meters)
    const start = Math.round(1.5 * RATE) + BLOCK - 1
    const configure = (player, value) => {
      const tape = data.map(x => x.slice())
      tape[0][start] = value
      const bank = player.bank.map((s, i) => ({ ...s, a: i === 0 ? 0.2 : 0, b: i === 0 ? 0.25 : 0 }))
      player.engine.command({ data: tape, bank, seek: 1.5, run: true })
      player.engine.motor = 1
    }
    configure(clean, 0)
    configure(broken, damage)
    for (let i = 0; i < 32; i++) {
      if (i === 12) {
        const edit = (player, sample) => player.engine.command({
          edits: [{ lane: 0, start: start + 13 * BLOCK, samples: Float32Array.of(sample) }],
        })
        edit(clean, 0)
        edit(broken, damage)
      }
      clean.block()
      broken.block()
      assert.deepEqual(broken.l, clean.l)
      assert.deepEqual(broken.r, clean.r)
    }
    assert.ok(clean.l.some(x => Math.abs(x) > 0.01))
    assert.ok(meters.length && meters.every(m => m.bar.every(Number.isFinite) && m.rms.every(Number.isFinite)))
  }
})

test('Four uses one set of mono meter rings at startup and fresh strips on a tape change', () => {
  const engine = new FourEngine(() => {}, peakModule)
  const initial = [...engine.tr]
  engine.command({ data, bank: makeBank(false) })
  for (const [index, strip] of engine.tr.entries()) {
    assert.equal(strip, initial[index])
    assert.equal(strip.hist.length, index < 4 ? Math.round(RATE * .3) : 0)
  }
  engine.command({ data })
  for (const [index, strip] of engine.tr.entries()) assert.notEqual(strip, initial[index])
})
