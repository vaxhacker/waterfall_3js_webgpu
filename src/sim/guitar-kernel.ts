import { triode } from '@waterfallsim/studio/audio/triode'
import { solveLadder } from '@waterfallsim/studio/scene/vintage-network'
import { baseHalfBand, halfBand, upperHalfBand } from '@waterfallsim/studio/scene/half-band'
import { rigFilter } from '@waterfallsim/studio/scene/guitar-filter'
import { ampStage, ampTone, speakerLoad } from '@waterfallsim/studio/scene/guitar-amp'
import { diodeTable, pedalStage } from '@waterfallsim/studio/scene/guitar-pedal'
import { cabinetStage } from '@waterfallsim/studio/scene/guitar-cabinet'
import type { RigEffect, RigFrame } from '@waterfallsim/studio/scene/guitar-design'

type Stage = { tick(x: number): number; update(s: RigFrame): void }
type Filters = ReturnType<typeof rigFilter>

// Mix at the internal rate so dry and processed samples take the same
// all-pass path. Fixed scratch space covers arbitrary render block sizes.
export function guitarKernel(rate: number, first: RigFrame, effect: RigEffect,
  make: (hz: number, f: Filters) => () => Stage,
  filters: typeof rigFilter, half: typeof halfBand, base: Float64Array, upper: Float64Array) {
  const cab = effect === 'Cabinet', pedal = effect === 'Pedal'
  const times = cab ? 1 : rate < 80000 ? 4 : 2
  const f = filters(rate * times), create = make(rate * times, f)
  const meter = new Float32Array(1)
  const wet = f.smooth(), trim = f.smooth(), mono = f.smooth()
  const span = 128
  function channel() {
    const stage = create(), lo = half(base), hi = half(upper)
    const data = new Float64Array(times * span), middle = new Float64Array(span * 2)
    function up(signal: Float32Array | undefined, at: number, n: number) {
      if (cab) {
        for (let i = 0; i < n; i++) data[i] = signal?.[at + i] ?? 0
      } else {
        // When disconnected, feed zeroes while the physical histories decay.
        lo.up(signal ?? silence, signal ? at : 0, n, times === 4 ? middle : data)
        if (times === 4) hi.up(middle, 0, 2 * n, data)
      }
    }
    function down(signal: Float32Array, at: number, n: number) {
      if (cab) {
        for (let i = 0; i < n; i++) signal[at + i] = data[i]!
      } else {
        if (times === 4) hi.down(data, n * 2, middle, 0)
        lo.down(times === 4 ? middle : data, n, signal, at)
      }
    }
    return { stage, up, down, data }
  }
  const silence = new Float32Array(span)
  const left = channel(), right = channel()
  let bypass = false
  function update(s: RigFrame) {
    const blend = cab ? s.audioCabMix : pedal ? s.audioPedalMix : s.audioAmpMix
    bypass = !blend || (cab ? s.audioCabBypass : pedal ? s.audioPedalBypass : s.audioAmpBypass) >= .5
    mono.set(cab ? s.audioCabMono : pedal ? 0 : s.audioAmpMono)
    trim.set(f.db(cab ? s.audioCabTrim : pedal ? s.audioPedalTrim : s.audioAmpTrim))
    wet.set(blend / 100)
    left.stage.update(s)
    right.stage.update(s)
  }
  update(first)
  function process(_t: number, l: Float32Array | undefined, r: Float32Array | undefined, a: Float32Array, b: Float32Array) {
    let peak = 0
    for (let at = 0; at < a.length; at += span) {
      const n = Math.min(span, a.length - at)
      left.up(l, at, n)
      right.up(r ?? l, at, n)
      for (let j = 0; j < n * times; j++) {
        const x = left.data[j]!, y = right.data[j]!, m = mono.tick()
        const mid = .5 * (x + y), amount = wet.tick(), gain = trim.tick()
        const xl = left.stage.tick(x + (mid - x) * m)
        const yr = right.stage.tick(y + (mid - y) * m)
        left.data[j] = x + amount * (xl * gain - x)
        right.data[j] = y + amount * (yr * gain - y)
        peak = Math.max(peak, Math.abs(left.data[j]!), Math.abs(right.data[j]!))
      }
      left.down(a, at, n)
      right.down(b, at, n)
      if (bypass) {
        for (let i = at; i < at + n; i++) {
          a[i] = l?.[i] ?? 0
          b[i] = (r ?? l)?.[i] ?? 0
        }
      }
    }
    meter[0] = bypass ? 0 : peak
  }
  return { update, process, meter }
}

// Serialize just the chosen circuit into its AudioWorklet. Tables are
// immutable, while every channel owns its valve, charge and filter states.
export function guitarSource(effect: RigEffect) {
  const make = effect === 'Cabinet' ? `(r,f)=>()=>(${cabinetStage})(r,f)`
    : effect === 'Pedal' ? `(r,f)=>{const lut=(${diodeTable})(r);return ()=> (${pedalStage})(r,f,lut)}`
    : `(r,f)=>()=> (${ampStage})(r,f,(${triode})(r),(${ampTone})(r,(${solveLadder})),(${speakerLoad})(r))`
  const weights = (v: Float64Array) => `new Float64Array(${JSON.stringify([...v])})`
  return `(r,s)=>(${guitarKernel})(r,s,'${effect}',${make},${rigFilter},${halfBand},${weights(baseHalfBand)},${weights(upperHalfBand)})`
}
