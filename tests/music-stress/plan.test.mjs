import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { startTelemetry, watchErrors } from './telemetry.mjs'
import { churn } from './churn.mjs'
import { plan } from './plan.mjs'
import { loadRack } from './racks.mjs'
import { finishEdit, runCase, validate } from './case.mjs'

test('the stress matrix covers every family, preset gesture mode and viewport on all three engines', () => {
  const { cases } = plan(['--browsers', 'chrome,firefox,opera', '--preset', 'stress'])
  assert.equal(cases.length, 120)
  assert.deepEqual([...new Set(cases.map(item => item.config.mode))], ['storm', 'windows', 'score', 'mix', 'baseline'])
  assert.equal(new Set(cases.map(item => item.id)).size, 120)
  for (let i = 0; i < cases.length; i += 3) {
    assert.deepEqual(cases[i].config, cases[i + 1].config)
    assert.deepEqual(cases[i].config, cases[i + 2].config)
  }
  assert.equal(new Set(cases.map(({ config: c }) => [c.mode, c.family, c.width].join('/'))).size, 40)
  assert.ok(cases.some(({ config: c }) => c.depth === 8 && c.instruments === 32))
})

test('uneven shards form a disjoint cover and every case replays across the seed wrap', () => {
  const args = ['--preset', 'soak', '--count', '14', '--seed', '4294967294', '--profile', '--debug',
    '--max-p95', '70', '--max-underruns', '0', '--browsers', 'firefox,opera']
  const { cases } = plan(args)
  const shards = [1, 2, 3].flatMap(i => plan([...args, '--shard', i + '/3']).cases)
  assert.equal(shards.length, cases.length)
  assert.deepEqual(new Map(shards.map(r => [r.id, r])), new Map(cases.map(r => [r.id, r])))
  for (const item of cases) assert.deepEqual(plan(item.replay.split(' ').slice(2)).cases, [item])
})

test('bad inputs cannot silently skip cases or start an unbounded run', () => {
  for (const [key, value] of Object.entries({
    browsers: 'chrome,chrome', count: '0', instruments: '33', seed: '-1', rounds: '2e5', burst: '1.1',
    mode: 'foo', viewport: 'tv', timeout: '0', depth: '9', preset: 'constructor', family: '',
  })) assert.throws(() => plan(['--' + key, value]))
  for (const shard of ['0/1', '1/2', '2/1', '1', '1/0', '1/1/1'])
    assert.throws(() => plan(['--shard', shard]))
  assert.throws(() => plan(['--resume']))
})

test('insert isolation requires a single known class and gestures independent of the device list', () => {
  for (const args of [
    '--omit-insert all', '--mode mix --omit-insert all', '--mode storm --omit-insert Tape',
    '--mode score --omit-insert unknown', '--mode baseline --omit-insert Tape --omit-insert Drive',
  ]) assert.throws(() => plan(args.split(' ')), /omit-insert/)
})

// Execute the same serialized installer as the browser. Record every seeded
// choice, including the draws *after* installing or omitting each insert.
async function setupRack(config, extra) {
  const tracks = { midi: [], audio: [] }
  const trace = []
  const rows = new Map()
  const sends = new Map()
  const project = {
    tracks, batch: fn => fn(),
    addMidiTrack() {
      const channel = tracks.midi.length + 1
      tracks.midi.push(channel)
      tracks.audio.push('bus' + channel)
      rows.set(channel, [{ key: 'px' }])
      return channel
    },
    destination: channel => tracks.audio[channel - 1],
    setSend(bus, id, db) { sends.set(bus + id, db); trace.push(['send', bus, id, db]) },
    sendLevel: (bus, id) => sends.get(bus + id),
  }
  const cells = new Map()
  const sequence = {
    clock(tempo, length) { Object.assign(this, { tempo, length }) },
    steps: n => cells.get(n) ?? [], playingSlot: () => 1,
    setNotePattern(n, slot, pattern) { cells.set(n, pattern.steps); trace.push(['notes', n, slot, pattern]) },
    score: n => ({ notes: cells.get(n) }),
    setChannel: (n, values) => trace.push(['mix', n, values]),
    editChain: (n, values) => trace.push(['chain', n, values]),
    setLayers: (n, layers) => trace.push(['layers', n, layers]),
  }
  const automation = {
    call(name, { channel, key }) {
      const list = rows.get(channel)
      if (name === 'music_devices') return extra ? [...list, extra] : list
      assert.equal(name, 'music_add_device')
      trace.push(['device', channel, key])
      const uid = channel + '/' + list.length
      list.push({ key, uid })
      return { uid }
    },
  }
  const waterfallMusic = { transport: { playing: false }, project, sequence, automation }
  const install = runInNewContext('(' + loadRack + ')', { window: { waterfallMusic } })
  const rack = await install(config)
  return structuredClone({ rack, trace })
}

