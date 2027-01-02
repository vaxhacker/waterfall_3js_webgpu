// Exercise both sides of the shipped bridge. No speakers, timers or wall
// clock drive these cases. Deliberately reuse the same page across edits.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const studio = createRequire(resolve('src/package.json'))
const { outputFiles } = await build({
  stdin: { contents: `
    export { MusicBuffering, prepareBuffering } from '@waterfallmusic/sdk/buffering'
    export { gateEnvelope } from '@waterfallmusic/sdk/gates'
    export { decodePart } from '@waterfallmusic/sdk/receiver'
  `, resolveDir: resolve('examples/mixer') },
  plugins: [{ name: 'studio', setup(b) {
    b.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studio.resolve(path) }))
  } }],
  loader: { '.css': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text', '.svg': 'text' },
  bundle: true, write: false, format: 'iife', platform: 'node', globalName: 'music',
})
const load = WebAssembly => runInNewContext(outputFiles[0].text + '\nmusic', {
  WebAssembly, atob, console, EventTarget, Event, TextEncoder, TextDecoder, setTimeout, clearTimeout,
})
const fast = load(WebAssembly)

const plain = value => structuredClone(value)

test('the deployed kernel remains isolated and responsive through stalls and a device swap', async () => {
  await fast.prepareBuffering()
  const a = new fast.MusicBuffering()
  const other = new fast.MusicBuffering()
  for (const rate of [32000, 44100, 48000, 88200, 96000]) {
    for (const frames of [128, 256, 512, 1024, 2048, 4096]) {
      const batch = frames / rate, block = Math.round(rate * .008) / rate
      a.reset()
      assert.equal(a.editDelay(batch), batch <= .032 ? Math.max(.004, batch * .25) : .016)
      for (const now of [0, .016, .144, .4, .416, .432, .7, 1.4, 1.416]) {
        const lead = a.plan(now, batch)
        assert.equal(lead, Math.max(.08, batch + .032))
        assert.ok(a.reversible >= lead && lead >= batch + .032 && a.reversible <= .3)
        for (const queued of [0, 2, 4, 8, 16])
          assert.equal(a.preview(batch, block, 3 * block, queued), 1 + Math.ceil(Math.max(batch, Math.min(6 * block, 3 * block + batch)) / block) - queued)
        for (const end of [now + .05, now + .8, Infinity]) {
          for (const editing of [false, true]) {
            for (const until of [.1, .4, .401, .8, 2])
              assert.equal(a.gate(now, until, end, editing), !editing && until > now + .4 ? now : Math.min(end, now + (editing ? 2 : .8)))
          }
          assert.equal(a.reserve(now, .33, end), Math.min(end, now + 2))
        }
        a.coverage(now + lead, now + a.reversible)
      }
      assert.ok(a.status.lateRefills > 0)
      assert.equal(a.status.backend, 'wasm')
      assert.equal(other.status.longestRefillSeconds, 0)
      assert.equal(a.plan(3, batch, .0125), .0125)
      assert.equal(a.reversible, .0125)
      a.reset()
      assert.equal(a.status.lateRefills, 0)
      assert.equal(a.status.scheduledUntil, 0)
    }
  }
})

function notes(count) {
  const events = []
  for (let i = 0; i < count; i++) {
    const start = Math.floor(i / 5) / 24, key = 60 + i % 3
    const velocity = 1 + (i * 43) % 127
    events.push({ seconds: start, bytes: [144, key, velocity], voice: i })
    events.push({ seconds: start + ((i * 7) % 12) / 24, bytes: [128, key, 0], voice: i })
  }
  return events
}

test('stable velocity stack, ties, CC11, reverse turns and a full and overflowing page', async () => {
  await fast.prepareBuffering()
  const planner = new fast.MusicBuffering()
  for (const n of [0, 1, 2, 3, 7, 17, 31, 85, 257, 511, 998, 1000, 1001]) {
    const events = notes(n)
    if (n < 1000) for (const expression of [0, 60, 93, 127])
      events.push({ seconds: .25, bytes: [176, 11, expression] })
    for (const reverse of [undefined, { tick: .125, turn: 5 }]) {
      const expected = expectedEdges(fast.decodePart(1, events), reverse)
      assert.deepEqual(plain(fast.gateEnvelope(1, events, reverse)), expected)
      const edges = planner.envelope(fast.decodePart(1, events), reverse)
      assert.deepEqual(plain(edges), expected)
    }
  }
  assert.equal(planner.status.wasmEnvelopes, 26)
  assert.equal(planner.status.workspaceBytes, 65536)
  for (const count of [1007, 1008, 8193]) {
    const notes = Array.from({ length: count }, (_, i) => ({ start: i + 1, duration: .5, velocity: 90 }))
    const edges = planner.envelope({ notes, volume: 127, expression: 127 })
    assert.equal(edges.length, 1 + count * 2)
    assert.equal(edges.at(-1).level, 0)
    assert.equal(edges.at(-1).seconds, count + .5)
    assert.equal(planner.status.workspaceBytes, Math.ceil((1024 + 32 * (count * 2 + 1)) / 65536) * 65536)
  }
  assert.throws(() => planner.envelope(fast.decodePart(1, [{ seconds: 0, bytes: [144, 60, 255] }])), /MIDI/)
  assert.equal(planner.status.backend, 'wasm')
})

