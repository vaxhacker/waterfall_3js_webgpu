import { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import { createReturnEcho } from '@waterfallsim/studio/scene/return-echo'
import { createMultitap } from '@waterfallsim/studio/scene/multitap'
import { hasTaps, tapKey, tapNumbers, tapTiming } from '@waterfallsim/studio/scene/multitap-design'
import { roomProcessor, type SpaceLibrary } from '@waterfallsim/studio/scene/reverb-insert'
import type { ReverbSettings } from '@waterfallsim/studio/scene/reverb-design'
import { echoTime, type ReturnDesign } from '@waterfallsim/studio/scene/return-design'
import type { TapeDesign, TapeReturn } from '@waterfallsim/studio/scene/tape-design'

type Frame = ReverbSettings & ReturnDesign & { audioTempo: number }
type Effect = 'reverb' | 'stereo' | 'multitap'
export type ReturnFrame = TapeDesign | (TapeDesign & Frame)
export type { SpaceLibrary } from '@waterfallsim/studio/scene/reverb-insert'

// Budget the first arrival and repeats down to −60 dB. Resolve this once
// when the last send closes so modulation cannot extend a tail forever.
function echoTail(s: Frame) {
  const repeats = (feedback: number) => feedback > 0 ? Math.floor(Math.log(.001) / Math.log(feedback)) : 0
  if (s.audioReturnEchoMode < .5) return echoTime(s) * (1 + repeats(s.audioReturnEchoFeedback / 100))
  let longest = 0
  for (const n of tapNumbers) {
    if (s[tapKey(n, 'Level')] <= 0) continue
    const { first, period, feedback } = tapTiming(s, n)
    longest = Math.max(longest, first + period * repeats(feedback))
  }
  return longest
}

// The fixed Return B generator stays fully wet, independently of any
// Reverb insert further down this strip or on its sources.
function branch(kind: Effect, input: AudioNode, target: AudioNode, s: Frame, switching: boolean,
  library?: SpaceLibrary) {
  const ctx = input.context
  const nodes = audioNodes(ctx)
  if (!switching) nodes.begin()
  // A live send can already be loud when bypass or mute releases.
  // Ramp its injection before the delay or convolver stores the edge.
  // At startup keep the entire first transient.
  const gate = nodes.gain(switching || ctx.currentTime > 0 ? 0 : 1)
  gate.channelCount = 2
  gate.channelCountMode = 'explicit'
  const level = nodes.gain(1)
  input.connect(gate)
  level.connect(target)
  const pending = new AbortController()
  let response: Promise<void> | undefined
  const taps = kind === 'multitap' ? createMultitap(gate, level, s) : undefined
  const room = kind === 'reverb' ? roomProcessor(nodes, gate, level, pending.signal, library) : undefined
  const effect = taps?.update ?? room ?? createReturnEcho(nodes, gate, level, s)
  let retire: number | undefined
  return {
    kind, taps, room,
    get fading() { return retire !== undefined },
    get release() { return ctx.currentTime + nodes.lead + .14 },
    get ready() { return taps?.ready ?? response },
    play(settings: Frame, area?: AreaResponse) {
      retire = undefined
      nodes.set(gate.gain, 1, 0.009)
      nodes.set(level.gain, 1, 0.009)
      response = effect(settings, area) ?? undefined
    },
    fade() {
      if (retire === undefined) {
        nodes.set(gate.gain, 0, 0.009)
        nodes.set(level.gain, 0, 0.009)
        retire = this.release
      }
      return ctx.currentTime >= retire
    },
    close() {
      pending.abort()
      taps?.close()
      nodes.stop()
      input.disconnect(gate)
      gate.disconnect()
      level.disconnect()
    },
  }
}

// Allocate the wet path on its first open send. Avoid keeping a second
// convolver, long tail and delay bank alive on every silent scene.
export function returnStage(id: TapeReturn, input: AudioNode, target: AudioNode, library?: SpaceLibrary) {
  let wet: ReturnType<typeof branch> | undefined
  let fading: typeof wet
  let until = 0
  function close() {
    until = 0
    wet?.close()
    fading?.close()
    wet = fading = undefined
  }
  return {
    get ready() { return wet?.ready },
    readTaps: () => wet?.taps?.read(),
    readValves: () => wet?.room?.readValves(),
    ringing(s: ReturnFrame, tail: boolean) {
      if (!tail || !wet || wet.fading || !('audioReturnEchoBypass' in s) || s.audioReturnEchoBypass >= .5 ||
          wet.kind !== (s.audioReturnEchoMode >= .5 ? 'multitap' : 'stereo')) {
        until = 0
        return false
      }
      until ||= wet.release + echoTail(s)
      return input.context.currentTime < until
    },
    update(s: ReturnFrame, open: boolean, area?: AreaResponse) {
      if (fading?.fade()) {
        fading.close()
        fading = undefined
      }
      if (open && 'audioReturnEchoBypass' in s &&
        (id === 'TapeA' ? s.audioReturnEchoBypass : s.audioReturnReverbBypass) < 0.5) {
        const kind = id === 'TapeB' ? 'reverb' : s.audioReturnEchoMode >= 0.5 ? 'multitap' : 'stereo'
        // Silent patterns are still fully wet. Never route the input
        // straight to tape when all sixteen levels are down.
        if (kind === 'multitap' && !hasTaps(s)) {
          if (wet?.fade()) close()
          return true
        }
        if (wet && wet.kind !== kind) {
          // Reuse the outgoing branch if modulation reverses the switch
          // during its fade. Never keep more than one copy of either mode.
          // On a quick stereo → multitap → stereo change, the first delay may
          // still hold repeats. play() cancels its retirement. A fresh delay would
          // have to fill for a whole echo interval.
          const old = wet
          wet = fading
          fading = old
          fading.fade()
        }
        wet ??= branch(kind, input, target, s, !!fading, library)
        wet.play(s, area)
        return true
      }
      if (wet?.fade()) close()
      return false
    },
    close,
  }
}
