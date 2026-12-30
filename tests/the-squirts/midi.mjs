// Exercise the SDK at three boundaries: generator, Standard MIDI File and
// timestamped output. All stimuli come from device controls. No MIDI hardware.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { parseArgs } from 'node:util'
import { build } from 'esbuild'
import { deviceCards } from '../../build/device-cards.mjs'
import { inputBench } from './midi-input.mjs'
import { devicePlan, inputSteps } from './device-plan.mjs'

const {
  values: { out, only, seed = '1983', audio },
} = parseArgs({
  options: {
    out: { type: 'string' },
    only: { type: 'string' },
    seed: { type: 'string' },
    audio: { type: 'string' },
  },
})
if (!out || !Number.isSafeInteger(Number(seed)))
  throw Error('Set --out to a new directory and use an integer --seed')
const read = file => JSON.parse(readFileSync(file, 'utf8'))
const paths = read('tsconfig.json').compilerOptions.paths
for (const dir of ['src', 'examples/mixer']) {
  const { name, exports } = read(dir + '/package.json')
  for (const [key, p] of Object.entries(exports))
    if (typeof p === 'string') paths[name + key.slice(1)] = [resolve(dir, p)]
}
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: `
  export { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
  export { StepSequence } from '@waterfallmusic/sdk/sequence'
  export { generators, generatorDefaults, generate } from '@waterfallmusic/sdk/generators/bank'
  export { MidiQueue } from '@waterfallmusic/sdk/midi-output'
  export { clipBytes } from '@waterfallmusic/sdk/generators/clip'
 `,
  },
  tsconfigRaw: {
    compilerOptions: { paths, baseUrl: process.cwd(), target: 'es2022' },
  },
  plugins: [deviceCards],
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
  loader: {
    '.css': 'text',
    '.wgsl': 'text',
    '.webp': 'dataurl',
    '.bin': 'binary',
  },
})
const { MidiInputs, StepSequence, generators, generatorDefaults, generate, MidiQueue, clipBytes } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const list = only?.split(',') ?? Object.keys(generators)
if (!list.length || list.some(id => !Object.hasOwn(generators, id))) throw Error('Unknown generator')
mkdirSync(out)
const write = (name, data) =>
  writeFileSync(join(out, name + '.json'), JSON.stringify(data) + '\n', {
    flag: 'wx',
  })
const us = t => Math.round(t * 1e6)
const range = a => (a.length ? [Math.min(...a), Math.max(...a)] : null)
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

// Independently read the serialized clip. Require the end marker after all
// releases, the expected tempo and timebase, and every quantized note edge.
function parseClip(bytes, length, tempo) {
  const buf = Buffer.from(bytes)
  assert.equal(buf.toString('ascii', 0, 4), 'MThd')
  assert.equal(buf.readUInt32BE(4), 6)
  assert.equal(buf.readUInt16BE(8), 0)
  assert.equal(buf.readUInt16BE(10), 1)
  assert.equal(buf.readUInt16BE(12), 480)
  assert.equal(buf.toString('ascii', 14, 18), 'MTrk')
  assert.equal(buf.readUInt32BE(18), buf.length - 22)
  let at = 22,
    tick = 0,
    bpm = false,
    eot = false
  const edges = []
  while (at < buf.length) {
    let t = 0,
      octet
    do {
      assert(at < buf.length)
      octet = buf[at++]
      t = t * 128 + (octet & 127)
    } while (octet & 128)
    tick += t
    const status = buf[at++]
    if (status === 255) {
      const type = buf[at++],
        size = buf[at++]
      if (type === 81) {
        assert.equal(size, 3)
        assert.equal(buf.readUIntBE(at, 3), Math.round(6e7 / tempo))
        bpm = true
      }
      if (type === 47) {
        assert.equal(size, 0)
        assert.equal(tick, length * 120)
        assert.equal(at, buf.length)
        eot = true
      }
      at += size
    } else {
      assert([8, 9].includes(status >> 4))
      edges.push([tick, status, buf[at++], buf[at++]])
    }
  }
  assert(bpm && eot)
  return edges
}