function reference(attacks, first, stride, fade, sample) {
  const tries = Array.from({ length: 5 }, (_, i) => first + i * stride)
  const free = tries.find(at => !attacks.some(hit => hit >= at - sample && hit <= at + fade))
  if (free !== undefined) return { at: free, cross: fade }
  const last = tries.at(-1)
  const edges = [first - 2 * sample, ...attacks.slice().sort((a, b) => a - b), last + fade + sample]
  let best = { at: last, cross: sample }
  for (const [i, hit] of edges.entries()) {
    const opens = Math.max(first, hit + 2 * sample)
    if (opens > last) break
    const end = (edges[i + 1] ?? hit) - sample
    const cross = Math.min(fade, end - opens)
    if (cross > best.cross) best = { at: Math.min(last, end - cross), cross }
  }
  return best
}

test('the outgoing and incoming attacks agree on one exact fade, including fully blocked gaps', async () => {
  await fast.prepareBuffering()
  const planner = new fast.MusicBuffering()
  for (const first of [.016, 3.5, 3599.999]) {
    const args = [first, .008, .006, 1 / 48000]
    for (const count of [0, 1, 5, 11, 29, 111, 512, 1999, 2000]) {
      const attacks = Array.from({ length: count }, (_, i) => first + ((i * 311) % count) / count * .038)
      assert.deepEqual(plain(planner.handover(attacks, ...args)), reference(attacks, ...args))
    }
    const dense = Array(2033).fill(first)
    assert.deepEqual(plain(planner.handover(dense, ...args)), reference(dense, ...args))
  }
})

test('missing or refused Wasm prevents playback instead of selecting a second implementation', async () => {
  const refused = Object.create(WebAssembly)
  refused.compile = async () => { throw Error('policy') }
  refused.Module = class { constructor() { throw Error('policy') } }
  for (const backend of [undefined, refused]) {
    const app = load(backend)
    await assert.rejects(app.prepareBuffering(), /needs WebAssembly/)
    const plan = new app.MusicBuffering()
    assert.throws(() => plan.plan(0, 0), /needs WebAssembly/)
    assert.equal(plan.status.scheduledUntil, 0)
  }
})

// The old wire protocol is a test oracle only. Keep its comparison
// independent of the planner's packing, merge sort and velocity histogram.
function expectedEdges(part, returning) {
  const events = []
  for (const { start, duration, velocity } of part.notes) {
    let end = start + duration
    if (returning && end < returning.turn - 1e-9)
      end = Math.min(end, (Math.floor((start + 1e-9) / returning.tick) + 1) * returning.tick)
    events.push({ seconds: start, velocity }, { seconds: end, velocity: -velocity })
  }
  events.push(...part.expressionChanges ?? [])
  const edges = [{ seconds: 0, level: 0 }]
  const held = new Map()
  let expression = part.expression
  for (const event of events.sort((a,b) => a.seconds - b.seconds)) {
    if ('expression' in event) expression = event.expression
    else {
      const v = Math.abs(event.velocity)
      const amount = (held.get(v) ?? 0) + Math.sign(event.velocity)
      if (amount) held.set(v, amount)
      else held.delete(v)
    }
    const level = Math.max(0, ...held.keys()) * part.volume * expression / 127 ** 3
    if (edges.at(-1).seconds === event.seconds) edges.at(-1).level = level
    else if (edges.at(-1).level !== level) edges.push({ seconds: event.seconds, level })
  }
  return edges
}

test('one pending compile, no implicit second attempt after an instance refusal', async () => {
  let release
  const gate = new Promise(resolve => { release = resolve })
  const api = Object.create(WebAssembly)
  let compiles = 0, instances = 0
  api.compile = async bytes => {
    compiles++
    await gate
    return WebAssembly.compile(bytes)
  }
  api.Instance = class { constructor() { instances++; throw Error('instance refused') } }
  const app = load(api)
  const ready = app.prepareBuffering()
  assert.equal(app.prepareBuffering(), ready)
  const plan = new app.MusicBuffering()
  assert.throws(() => plan.ready(), /Await prepareBuffering/)
  assert.equal(instances, 0)
  release()
  await assert.rejects(ready, /instantiation failed.*instance refused/)
  assert.throws(() => plan.ready(), /instance refused/)
  await assert.rejects(app.prepareBuffering(), /instance refused/)
  assert.equal(compiles, 1)
  assert.equal(instances, 1)
  assert.equal(plan.status.wasmEnvelopes, 0)
})

