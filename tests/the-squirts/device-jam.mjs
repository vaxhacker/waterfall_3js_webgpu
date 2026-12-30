// Jam the same live instance between attacks. A row is a patch, not a
// guarantee that a particular attack sounded (rests and mutes are legal).
import { StepSequence } from '@waterfallmusic/sdk/sequence'
import { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
import {
  devices,
  fresh,
  sources,
  readRack,
  destinations,
} from '@waterfallsim/studio/scene/constellation/bank'
import { createRack } from '@waterfallsim/studio/scene/constellation/host'
import { jamPlan } from './jam-plan.mjs'

// The default performance set. Effects require a driven input and use
// the signal lab. Other generators and self-playing devices can be named.
const names = Object.keys({ ...generators, ...devices }).filter(id => devices[id]?.kind !== 'effect')
const cohort = [
  'rainradar',
  'junglegym',
  'notemotel',
  'darwin',
  'chopmarina',
  'wetheaven',
  'rainradarbox',
  'junglegymbox',
  'notemotelbox',
]

function wire(id, patches) {
  const s = new StepSequence()
  s.clock(157, 24)
  s.setStep(1, 1, { velocity: 96, note: 63, gate: 52 })
  s.setStep(1, 5, { velocity: 127, note: 45, gate: 90 })
  let attacks = 0
  for (const [i, patch] of patches.entries()) {
    const channel = 1 + (i % 16)
    s.setTrack(1, { channel })
    s.setGenerator(1, { active: id, patches: { [id]: patch } })
    const live = new Map()
    for (const event of s.messages()) {
      if (event.voice === undefined) continue
      const { bytes, voice, seconds } = event
      if (
        !Number.isFinite(seconds) ||
        seconds < 0 ||
        seconds > s.seconds + 1e-8 ||
        bytes.some(n => !Number.isInteger(n) || n < 0 || n > 255) ||
        bytes[1] > 127 ||
        bytes[2] > 127
      )
        throw Error('Invalid event at patch ' + i)
      if ((bytes[0] & 240) === 144) {
        if (live.has(voice) || !bytes[2]) throw Error('Invalid attack at patch ' + i)
        live.set(voice, event)
        attacks++
      } else {
        const first = live.get(voice)
        if (
          !first ||
          seconds <= first.seconds ||
          bytes[0] + 16 !== first.bytes[0] ||
          bytes[1] !== first.bytes[1]
        )
          throw Error('Invalid release at patch ' + i)
        live.delete(voice)
      }
    }
    if (live.size) throw Error('Held note at patch ' + i)
  }
  return { attacks }
}

async function audio(id, patches) {
  const m = devices[id]
  const slot = { ...fresh(id), on: true }
  const state = { [id]: slot }
  if (m.kind === 'modulator') {
    const target = Object.keys(devices).find(
      key =>
        devices[key].kind === 'instrument' &&
        [...destinations.values()].filter(d => d.id === key).length >= slot.destinations.length,
    )
    if (!target) throw Error('No modulation target')
    state[target] = { ...fresh(target), on: true }
    slot.destinations = [...destinations]
      .filter(([, d]) => d.id === target)
      .slice(0, slot.destinations.length)
      .map(([key]) => key)
  }
  const blocks = []
  const size = 64
  for (let start = 0; start < patches.length; start += size) {
    const part = patches.slice(start, start + size)
    const tempo = [167, 112, 208, 93][(start / size) % 4]
    const rate = [48000, 44100][(start / size) % 2]
    const dt = 15 / tempo
    const c = new OfflineAudioContext(2, Math.ceil((part.length * dt + 0.25) * rate), rate)
    const buses = Object.fromEntries([...sources, 'Grains'].map(key => [key, c.createGain()]))
    buses[m.kind === 'effect' ? 'Grains' : 'Synth'].connect(c.destination)
    const rack = createRack(c, buses)
    let peak = 0,
      jumps = 0,
      power = 0,
      over = 0
    try {
      for (const [i, patch] of part.entries()) {
        slot.patch = patch
        const step = start + i
        const root = [82.41, 110, 146.83, 220][Math.floor(i / 4) % 4]
        rack.update(readRack(state), step, root, tempo)
        rack.pulse(step, (i + (i % 2) * 0.14) * dt, dt, root)
      }
      const buffer = await c.startRendering()
      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        let last = 0
        for (const sample of buffer.getChannelData(ch)) {
          if (!Number.isFinite(sample) || Math.abs(sample) > 16)
            throw Error('Runaway signal at block ' + start)
          peak = Math.max(peak, Math.abs(sample))
          if (Math.abs(sample) > 1) over++
          power += sample * sample
          jumps = Math.max(jumps, Math.abs(sample - last))
          last = sample
        }
      }
      blocks.push({
        start,
        count: part.length,
        rate,
        tempo,
        peak,
        over,
        jumps,
        rms: Math.sqrt(power / (2 * buffer.length)),
      })
    } finally {
      rack.stop()
    }
  }
  if (!blocks.some(b => b.peak > 0)) throw Error('Silent jam')
  return { blocks }
}

export async function run(id, seed) {
  const m = generators[id] ?? devices[id]
  const initial = generators[id] ? generatorDefaults(m) : fresh(id).patch
  // Pool storage and ancestry are packed records. Breed them via the engine
  // and test its edit operations separately instead of corrupting the record.
  const dials = m.dials.filter(d => id !== 'darwin' || !/^(cell|from|rows|generation)/.test(d.key))
  const { fields, pairs, patches } = jamPlan(dials, seed)
  const rows = [
    initial,
    ...m.presets.map(p => ({ ...initial, ...p.patch })),
    ...patches.map(p => ({ ...initial, ...p })),
  ]
  const results = generators[id] ? wire(id, rows) : await audio(id, rows)
  return { id, seed, errors: [], keys: fields.length, fields, pairs, settings: rows.length, ...results }
}
if (typeof window !== 'undefined') Object.assign(window, { deviceCases: { names, cohort, run } })
