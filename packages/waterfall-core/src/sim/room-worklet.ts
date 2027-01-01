import { audioModule, sceneFailure } from '@waterfallsim/sdk/audio/module'
import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { afterFade } from '@waterfallsim/studio/scene/audio-timing'
import { stripProcessor } from '@waterfallsim/studio/scene/strip-worklet'
import { roomNetwork, type RoomFrame } from '@waterfallsim/studio/scene/room-network'
import type { ReverbSettings } from '@waterfallsim/studio/scene/reverb-design'

const name = 'cascade-room-network'
export const roomSource = () => stripProcessor(name, roomNetwork.toString())
const load = audioModule(roomSource)

// Only the fully wet signal goes through this processor. The existing rack
// still owns the dry wire, scene reflections, stereo width and level.
export function movingRoom(nodes: ReturnType<typeof audioNodes>, source: AudioNode, sink: AudioNode,
  impulse: GainNode, signal: AbortSignal, onProcessorFailure?: () => void) {
  const { ctx, gain, set, initialize } = nodes
  const level = gain(0)
  level.connect(sink)
  const failure = sceneFailure(ctx)
  let unit: AudioWorkletNode | undefined
  let pending: Promise<void> | undefined
  let cancel: (() => void) | undefined
  let target = 0
  let frame: RoomFrame | undefined
  function balance() {
    const on = unit && frame
    const adjust = ctx.currentTime ? set : initialize
    adjust(impulse.gain, on ? 0 : target)
    adjust(level.gain, on ? target : 0)
  }
  function close() {
    cancel?.()
    cancel = undefined
    if (!unit) return
    unit.onprocessorerror = null
    source.disconnect(unit)
    unit.disconnect()
    unit.port.postMessage('close')
    unit.port.close()
    unit = undefined
  }
  signal.addEventListener('abort', () => { close(); level.disconnect() }, { once: true })
  function failed() {
    failure.note()
    if (frame && !signal.aborted) onProcessorFailure?.()
    close()
    balance()
  }
  function create() {
    if (signal.aborted || !frame) return
    unit = new AudioWorkletNode(ctx, name, {
      channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2], processorOptions: frame,
    })
    unit.onprocessorerror = failed
    source.connect(unit).connect(level)
    balance()
  }
  return (s: ReverbSettings & { denseRoomDiffusion?: boolean }, program: RoomFrame['program'] | undefined, seconds: number, amount: number) => {
    target = amount
    if (!program || !amount) {
      frame = undefined
      balance()
      if (unit && !cancel) cancel = afterFade(ctx, .25, close)
      return
    }
    cancel?.()
    cancel = undefined
    const { audioSize, audioDamping, audioDiffusion, audioEarly, audioWander, audioWanderRate } = s
    if (!frame || frame.program !== program || frame.seconds !== seconds || frame.audioSize !== audioSize ||
        frame.audioDamping !== audioDamping || frame.audioDiffusion !== audioDiffusion || frame.audioEarly !== audioEarly ||
        frame.audioWander !== audioWander || frame.audioWanderRate !== audioWanderRate) {
      frame = { program, seconds, denseRoomDiffusion: !!s.denseRoomDiffusion, audioSize, audioDamping, audioDiffusion, audioEarly, audioWander, audioWanderRate }
      unit?.port.postMessage(frame)
    }
    balance()
    if (!unit && !pending && !failure.lasts) {
      pending = load(ctx).then(create).catch(failed).finally(() => { pending = undefined })
    }
    return pending
  }
}
