import { channelIds, deviceKeys, isReturn, type Binding } from './insert-design'
import { effectOrder, type EffectChains } from './effect-chains'
import { aheadSeconds } from './glue-design'

/** The dry bus runs alongside two parallel aux returns. The
 * longest insert sets the wait for its stage. Serial stages add. */
export type MixTiming = Readonly<{ sources: number; returns: number }>
export const immediate: MixTiming = { sources: 0, returns: 0 }
export type TimingState = Partial<Record<Binding, number>> & { effectChains?: EffectChains }
const stages = channelIds.map(id => ({ id, aux: isReturn(id), key: deviceKeys(id) }))

export function mixTiming(s: TimingState, floor = immediate): MixTiming {
  let { sources, returns } = floor
  for (const { id, key, aux } of stages) {
    if ((s[key.audioGlueMix] ?? 0) <= 0 || (s[key.audioGlueBypass] ?? 0) >= 0.5) continue
    if (!effectOrder(s, id).includes('Glue')) continue
    const wait = aheadSeconds(s[key.audioGlueLookahead])
    if (aux) returns = Math.max(returns, wait)
    else sources = Math.max(sources, wait)
  }
  return sources === floor.sources && returns === floor.returns ? floor : { sources, returns }
}

// Retire on the audio clock, even when animation updates stop or an
// offline render runs faster than wall time. This marker has no output
// connection. Cancellation also releases any closures held by the event.
export function atAudioTime(ctx: BaseAudioContext, at: number, action: () => void) {
  const marker = ctx.createConstantSource()
  marker.onended = () => {
    marker.onended = null
    action()
  }
  marker.start()
  marker.stop(at)
  return () => {
    if (!marker.onended) return
    marker.onended = null
    marker.stop()
  }
}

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
      const first = !initialized
      initialized = true
      if (target === last) return
      last = target
      if (!taps.size) {
        create(0)
        source.disconnect(output)
      }
      if (!taps.has(target)) create(target)
      const now = ctx.currentTime
      // Fill a new delay line with real samples before changing the mix.
      // Give every sibling the same onset, even a short or zero tap.
      const change = first ? now : now + .012
      const finish = first ? now : change + .008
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
