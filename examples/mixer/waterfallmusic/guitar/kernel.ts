import { triode } from '@waterfallmusic/sdk/guitar/triode'
import { micDesk } from '@waterfallmusic/sdk/guitar/mics'
import { baseHalfBand, halfBand, upperHalfBand } from '@waterfallmusic/sdk/guitar/half-band'
import { rigFilter } from '@waterfallmusic/sdk/guitar/filter'
import { ampStage } from '@waterfallmusic/sdk/guitar/amp'
import { diodeTable, pedalStage } from '@waterfallmusic/sdk/guitar/pedal'
import { cabinetStage } from '@waterfallmusic/sdk/guitar/cabinet'
import {
  fieldCapture,
  rigDesign,
  rigFields,
  rigOutput,
  isRig,
  type RigFrame,
  type RigEffect,
} from '@waterfallmusic/sdk/guitar/design'

export type StereoFrame = { rate: number; left: Float32Array; right: Float32Array }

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

// A Music device renders a whole phrase in place. A streaming caller can
// retain the processor over any number of blocks with the same settings.
export function createProcessor(effect: RigEffect, patch: Record<string, number>, rate: number) {
  if (!Number.isFinite(rate) || rate < 8000 || rate > 384000) throw new RangeError('Invalid sample rate')
  const s = readPatch(effect, patch)
  const cab = effect === 'Cabinet',
    pedal = effect === 'Pedal'
  const blend = s[rigOutput[effect].mix]
  const bypass = dryStage(effect, s)
  const mono = cab ? s.audioCabMono : pedal ? 0 : s.audioAmpMono
  const times = cab ? 1 : rate < 80000 ? 4 : 2
  const hz = times * rate
  const f = rigFilter(hz)
  const gain = f.db(cab ? s.audioCabTrim : pedal ? s.audioPedalTrim : s.audioAmpTrim)
  const wet = blend / 100
  // Resampling is part of the wet circuit. Feeding the dry side through
  // the half-band filters moves its transient as Mix crosses zero.
  const parallel = !cab && wet < 1
  const balance = parallel ? 1 : wet
  const desk = !bypass && cab && s.audioCabCapture === fieldCapture ? micDesk(rate, s) : undefined
  const lut = !bypass && pedal ? diodeTable(hz) : undefined
  function stage() {
    if (cab) return cabinetStage(hz, f, s)
    if (!pedal) return ampStage(hz, f, s)
    const circuit = pedalStage(hz, f, lut!)
    circuit.update(s)
    if (!s.audioPedalValve) return circuit
    const input = triode(hz)
    input.set(s.audioPedalValve, 12, 1, 0.6)
    return { tick: (x: number) => circuit.tick(input.tick(x)) }
  }
  const capacity = 128
  function channel(shared?: { tick: (x: number) => number }) {
    const model = shared ?? stage(),
      lo = halfBand(baseHalfBand),
      hi = halfBand(upperHalfBand)
    const work = new Float64Array(times * capacity),
      middle = new Float64Array(2 * capacity)
    const dry = parallel ? new Float32Array(capacity) : undefined
    function up(input: Float32Array, at: number, n: number) {
      if (dry) for (let j = 0; j < n; j++) dry[j] = input[at + j]!
      if (cab) {
        for (let j = 0; j < n; j++) work[j] = input[at + j]!
      } else {
        lo.up(input, at, n, times === 4 ? middle : work)
        if (times === 4) hi.up(middle, 0, n * 2, work)
      }
    }
    function down(out: Float32Array, at: number, n: number) {
      if (cab) {
        for (let j = 0; j < n; j++) out[at + j] = work[j]!
      } else {
        if (times === 4) hi.down(work, n * 2, middle, 0)
        lo.down(times === 4 ? middle : work, n, out, at)
        if (dry) for (let j = 0; j < n; j++) out[at + j] = dry[j]! + wet * (out[at + j]! - dry[j]!)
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
  return { process }
}
export function renderEffect(effect: RigEffect, patch: Record<string, number>, frame: StereoFrame) {
  createProcessor(effect, patch, frame.rate).process(frame.left, frame.right)
}
