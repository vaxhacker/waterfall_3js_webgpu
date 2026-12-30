// Browser half of the device lab. All imports go through public contracts.
import { StepSequence } from '@waterfallmusic/sdk/sequence'
import { renderDrums, Wf33Receiver } from '@waterfallmusic/sdk/receiver'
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
import { devicePlan, inputSteps } from './device-plan.mjs'
import { source } from './probes.mjs'
import { measure, validate } from './response.mjs'

const names = Object.keys({ ...generators, ...devices })
const sequence = new StepSequence()
const receiver = new Wf33Receiver(sequence)
const hit = (id, patch) => ({ active: id, patches: { [id]: patch } })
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

function audioPlanes(b, stop) {
  return { l: b.getChannelData(0), r: b.getChannelData(1), stop }
}
function encode(channel) {
  const bytes = new Uint8Array(channel.buffer, channel.byteOffset, channel.byteLength)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(binary)
}
async function trial(id, t) {
  const { probe, rate, tempo, patch, rhythm } = t
  const silent = probe === 'silence'
  const full =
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
    inputSteps(sequence, patch, silent)
    sequence.setGenerator(1, silent ? { active: null, patches: {} } : hit(id, patch))
    const events = sequence.messages().filter(e => e.voice !== undefined)
    notes.events = events.length
    // Keep the exact wire timeline seen by the render, including note-offs.
    notes.midiEdges = events.map(e => [Math.round(e.seconds * 1e6), ...e.bytes])
    const active = new Set()
    for (const e of events) {
      if (e.bytes[0] === 144) active.add(e.voice)
      else if (!active.delete(e.voice)) throw Error('Unpaired release')
    }
    if (active.size) throw Error('Held voice')
    const drums = renderDrums(sequence)
    if (drums) notes.strip = 'Drums'
    const b = drums ?? receiver.render()
    if (!b) throw Error('No audio from the sampler')
    output = audioPlanes(b, Math.floor(sequence.seconds * rate))
    input = { l: new Float32Array(b.length), r: new Float32Array(b.length) }
  } else {
    // Let a four-bar turnaround finish before judging its fill dial.
    const span = id === 'junglegymbox' && t.name === 'probe fill' ? (65 * 15) / tempo : 0
    input = source({ ...t, seconds: span || (full ? 1.3 : 0.46), active: full ? 0.99 : 0.35 })
    const c = new OfflineAudioContext(2, input.l.length, rate)
    const buses = Object.fromEntries([...sources, 'Grains'].map(name => [name, c.createGain()]))
    const effect = m.kind === 'effect'
    buses[effect ? 'Grains' : 'Synth'].connect(c.destination)
    const buf = c.createBuffer(2, c.length, rate)
    buf.copyToChannel(input.l, 0)
    buf.copyToChannel(input.r, 1)
    const src = c.createBufferSource()
    src.buffer = buf
    src.connect(buses.Falls)
    src.start()
    const slot = { ...fresh(id), on: !silent || effect, patch, rhythm }
    const state = { [id]: slot }
    const isControl = m.kind === 'modulator'
    if (isControl) {
      // Fit every socket to one real destination, excluding momentary actions.
      const outputs = slot.destinations.length
      const target = Object.keys(devices).find(
        k =>
          devices[k].kind === 'instrument' &&
          [...destinations.values()].filter(d => d.id === k).length >= outputs,
      )
      if (!target) throw Error('No instrument with enough modulation targets installed')
      slot.destinations = [...destinations]
        .filter(([, d]) => d.id === target)
        .slice(0, outputs)
        .map(([key]) => key)
      state[target] = { ...fresh(target), on: !silent }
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
    const rack = createRack(c, buses)
    const dt = 15 / tempo
    try {
      rack.update(state, 0, 110, tempo)
      for (let i = 0; i * dt < c.length / rate; i++) rack.pulse(i, i * dt, dt, 110)
      output = audioPlanes(await c.startRendering(), input.stop)
    } finally {
      rack.stop()
    }
  }
  const row = measure(input, output, rate)
  validate(row, probe)
  if (t.name === 'default' && !row[0]) throw Error('Silent default')
  const result = { row, ...notes }
  if (t.name === 'default') result.pcm = { l: encode(output.l), r: encode(output.r), stop: output.stop }
  return result
}
async function run(id, seed) {
  const record = inspect(id)
  record.trials = []
  for (const t of devicePlan(sampling(id), seed, !!generators[id])) {
    const { patch, ...params } = t
    try {
      const { pcm, ...values } = await trial(id, t)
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
        if (id === 'notemotel' && d.key === 'advance') patch.stepSource = 1
        if (id === 'wetheaven' && d.key.startsWith('gesture')) patch['mode' + d.key.slice(-1)] = 2
        if (id === 'junglegymbox' && d.key === 'fill') patch.seed = 1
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
          const { row } = await trial(id, t)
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
