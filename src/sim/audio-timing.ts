import { cassette } from '@waterfallsim/studio/scene/cassette-design'
import { masterDelay } from '@waterfallsim/sdk/audio/mastering'
import { spectralDelay } from '@waterfallsim/sdk/audio/spectral-eq'
import { bandID, bands, eqKey, hasSpectral } from '@waterfallsim/sdk/audio/eq/bands'
import { converter } from '@waterfallsim/studio/scene/converter-design'
import { converterLatency } from '@waterfallsim/studio/scene/converter-kernel'
import { atAudioTime, glideLead } from '@waterfallsim/sdk/audio/nodes'
import { bindingDefault, channelIds, deviceKeys, isReturn, type Binding, type ChannelId, type KeyMap, type LocalKey, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { effectOrder, hostedOrder, type HostedChains, type EffectChains, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { aheadSeconds } from '@waterfallsim/studio/scene/glue-design'
import { towFactor } from '@waterfallsim/studio/scene/undertow-design'
import { avenueSeconds, type AvenueRack } from '@waterfallsim/studio/scene/avenue'
import { networkShare, reverbDefaults, reverbDelay } from '@waterfallsim/studio/scene/reverb-design'
import { mistbank, mistbankTimes } from '@waterfallsim/studio/scene/mistbank-design'

/** The dry bus runs alongside two parallel aux returns. The
 * longest insert sets the wait for its stage. Serial stages add. */
export type MixTiming = Readonly<{ sources: number; returns: number }>
export const immediate: MixTiming = { sources: 0, returns: 0 }
export type TimingState = Partial<Record<Binding, number>> & {
  /** Effects of the host that share the strip with the built-in ones. */
  hostedChains?: HostedChains
  effectChains?: EffectChains
  avenue?: AvenueRack | null
  /** Count the few frames that Tape, UNDERTOW, Drive, AUDIOWARMER, RIPTIDE and FUMAR0LE
   * take, so that the other strips wait for them. Otherwise a strip with one of these
   * plays that much later. */
  alignTapeAndUndertow?: boolean
  /** Tape, SPACEDUB, UNDERTOW and Drive run their distortion at a higher internal rate.
   * High notes then fold no false tones into the audible range. */
  extraOversampling?: boolean
}
const stages = channelIds.map(id => ({ id, aux: isReturn(id), key: deviceKeys(id) }))

// This is also the time a replacement rack needs to prime its kernel.
// A flat delayed EQ still reserves its dry tap, including during automation.
export function eqSeconds(s: TimingState, key: KeyMap, rate: number) {
  const engine = Math.round(s[key.audioEqEngine] ?? 0), spectral = waits(s, key)
  if (!(engine || spectral) || (s[key.audioEqBypass] ?? 0) >= .5 || (s[key.audioEqMix] ?? 100) <= 0) return 0
  return (masterDelay(rate, engine, (s[key.audioEqOversample] ?? 0) >= .5) + (spectral ? spectralDelay(rate) : 0)) / rate
}

// Most strips have no spectral band. Look at the switches before the rest.
const spectralSwitches = bands.flatMap(({ id }) => [eqKey('audio', `${id}Spectral`), eqKey('audio', `${bandID(1, id)}Spectral`)])
function waits(s: TimingState, key: KeyMap) {
  return spectralSwitches.some(field => (s[key[field]] ?? 0) >= .5) && hasSpectral(field => s[key[eqKey('audio', field)]])
}

export function converterSeconds(s: TimingState, key: KeyMap, rate: number) {
  const defaults = converter.defaults
  const on = (s[key.audioConverterBypass] ?? defaults.audioConverterBypass) < .5 &&
    (s[key.audioConverterMix] ?? defaults.audioConverterMix) > 0
  // Both a reduced sample clock and the valve stages add frames. The wide
  // bank can run at the host rate while the two valve stages still delay it.
  return on ? converterLatency(rate, s[key.audioConverterClock], s[key.audioConverterRate],
    s[key.audioConverterBank], s[key.audioConverterWideHz], s[key.audioConverterValve]) / rate : 0
}

// Round the resampler's low-frequency group delay (2.73 frames plus
// 1.06 at 4x). The crossovers' own phase stays part of the effect.
export function undertowSeconds(s: TimingState, key: KeyMap, rate: number) {
  if (!s.alignTapeAndUndertow || (s[key.audioTowBypass] ?? bindingDefault(key.audioTowBypass)) >= .5 ||
      (s[key.audioTowMix] ?? bindingDefault(key.audioTowMix)) <= 0) return 0
  return (towFactor(rate, s.extraOversampling) === 4 ? 4 : 3) / rate
}

// Drive goes through the same resampler, but only with extraOversampling.
export function driveSeconds(s: TimingState, key: KeyMap, rate: number) {
  if (!s.alignTapeAndUndertow || !s.extraOversampling ||
      (s[key.audioBurnBypass] ?? bindingDefault(key.audioBurnBypass)) >= .5 ||
      (s[key.audioBurnMix] ?? bindingDefault(key.audioBurnMix)) <= 0) return 0
  return (towFactor(rate, true) === 4 ? 4 : 3) / rate
}

// AUDIOWARMER, RIPTIDE and FUMAR0LE always go through the same kind of resampler, and
// their dry sound goes with the rest of it. So one wait holds for every Mix above 0. At
// Mix 0 and on bypass the strip plays over a plain wire without a delay. The numbers are
// frames of the host, rounded from the measured delay around 2 kHz. Rounding misses it by
// a third of a frame at most. Beside a dry track that costs less than 0.1 dB up to 10 kHz.
const resampled = (s: TimingState, bypass: Binding, mix: Binding) => !!s.alignTapeAndUndertow &&
  (s[bypass] ?? bindingDefault(bypass)) < .5 && (s[mix] ?? bindingDefault(mix)) > 0

// 3.79 frames at 4x. From 80 kHz on only the lighter upper filter is left, with 2.12.
// Original HD, model 5, smooths both ways at the internal rate: 3.5 frames there, which
// makes 4.67 and 3.87 of the host.
export function warmSeconds(s: TimingState, key: KeyMap, rate: number) {
  if (!resampled(s, key.audioWarmBypass, key.audioWarmMix)) return 0
  const hd = Math.round(s[key.audioWarmModel] ?? bindingDefault(key.audioWarmModel)) === 5
  return (rate < 80000 ? hd ? 5 : 4 : hd ? 4 : 2) / rate
}

// 3.79 frames at 4x, 2.73 at the 2x that it uses from 80 kHz on
export function riptideSeconds(s: TimingState, key: KeyMap, rate: number) {
  return resampled(s, key.audioRipBypass, key.audioRipMix) ? (rate < 80000 ? 4 : 3) / rate : 0
}

// 2.73 frames at 2x. From 80 kHz on it runs at the host rate, without a filter.
export function ventSeconds(s: TimingState, key: KeyMap, rate: number) {
  return rate < 80000 && resampled(s, key.audioVentBypass, key.audioVentMix) ? 3 / rate : 0
}

// Match the deck's fixed dry offset. The motor, azimuth and flanger
// intentionally move relative to this point. DAT has its own clock.
export function tapeSeconds(s: TimingState, key: KeyMap, rate: number) {
  if (!s.alignTapeAndUndertow || (s[key.audioTapeBypass] ?? bindingDefault(key.audioTapeBypass)) >= .5 ||
      (key.audioTapeMix && (s[key.audioTapeMix] ?? 100) <= 0) || Math.round(s[key.audioTapeMachine] ?? 0) === 6) return 0
  if (Math.round(s[key.audioTapeMachine] ?? 0) >= 7) return cassette.latency / rate
  const quality = s[key.audioTapeQuality] ?? 0
  const profile = s[key.audioTapeProfile] ?? 0
  const lifted = (s[key.audioTapeMediumOff] ?? 0) >= .5
  // Both FIR wings plus one frame for interpolation. The magnetic
  // substage takes eight frames at twice the host rate.
  const deck = quality >= 1.5 ? 65 : quality >= .5 ? 33 : 8
  const head = !lifted && profile >= .5 ? 16 : 0
  const magnet = s.extraOversampling && rate < 80000 && quality < .5 && !lifted && profile < 1.5 ? 4 : 0
  return (deck + head + magnet) / rate
}

/** Effects that take up to five frames while they are on, and none on bypass or at Mix 0. */
export const lightWaits: ReadonlySet<string> = new Set<string>(['AUDIOWARMER', 'RIPTIDE', 'FUMAR0LE'] satisfies RackEffect[])
export function lightSeconds(s: TimingState, key: KeyMap, order: readonly RackEffect[], rate: number) {
  return (order.includes('AUDIOWARMER') ? warmSeconds(s, key, rate) : 0) +
    (order.includes('RIPTIDE') ? riptideSeconds(s, key, rate) : 0) +
    (order.includes('FUMAR0LE') ? ventSeconds(s, key, rate) : 0)
}

export function workletSeconds(s: TimingState, key: KeyMap, order: readonly RackEffect[], rate: number) {
  return (order.includes('Converter') ? converterSeconds(s, key, rate) : 0) +
    (order.includes('Tape') ? tapeSeconds(s, key, rate) : 0) +
    (order.includes('UNDERTOW') ? undertowSeconds(s, key, rate) : 0) +
    (order.includes('Drive') ? driveSeconds(s, key, rate) : 0) +
    lightSeconds(s, key, order, rate)
}

/** The common Master is behind the two parallel stages but it must also
 * prime its entire serial chain before swapping a live rack. */
export function rackSeconds(
  s: TimingState, key: KeyMap, order: readonly RackEffect[], rate: number, worklets: boolean,
) {
  const glue = worklets && (s[key.audioGlueMix] ?? 0) > 0 && (s[key.audioGlueBypass] ?? 0) < .5 && order.includes('Glue')
  const clock = worklets ? workletSeconds(s, key, order, rate) : 0
  const eq = order.includes('EQ') ? eqSeconds(s, key, rate) : 0
  return eq + (glue ? aheadSeconds(s[key.audioGlueLookahead]) : 0) + clock
}

export const alignmentFade = .008
// A reduced clock fades in after its own history fills. A tap after
// the converter must also wait for the end of that internal fade.
export const alignmentFill = (stageSeconds: number) => Math.max(.012, stageSeconds + alignmentFade)

/** The longest silence, in seconds, that the rooms of this channel can leave
 * between a sound and their first echo of it. Two rooms in a row add up. */
export function roomWait(s: TimingState & { audioTempo?: number }, id: TrackId, key = deviceKeys(id)) {
  const order = effectOrder(s, id)
  const read = (field: LocalKey) => s[key[field]] ?? bindingDefault(key[field])
  const on = (bypass: LocalKey, mix: LocalKey) => read(bypass) < .5 && read(mix) > 0
  let room = 0
  if (order.includes('Reverb') && on('audioReverbBypass', 'audioReverbMix')) {
    // Wait for the later ear at the crest of the modulation. These are
    // musical delays, never latency to subtract from the exported audio.
    const frame = {
      ...reverbDefaults, audioTempo: s.audioTempo ?? 120, audioRoom: read('audioRoom'),
      audioArea: read('audioArea'), audioTankModel: read('audioTankModel'), audioTankBlend: read('audioTankBlend'),
      audioPredelay: read('audioPredelay'), audioDelayBeats: read('audioDelayBeats'), audioWander: read('audioWander'),
    }
    const swing = (1 - networkShare(frame)) * frame.audioWander
    room = reverbDelay(frame) + (Math.abs(read('audioStereoOffset')) + swing) / 1000
  }
  const hole = order.includes('BLKH0LE') && on('audioHoleBypass', 'audioHoleMix') ? .001 * read('audioHolePre') : 0
  const mist = order.includes('MISTBANK') && on('audioMistBypass', 'audioMistMix')
    ? mistbankTimes({
      ...mistbank.defaults, audioTempo: s.audioTempo ?? 120, audioMistPre: read('audioMistPre'),
      audioMistClock: read('audioMistClock'), audioMistFeel: read('audioMistFeel'),
    }).pre : 0
  return hostedOrder(s, id).reduce((sum, unit) => sum + (unit.roomWait?.(s.audioTempo ?? 120) ?? 0), room + hole + mist)
}

/** Seconds spent in this channel's devices, before compensating for its peers. */
export function channelSeconds(s: TimingState, id: ChannelId, rate: number, worklets: boolean, key = deviceKeys(id)) {
  const extra = hostedOrder(s, id).reduce((n, effect) => n + effect.frames(rate, worklets), 0)
  return rackSeconds(s, key, effectOrder(s, id), rate, worklets) + extra / rate +
    (worklets ? avenueSeconds(s.avenue?.[id]?.patch, rate) : 0)
}

export function mixTiming(
  s: TimingState, floor = immediate, rate = 48000, worklets = true,
  /** Strips that a host uses as further parallel returns. */
  parallel: Readonly<Partial<Record<ChannelId, unknown>>> = {},
): MixTiming {
  let { sources, returns } = floor
  for (const { id, key, aux } of stages) {
    // Serial delays add. Parallel strips all wait for the longest.
    const wait = channelSeconds(s, id, rate, worklets, key)
    if (aux || parallel[id]) returns = Math.max(returns, wait)
    else sources = Math.max(sources, wait)
  }
  return sources === floor.sources && returns === floor.returns ? floor : { sources, returns }
}

export { afterFade, atAudioTime } from '@waterfallsim/sdk/audio/nodes'

interface DelayTap {
  line: DelayNode | undefined
  weight: GainNode
  rampEnd?: number
  from: number
  to: number
}

/** Crossfade fixed delay taps. Ramping a single delayTime changes pitch.
 * Allocate lines only for requested offsets. Native FIR paths still need
 * compensation if AudioWorklet is unavailable. */
export function delayBank(source: AudioNode) {
  const ctx = source.context
  const lead = glideLead(ctx)
  const rate = ctx.sampleRate
  const output = ctx.createGain()
  const taps = new Map<number, DelayTap>()
  function create(samples: number) {
    const line = samples ? ctx.createDelay(Math.max(.025, samples / rate + .001)) : undefined
    const weight = ctx.createGain()
    weight.gain.value = taps.size ? 0 : 1
    if (line) {
      // Preserve both channels of the delayed tail after a source stops.
      line.channelCountMode = 'explicit'
      line.channelCount = 2
      line.delayTime.value = samples / rate
      source.connect(line)
    }
    ;(line ?? source).connect(weight).connect(output)
    taps.set(samples, { line, weight, from:weight.gain.value, to:weight.gain.value })
  }
  // With no lookahead, the shared output is already a unity path.
  // Only pay for two independently weighted paths when they diverge.
  source.connect(output)
  let last = 0, previous = 0
  let start = 0, end = 0
  let initialized = false
  let closed = false
  let cancelCleanup: (() => void) | undefined
  function release(tap: DelayTap) {
    source.disconnect(tap.line ?? tap.weight)
    tap.line?.disconnect()
    tap.weight.disconnect()
  }
  function settle() {
    cancelCleanup = undefined
    // At zero delay the undelayed tap is already at unity. Reconnecting
    // the original wire before removing that tap can double a render block.
    for (const [count, tap] of taps) {
      if (count === last) continue
      release(tap)
      taps.delete(count)
    }
  }
  return {
    output,
    get seconds() { return last / rate },
    // Until the ramp begins, the old tap is still at unity. A simultaneous
    // device swap can keep that tap and revoke the pending ramp.
    get previousSeconds() { return ctx.currentTime < start ? previous / rate : undefined },
    // A replacement that has not entered the mix can start on the
    // final tap directly. Its rack owns the audible crossfade.
    move(seconds: number, stageSeconds = seconds, prime = false) {
      if (closed) return
      const target = Math.round(seconds * rate)
      const initial = !initialized
      initialized = true
      if (target === last) return
      const first = prime || initial || ctx.currentTime === 0
      cancelCleanup?.()
      if (ctx.currentTime >= start) previous = last
      last = target
      if (!taps.size) {
        // The first tap opens at unity. A cold rack can go straight to
        // its requested delay without building a throwaway dry tap.
        create(first ? target : 0)
        source.disconnect(output)
        if (first) return
      }
      if (!taps.has(target)) create(target)
      const now = ctx.currentTime + (first ? 0 : lead)
      // Fill a new delay line with real samples before changing the mix.
      // Give every sibling the same onset, even a short or zero tap.
      const fill = alignmentFill(Math.max(target / rate, stageSeconds))
      const change = first ? now : now + fill
      const finish = first ? now : change + alignmentFade
      // A second edit can arrive halfway through a crossfade. Reconstruct each tap's
      // weight at the reschedule time from the previous linear ramp. Starting again
      // from either endpoint would create a discontinuity.
      const progress = end <= start ? 1 : Math.min(1, Math.max(0, (now-start)/(end-start)))
      for (const [count, tap] of taps) {
        // A canceled tap can still be filling. Keep its history available
        // for a reversal without sending more automation for silence.
        if (count !== target && tap.from === 0 && tap.to === 0) continue
        const param = tap.weight.gain
        // With lookahead, part of the old ramp is still in the future.
        // Cancelling its endpoint would erase the entire slope up to now.
        // A second edit in the same clock step cancels even the shortened
        // endpoint at now. Reissue it as a ramp on every such edit.
        const shorten = !first && lead > 0 && (tap.rampEnd === now ||
          (now > start && now <= end && tap.from !== tap.to))
        tap.from += (tap.to-tap.from)*progress
        tap.to = +(count === target)
        param.cancelScheduledValues(now)
        if (shorten) {
          tap.rampEnd = now
          param.linearRampToValueAtTime(tap.from, now)
        } else param.setValueAtTime(first ? tap.to : tap.from, now)
        if (!first && tap.from !== tap.to) {
          param.setValueAtTime(tap.from,change)
          param.linearRampToValueAtTime(tap.to,finish)
        }
      }
      start = change
      end = finish
      if (first) settle()
      else cancelCleanup = atAudioTime(ctx, finish, settle)
    },
    close(){
      if (closed) return
      closed = true
      cancelCleanup?.()
      if (!taps.size) source.disconnect(output)
      for (const tap of taps.values()) release(tap)
      output.disconnect()
      taps.clear()
    }
  }
}
