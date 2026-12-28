import { masterDelay } from '../audio/mastering'
import { converterDelay } from './converter-kernel'
import { glideLead } from './audio-nodes'
import { channelIds, deviceKeys, isReturn, type Binding, type KeyMap } from './insert-design'
import { effectOrder, type EffectChains } from './effect-chains'
import { aheadSeconds } from './glue-design'

/** The dry bus runs alongside two parallel aux returns. The
 * longest insert sets the wait for its stage. Serial stages add. */
export type MixTiming = Readonly<{ sources: number; returns: number }>
export const immediate: MixTiming = { sources: 0, returns: 0 }
export type TimingState = Partial<Record<Binding, number>> & { effectChains?: EffectChains }
const stages = channelIds.map(id => ({ id, aux: isReturn(id), key: deviceKeys(id) }))

// This is also the time a replacement rack needs to prime its kernel.
// A flat delayed EQ still reserves its dry tap, including during automation.
export function eqSeconds(s: TimingState, key: KeyMap, rate: number) {
  const engine = Math.round(s[key.audioEqEngine] ?? 0)
  if (!engine || (s[key.audioEqBypass] ?? 0) >= .5 || (s[key.audioEqMix] ?? 100) <= 0) return 0
  return masterDelay(rate, engine, (s[key.audioEqOversample] ?? 0) >= .5) / rate
}

export function mixTiming(s: TimingState, floor = immediate, rate = 48000, worklets = true): MixTiming {
  let { sources, returns } = floor
  for (const { id, key, aux } of stages) {
    const order = effectOrder(s, id)
    const glue = worklets && (s[key.audioGlueMix] ?? 0) > 0 && (s[key.audioGlueBypass] ?? 0) < .5 && order.includes('Glue')
    const clock = worklets && order.includes('Converter') && (s[key.audioConverterBypass] ?? 1) < .5 &&
      (s[key.audioConverterMix] ?? 0) > 0 && (s[key.audioConverterClock] ?? 0) < .5 &&
      (s[key.audioConverterRate] ?? 12000) < rate
    const eq = s[key.audioEqEngine] && order.includes('EQ') ? eqSeconds(s, key, rate) : 0
    const wait = eq + (glue ? aheadSeconds(s[key.audioGlueLookahead]) : 0) + (clock ? converterDelay(rate)/rate : 0)
    if (aux) returns = Math.max(returns, wait)
    else sources = Math.max(sources, wait)
  }
  return sources === floor.sources && returns === floor.returns ? floor : { sources, returns }
}

export { afterFade, atAudioTime } from './audio-nodes'

interface DelayTap {
  line: DelayNode | undefined
  weight: GainNode
  from: number
  to: number
}

/** Crossfade fixed delay taps. Ramping a single delayTime changes pitch.
 * Allocate lines only for requested offsets. Native FIR paths still need
 * compensation if AudioWorklet is unavailable. */
export function delayBank(source: AudioNode) {
  const ctx = source.context
  const lead = glideLead(ctx)
  const output = ctx.createGain()
  const taps = new Map<number, DelayTap>()
  function create(samples: number) {
    const line = samples ? ctx.createDelay(Math.max(.025, samples / ctx.sampleRate + .001)) : undefined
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
    move(seconds: number, stageSeconds = seconds) {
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
      const fill = Math.max(.012, target / ctx.sampleRate, stageSeconds)
      const change = first ? now : now + fill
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