test('refill gaps count elapsed audio time once, including partial reserves', () => {
  const plan = new fast.MusicBuffering()
  const run = plan.status.run
  plan.plan(1, .016)
  plan.coverage(1.125, 1.375)
  plan.plan(1.25, .016)
  assert.equal(plan.status.uncoveredSeconds, .125)
  assert.equal(plan.status.unreservedSeconds, 0)
  // The same published window is still in effect. Do not count its first miss twice.
  plan.plan(1.5, .016)
  plan.plan(1.5, .016)
  assert.equal(plan.status.uncoveredSeconds, .375)
  assert.equal(plan.status.unreservedSeconds, .125)
  plan.coverage(1.625)
  plan.plan(1.75, .016)
  assert.equal(plan.status.uncoveredSeconds, .5)
  assert.equal(plan.status.unreservedSeconds, .25)
  plan.reset()
  assert.notEqual(plan.status.run, run)
  assert.equal(plan.status.uncoveredSeconds, 0)
  assert.equal(plan.status.unreservedSeconds, 0)
})

test('publishing a reservation between refills cannot hide earlier gaps', () => {
  for (const regular of [false, true]) {
    const plan = new fast.MusicBuffering()
    plan.plan(1, .016)
    plan.coverage(1.125)
    plan.coverage(regular ? 1.5 : 1.125, 1.5, 1.25)
    plan.plan(1.375, .016)
    assert.equal(plan.status.lateRefills, regular ? 0 : 1)
    assert.equal(plan.status.uncoveredSeconds, regular ? .125 : .25)
    assert.equal(plan.status.unreservedSeconds, .125)
    plan.coverage(2, 2, 1.625, 1.5625)
    assert.equal(plan.status.unreservedSeconds, .1875)
  }
})

test('an intentional stop cannot inflate late refill counts', () => {
  const plan = new fast.MusicBuffering()
  plan.plan(0, .016)
  plan.coverage(.08, .25)
  for (const now of [.10, .12, .14]) plan.plan(now, .016, undefined, .08)
  assert.equal(plan.status.lateRefills, 0)
  assert.equal(plan.status.uncoveredSeconds, 0)
  assert.equal(plan.status.unreservedSeconds, 0)
})

test('a trap after writing scratch never publishes a partial gate plan', async () => {
  const api = Object.create(WebAssembly)
  let attempts = 0
  api.Instance = class {
    constructor(module, imports) {
      const instance = new WebAssembly.Instance(module, imports)
      this.exports = { ...instance.exports, pack() {
        attempts++
        const header = new Int32Array(imports.env.memory.buffer)
        header[4] = 1
        new Float64Array(imports.env.memory.buffer)[129] = 1
        throw new WebAssembly.RuntimeError('partial gate write')
      } }
    }
  }
  const app = load(api)
  await app.prepareBuffering()
  const plan = new app.MusicBuffering()
  assert.throws(() => plan.envelope({ volume: 127, expression: 127, notes: [] }), /partial gate write/)
  assert.equal(attempts, 1)
  assert.equal(plan.status.wasmEnvelopes, 0)
  assert.equal(plan.status.scheduledUntil, 0)
})

test('a rejected or trapped refill cannot consume the gap since the last success', async () => {
  const api = Object.create(WebAssembly)
  let trap = false
  api.Instance = class {
    constructor(module, imports) {
      const { exports } = new WebAssembly.Instance(module, imports)
      this.exports = { ...exports, plan(...args) {
        const base = exports.plan(...args)
        if (trap) throw new WebAssembly.RuntimeError('refill trap')
        return base
      } }
    }
  }
  const app = load(api)
  await app.prepareBuffering()
  const plan = new app.MusicBuffering(), control = new fast.MusicBuffering()
  for (const p of [control, plan]) {
    p.plan(0, .016)
    p.coverage(.08)
  }
  for (const bad of [-1, NaN, Infinity]) {
    assert.throws(() => plan.plan(.128, .016, bad), /lookahead/)
    assert.deepEqual(plain(plan.status), plain(control.status))
  }
  trap = true
  assert.throws(() => plan.plan(.128, .016), /refill trap/)
  assert.deepEqual(plain(plan.status), plain(control.status))
  trap = false
  for (const p of [control, plan]) p.plan(.144, .016)
  assert.equal(plan.status.lateRefills, 1)
  assert.deepEqual(plain(plan.status), plain(control.status))
})
