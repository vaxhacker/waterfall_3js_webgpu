import { ampStage } from '@waterfallmusic/sdk/guitar/amp'
import { cabinetStage } from '@waterfallmusic/sdk/guitar/cabinet'
import {
  fieldCapture,
  isRig,
  type RigEffect,
  type RigFrame,
  rigDesign,
  rigFields,
  rigOutput,
} from '@waterfallmusic/sdk/guitar/design'
import { rigFilter } from '@waterfallmusic/sdk/guitar/filter'
import { baseHalfBand, fineHalfBand, halfBand, upperHalfBand } from '@waterfallmusic/sdk/guitar/half-band'
import { linearBand, linearLatency } from '@waterfallmusic/sdk/guitar/linear'
import { micDesk } from '@waterfallmusic/sdk/guitar/mics'
import { diodeTable, pedalStage } from '@waterfallmusic/sdk/guitar/pedal'
import { triode } from '@waterfallmusic/sdk/guitar/triode'

export type StereoFrame = {
  rate: number
  left: Float32Array
  right: Float32Array
  loop?: boolean
  open?: boolean
}

export function readPatch(effect: RigEffect, patch: Record<string, number>) {
  if (!isRig(effect)) throw new RangeError('Unknown guitar device')
  const s: RigFrame = { ...rigDesign.defaults }
  for (const key of rigFields[effect]) {
    const value = patch[key]
    if (value === undefined) continue
    const [, min, max, step] = rigDesign.controls[key]
    if (!Number.isFinite(value) || value < min || value > max || (step === 1 && !Number.isInteger(value)))
      throw new RangeError(key)
    s[key] = value
  }
  return s
}

// A host must skip dry stages before allocating a signal or joining loop edges.
export function dryStage(effect: RigEffect, patch: Readonly<Record<string, number>>) {
  const { mix, bypass } = rigOutput[effect]
  return patch[mix] === 0 || patch[bypass] === 1
}

/** Stream blocks in place. Delay parallel sources by the returned latency
 * in host frames. Process that many final zero frames to recover the end
 * of a finite phrase. Use renderEffect for an already aligned buffer. */