test('omitting inserts preserves every other stage, note, layer, send and random edit', async () => {
  for (const family of ['effects', 'mixed']) {
    const args = ['--family', family, '--seed', '314186', '--mode', 'score', '--depth', '8', '--live-rack']
    const [full] = plan(args).cases
    const { rack, trace } = await setupRack(full.config)
    assert.equal(rack.devices, 144)
    assert.ok(!('omitted' in rack))
    const strips = Object.keys(rack.inventory).filter(key => key.startsWith('strip:'))
    if (family === 'effects') assert.equal(strips.length, 7)
    const ids = new Set([full.id])
    for (const name of ['all', ...strips.map(key => key.slice(6))]) {
      const [item] = plan([...args, '--omit-insert', name]).cases
      assert.deepEqual(plan(item.replay.split(' ').slice(2)).cases, [item])
      assert.equal(item.config.omitInsert, name)
      assert.ok(!ids.has(item.id))
      ids.add(item.id)
      const omit = name === 'all' ? strips : ['strip:' + name]
      const expected = structuredClone(rack)
      expected.omitted = {}
      for (const key of omit) {
        expected.devices -= expected.inventory[key]
        expected.omitted[key] = expected.inventory[key]
        delete expected.inventory[key]
      }
      const actual = await setupRack(item.config)
      assert.deepEqual(actual.rack, expected)
      assert.deepEqual(actual.trace, trace.filter(([kind, , key]) => kind !== 'device' || !omit.includes(key)))
    }
  }
})

test('a missing target or a remaining bypassed insert invalidates the comparison', async () => {
  const base = { family: 'effects', seed: 314186, instruments: 1, omitInsert: 'all' }
  await assert.rejects(setupRack({ ...base, depth: 2 }), /No matching strip insert/)
  await assert.rejects(setupRack({ ...base, depth: 8 }, { key: 'strip:Tape', bypassed: true }), /still present/)
})

test('mixer probes require valid channels, waits and modes', () => {
  for (const args of [
    '--mode midi --channel 3', '--mode midi --midi-step unknown', '--mode audio --channel 1',
    '--midi-step pan', '--mode route --instruments 1', '--settle-ms 1.2', '--gap-ms 60001',
    '--cadence-ms 0', '--cadence-ms 60001', '--cadence-ms 1 --gap-ms 3',
    '--timeout 1 --cadence-ms 500 --rounds 3',
    '--timeout 1 --rounds 2 --gap-ms 450 --drain-ms 100', '--max-gap-ms 0',
  ]) assert.throws(() => plan(args.split(' ')))
})

async function probe(mode, step) {
  const args = step ? ['--channel', '2', '--midi-step', step, '--rounds', '1', '--burst', '1']
    : ['--rounds', '2', '--burst', '3']
  const [item] = plan(['--mode', mode, '--seed', '0',
    '--settle-ms', '340', '--gap-ms', '100', '--drain-ms', '1500', '--max-gap-ms', '200', ...args]).cases
  assert.deepEqual(plan(item.replay.split(' ').slice(2)).cases, [item])
  const channels = [1, 2]
  const rows = channels.map(() => ({ pan: 127, volume: 82 }))
  const outputs = ['Falls', 'Field']
  const calls = { midi: [], audio: [], route: [], waits: [] }
  const sequence = {
    hasTrack: n => channels.includes(n),
    channel: n => rows[n - 1],
    setChannel(n, patch) {
      calls.midi.push(outputs[n - 1])
      Object.assign(rows[n - 1], patch)
    },
  }
  const project = {
    settings: {}, audioTo: n => outputs[n - 1],
    routeAudio(n, to) { calls.route.push(to); outputs[n - 1] = to },
    tune(patch) {
      const [key] = Object.keys(patch)
      assert.match(key, /^audioMix(Falls|Field)Dry$/)
      calls.audio.push(key.slice(8, -3))
      Object.assign(this.settings, patch)
    },
  }
  const waterfallMusic = { shell: { isConnected: true }, transport: { playing: true }, project, sequence }
  const run = runInNewContext('(' + churn + ')', {
    window: { waterfallMusic, __stressMeasure() {} },
    performance: { now: () => 0 }, requestAnimationFrame: fn => fn(),
    setTimeout(fn, ms) { calls.waits.push(ms); fn() },
  })
  const gestures = await run(item.config, { channels })
  return { calls, gestures }
}

