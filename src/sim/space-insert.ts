import { combChords, echoTime, echoTransport, type SpaceFrame } from './space-design'
import { combKernel } from './comb-filter'
import { cloudKernel } from './spacedub'
import { echoKernel, echoParts } from './space-echo'
import { stripWorklet, volumeStripProcessor } from './strip-worklet'

/** Crossfade only wet returns. Keep one dry path and suspend the other
 * engine outside the transition. Reset its history without clearing a tape
 * several seconds long in the middle of an audio quantum. */
export function dubKernel(rate: number, initial: SpaceFrame, cloud: typeof cloudKernel, echo: typeof echoKernel,
  clock: typeof echoTime, transport: ReturnType<typeof echoTransport>, parts?: typeof echoParts) {
  const room = cloud(rate, initial), tape = echo(rate, initial, clock, transport, parts)
  const altL = new Float32Array(128), altR = new Float32Array(128), meter = new Float32Array(1)
  let target = +(Math.round(initial.audioDubModel) === 2), blend = target
  const smooth = 1 - Math.exp(-1 / (.012 * rate))
  let requested = initial.audioDubMix / 100, mix = requested
  function update(s: SpaceFrame) {
    requested = s.audioDubMix / 100
    target = +(Math.round(s.audioDubModel) === 2)
    room.update(s)
    tape.update(s)
  }
  function process(t: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    const switching = blend !== target
    if (!switching) {
      const unit = target ? tape : room
      unit.process(t, left, right, outL, outR)
    } else {
      room.process(t, target ? undefined : left, target ? undefined : right, outL, outR)
      const a = outL.length === 128 ? altL : new Float32Array(outL.length)
      const b = outR.length === 128 ? altR : new Float32Array(outR.length)
      tape.process(t, target ? left : undefined, target ? right : undefined, a, b)
      for (let i = 0; i < outL.length; i++) {
        blend += Math.sign(target - blend) * Math.min(Math.abs(target - blend), 30 / rate)
        outL[i] = outL[i]! + blend * (a[i]! - outL[i]!)
        outR[i] = outR[i]! + blend * (b[i]! - outR[i]!)
      }
      if (blend === target) (target ? room : tape).reset()
    }
    for (let i = 0; i < outL.length; i++) {
      const x = left?.[i] ?? 0, y = right?.[i] ?? x
      mix += smooth * (requested - mix)
      outL[i] = x + mix * (outL[i]! - x)
      outR[i] = y + mix * (outR[i]! - y)
    }
    meter[0] = target ? tape.meter[0]! : room.meter[0]!
  }
  return { process, update, meter, get valves() { return target ? tape.valves : undefined } }
}
const dubName = 'cascade-spacedub', combName = 'cascade-comb'
export const dubSource = () => volumeStripProcessor(dubName, `(r,s)=>(${dubKernel.toString()})(r,s,
  ${cloudKernel.toString()},${echoKernel.toString()},${echoTime.toString()},(${echoTransport.toString()})(),
  [${echoParts.map(fn => fn.toString()).join(',')}])`)
export const combSource = () => volumeStripProcessor(combName, `(r,s)=>(${combKernel.toString()})(r,s,${JSON.stringify(combChords)})`)
export const dubInsert = stripWorklet<SpaceFrame>({
  processor: dubName, source: dubSource, readings: 1,
  heard: s => s.audioDubBypass < .5 && s.audioDubMix > 0,
})
export const combInsert = stripWorklet<Parameters<typeof combKernel>[1]>({
  processor: combName, source: combSource, readings: 1,
  heard: s => s.audioCombBypass < .5 && s.audioCombMix > 0,
})
