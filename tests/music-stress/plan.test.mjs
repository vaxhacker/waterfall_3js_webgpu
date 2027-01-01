import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { startTelemetry, watchErrors } from './telemetry.mjs'
import { plan } from './plan.mjs'
import { finishEdit, runCase, validate } from './case.mjs'

test('the stress matrix covers every family, gesture mode and viewport on all three engines', () => {
  const { cases } = plan(['--browsers', 'chrome,firefox,opera', '--preset', 'stress'])
  assert.equal(cases.length, 120)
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
    buffering: { scheduledUntil: 1.01 }, stop() { stopped.push(context.currentTime) },
  }
  const window = { waterfallMusic: { sequence, project: { audio }, transport }, __stressErrors: [] }
  const events = [
    () => Object.assign(transport, { pending: undefined, renderingEdit: true }),
    () => Object.assign(transport, { renderingEdit: false, playingVersion: 17, stopVoice: { change: 1.02 } }),
    () => { context.currentTime = 1.024 },
    () => { context.currentTime = 1.03 },
    () => { transport.buffering.scheduledUntil = 1.11 },
  ]
  let now = 0
  const finish = runInNewContext('(' + finishEdit + ')', {
    window, performance: { now: () => now },
    setTimeout(resolve, ms) {
      now += ms
      if (ms) events.shift()()
      resolve()
    },
  })
  const { commit } = await finish(true, { target: 17 })
  assert.equal(commit.error, undefined)
  assert.equal(commit.waitMs, 80)
  assert.equal(commit.playing, 17)
  assert.deepEqual(stopped, [1.03])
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
  for (const change of [{ playing: 16 }, { target: 16, playing: 16 }, { now: .504 }, { scheduledUntil: .5 }])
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

test('measure the running mixer without asking the audio device for output latency', () => {
  function measure(update) {
    const context = { currentTime: 2, audioWorklet: {} }
    const audio = { context, get timing() { return assert.fail('unneeded latency query') } }
    const window = { waterfallMusic: { project: { audio }, transport: { playing: true } } }
    const stats = { totalDuration: 2, underrunEvents: 8, underrunDuration: .125 }
    update(context, stats)
    runInNewContext('(' + startTelemetry + ')()', {
      window, performance: { now: () => context.currentTime * 1000 },
      requestAnimationFrame() {}, cancelAnimationFrame() {}, setInterval() {}, clearInterval() {},
    })
    context.currentTime++
    Object.assign(stats, { totalDuration: 3, underrunEvents: 10, underrunDuration: .25 })
    return window.__stressFinish().audio
  }
  const sample = measure((ctx, stats) => { ctx.playbackStats = stats })
  assert.equal(sample.underruns, 2)
  assert.equal(sample.lossMs, 125)
  assert.equal(sample.clockMs, 1000)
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