test('focused mixer runs isolate writes while matching MIDI and strip picks and baseline timing', async () => {
  const picks = []
  for (const mode of ['midi', 'audio', 'route', 'baseline']) {
    const { calls, gestures } = await probe(mode)
    assert.equal(gestures.actions, mode === 'baseline' ? 0 : 6)
    assert.deepEqual(calls.waits, [340, 100, 100, 1500])
    assert.equal(calls.midi.length, mode === 'midi' ? 6 : 0)
    assert.equal(calls.audio.length, mode === 'audio' ? 6 : 0)
    assert.equal(calls.route.length, mode === 'route' ? 12 : 0)
    if (mode === 'midi') picks.push(...calls.midi)
    if (mode === 'audio') assert.deepEqual(calls.audio, picks)
  }
})

test('fixed cadence arms every burst up front and measures delivery stalls without waiting for frames', async () => {
  const [item] = plan(['--mode', 'midi', '--cadence-ms', '100', '--rounds', '3', '--burst', '1']).cases
  assert.deepEqual(plan(item.replay.split(' ').slice(2)).cases, [item])
  const timers = []
  const row = {}
  let now = 10, calls = 0
  const sequence = {
    hasTrack: () => true, channel: () => row,
    setChannel(_n, patch) {
      assert.deepEqual(timers, [0, 100, 200])
      Object.assign(row, patch)
      if (!calls++) now += 270
    },
  }
  const waterfallMusic = { shell: { isConnected: true }, transport: { playing: true }, sequence }
  const lateness = []
  const run = runInNewContext('(' + churn + ')', {
    window: { waterfallMusic, __stressMeasure(name, ms) { if (name === 'burst lateness') lateness.push(ms) } },
    performance: { now: () => now },
    setTimeout(resolve, ms) { timers.push(ms); resolve() },
  })
  const { actions, timing } = await run(item.config, { channels: [1] })
  assert.equal(actions, 3)
  assert.deepEqual({ ...timing }, { due: 210, last: 280, maxLateMs: 170 })
  assert.deepEqual(lateness, [0, 170, 70])
})

test('the selected channel advances one MIDI unit or repeats its volume', async () => {
  for (const [step, old, next] of [['pan', 127, 126], ['volume', 82, 83], ['repeat', 82, 82]]) {
    const { calls, gestures } = await probe('midi', step)
    assert.deepEqual(calls.midi, ['Field'])
    assert.equal(gestures.lastMidi.old, old)
    assert.equal(gestures.lastMidi.next, next)
  }
})

function measured() {
  return {
    editAtEnd: { target: 17, playing: 16, pending: true, rendering: false },
    commit: { target: 17, playing: 17, change: .5, now: .51, scheduledUntil: .58 },
    gestures: { actions: 16 }, position: 0.5, pageErrors: [],
    metrics: { frames: { count: 5, p95: 20 }, audio: { playing: true, state: 'running', clockMs: 90 } },
  }
}

test('missing measurements, JS errors, interrupted playback, lost edits and exceeded budgets fail the case', () => {
  const config = plan(['--max-p95', '20']).cases[0].config
  validate({ config, ...measured() })
  for (const change of [
    { error: 'edit failed' }, { pageErrors: ['uncaught'] }, { gestures: { actions: 0 } },
    { position: null }, { config: { ...config, maxP95: 19 } },
  ]) assert.throws(() => validate({ config, ...measured(), ...change }))
  for (const change of [{ clockMs: null }, { clockMs: 0 }, { playing: false }, { error: 'stalled' }]) {
    const result = measured()
    Object.assign(result.metrics.audio, change)
    assert.throws(() => validate({ config, ...result }), /Playback/)
  }
  const result = measured()
  result.metrics.frames.count = 0
  assert.throws(() => validate({ config, ...result }), /frame/)
})

