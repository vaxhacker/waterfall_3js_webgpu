import { MidiSampler } from '@waterfallmusic/sdk/sampler'
import { rivetTape } from '@waterfallsim/studio/scene/rivet-kits'
// Browser half of the device lab. All imports go through public contracts.
import { StepSequence } from '@waterfallmusic/sdk/sequence'
import { Wf33Receiver } from '@waterfallmusic/sdk/receiver'
import { generators, generatorDefaults, checkedGenerator } from '@waterfallmusic/sdk/generators/bank'
import {
  devices,
  fresh,
  readRack,
  sources,
  routed,
  destinations,
} from '@waterfallsim/studio/scene/constellation/bank'
import { createRack } from '@waterfallsim/studio/scene/constellation/host'
import { source, random, fields, probes } from './probes.mjs'
import { measure, validate } from './response.mjs'

const names = Object.keys({ ...generators, ...devices })
const sequence = new StepSequence()
const receiver = new Wf33Receiver(sequence)
const hit = (id, patch) => ({ active: id, patches: { [id]: patch } })
async function instrumentSources(encoded) {
  const context = new OfflineAudioContext(2, 1, 48000)
  const wav = Uint8Array.from(atob(encoded), c => c.charCodeAt(0))
  const tape = await context.decodeAudioData(wav.buffer)
  const { sample } = rivetTape(context, async () => tape)
  const sampler = new MidiSampler()
  const { start, duration } = await sample(2)
  const buf = context.createBuffer(1, Math.floor(duration * 48000), 48000)
  tape.copyFromChannel(buf.getChannelData(0), 0, Math.round(start * 48000))
  sampler.loadBuffer(1, buf)
  sampler.loadBuffer(16, buf)
  sampler.route({ channel: 1, keyPad: 1 })
  if (sampler.rackSample(2)) throw Error('Empty pad supplied a sample')
  const before = sampler.rackSample(1)
  if (before !== sampler.rackSample(1)) throw Error('Unstable sample identity')
  sampler.edit(1, { reverse: true })
  if (before === sampler.rackSample(1)) throw Error('Stale sample identity')
  sampler.edit(1, { reverse: false })
  return { sampler, tape, audio: { pad: sampler.rackSample, rivet: sample } }
}

function patchCheck(id, patch) {
  if (generators[id]) return checkedGenerator(hit(id, patch)).patches[id]
  return readRack({ [id]: { ...fresh(id), patch } })[id].patch
}
function sampling(id) {
  const m = devices[id] ?? generators[id]
  const initial = generators[id] ? generatorDefaults(m) : fresh(id).patch
  const exposed = m.dials.filter(d => !d.hidden || m.tone?.includes(d.key))
  return { m, initial, exposed }
}

function inspect(id) {
  const { m, initial, exposed } = sampling(id)
  const result = {
    id,
    kind: m.kind || 'midi',
    keys: m.dials.length,
    endpoints: 0,
    dials: exposed.map(d => d.key),
    programs: m.presets.map(p => p.name),
    errors: [],
  }
  // A hidden field can hold a packed clip, cursor or counter. Exercise the
  // persistence boundary, never treat those bits as independent audible knobs.
  for (const d of m.dials) {
    for (const v of [d.min, d.max]) {
      try {
        const actual = patchCheck(id, { ...initial, [d.key]: v })
        if (actual[d.key] !== v) throw Error('Round trip')
        result.endpoints++
      } catch (e) {
        result.errors.push([d.key, v, e.message])
      }
    }
  }
  return result
}

