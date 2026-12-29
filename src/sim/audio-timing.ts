import { converterLatency } from '@waterfallsim/studio/scene/converter-kernel'
import { glideLead } from '@waterfallsim/sdk/audio/nodes'
import { channelIds, deviceKeys, isReturn, type Binding } from '@waterfallsim/studio/scene/insert-design'
import { effectOrder, type EffectChains } from '@waterfallsim/studio/scene/effect-chains'
import { aheadSeconds } from '@waterfallsim/studio/scene/glue-design'

/** The dry bus runs alongside two parallel aux returns. The
 * longest insert sets the wait for its stage. Serial stages add. */
export type MixTiming = Readonly<{ sources: number; returns: number }>
export const immediate: MixTiming = { sources: 0, returns: 0 }
export type TimingState = Partial<Record<Binding, number>> & { effectChains?: EffectChains }
const stages = channelIds.map(id => ({ id, aux: isReturn(id), key: deviceKeys(id) }))

export function mixTiming(s: TimingState, floor = immediate, rate = 48000): MixTiming {
  let { sources, returns } = floor
  for (const { id, key, aux } of stages) {
    const order = effectOrder(s, id)
    const glue = (s[key.audioGlueMix] ?? 0) > 0 && (s[key.audioGlueBypass] ?? 0) < .5 && order.includes('Glue')
    const sampler = order.includes('Converter') && (s[key.audioConverterBypass] ?? 1) < .5 &&
      (s[key.audioConverterMix] ?? 0) > 0
    const frames = sampler ? converterLatency(rate, s[key.audioConverterClock], s[key.audioConverterRate],
      s[key.audioConverterBank], s[key.audioConverterWideHz], s[key.audioConverterValve]) : 0
    // Waits in series add. Parallel strips all wait for the longest.
    // Convert the sampler and valve delays from frames to seconds before
    // adding Glue. Saved knobs can outlive an effect, so check rack order.
    const wait = (glue ? aheadSeconds(s[key.audioGlueLookahead]) : 0) + frames / rate
    if (aux) returns = Math.max(returns, wait)
    else sources = Math.max(sources, wait)
  }
  return sources === floor.sources && returns === floor.returns ? floor : { sources, returns }
}

export { afterFade, atAudioTime } from '@waterfallsim/sdk/audio/nodes'

interface DelayTap {
  line: DelayNode | undefined
  weight: GainNode
  from: number
  to: number
}

/** Crossfade fixed delay taps. Ramping a single delayTime changes pitch.
 * Never allocate a DelayNode until an enabled compressor requests it.
 * One neutral conductor stays connected if Web Audio worklets fail. */
export function delayBank(source: AudioNode) {
  const ctx = source.context
  const lead = glideLead(ctx)
  const output = ctx.createGain()
  const taps = new Map<number, DelayTap>()
  function create(samples: number) {
    const line = samples ? ctx.createDelay(.025) : undefined
    const weight = ctx.createGain()
    weight.gain.value = samples ? 0 : 1
    if (line) {
      line.delayTime.value = samples / ctx.sampleRate
      source.connect(line)
    }
    ;(line ?? source).connect(weight).connect(output)
    taps.set(samples, { line, weight, from:weight.gain.value, to:weight.gain.value })
  }
  // With no lookahead, the shared output is already a unity path.
  // Only pay for two independently weighted paths when they diverge.
  source.connect(output)
  let last = 0
  let start = 0, end = 0
  let initialized = false
  let closed = false
  return {
    output,
    get seconds() { return last / ctx.sampleRate },
    move(seconds: number) {
      const target = Math.round(seconds * ctx.sampleRate)
      const first = !initialized || ctx.currentTime === 0
      initialized = true
      if (target === last) return
      last = target
      if (!taps.size) {
        create(0)
        source.disconnect(output)
      }
      if (!taps.has(target)) create(target)
      const now = ctx.currentTime + (first ? 0 : lead)
      // Fill a new delay line with real samples before changing the mix.
      // Give every sibling the same onset, even a short or zero tap.
      const change = first ? now : now + .012
      // At the midpoint the taps average. Adding two sines Δt apart gives
      // amplitude |cos(π f Δt)|. With zero lead on a move from 0 to 1 ms, 500 Hz
      // vanished and 1 kHz kept full level at 16 ms (12 to fill, 4 into the fade).
      const finish = first ? now : change + .008
      // A second edit can arrive halfway through a crossfade. Reconstruct each tap's
      // weight at the reschedule time from the previous linear ramp. Starting again
      // from either endpoint would create a discontinuity.
      const progress = end <= start ? 1 : Math.min(1, Math.max(0, (now-start)/(end-start)))
      for (const [count, tap] of taps) {
        const param = tap.weight.gain
        tap.from += (tap.to-tap.from)*progress
        tap.to = +(count === target)
        param.cancelScheduledValues(now)
        if (first) param.value = tap.to
        else {
          param.setValueAtTime(tap.from,now)
          param.setValueAtTime(tap.from,change)
          param.linearRampToValueAtTime(tap.to,finish)
        }
      }
      start = change
      end = finish
    },
    close(){
      if (closed) return
      closed = true
      if (!taps.size) source.disconnect(output)
      for(const tap of taps.values()){
        source.disconnect(tap.line ?? tap.weight)
        tap.line?.disconnect()
        tap.weight.disconnect()
      }
      output.disconnect()
      taps.clear()
    }
  }
}