test('one deferred stall can fail the maximum frame budget even when p95 passes', () => {
  const config = plan(['--max-p95', '20', '--max-gap-ms', '150']).cases[0].config
  const sample = measured()
  assert.throws(() => validate({ config, ...sample }), /Maximum frame gap/)
  sample.metrics.frames.max = 150
  validate({ config, ...sample })
  sample.metrics.frames.max = 151
  assert.throws(() => validate({ config, ...sample }), /Maximum frame gap/)
})

test('live rack cases replay with both MIDI windows and require an active Wasm schedule', () => {
  const [item] = plan(['--live-rack']).cases
  assert.equal(item.config.instruments, 32)
  assert.notEqual(item.id, plan(['--instruments', '32']).cases[0].id)
  assert.deepEqual(plan(item.replay.split(' ').slice(2)).cases, [item])
  assert.throws(() => plan(['--live-rack', '--instruments', '17']), /18\.\.32/)
  assert.equal(plan(['--live-rack', '--instruments', '18']).cases[0].config.instruments, 18)
  const result = { ...item, ...measured() }
  assert.throws(() => validate(result), /voices/)
  result.rack = { inventory: { 'constellation:trailglass': 1, 'constellation:facets': 1 } }
  assert.throws(() => validate(result), /Wasm/)
  const planData = { backend: 'wasm', workspaceBytes: 65536, rackSeconds: 0.08, reversibleSeconds: 0.08, scheduledUntil: 1 }
  result.metrics.buffering = planData
  validate(result)
  for (const field of Object.keys(planData)) {
    result.metrics.buffering = { ...planData, [field]: 0 }
    assert.throws(() => validate(result), /Wasm/)
  }
})

test('a pending edit, active render and booked fade each defer Stop beyond the timed window', async () => {
  const context = { currentTime: 1 }
  const audio = { context, state: 'running' }
  const sequence = { performanceVersion: 17 }
  const stopped = []
  const transport = {
    playing: true, pending: 0, renderingEdit: false, playingVersion: 16, stopVoice: { change: .8 },
    buffering: { run: 4, lateRefills: 9, uncoveredSeconds: .75, unreservedSeconds: .25, scheduledUntil: 1.01 },
    stop() { stopped.push(context.currentTime) },
  }
  const window = { waterfallMusic: { sequence, project: { audio }, transport }, __stressErrors: [] }
  const events = [
    () => Object.assign(transport, { pending: undefined, renderingEdit: true }),
    () => Object.assign(transport, { renderingEdit: false, playingVersion: 17, stopVoice: { change: 1.02 } }),
    () => { context.currentTime = 1.024 },
    () => { context.currentTime = 1.03 },
    // Both of these cover the fade, but neither covers the current sample.
    () => { context.currentTime = 1.05; transport.buffering.scheduledUntil = 1.04 },
    () => { transport.buffering.scheduledUntil = 1.05 },
    () => Object.assign(transport.buffering, {
      scheduledUntil: 1.11, lateRefills: 10, uncoveredSeconds: 1, unreservedSeconds: .375,
    }),
  ]
  let now = 100
  const finish = runInNewContext('(' + finishEdit + ')', {
    window, performance: { now: () => now },
    setTimeout(resolve, ms) {
      now += ms
      if (ms) events.shift()()
      resolve()
    },
  })
  const initial = { run: 4, lateRefills: 8, uncoveredSeconds: .5, unreservedSeconds: .25 }
  const { commit } = await finish(true, { target: 17 }, { due: 60, last: 90 }, initial)
  assert.deepEqual({ ...commit.refills }, { late: 2, uncoveredMs: 500, unreservedMs: 125 })
  assert.equal(commit.fromDeadlineMs, 152)
  assert.equal(commit.fromLastWriteMs, 122)
  assert.equal(commit.error, undefined)
  assert.equal(commit.waitMs, 112)
  assert.equal(commit.playing, 17)
  assert.equal(commit.firstCoverage.now, 1.03)
  assert.equal(commit.firstCoverage.scheduledUntil, 1.01)
  assert.equal(commit.firstCoverage.waitMs, 64)
  assert.deepEqual(stopped, [1.05])
  transport.buffering.run++
  const reset = await finish(true, { target: 17 }, undefined, initial)
  assert.equal(reset.commit.refills, null)
  transport.error = 'late worker failure'
  assert.match((await finish(true, { target: 17 })).commit.error, /late worker failure/)
})