function summarize(score, channel, allowed = new Set([channel])) {
  const events = score.messages()
  assert.deepEqual(events, score.messages(), 'Nondeterministic sequence')
  const held = new Map(),
    keys = new Map(),
    notes = [],
    edges = [],
    cc = []
  let last = -1,
    overlap = 0,
    polyphony = 0
  for (const { bytes, seconds, voice } of events) {
    assert(Number.isFinite(seconds) && seconds >= last && seconds >= 0 && seconds <= score.seconds + 1e-8)
    last = seconds
    assert(bytes.every((b, i) => Number.isInteger(b) && b >= (i ? 0 : 128) && b <= (i ? 127 : 255)))
    const [status, key, v] = bytes
    if (voice === undefined) {
      if (allowed.has((status & 15) + 1)) cc.push(bytes)
      continue
    }
    assert(allowed.has((status & 15) + 1))
    const address = (status & 15) * 128 + key
    edges.push([us(seconds), ...bytes])
    if (status >> 4 === 9) {
      assert(v > 0 && !held.has(voice))
      if (keys.get(address)) overlap++
      keys.set(address, (keys.get(address) || 0) + 1)
      held.set(voice, [seconds, key, v, address])
      polyphony = Math.max(polyphony, held.size)
    } else {
      assert.equal(status >> 4, 8)
      assert.equal(v, 0)
      assert(held.has(voice), 'Orphan release')
      const [on, note, velocity, original] = held.get(voice)
      assert.equal(original, address)
      assert.equal(note, key)
      assert(seconds > on, 'Zero-length gate')
      notes.push([us(on), note, velocity, us(seconds - on)])
      keys.set(address, keys.get(address) - 1)
      held.delete(voice)
    }
  }
  assert.equal(held.size, 0, 'Unreleased notes')
  notes.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3])
  return {
    edges,
    cc,
    notes,
    count: notes.length,
    pitch: range(notes.map(n => n[1])),
    velocity: range(notes.map(n => n[2])),
    durationUs: range(notes.map(n => n[3])),
    overlap,
    polyphony,
  }
}

function queued(score, ch, armed = new Set([ch])) {
  const out = []
  const q = new MidiQueue(
    {
      clear() {},
      send(bytes, ms) {
        out.push([Math.round(ms * 1000), ...bytes])
      },
    },
    score,
    { start: 0, origin: 0, end: score.seconds },
    armed,
  )
  for (let i = 0; i * 0.04 < score.seconds; i++) q.schedule(i * 0.04, i * 40)
  return out
}
const equalEdges = (a, b) =>
  a.length === b.length && a.every((edge, i) => edge.every((v, k) => Math.abs(v - b[i][k]) <= (k ? 0 : 1)))