export function createProcessor(effect: RigEffect, patch: Record<string, number>, rate: number) {
  if (!Number.isFinite(rate) || rate < 8000 || rate > 384000) throw new RangeError('Invalid sample rate')
  const s = readPatch(effect, patch)
  const cab = effect === 'Cabinet',
    pedal = effect === 'Pedal'
  const blend = s[rigOutput[effect].mix]
  const bypass = dryStage(effect, s)
  const mono = cab ? s.audioCabMono : pedal ? 0 : s.audioAmpMono
  const quality = cab ? 0 : pedal ? s.audioPedalQuality : s.audioAmpQuality
  // The entire circuit uses this clock, including its filters and diode table.
  // High and Linear add one doubling up to the existing 768 kHz internal ceiling.
  const factor = rate < 80000 ? 4 : 2
  const linear = quality === 2
  const times = cab ? 1 : (quality === 1 || linear) && rate <= 192000 ? factor * 2 : factor
  // Only the symmetric converter contributes a fixed delay that the host
  // can compensate. Earlier modes keep their frequency-dependent phase.
  const latency = linear && !bypass ? linearLatency(times) : 0
  const hz = times * rate
  const f = rigFilter(hz)
  const gain = f.db(cab ? s.audioCabTrim : pedal ? s.audioPedalTrim : s.audioAmpTrim)
  const wet = blend / 100
  // Matched and High blend before decimation so both paths share
  // the converter phase, even in mono.
  // Linear delays the untouched stereo dry path by the exact FIR latency.
  // At zero Mix the whole processor is bypassed for exact dry samples.
  const separateDry = linear && wet < 1
  const balance = separateDry ? 1 : wet
  const desk = !bypass && cab && s.audioCabCapture === fieldCapture ? micDesk(rate, s) : undefined
  const lut = !bypass && pedal ? diodeTable(hz) : undefined
  function stage() {
    if (cab) return cabinetStage(hz, f, s)
    if (!pedal) return ampStage(hz, f, s)
    const circuit = pedalStage(hz, f, lut!)
    circuit.update(s)
    if (!s.audioPedalValve) return circuit
    const input = triode(hz, s.audioPedalRecovery / 100)
    input.set(s.audioPedalValve, 12, 1, 0.6)
    return { tick: (x: number) => circuit.tick(input.tick(x)) }
  }
  const capacity = 128
  function converter(multiplier: number) {
    if (linear) return linearBand(capacity * multiplier, multiplier === 1)
    if (multiplier > 1) return halfBand(upperHalfBand)
    return halfBand(quality === 1 ? fineHalfBand : baseHalfBand)
  }
  function channel(shared?: { tick: (x: number) => number }) {
    const model = shared ?? stage(),
      lo = converter(1),
      hi = times >= 4 ? converter(2) : undefined,
      top = times === 8 ? converter(4) : undefined
    const work = new Float64Array(times * capacity)
    const dry = separateDry ? new Float32Array(capacity + latency) : undefined
    function up(input: Float32Array, at: number, n: number) {
      if (cab) {
        for (let j = 0; j < n; j++) work[j] = input[at + j]!
      } else {
        // Prevent a malformed frame from poisoning the recursive filters.
        for (let j = at; j < at + n; j++) if (!Number.isFinite(input[j])) input[j] = 0
        if (dry) for (let j = 0; j < n; j++) dry[latency + j] = input[at + j]!
        lo.up(input, at, n, work)
        hi?.up(work, 0, n * 2, work)
        top?.up(work, 0, n * 4, work)
      }
    }
    function down(out: Float32Array, at: number, n: number) {
      if (cab) {
        for (let j = 0; j < n; j++) out[at + j] = work[j]!
      } else {
        top?.down(work, n * 4, work, 0)
        hi?.down(work, n * 2, work, 0)
        lo.down(work, n, out, at)
        if (dry) {
          for (let j = 0; j < n; j++) out[at + j] = dry[j]! + wet * (out[at + j]! - dry[j]!)
          dry.copyWithin(0, n, n + latency)
        }
      }
    }
    return { up, down, work, tick: model.tick }
  }
  // For a mono wet path one calculation suffices, even in a partial mix.
  const left = bypass ? undefined : channel(),
    right = !left ? undefined : channel(mono ? left : undefined)
  function process(a: Float32Array, b: Float32Array) {
    if (a.length !== b.length) throw new RangeError('Mismatched channel lengths')
    if (!left || !right) return
    for (let at = 0; at < a.length; at += capacity) {
      const n = Math.min(capacity, a.length - at)
      left.up(a, at, n)
      right.up(b, at, n)
      for (let j = 0; j < n * times; j++) {
        const x = left.work[j]!,
          y = right.work[j]!
        const l = left.tick(mono ? 0.5 * (x + y) : x)
        const r = mono ? l : right.tick(y)
        if (desk) desk.tick(l, r)
        left.work[j] = x + balance * (gain * (desk ? desk.left : l) - x)
        right.work[j] = y + balance * (gain * (desk ? desk.right : r) - y)
      }
      left.down(a, at, n)
      right.down(b, at, n)
    }
  }
  return { process, latency }
}

/** Render in place, compensating the converter delay within this phrase. */
export function renderEffect(effect: RigEffect, patch: Record<string, number>, frame: StereoFrame) {
  const { process, latency } = createProcessor(effect, patch, frame.rate)
  const { left, right } = frame
  const size = left.length
  if (!latency || !size) return process(left, right)

  // Save only a filter span at either edge. A closed loop supplies its own
  // context on both sides. Longer circuit memories still start from rest.
  const a = new Float32Array(latency)
  const b = new Float32Array(latency)
  if (frame.loop && !frame.open) {
    const first = size - (latency % size)
    for (let i = 0; i < latency; i++) {
      a[i] = left[(first + i) % size]!
      b[i] = right[(first + i) % size]!
    }
    process(a, b)
    for (let i = 0; i < latency; i++) {
      a[i] = left[i % size]!
      b[i] = right[i % size]!
    }
  }
  process(left, right)
  process(a, b)
  // For a phrase shorter than the delay, all its output is in the flush.
  const tail = Math.min(size, latency)
  left.copyWithin(0, latency)
  right.copyWithin(0, latency)
  left.set(a.subarray(latency - tail), size - tail)
  right.set(b.subarray(latency - tail), size - tail)
}
