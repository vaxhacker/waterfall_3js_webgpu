import { combChords, echoTime, echoTransport, type SpaceFrame } from '@waterfallsim/studio/scene/space-design'
import { combKernel } from '@waterfallsim/studio/scene/comb-filter'
import { cloudKernel } from '@waterfallsim/studio/scene/spacedub'
import { echoKernel, echoPartsSource, type echoParts } from '@waterfallsim/studio/scene/space-echo'
import { stripWorklet, volumeStripProcessor } from '@waterfallsim/studio/scene/strip-worklet'

/** Crossfade only wet returns. Keep one dry path and suspend the other
 * engine outside the transition. Reset its history without clearing a tape
 * several seconds long in the middle of an audio quantum. */
export function dubKernel(rate: number, initial: SpaceFrame, cloud: typeof cloudKernel, echo: typeof echoKernel,
  clock: typeof echoTime, transport: ReturnType<typeof echoTransport>, parts?: typeof echoParts) {
  const room = cloud(rate, initial), tape = echo(rate, initial, clock, transport, parts)
  const altL = new Float32Array(128), altR = new Float32Array(128), meter = new Float32Array(1)
  let target = +(Math.round(initial.audioDubModel) === 2), blend = target
  // The dry/wet error retains exp(−1/(0.012 × rate)) per sample. After 12 ms it
  // has fallen to 1/e and the gain has travelled 63.2% of the step.
  const smooth = 1 - Math.exp(-1 / (.012 * rate))
  let requested = initial.audioDubMix / 100, mix = requested
  function update(s: SpaceFrame) {
    requested = s.audioDubMix / 100
    target = +(Math.round(s.audioDubModel) === 2)
    room.update(s)
    tape.update(s)
  }
  // Finish the outgoing engine at the same 128-frame boundary regardless
  // of the caller's buffer. Resetting it a few samples later changes the
  // phase when it returns. A normal worklet call needs no extra views.
  let remaining = 0
  function process(t: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    if (!remaining && blend === target) return block(t, left, right, outL, outR, false)
    for (let offset = 0; offset < outL.length;) {
      if (!remaining && blend !== target) remaining = altL.length
      const length = Math.min(remaining || outL.length, outL.length - offset)
      const end = offset + length
      const switching = remaining > 0
      remaining -= switching ? length : 0
      if (length === outL.length) block(t, left, right, outL, outR, switching)
      else block(t + offset / rate, left?.subarray(offset, end), right?.subarray(offset, end),
        outL.subarray(offset, end), outR.subarray(offset, end), switching)
      offset = end
    }
  }
  function block(t: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array, switching: boolean) {
    if (!switching) {
      const unit = target ? tape : room
      unit.process(t, left, right, outL, outR)
    } else {
      // Only the incoming model receives fresh signal. The outgoing one can still
      // play its stored tail until the blend reaches the other end.
      room.process(t, target ? undefined : left, target ? undefined : right, outL, outR)
      const a = outL.length === altL.length ? altL : altL.subarray(0, outL.length)
      const b = outR.length === altR.length ? altR : altR.subarray(0, outR.length)
      tape.process(t, target ? left : undefined, target ? right : undefined, a, b)
      for (let i = 0; i < outL.length; i++) {
        // At 48 kHz a 0→1 switch nominally takes 48000/30 = 1600 samples. Adding
        // 30/48000 leaves blend just shy of 1 then, even though a unit wet sample
        // rounds to 1 in Float32. With 128-frame calls reset follows sample 1664.
        blend += Math.sign(target - blend) * Math.min(Math.abs(target - blend), 30 / rate)
        outL[i] = outL[i]! + blend * (a[i]! - outL[i]!)
        outR[i] = outR[i]! + blend * (b[i]! - outR[i]!)
      }
      if (!remaining && blend === target) (target ? room : tape).reset()
    }
    for (let i = 0; i < outL.length; i++) {
      const x = left?.[i] ?? 0, y = right?.[i] ?? x
      mix += smooth * (requested - mix)
      outL[i] = x + mix * (outL[i]! - x)
      outR[i] = y + mix * (outR[i]! - y)
    }
    // The meter follows the requested model from the first block, even while the
    // other one still supplies most of the wet signal.
    meter[0] = target ? tape.meter[0]! : room.meter[0]!
  }
  return { process, update, meter, get valves() { return target ? tape.valves : undefined } }
}
const dubName = 'cascade-spacedub', combName = 'cascade-comb'
export const dubSource = (required = false) => volumeStripProcessor(dubName, `(r,s)=>(${dubKernel.toString()})(r,s,
  ${cloudKernel.toString()},${echoKernel.toString()},${echoTime.toString()},(${echoTransport.toString()})(),
  ${echoPartsSource()})`, required ? 'SPACEDUB' : '')
export const combSource = () => volumeStripProcessor(combName, `(r,s)=>(${combKernel.toString()})(r,s,${JSON.stringify(combChords)})`)
export const dubInsert = stripWorklet<SpaceFrame>({
  processor: dubName, source: () => dubSource(true), readings: 1, fourier: 'SPACEDUB',
  heard: s => s.audioDubBypass < .5 && s.audioDubMix > 0,
})
export const combInsert = stripWorklet<Parameters<typeof combKernel>[1]>({
  processor: combName, source: combSource, readings: 1,
  heard: s => s.audioCombBypass < .5 && s.audioCombMix > 0,
})