function probe(id, t, length, channel, setup) {
  const state =
    t.probe === 'silence' ? { active: null, patches: {} } : { active: id, patches: { [id]: t.patch } }
  const score = new StepSequence()
  score.clock(t.tempo, length)
  score.setTrack(1, { channel })
  inputSteps(score, t.patch, !state.active)
  score.setGenerator(1, state)
  setup?.(score, channel)
  const split = id === 'fourfalls' && state.active && t.patch.routing === 1
  const armed = split
    ? new Set(Array.from({ length: 4 }, (_, i) => t.patch['channel' + i]))
    : new Set([channel])
  const result = summarize(score, channel, armed)
  if (!setup) {
    // Compare ticks in score units. A conversion through seconds can
    // round exact half ticks the other way at a non-integer beat duration.
    const hits = generate(state, length, t.patch.stepSource ? score.inputHits(1) : undefined)
    const ticks = parseClip(clipBytes(hits, length, t.tempo), length, t.tempo)
    const expected = []
    const seconds = 15 / t.tempo
    // Voice identifiers survive edits and are opaque. Match the scheduler's
    // chronological attacks to the score, then use each actual voice for its
    // release. Equal-time hits retain the generator's insertion order.
    const messages = score.messages().filter(m => m.voice !== undefined)
    const starts = messages.filter(m => m.bytes[0] >> 4 === 9)
    const ends = new Map(messages.filter(m => m.bytes[0] >> 4 === 8).map(m => [m.voice, m]))
    assert.equal(starts.length, hits.length, 'Attack count')
    assert.equal(ends.size, hits.length, 'Release count')
    let roundingTies = 0
    for (const [i, h] of [...hits].sort((a, b) => a.at - b.at).entries()) {
      const start = starts[i],
        end = ends.get(start.voice)
      assert(end, 'Missing release for voice ' + start.voice)
      assert.deepEqual(start.bytes, [143 + (h.channelOverride ?? channel), h.note, h.velocity])
      assert.deepEqual(end.bytes, [127 + (h.channelOverride ?? channel), h.note, 0])
      assert(Math.abs(h.at * seconds - start.seconds) < 1e-9)
      assert(Math.abs((h.at + h.length) * seconds - end.seconds) < 1e-9)
      const quantize = (steps, time) => {
        const exact = steps * 120,
          tick = Math.round(exact)
        if (tick !== Math.round((time * 120 * t.tempo) / 15)) {
          assert(Math.abs(exact - Math.floor(exact) - 0.5) < 1e-9, 'Shift outside rounding tie')
          roundingTies++
        }
        return tick
      }
      const attack = Math.min(120 * length - 1, quantize(h.at, start.seconds))
      expected.push(
        [attack, 143 + (h.channelOverride ?? 1), h.note, h.velocity],
        [
          Math.max(attack + 1, quantize(h.at + h.length, end.seconds)),
          127 + (h.channelOverride ?? 1),
          h.note,
          0,
        ],
      )
    }
    assert.equal(messages.length, 2 * hits.length)
    result.roundingTies = roundingTies
    for (let i = 1; i < ticks.length; i++) {
      const [tick, status] = ticks[i]
      const [prev, last] = ticks[i - 1]
      assert(
        tick > prev || (tick === prev && status >> 4 >= last >> 4),
        'Attack precedes release at shared tick',
      )
    }
    const order = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]
    assert.deepEqual(ticks.sort(order), expected.sort(order), 'Export edges differ')
    result.smfEdges = ticks.length
    const packets = queued(score, channel, armed)
    if (split) {
      for (const dest of armed) {
        const subset = queued(score, dest).filter(b => b[1] >= 128 && b[1] < 160)
        assert(
          equalEdges(
            subset,
            result.edges.filter(e => (e[1] & 15) === dest - 1),
          ),
          'Port channel isolation',
        )
      }
    }
    assert.deepEqual(
      packets.filter(b => b[1] < 128 || b[1] >= 160).map(b => b.slice(1)),
      result.cc,
    )
    assert(
      equalEdges(
        packets.filter(b => b[1] >= 128 && b[1] < 160),
        result.edges,
      ),
      'Timestamped note output differs',
    )
    assert(
      packets.every(([ts], i) => Number.isSafeInteger(ts) && ts >= (packets[i - 1]?.[0] ?? 0)),
      'Out of order port write',
    )
    result.queued = packets.length
    result.packets = packets
  }
  return {
    name: t.name,
    tempo: t.tempo,
    length,
    channel: split ? [...armed].join(' / ') : channel,
    ...result,
  }
}
function deltas(a, b) {
  const fields = ['time', 'pitch', 'velocity', 'duration']
  return {
    lo: a.count,
    hi: b.count,
    changed: fields.filter(
      (_, i) =>
        !same(
          a.notes.map(n => n[i]),
          b.notes.map(n => n[i]),
        ),
    ),
    firstEdge: Array.from({ length: Math.max(a.edges.length, b.edges.length) }, (_, i) => i).findIndex(
      i => !same(a.edges[i], b.edges[i]),
    ),
  }
}
// Seek into a sounding note, then redirect its entire track without advancing
// the song clock. Distinguish delivered messages from future port writes that
// a real clear() would cancel. A controller edit must never retrigger a voice.
function moveHeld(id, patch, channel) {
  const target = channel === 16 ? 1 : channel + 1
  const score = new StepSequence()
  score.clock(137, 24)
  score.setTrack(1, { channel })
  score.setGenerator(1, { active: id, patches: { [id]: patch } })
  const wire = score.messages().filter(e => e.voice !== undefined)
  const attack = wire.find(e => e.bytes[0] >> 4 === 9)
  assert(attack, 'No attack in the test program')
  const release = wire.find(e => e.voice === attack.voice && e.bytes[0] >> 4 === 8)
  const phase = (attack.seconds + release.seconds) / 2
  const sounding = new Map()
  for (const e of wire) {
    if (e.seconds > phase + 1e-9) break
    if (e.bytes[0] >> 4 === 9) sounding.set(e.voice, e.bytes)
    else sounding.delete(e.voice)
  }
  const now = 10000
  const pending = [],
    sent = []
  let canceled = 0
  const queue = new MidiQueue(
    {
      send(bytes, at) {
        if (at === undefined || at <= now) sent.push([...bytes])
        else pending.push([at, ...bytes])
      },
      clear() {
        canceled += pending.length
        pending.length = 0
      },
    },
    score,
    { start: 0, origin: 0, end: score.seconds * 2 },
    new Set([channel, target]),
  )
  const refill = () => {
    queue.schedule(phase, now)
    return sent.splice(0)
  }
  const notes = messages => messages.filter(b => b[0] >= 128 && b[0] < 160)
  const on = dest => [...sounding.values()].map(b => [143 + dest, b[1], b[2]])
  const off = dest => [...sounding.values()].map(b => [127 + dest, b[1], 0])
  const initial = notes(refill())
  assert.deepEqual(initial, on(channel), 'Chase missed a held note')
  score.setTrack(1, { channel: target })
  const move = notes(refill())
  assert.deepEqual(move, [...off(channel), ...on(target)], 'Old destination must release before new attack')
  score.setChannel(target, { pan: 23, expression: 42, volume: 79, program: 31 })
  const controllers = refill()
  assert.deepEqual(
    controllers,
    [
      [191 + target, 31],
      [175 + target, 7, 79],
      [175 + target, 10, 23],
      [175 + target, 11, 42],
    ],
    'CC or Program retriggered a note',
  )
  score.setChannel(target, { mute: true })
  const mute = notes(refill())
  assert.deepEqual(mute, off(target), 'Mute left voices held')
  score.setChannel(target, { mute: false })
  const restore = notes(refill())
  assert.deepEqual(restore, on(target), 'Unmute did not chase held notes')
  queue.stop(now)
  assert.deepEqual(sent, off(target), 'Stop left notes held')
  assert.equal(pending.length, 0, 'Writes pending after Stop')
  return {
    channel,
    target,
    phaseUs: us(phase),
    initial,
    move,
    controllers,
    mute,
    restore,
    stop: sent,
    canceled,
  }
}

