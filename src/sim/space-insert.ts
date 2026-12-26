import { combChords, echoMasks, echoTime, type SpaceFrame } from './space-design'
import { combKernel } from './comb-filter'
import { cloudKernel } from './spacedub'
import { echoKernel } from './space-echo'
import { stripProcessor, stripWorklet } from './strip-worklet'

/** Keep the inactive engine silent. A switch crossfades two outputs including
 * their dry blend, so the direct path is never doubled or interrupted. */
export function dubKernel(rate: number, initial: SpaceFrame, cloud: typeof cloudKernel, echo: typeof echoKernel,
  clock: typeof echoTime, masks: readonly number[]) {
  const room = cloud(rate, initial), tape = echo(rate, initial, clock, masks)
  const altL = new Float32Array(128), altR = new Float32Array(128), meter = new Float32Array(1)
  let target = +(Math.round(initial.audioDubModel) === 2), blend = target
  function update(s: SpaceFrame) {
    target = +(Math.round(s.audioDubModel) === 2)
    room.update(s)
    tape.update(s)
  }
  function process(t: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    // Continue clocking the outgoing tail with silence to keep stale tape
    // from reappearing when the player switches back.
    room.process(t, target ? undefined : left, target ? undefined : right, outL, outR)
    const a = outL.length === 128 ? altL : new Float32Array(outL.length)
    const b = outR.length === 128 ? altR : new Float32Array(outR.length)
    tape.process(t, target ? left : undefined, target ? right : undefined, a, b)
    for (let i = 0; i < outL.length; i++) {
      blend += Math.sign(target - blend) * Math.min(Math.abs(target - blend), 30 / rate)
      outL[i] = outL[i]! + blend * (a[i]! - outL[i]!)
      outR[i] = outR[i]! + blend * (b[i]! - outR[i]!)
    }
    meter[0] = target ? tape.meter[0]! : room.meter[0]!
  }
  return { process, update, meter }
}
const dubName = 'cascade-spacedub', combName = 'cascade-comb'
export const dubSource = () => stripProcessor(dubName, `(r,s)=>(${dubKernel.toString()})(r,s,
  ${cloudKernel.toString()},${echoKernel.toString()},${echoTime.toString()},${JSON.stringify(echoMasks)})`)
export const combSource = () => stripProcessor(combName, `(r,s)=>(${combKernel.toString()})(r,s,${JSON.stringify(combChords)})`)
export const dubInsert = stripWorklet<SpaceFrame>({
  processor: dubName, source: dubSource, readings: 1,
  heard: s => s.audioDubBypass < .5 && s.audioDubMix > 0,
})
export const combInsert = stripWorklet<Parameters<typeof combKernel>[1]>({
  processor: combName, source: combSource, readings: 1,
  heard: s => s.audioCombBypass < .5 && s.audioCombMix > 0,
})
