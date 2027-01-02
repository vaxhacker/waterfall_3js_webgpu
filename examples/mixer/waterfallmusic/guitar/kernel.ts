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
import { type Tube, tubeStage } from '@waterfallmusic/sdk/guitar/tubes'

export type StereoFrame = {
  rate: number
  left: Float32Array
  right: Float32Array
  loop?: boolean
  open?: boolean
}

/** One ear's circuit. The tubes in the middle can play for both ears at once. */
type Stage = {
  power?: { tube: Tube; shape: (x: number) => number } | undefined
  before?: (x: number) => number
  tubes?: readonly Tube[]
  after: (x: number) => number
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

/** Both sides carry the same signal, as a mono instrument gives it. */
export function sameSides(left: Float32Array, right: Float32Array) {
  if (left.length !== right.length) return false
  if (left.buffer === right.buffer && left.byteOffset === right.byteOffset) return true
  // A plain loop, as this reads whole songs. With `every` it takes seven times as long.
  for (let i = 0; i < left.length; i++) {
    const a = left[i]!,
      b = right[i]!
    // Match the input repair in up(). A damaged mono sample must not
    // accidentally ask the host to construct a stereo SIMD circuit.
    if (a !== b && (Number.isFinite(a) ? a : 0) !== (Number.isFinite(b) ? b : 0)) return false
  }
  return true
}

// Partial overlap can erase a later input block. Check the entire phrase
// as well as calls from streaming hosts that supply their own slices.
function monoOutput(effect: RigEffect, a: Float32Array, b: Float32Array) {
  if (a.buffer !== b.buffer) return false
  if (a.byteOffset === b.byteOffset && a.byteLength === b.byteLength) return true
  if (a.byteOffset < b.byteOffset + b.byteLength && b.byteOffset < a.byteOffset + a.byteLength)
    throw new RangeError('Overlapping ' + effect + ' channels')
  return false
}

/** Stream blocks in place. Delay parallel sources by the returned latency
 * in host frames. Process that many final zero frames to recover the end
 * of a finite phrase. Use renderEffect for an already aligned buffer.
 * Set twins only if the entire signal is identical on both sides.
 * All three effects accept disjoint outputs or views of the same mono frames made
 * from one buffer object. Keep stereo ranges disjoint across calls too.
 * Use beginPhrase to reject partial overlap before slicing a whole buffer.
 * A mono Cabinet destination gets the mean after the wet/dry mix. */
export function createProcessor(
  effect: RigEffect,
  patch: Record<string, number>,
  rate: number,
  twins = false,
) {
  if (!Number.isFinite(rate) || rate < 8000 || rate > 384000) throw new RangeError('Invalid sample rate')
  const s = readPatch(effect, patch)
  const cab = effect === 'Cabinet',
    pedal = effect === 'Pedal'
  const blend = s[rigOutput[effect].mix]
  const bypass = dryStage(effect, s)
  const mono = twins || (cab ? s.audioCabMono : pedal ? 0 : s.audioAmpMono)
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
  function stage(): Stage {
    if (cab) return { after: cabinetStage(hz, f, s).tick }
    if (!pedal) return ampStage(hz, f, s)
    const circuit = pedalStage(hz, f, lut!)
    circuit.update(s)
    if (!s.audioPedalValve) return { after: circuit.tick }
    const input = triode(hz, s.audioPedalRecovery / 100)
    input.set(s.audioPedalValve, 12, 1, 0.6)
    return { tubes: [input], after: circuit.tick }
  }
  const capacity = 128
  function converter(multiplier: number) {
    if (linear) return linearBand(capacity * multiplier, multiplier === 1)
    if (multiplier > 1) return halfBand(upperHalfBand)
    return halfBand(quality === 1 ? fineHalfBand : baseHalfBand)
  }
  function channel(model: Stage) {
    const lo = converter(1),
      hi = times >= 4 ? converter(2) : undefined,
      top = times === 8 ? converter(4) : undefined
    const work = new Float64Array(times * capacity),
      signal = new Float64Array(times * capacity)
    const dry = separateDry ? new Float32Array(capacity + latency) : undefined
    function up(input: Float32Array, at: number, n: number) {
      if (cab) {
        // Sanitize before speaker motion and the linked mic detector can
        // carry a bad source sample into both ears and subsequent blocks.
        for (let j = 0; j < n; j++) {
          const x = input[at + j]!
          work[j] = Number.isFinite(x) ? x : 0
        }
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
    return { ...model, up, down, work, signal }
  }
  // For a mono wet path one calculation suffices, even in a partial mix.
  const first = bypass ? undefined : stage(),
    second = mono ? first : !first ? undefined : stage()
  // Identical input can share the entire converter and its delay line. A
  // stereo mic desk can pan a mono source, so it still needs both outputs.
  // The Mono switch alone also leaves two distinct dry channels at partial Mix.
  const duplicate = twins && !desk
  const left = first && channel(first),
    right = duplicate ? left : second && channel(second)
  const tubes = first?.tubes?.map((tube, i) => tubeStage(tube, mono ? undefined : second?.tubes?.[i])) ?? []
  // Shape each channel before solving the two independent reactive loads.
  // Mono and Standard keep their normal per-sample output stage.
  const power =
    !mono && first?.power && second?.power
      ? {
          left: first.power.shape,
          right: second.power.shape,
          play: tubeStage(first.power.tube, second.power.tube),
        }
      : undefined
  function process(a: Float32Array, b: Float32Array) {
    if (a.length !== b.length) throw new RangeError('Mismatched channel lengths')
    if (!left || !right) return
    const monoOut = monoOutput(effect, a, b) && cab
    for (let at = 0; at < a.length; at += capacity) {
      const n = Math.min(capacity, a.length - at)
      left.up(a, at, n)
      const size = n * times
      if (duplicate) {
        const { work, signal, before, after } = left
        if (before) {
          for (let j = 0; j < size; j++) signal[j] = before(work[j]!)
        } else {
          for (let j = 0; j < size; j++) signal[j] = work[j]!
        }
        for (const play of tubes) play(signal, signal, size)
        for (let j = 0; j < size; j++) {
          const x = work[j]!
          work[j] = x + balance * (gain * after(signal[j]!) - x)
        }
        left.down(a, at, n)
        continue
      }
      right.up(b, at, n)
      for (let j = 0; j < size; j++) {
        const x = left.work[j]!,
          y = right.work[j]!
        const l = mono ? 0.5 * (x + y) : x
        left.signal[j] = left.before ? left.before(l) : l
        if (!mono) right.signal[j] = right.before ? right.before(y) : y
      }
      for (const play of tubes) play(left.signal, right.signal, size)
      if (power) {
        for (let j = 0; j < size; j++) {
          left.signal[j] = power.left(left.signal[j]!)
          right.signal[j] = power.right(right.signal[j]!)
        }
        power.play(left.signal, right.signal, size)
      }
      for (let j = 0; j < size; j++) {
        const x = left.work[j]!,
          y = right.work[j]!
        const l = power ? left.signal[j]! : left.after(left.signal[j]!)
        const r = power ? right.signal[j]! : mono ? l : right.after(right.signal[j]!)
        if (desk) desk.tick(l, r)
        left.work[j] = x + balance * (gain * (desk ? desk.left : l) - x)
        right.work[j] = y + balance * (gain * (desk ? desk.right : r) - y)
      }
      if (monoOut) {
        // A centered input can still feed a hard-panned mic. Fold before
        // writing the shared buffer so the second ear cannot erase the first.
        for (let j = 0; j < n; j++) a[at + j] = 0.5 * (left.work[j]! + right.work[j]!)
      } else {
        left.down(a, at, n)
        right.down(b, at, n)
      }
    }
    if (duplicate && a !== b) b.set(a)
  }
  return { process, latency }
}

/** Start one phrase. Supply its samples in order, in as many slices as
 * needed, then finish once before exposing any of the result. */
export function beginPhrase(effect: RigEffect, patch: Record<string, number>, frame: StereoFrame) {
  const { left, right } = frame
  if (!dryStage(effect, patch)) monoOutput(effect, left, right)
  const { process, latency } = createProcessor(effect, patch, frame.rate, sameSides(left, right))
  const size = left.length
  if (!latency || !size) return { process }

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
  function finish() {
    process(a, b)
    // For a phrase shorter than the delay, all its output is in the flush.
    const tail = Math.min(size, latency)
    left.copyWithin(0, latency)
    left.set(a.subarray(latency - tail), size - tail)
    // A mono SDK host may pass two views of the very same frames.
    // Shifting the shared storage again would remove a second delay.
    if (left.buffer === right.buffer && left.byteOffset === right.byteOffset) return
    right.copyWithin(0, latency)
    right.set(b.subarray(latency - tail), size - tail)
  }
  return { process, finish }
}

/** Render in place, compensating the converter delay within this phrase. */
export function renderEffect(effect: RigEffect, patch: Record<string, number>, frame: StereoFrame) {
  const phrase = beginPhrase(effect, patch, frame)
  phrase.process(frame.left, frame.right)
  phrase.finish?.()
}