// Accept either the raw devices.mjs audio directory or a combined inventory.
const index = audio && existsSync(join(audio, 'inventory.json')) ? read(join(audio, 'inventory.json')) : null
function audioRecord(id) {
  const path = index ? index.find(item => item.slug === id)?.audio : id + '.json'
  assert(path, 'Missing audio reference for ' + id)
  const record = read(join(audio, path))
  assert(
    record.id === id && record.trials?.length && !record.errors?.length,
    'Invalid audio reference for ' + id,
  )
  return record
}
const input = await inputBench(MidiInputs)
const summary = []
for (const id of list) {
  const m = generators[id],
    initial = generatorDefaults(m),
    exposed = m.dials.filter(d => !d.hidden)
  const source = audio ? audioRecord(id) : null
  const trialSeed = source?.trials[0].seed ?? Number(seed)
  const cases = devicePlan({ m, initial, exposed }, trialSeed, true)
  const rec = {
    id,
    seed: trialSeed,
    title: m.title,
    errors: [],
    trials: [],
    response: {},
    stress: [],
    moves: [],
  }
  function check(name, run) {
    try {
      run()
    } catch (e) {
      rec.errors.push({
        name,
        error: String(e.message).slice(0, 400),
        at: e.stack?.split('\n').find(l => l.includes('midi.mjs')),
      })
    }
  }
  for (const t of cases)
    check(t.name, () => {
      const result = probe(id, t, t.name === 'default' || /^(mix|program|probe) /.test(t.name) ? 16 : 8, 1)
      rec.trials.push(result)
      if (source) {
        const reference = source.trials.find(p => p.name === t.name)
        assert(reference && reference.tempo === t.tempo)
        assert.equal(result.edges.length, reference.events, 'Audio pass event count')
        assert.deepEqual(result.edges, reference.midiEdges, 'Audio pass wire timeline')
        result.wireMatched = true
        result.audioEvents = reference.events
      }
    })
  if (source) check('coverage', () => assert.equal(cases.length, source.trials.length))
  for (const d of exposed)
    check(d.key, () => {
      const lo = rec.trials.find(t => t.name === d.key + ' min'),
        hi = rec.trials.find(t => t.name === d.key + ' max')
      const delta = deltas(lo, hi)
      const response = { ...delta, min: d.min, max: d.max }
      rec.response[d.key] = response
      if (!delta.changed.length && d.key !== 'voiceKit') {
        const contexts = cases.filter(
          t =>
            t.name === 'default' ||
            t.name.startsWith('program') ||
            (t.name.startsWith('mix') && t.probe !== 'silence'),
        )
        for (const context of contexts) {
          const mid = d.min + Math.floor((d.max - d.min) / (2 * d.step)) * d.step
          const run = v => probe(id, { ...context, patch: { ...context.patch, [d.key]: v } }, 24, 1)
          const first = run(d.min)
          for (const v of new Set([d.max, mid, context.patch[d.key]])) {
            if (v === d.min) continue
            const other = run(v),
              difference = deltas(first, other)
            if (!difference.changed.length) continue
            response.alternate = {
              context: context.name,
              low: d.min,
              high: v,
              difference,
              first,
              other,
            }
            break
          }
          if (response.alternate) break
        }
      }
    })
  const base = cases[0]
  for (const [tempo, len, ch] of [
    [30, 1, 16],
    [300, 24, 10],
    [93, 17, 2],
    [120, 16, 1],
  ])
    check('clock ' + tempo, () => {
      rec.stress.push(probe(id, { ...base, tempo, name: 'clock ' + tempo }, len, ch))
    })
  const setup = (name, cb) => {
    const r = probe(id, { ...base, name }, 16, 1, cb)
    rec.stress.push(r)
    return r
  }
  if (id === 'fourfalls') {
    for (const [name, ports] of [
      ['split receivers', [16, 1, 9, 6]],
      ['shared receivers', [16, 1, 6, 6]],
    ]) {
      check(name, () => {
        const patch = { ...initial, routing: 1 }
        ports.forEach((port, i) => {
          patch['channel' + i] = port
          patch['port' + i] = i
        })
        const r = probe(id, { ...base, name, patch }, 24, 1)
        assert(new Set(r.edges.map(e => e[1] & 15)).size > 1)
        rec.stress.push(r)
      })
    }
  }
  const control = rec.trials[0]
  check('track mute', () => assert.equal(setup('track mute', s => s.setTrack(1, { mute: true })).count, 0))
  check('channel mute', () =>
    assert.equal(setup('channel mute', s => s.setChannel(1, { mute: true })).count, 0),
  )
  check('other solo', () => assert.equal(setup('other solo', s => s.setChannel(2, { solo: true })).count, 0))
  check('controls', () => {
    const r = setup('controls', s => s.setChannel(1, { pan: 127, expression: 63, volume: 42, program: 99 }))
    assert.deepEqual(r.cc, [
      [192, 99],
      [176, 7, 42],
      [176, 10, 127],
      [176, 11, 63],
    ])
    assert.deepEqual(r.edges, control.edges)
  })
  check('transpose', () => {
    const r = setup('transpose', s => s.setTrack(1, { transpose: 12, velocityScale: 50 }))
    assert.deepEqual(
      r.notes,
      control.notes.filter(n => n[1] <= 115).map(([t, k, v, g]) => [t, k + 12, Math.round(v / 2), g]),
    )
  })
  check('gate', () => {
    const r = setup('gate', s => s.setEffects(1, { bypass: false, gateScale: 50 }))
    assert.equal(r.count, control.count)
    assert(r.notes.every((n, i) => Math.abs(n[3] * 2 - control.notes[i][3]) <= 2))
  })
  check('filter', () => {
    const r = setup('filter', s => s.setEffects(1, { bypass: false, lowNote: 60, highNote: 72 }))
    assert.deepEqual(
      r.notes,
      control.notes.filter(n => n[1] >= 60 && n[1] <= 72),
    )
  })
  check('layer', () => {
    const r = setup('layer', s => {
      s.setStep(1, 1, { note: 74, velocity: 35 })
      s.setGenerator(1, { ...s.generator(1), layer: true })
    })
    assert.equal(r.count, control.count + 1)
  })
  for (let channel = 1; channel <= 16; channel++)
    check('move held ' + channel, () => rec.moves.push(moveHeld(id, initial, channel)))
  check('MIDI input replay', () => input.replay(id, rec.trials))
  write(id, rec)
  const row = {
    id,
    trials: rec.trials.length,
    matched: rec.trials.filter(t => t.audioEvents === t.edges.length).length,
    exact: rec.trials.filter(t => t.wireMatched).length,
    stress: rec.stress.length,
    moves: rec.moves.length,
    notes: rec.trials.reduce((n, t) => n + t.count, 0),
    overlap: rec.trials.reduce((n, t) => n + t.overlap, 0),
    ties: [...rec.trials, ...rec.stress].reduce((s, t) => s + (t.roundingTies || 0), 0),
    unchanged: Object.keys(rec.response).filter(
      k => !rec.response[k].changed.length && !rec.response[k].alternate,
    ),
    errors: rec.errors.length,
  }
  console.log(JSON.stringify(row))
  summary.push(row)
}
write('input', input.finish())
write('summary', summary)
if (summary.some(m => m.errors)) process.exitCode = 1
