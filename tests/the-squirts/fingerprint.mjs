import { block, source } from './probes.mjs'
import { measure, validate } from './response.mjs'

// The window contains an integer number of cycles at every test frequency.
// Measure the fundamental separately from the extra energy a device creates.
// A stationary transfer curve and a moving tape head need different readings.
const rate = 48000, frames = 4096, seed = 1973
export const frequencies = [93.75, 187.5, 375, 750, 1500, 3000, 6000, 12000]
const db = x => 20 * Math.log10(Math.max(1e-5, x))
// Normalize rounded negative zero before comparing a capture to its JSON copy.
const round = x => Number(x.toFixed(4)) + 0
const maximum = a => a.reduce((m, x) => Math.max(m, Math.abs(x)), 0)

function oscillator(hz, length) {
  return Float32Array.from({ length }, (_, i) => .25 * Math.sin(2 * Math.PI * hz * i / rate))
}

// Quadrature amplitude, pooled over both ears. Summing stereo to mono before
// detection could turn a wide signal into a fictitious notch.
export function amplitude({ l, r }, hz) {
  const n = l.length, omega = 2 * Math.PI * hz / rate
  let lc = 0, ls = 0, rc = 0, rs = 0
  for (let i = 0; i < n; i++) {
    const c = Math.cos(omega * i), s = Math.sin(omega * i)
    lc += l[i] * c
    ls += l[i] * s
    rc += r[i] * c
    rs += r[i] * s
  }
  return Math.SQRT2 * Math.hypot(lc, ls, rc, rs) / n
}

export function harmonics(output, fundamental) {
  const first = amplitude(output, fundamental)
  if (first < 1e-5) throw Error('Missing distortion reference tone')
  let power = 0
  for (let i = 2; i <= 8; i++) power += amplitude(output, i * fundamental) ** 2
  return db(Math.sqrt(power) / first)
}

function process(stage, { l, r, stop }) {
  const out = { l: new Float32Array(l.length), r: new Float32Array(l.length), stop }
  for (let i = 0; i < l.length; i += block) {
    const end = i + block
    stage.process(l.subarray(i, end), r.subarray(i, end), out.l.subarray(i, end), out.r.subarray(i, end), i)
  }
  const peak = Math.max(maximum(out.l), maximum(out.r))
  if (!Number.isFinite(peak) || peak > 16 || peak === 0) throw Error('Invalid output peak ' + peak)
  return out
}

export function transient({ l, r }) {
  const peak = Math.max(maximum(l), maximum(r))
  const first = l.findIndex((x, i) => Math.max(Math.abs(x), Math.abs(r[i])) >= peak * .1)
  if (!peak || first < 0) throw Error('No transient')
  let energy = 0
  for (let i = first; i < first + rate / 100; i++) energy += (l[i] ** 2 + r[i] ** 2) / 2
  return { onsetMs: 1000 * first / rate, attackDb: db(Math.sqrt(energy)), transientDb: db(peak) }
}

function fingerprint(create, family) {
  const input = source({ rate, seed, probe: 'blips', active: .31, seconds: 1.1, field: 'stereo' })
  const stage = create(), output = process(stage, input)
  const row = measure(input, output, rate)
  validate(row, 'blips')
  const impulse = new Float32Array(16384)
  impulse[0] = 1
  const result = {
    peakDb: db(row[0]), rmsDb: db(row[1]), sideRatio: row[6] / row[1], correlation: row[7], tailDb: db(row[8]),
    ...transient(process(create(), { l: impulse, r: impulse })),
  }
  // Each tone starts a fresh processor. Allow the slowest initial heads
  // to arrive before measuring. THD excludes noise and off-bin sidebands.
  const timeEffect = family === 'echo' || family === 'room'
  const warm = timeEffect ? 8 * frames : 2 * frames
  if (timeEffect) {
    // A dry feed can hide a dead delay or reverb. Check its return alone.
    const wet = measure(input, process(create(true), input), rate)
    if (wet[1] < 1e-6) throw Error('Missing wet return')
    result.wetRmsDb = db(wet[1])
    result.wetOnsetMs = 1000 * wet[5] / rate
  }
  for (const hz of frequencies) {
    const tone = oscillator(hz, warm + frames)
    const { l, r } = process(create(), { l: tone, r: tone })
    const end = { l: l.subarray(warm), r: r.subarray(warm) }
    result[hz + 'Hz'] = db(amplitude(end, hz) / .25)
    if (hz === 375) result.thdDb = harmonics(end, hz)
  }
  for (const key in result) {
    if (!Number.isFinite(result[key])) throw Error('Invalid ' + key)
    result[key] = round(result[key])
  }
  return { preset: stage.settings.preset, values: result }
}

export function capture(bench) {
  const devices = {}
  for (const [family, names] of Object.entries(bench.banks)) {
    for (const [index, name] of names.entries()) {
      const id = family + '/' + (index + 1)
      try {
        devices[id] = { name, ...fingerprint(wet => bench.stage(family, index + 1, rate, seed, wet), family) }
      } catch (error) {
        throw Error(id + ' ' + name + ' • ' + error.message, { cause: error })
      }
    }
  }
  return { format: 'TheSquirts/fingerprint/1', rate, seed, devices }
}

// The floor absorbs small arithmetic differences in effectively absent
// partials. Keep tolerances in the unit reported to the person reviewing it.
export const limits = {
  peakDb: .5, rmsDb: .5, sideRatio: .025, correlation: .05, tailDb: 1,
  onsetMs: .25, attackDb: .75, transientDb: .75, thdDb: 2,
  ...Object.fromEntries(frequencies.map(hz => [hz + 'Hz', 1])),
}

export function compare(before, after) {
  if (before.format !== 'TheSquirts/fingerprint/1' || before.format !== after.format ||
      before.rate !== rate || after.rate !== rate || before.seed !== seed || after.seed !== seed)
    throw Error('Incompatible fingerprint protocol')
  const changes = []
  for (const id of new Set([...Object.keys(before.devices), ...Object.keys(after.devices)])) {
    const a = before.devices[id], b = after.devices[id]
    if (!a || !b || a.name !== b.name || a.preset !== b.preset) {
      changes.push({ id, metric: 'identity', before: a?.name, after: b?.name, priorPreset: a?.preset, preset: b?.preset })
      continue
    }
    const required = /^(echo|room)\//.test(id) ? { ...limits, wetRmsDb: .5, wetOnsetMs: .25 } : limits
    for (const [metric, tolerance] of Object.entries(required)) {
      const x = a.values[metric], y = b.values[metric]
      if (![x, y].every(Number.isFinite)) throw Error('Missing measurement ' + id + ' ' + metric)
      if (Math.abs(x - y) > tolerance && !(x < -85 && y < -85))
        changes.push({ id, name: b.name, metric, before: x, after: y, delta: round(y - x), tolerance })
    }
  }
  return changes
}

// A line per device makes intentional reference updates reviewable in Git.
export function serialize({ devices, ...header }) {
  const rows = Object.entries(devices).map(([id, entry]) => `    "${id}": ${JSON.stringify(entry)}`)
  return JSON.stringify({ ...header, devices: {} }, null, 2).replace('  "devices": {}',
    `  "devices": {\n${rows.join(',\n')}\n  }`) + '\n'
}