function plan(id, seed) {
  const { m, initial, exposed } = sampling(id)
  const items = []
  function add(name, patch, probe = 'blips', rate = 48000, field = 'stereo', tempo = 150, rhythm = 0) {
    items.push({ name, patch, probe, rate: generators[id] ? 48000 : rate, field, seed, tempo, rhythm })
  }
  add('default', initial)
  if (!m.kind || m.kind === 'effect' || m.kind === 'modulator' || id === 'foreverfalls')
    add('Rivet', id === 'foreverfalls' ? { ...initial, reel: 2 } : initial)
  if (id === 'foreverfalls') {
    for (let reel = 1; reel <= 6; reel++) add('reel ' + reel, { ...initial, reel })
    for (const pad of [1, 2, 16]) add('pad ' + pad, { ...initial, pad })
  }
  for (const [i, p] of m.presets.entries()) add('program ' + i, { ...initial, ...p.patch })
  for (const d of exposed) {
    for (const [edge, v] of [
      ['min', d.min],
      ['max', d.max],
    ])
      add(d.key + ' ' + edge, { ...initial, [d.key]: v })
  }
  const rng = random(seed)
  for (const [i, probe] of probes.entries()) {
    const patch = { ...initial }
    if (probe !== 'silence')
      for (const d of exposed) {
        const steps = Math.floor((d.max - d.min) / d.step + 1e-8)
        patch[d.key] = Math.min(d.max, d.min + d.step * Math.floor(rng() * (1 + steps)))
      }
    add(
      'mix ' + probe,
      patch,
      probe,
      [44100, 48000, 96000, 32000][i % 4],
      fields[i % fields.length],
      [90, 173, 220, 127][i % 4],
      i % 6,
    )
  }
  return items
}
function audioPlanes(b, stop) {
  return { l: b.getChannelData(0), r: b.getChannelData(1), stop }
}
function encode(channel) {
  const bytes = new Uint8Array(channel.buffer, channel.byteOffset, channel.byteLength)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(binary)
}
async function trial(id, t, fixture) {
  const sample = t.name === 'Rivet'
  const { probe, rate, tempo, patch, rhythm } = t
  const silent = probe === 'silence'
  const full =
    sample ||
    t.name.startsWith('probe ') ||
    t.name === 'default' ||
    t.name.startsWith('mix') ||
    t.name.startsWith('program')
  const m = devices[id]
  patchCheck(id, patch)
  let input, output
  const notes = {}
  if (!m) {
    sequence.clock(tempo, full ? 16 : 8)
    sequence.setGenerator(1, silent ? { active: null, patches: {} } : hit(id, patch))
    const events = sequence.messages().filter(e => e.voice !== undefined)
    notes.events = events.length
    if (sample) notes.postRollFrames = 0
    const active = new Set()
    for (const e of events) {
      if (e.bytes[0] === 144) active.add(e.voice)
      else if (!active.delete(e.voice)) throw Error('Unpaired release')
    }
    if (active.size) throw Error('Held voice')
    const b = sample ? fixture.sampler.render(sequence) : receiver.render()
    if (!b) throw Error('No audio from the sampler')
    output = audioPlanes(b, Math.floor(sequence.seconds * rate))
    input = { l: new Float32Array(b.length), r: new Float32Array(b.length) }
  } else {
    input = source({ ...t, seconds: full ? 1.3 : 0.46, active: full ? 0.99 : 0.35 })
    const c = new OfflineAudioContext(2, input.l.length, rate)
    const buses = Object.fromEntries([...sources, 'Grains'].map(name => [name, c.createGain()]))
    const effect = m.kind === 'effect'
    buses[effect ? 'Grains' : 'Synth'].connect(c.destination)
    const buf = c.createBuffer(2, c.length, rate)
    buf.copyToChannel(input.l, 0)
    buf.copyToChannel(input.r, 1)
    if (sample && m.kind === 'effect') {
      for (let i = 0; i < 2; i++) {
        const data = fixture.tape.getChannelData(Math.min(i, fixture.tape.numberOfChannels - 1))
        const plane = i ? input.r : input.l
        plane.set(data.subarray(0, plane.length))
        buf.copyToChannel(plane, i)
      }
    }
    const src = c.createBufferSource()
    src.buffer = buf
    src.connect(buses.Falls)
    src.start()
    const slot = { ...fresh(id), on: !silent || effect, patch, rhythm }
    const state = { [id]: slot }
    const isControl = m.kind === 'modulator'
    if (isControl) {
      // A real four-dial destination, selected by capability. Exclude momentary actions.
      const target =
        sample && devices.foreverfalls
          ? 'foreverfalls'
          : Object.keys(devices).find(
              k =>
                devices[k].kind === 'instrument' &&
                [...destinations.values()].filter(d => d.id === k).length >= 4,
            )
      if (!target) throw Error('No instrument with four modulation targets installed')
      slot.destinations = [...destinations]
        .filter(([, d]) => d.id === target)
        .slice(0, 4)
        .map(([key]) => key)
      state[target] = { ...fresh(target), on: !silent }
      if (sample && target === 'foreverfalls') state[target].patch.reel = 2
      notes.target = target
      notes.extents = slot.destinations.map(() => [Infinity, -Infinity])
      const samples = new Map([[id, input.l.subarray(0, 2048)]])
      if (!silent)
        for (let i = 0; i < 32; i++) {
          const changed = routed(state, i / 2, samples)[target]
          slot.destinations.forEach((key, k) => {
            const d = destinations.get(key).dial
            const v = changed?.[d.key]
            if (!Number.isFinite(v) || v < d.min || v > d.max) throw Error('Modulation beyond ' + key)
            const pair = notes.extents[k]
            pair[0] = Math.min(v, pair[0])
            pair[1] = Math.max(v, pair[1])
          })
        }
      else delete notes.extents
    }
    const rack = createRack(c, buses, undefined, fixture.audio)
    const dt = 15 / tempo
    try {
      rack.update(state, 0, 110, tempo)
      for (let i = 0; i * dt < c.length / rate; i++) rack.pulse(i, i * dt, dt, 110)
      await rack.ready
      output = audioPlanes(await c.startRendering(), input.stop)
    } finally {
      rack.stop()
    }
  }
  const row = measure(input, output, rate)
  validate(row, probe)
  if (
    (t.name === 'default' || sample || t.name.startsWith('reel ') || ['pad 1', 'pad 16'].includes(t.name)) &&
    !row[0]
  )
    throw Error('Silent ' + t.name)
  if (t.name === 'pad 2' && row[0]) throw Error('Unlinked pad was audible')
  const result = { row, ...notes }
  if (t.name === 'default') result.pcm = { l: encode(output.l), r: encode(output.r), stop: output.stop }
  return result
}
async function run(id, seed, encoded) {
  const fixture = await instrumentSources(encoded)
  const record = inspect(id)
  record.trials = []
  for (const t of plan(id, seed)) {
    const { patch, ...params } = t
    try {
      const { pcm, ...values } = await trial(id, t, fixture)
      if (pcm) record.pcm = pcm
      record.trials.push({ ...params, ...values })
    } catch (e) {
      record.errors.push([t.name, String(e.message)])
      record.trials.push({ ...params, failure: e.message })
    }
  }
  // Equal extrema on a short default do not prove a dead control. Test
  // longer paired trials against alternate programs, at a second tempo.
  const same = (a, b) => a && b && JSON.stringify(a) === JSON.stringify(b)
  const byName = new Map(record.trials.map(t => [t.name, t.row]))
  const { initial, m, exposed } = sampling(id)
  record.followUp = {}
  for (const d of exposed) {
    if (!same(byName.get(d.key + ' min'), byName.get(d.key + ' max'))) continue
    const follow = []
    for (const preset of m.presets.slice(0, 3)) {
      const pair = []
      for (const v of [d.min, d.max]) {
        const patch = { ...initial, ...preset.patch, [d.key]: v }
        const t = {
          name: 'probe ' + d.key,
          seed,
          rate: 48000,
          probe: 'sweep',
          field: 'stereo',
          tempo: 117,
          patch,
          rhythm: 0,
        }
        try {
          const { row } = await trial(id, t, fixture)
          pair.push(row)
        } catch (e) {
          record.errors.push([d.key, preset.name, v, e.message])
        }
      }
      const changed = pair.length === 2 && !same(...pair)
      follow.push({ name: preset.name, pair, changed })
      if (changed) break
    }
    record.followUp[d.key] = follow
  }
  return record
}
Object.assign(window, { deviceCases: { names, run } })
