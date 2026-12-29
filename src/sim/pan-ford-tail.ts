import { afterFade } from '@waterfallsim/sdk/audio/nodes'
import { audioModule } from '@waterfallsim/studio/scene/audio-module'
import { tailProcessor, tailSource, type TailShape } from '@waterfallsim/studio/scene/pan-ford-kernel'
import { longestReturn, returnSeconds, type PanFordDesign } from '@waterfallsim/studio/scene/pan-ford-design'
import type { VoiceNodes } from '@waterfallsim/studio/scene/voice'

// PAN•FORD's echo listens behind the devices and pan of its strip and comes
// back in front of the strip's fader. It belongs to the scene and fades with it.

type TailDesign = Pick<PanFordDesign,
  'audioPanFordTail' | 'audioPanFordTailDecay' | 'audioPanFordDamp' | 'audioPanFordSync' | 'audioPanFordBeats' |
  'audioPanFordTime' | 'audioPanFordSpace' | 'audioPanFord'> & { audioTempo: number }
const shapeOf = (s: TailDesign): TailShape => ({
  spring: s.audioPanFordTail >= 0.5,
  decay: s.audioPanFordTailDecay,
  // Damping covers 5200 to 416 Hz in equal ratios. Halfway is the geometric mean,
  // about 1471 Hz.
  damp: 5200 * 0.08 ** (s.audioPanFordDamp / 100),
  time: returnSeconds(s, s.audioTempo),
})

// A held note gathers in the hall for as long as it decays. Turn a longer
// one down a little, so Tail decay changes the length more than the level.
const loudness = ({ spring, decay }: TailShape) => spring ? 0.95 : 0.62 * (6 / (6 + decay)) ** 0.35

const install = audioModule(tailSource)

/** One processor holds the whole network, so a ringing echo is one node. A
 * browser without audio worklets plays the instrument dry. */
function network(input: AudioNode, output: AudioNode, initial: TailShape) {
  const ctx = input.context
  let node: AudioWorkletNode | undefined
  let shape = initial, closed = false
  function detach() {
    if (!node) return
    input.disconnect(node)
    node.disconnect()
    node.port.postMessage('close')
    node.port.close()
    node.onprocessorerror = null
    node = undefined
  }
  async function start() {
    try {
      await install(ctx)
      if (closed || ctx.state === 'closed') return
      node = new AudioWorkletNode(ctx, tailProcessor, {
        channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2],
        processorOptions: { shape, longest: longestReturn },
      })
      node.onprocessorerror = detach
      input.connect(node).connect(output)
    } catch {
      detach()
    }
  }
  return {
    ready: start(),
    tune(next: TailShape) {
      const same = (Object.keys(next) as (keyof TailShape)[]).every(key => next[key] === shape[key])
      shape = next
      if (!same) node?.port.postMessage(next)
    },
    close() {
      closed = true
      detach()
    },
  }
}

type Room = ReturnType<typeof createRoom>
function createRoom({ ctx, gain, initialize, set }: VoiceNodes, from: AudioNode, to: AudioNode, first: TailShape, mix: number) {
  // Shut until the player lets a note through. Most notes stay dry.
  const gate = gain(0), wet = gain(0)
  from.connect(gate)
  wet.connect(to)
  const engine = network(gate, wet, first)
  const level = (shape: TailShape, mix: number) => mix / 100 * loudness(shape)
  initialize(wet.gain, level(first, mix))
  let current = first
  let opener: AudioNode | undefined
  let cancel: (() => void) | undefined
  function openWith(next: AudioNode | undefined) {
    if (opener === next) return
    opener?.disconnect(gate.gain)
    opener = next
    opener?.connect(gate.gain)
  }
  function close() {
    cancel?.()
    openWith(undefined)
    engine.close()
    from.disconnect(gate)
    gate.disconnect()
    wet.disconnect()
  }
  return {
    ready: engine.ready,
    openWith,
    /** The kind of echo is fixed, and a wild jump in time would tear the
     * sound already inside. */
    fits: (next: TailShape) => next.spring === current.spring &&
      (!next.spring || Math.abs(Math.log2(next.time / current.time)) < 0.25),
    tune(next: TailShape, mix: number) {
      current = next
      engine.tune(next)
      set(wet.gain, level(next, mix))
    },
    fade() {
      set(wet.gain, 0, 0.05)
      cancel = afterFade(ctx, 0.4, close)
    },
    close,
  }
}

/** `echo` opens the way in, note by note. */
export function createTail(nodes: VoiceNodes, from: AudioNode, to: AudioNode) {
  let room: Room | undefined
  /** When PAN•FORD last played. */
  let fed = 0
  /** Every deliberate end goes through here: Stop echo, pause and off. */
  function clear() {
    room?.fade()
    room = undefined
  }
  return {
    update(s: TailDesign, echo: AudioNode | undefined) {
      const shape = shapeOf(s), mix = s.audioPanFordSpace, now = nodes.ctx.currentTime
      if (s.audioPanFord > 0) fed = now
      // By then the last repeat is 90 dB down.
      const over = now - fed > 1.5 * shape.decay + (shape.spring ? shape.time : 0.2)
      // The spring can retune by less than a quarter octave in either direction.
      // From 1 s to 1.18 s keeps the same spring. At 1.19 s the ratio crosses
      // 2^(.25) and the room starts fresh.
      if (room && (over || !room.fits(shape))) clear()
      // With Volume at zero the last echo rings out.
      if (!room && s.audioPanFord > 0 && mix > 0) room = createRoom(nodes, from, to, shape, mix)
      room?.openWith(echo)
      room?.tune(shape, mix)
    },
    clear,
    get rings() { return !!room },
    get ready() { return room?.ready },
    close() {
      room?.close()
      room = undefined
    },
  }
}
