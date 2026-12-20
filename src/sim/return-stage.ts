import { audioNodes, noiseBuffer } from './audio-nodes'
import type { AreaResponse } from './environmental-acoustics'
import { createReturnEcho } from './return-echo'
import { createMultitap } from './multitap'
import { hasTaps } from './multitap-design'
import { createReverb } from './reverb'
import type { ReverbSettings } from './reverb-design'
import type { ReturnDesign } from './return-design'
import type { TapeDesign, TapeReturn } from './tape-design'

type Frame = ReverbSettings & ReturnDesign & { audioTempo: number }
type Effect = 'reverb' | 'stereo' | 'multitap'
export type ReturnFrame = TapeDesign | (TapeDesign & Frame)
export interface SpaceLibrary {
  gorge: AudioBuffer
  read: (file: string) => Promise<AudioBuffer>
  rooms: Map<number, Promise<AudioBuffer>>
}

// Preserve the studio's immutable impulse cache. Each B owns its own
// predelay, convolution, feedback, geometry and disposable oscillators.
// The output can feed Room, but Room never connects back to this branch.
function branch(kind: Effect, input: AudioNode, target: AudioNode, s: Frame, switching: boolean,
  library?: SpaceLibrary) {
  const ctx = input.context
  const nodes = audioNodes(ctx)
  // Ramp the new injection. A level fade alone would leave a sudden
  // entrance written into history, heard much later at the delayed head.
  const gate = nodes.gain(switching || (kind === 'multitap' && ctx.currentTime > 0) ? 0 : 1)
  gate.channelCount = 2
  gate.channelCountMode = 'explicit'
  const level = nodes.gain(1)
  input.connect(gate)
  level.connect(target)
  const pending = new AbortController()
  function space() {
    // A standalone mixer has no asset loader. Use its synthesized gorge
    // for measured rooms too, as when a studio recording is unavailable.
    const gorge = library?.gorge ?? noiseBuffer(ctx, true)
    const play = createReverb(nodes, gate, level, gorge, library?.read ?? (async () => gorge),
      pending.signal, library?.rooms)
    return (settings: Frame, area?: AreaResponse) => play(settings, area, true)
  }
  const taps = kind === 'multitap' ? createMultitap(gate, level, s) : undefined
  const effect = taps?.update ?? (kind === 'reverb' ? space() : createReturnEcho(nodes, gate, level, s))
  let retire: number | undefined
  return {
    kind, taps,
    play(settings: Frame, area?: AreaResponse) {
      retire = undefined
      nodes.set(gate.gain, 1, 0.009)
      nodes.set(level.gain, 1, 0.009)
      effect(settings, area)
    },
    fade() {
      if (retire === undefined) {
        nodes.set(gate.gain, 0, 0.009)
        nodes.set(level.gain, 0, 0.009)
        retire = ctx.currentTime + 0.14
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
    get ready() { return wet?.taps?.ready },
    readTaps: () => wet?.taps?.read(),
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