test('a missing, older, still fading or uncovered final revision fails an edit run', () => {
  const { config } = plan(['--live-rack']).cases[0]
  const result = { ...measured(), config, rack: { inventory: {
    'constellation:trailglass': 1, 'constellation:facets': 1,
  } } }
  result.metrics.buffering = { backend: 'wasm', workspaceBytes: 65536, rackSeconds: .08,
    reversibleSeconds: .08, scheduledUntil: 1 }
  for (const change of [{ playing: 16 }, { target: 16, playing: 16 }, { now: .504 },
    { scheduledUntil: .5 }, { scheduledUntil: .508 }, { scheduledUntil: .51 }])
    assert.throws(() => validate({ ...result, commit: { ...result.commit, ...change } }), /Final edit/)
  assert.throws(() => validate({ ...result, commit: undefined }), /Final edit/)
  validate({ ...result, commit: undefined, config: { ...config, mode: 'windows' } })
})

test('a failed commit retains the original measurements and Chromium profile', async () => {
  const [item] = plan(['--profile']).cases
  const timed = measured()
  delete timed.commit
  const answers = [{ channels: [1] }, { peak: 1 }, timed]
  const launch = async () => ({
    version: 'test', goto() {}, startProfile() {}, stopProfile() { return { file: 'test' } },
    evaluate() {
      if (answers.length) return answers.shift()
      throw Error('lost page')
    },
    async close() {},
  })
  const result = await runCase(item, '', '', launch, new AbortController().signal)
  assert.equal(result.ok, false)
  assert.match(result.error, /commit.*lost page/)
  assert.equal(result.metrics.frames.count, 5)
  assert.equal(result.editAtEnd.pending, true)
  assert.equal(result.profile.file, 'test')
})

test('a failed edit still saves the profile and cleans up the browser', async () => {
  const [item] = plan(['--profile']).cases
  const calls = []
  const answers = [{ channels: [1, 2] }, { peak: 1 }, { ...measured(), error: 'bad edit' }]
  const launch = async () => ({
    version: 'test', goto() {}, evaluate() { return answers.shift() },
    startProfile() { calls.push('start') },
    stopProfile() { calls.push('stop'); return { file: 'test' } },
    async close() { calls.push('close') },
  })
  const result = await runCase(item, '', '', launch, new AbortController().signal)
  assert.equal(result.ok, false)
  assert.match(result.error, /bad edit/)
  assert.equal(result.profile.file, 'test')
  assert.deepEqual(calls, ['start', 'stop', 'close'])
})

test('audio budgets require measured support, including for a zero-loss limit', () => {
  const config = plan(['--max-underruns', '0']).cases[0].config
  const sample = measured()
  assert.throws(() => validate({ config, ...sample }), /unavailable/)
  sample.metrics.audio.underruns = 1
  assert.throws(() => validate({ config, ...sample }), /exceed/)
  sample.metrics.audio.underruns = 0
  for (const lossMs of [undefined, null, NaN, -1]) {
    sample.metrics.audio.lossMs = lossMs
    assert.throws(() => validate({ config, ...sample }), /loss duration unavailable/)
  }
  sample.metrics.audio.lossMs = 0
  validate({ config, ...sample })
})

test('an abort closes an in-flight page and marks the interrupted phase', async () => {
  const [item] = plan([]).cases
  const control = new AbortController()
  let closed = 0
  const launch = async () => ({
    version: 'test',
    goto() { control.abort(Error('interrupted')) },
    async close() { closed++ },
  })
  const result = await runCase(item, '', '', launch, control.signal)
  assert.equal(result.ok, false)
  assert.match(result.error, /interrupted/)
  assert.equal(closed, 1)
})

test('native ResizeObserver deferrals are counted without hiding thrown errors or rejections', () => {
  const window = {}
  const listeners = {}
  runInNewContext('(' + watchErrors + ')()', {
    window, addEventListener: (name, fn) => { listeners[name] = fn },
  })
  const message = 'ResizeObserver loop completed with undelivered notifications.'
  listeners.error({ message })
  listeners.error({ message, error: Error(message) })
  listeners.error({ message: 'Script error' })
  listeners.unhandledrejection({ reason: Error('Unexpected rejection') })
  assert.equal(window.__stressDeferred, 1)
  assert.equal(window.__stressErrors.length, 3)
  assert.match(window.__stressErrors[2], /Unexpected rejection/)
})

