import { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import { createReturnEcho } from '@waterfallsim/studio/scene/return-echo'
import { createMultitap } from '@waterfallsim/studio/scene/multitap'
import { hasTaps } from '@waterfallsim/studio/scene/multitap-design'
import { roomProcessor, type SpaceLibrary } from '@waterfallsim/studio/scene/reverb-insert'
import type { ReverbSettings } from '@waterfallsim/studio/scene/reverb-design'
import type { ReturnDesign } from '@waterfallsim/studio/scene/return-design'
import type { TapeDesign, TapeReturn } from '@waterfallsim/studio/scene/tape-design'

type Frame = ReverbSettings & ReturnDesign & { audioTempo: number; audioClockRooms?: boolean }
type Effect = 'reverb' | 'stereo' | 'multitap'
export type ReturnFrame = TapeDesign | (TapeDesign & Frame)
export type { SpaceLibrary } from '@waterfallsim/studio/scene/reverb-insert'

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
  const pauseRoom = s.audioClockRooms ? room?.pause : undefined
  const effect = taps?.update ?? room ?? createReturnEcho(nodes, gate, level, s, pending.signal)
  let retire: number | undefined
  return {
    kind, taps, room,
    get ready() { return taps?.ready ?? response },
    /** Its tank has no processor, and the return still plays. */
    get lost() { return retire === undefined && !!room?.lost() },
    play(settings: Frame, area?: AreaResponse) {
      retire = undefined
      nodes.set(gate.gain, 1, 0.009)
      nodes.set(level.gain, 1, 0.009)
      response = effect(settings, area) ?? undefined
    },
    fade() {
      if (retire === undefined) {
        // A tank fade can finish during a brief mute or bypass. In Music,
        // wait for the next audible settings before opening its replacement.
        pauseRoom?.()
        nodes.set(gate.gain, 0, 0.009)
        nodes.set(level.gain, 0, 0.009)
        retire = ctx.currentTime + nodes.lead + 0.14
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
  function close() {
    wet?.close()
    fading?.close()
    wet = fading = undefined
  }
  return {
    get ready() { return wet?.ready },
    get lost() { return !!wet?.lost },
    readTaps: () => wet?.taps?.read(),
    readValves: () => wet?.room?.readValves(),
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