test('late refill counts belong to one continuous playback run', () => {
  const measure = (run, lateRefills) => {
    const transport = { playing: true, buffering: { run: 4, lateRefills: 8 } }
    const window = { waterfallMusic: { project: { audio: {} }, transport } }
    runInNewContext('(' + startTelemetry + ')({ liveRack: true })', {
      window, performance: { now: () => 1000 },
      requestAnimationFrame() {}, cancelAnimationFrame() {}, setInterval() {}, clearInterval() {},
    })
    transport.buffering = { run, lateRefills }
    return window.__stressFinish().lateRefills
  }
  assert.equal(measure(4, 10), 2)
  assert.equal(measure(4, 8), 0)
  assert.equal(measure(5, 10), null)
  assert.equal(measure(undefined, 10), null)
  assert.equal(measure(4, 7), null)
})

test('measure the running mixer without asking the audio device for output latency', () => {
  function measure(update, final = {}) {
    const context = { currentTime: 2, audioWorklet: {} }
    const audio = { context, state: 'running', get timing() { return assert.fail('unneeded latency query') } }
    const window = { waterfallMusic: { project: { audio }, transport: { playing: true } } }
    const stats = { totalDuration: 2, underrunEvents: 8, underrunDuration: .125 }
    update(context, stats)
    runInNewContext('(' + startTelemetry + ')()', {
      window, performance: { now: () => context.currentTime * 1000 },
      requestAnimationFrame() {}, cancelAnimationFrame() {}, setInterval() {}, clearInterval() {},
    })
    context.currentTime++
    Object.assign(stats, { totalDuration: 3, underrunEvents: 10, underrunDuration: .25 }, final)
    return window.__stressFinish().audio
  }
  const sample = measure((ctx, stats) => { ctx.playbackStats = stats })
  assert.equal(sample.underruns, 2)
  assert.equal(sample.lossMs, 125)
  assert.equal(sample.clockMs, 1000)
  assert.equal(sample.clockPercent, 100)
  const ongoing = measure((ctx, stats) => { ctx.playbackStats = stats }, { underrunEvents: 8 })
  assert.deepEqual([ongoing.underruns, ongoing.lossMs], [0, 125])
  const report = measured()
  Object.assign(report.metrics.audio, ongoing)
  const config = plan(['--max-underruns', '0']).cases[0].config
  assert.throws(() => validate({ config, ...report }), /125 ms of lost audio/)
  validate({ config: { ...config, maxUnderruns: 1 }, ...report })
  for (const final of [{ totalDuration: 4 }, { totalDuration: 2.4 }, { underrunDuration: 1.5 }]) {
    const mismatch = measure((ctx, stats) => { ctx.playbackStats = stats }, final)
    assert.equal(mismatch.rawCounters.underruns, 2)
    assert.equal(mismatch.counterMismatch, true)
    assert.equal(mismatch.underruns, null)
    assert.equal(mismatch.lossMs, null)
  }
  assert.equal(sample.worklets, true)
  assert.equal(measure(() => {}).underruns, null)
  assert.equal(measure(ctx => Object.defineProperty(ctx, 'playbackStats', {
    get() { throw Error('Not available') },
  })).lossMs, null)
  for (const underrunEvents of [NaN, -1, 8.5, 12])
    assert.equal(measure((ctx, stats) => {
      ctx.playbackStats = Object.assign(stats, { underrunEvents })
    }).underruns, null)
})

test('a moving but slow audio clock can fail the replay budget', () => {
  const [item] = plan(['--min-clock-percent', '80']).cases
  assert.deepEqual(plan(item.replay.split(' ').slice(2)).cases, [item])
  for (const value of ['0', '101', '1.2']) assert.throws(() => plan(['--min-clock-percent', value]))
  const sample = measured()
  const check = () => validate({ ...item, ...sample })
  assert.throws(check, /percentage unavailable/)
  sample.metrics.audio.clockPercent = 25
  assert.throws(check, /below 80%/)
  sample.metrics.audio.clockPercent = 80
  check()
})
