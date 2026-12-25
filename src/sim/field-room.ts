import { audioModule, sceneFailure } from './audio-module'
import { afterFade } from './audio-nodes'
import { fieldFrame, micKeys, type FieldArea, type FieldMix } from './field-mic-design'
import { fieldRoomProcessor, fieldRoomSource } from './field-room-processor'
import type { VoiceNodes } from './voice'

const load = audioModule(fieldRoomSource)
export type RoomState = 'off' | 'loading' | 'active' | 'unavailable'

/** One stage per scene deck. The loop and its envelope run upstream. Only the
 * Recording strip receives the result. The direct return never feeds the mics. */
export function createFieldRoom(nodes: VoiceNodes, target: GainNode) {
  const { ctx, gain, set } = nodes
  const stereo = gain(1), dry = gain(1)
  stereo.connect(dry)
  dry.connect(target)
  let quad: GainNode | undefined
  let split: ChannelSplitterNode | undefined
  let merge: ChannelMergerNode | undefined
  let fold: GainNode | undefined
  let processor: AudioWorkletNode | undefined
  let wet: GainNode | undefined
  let release: (() => void) | undefined
  const failure = sceneFailure(ctx)
  let ready: Promise<void> | undefined
  let loading = false, closed = false, on = false
  let settings: FieldMix
  let space: FieldArea | undefined
  let again = 0
  let previous: number[] = []
  const levels = new Float32Array(8)

  function input(channels: number) {
    if (channels !== 4) return stereo
    if (quad) return quad
    quad = gain(1)
    quad.channelCountMode = 'explicit'
    quad.channelCount = 4
    quad.channelInterpretation = 'discrete'
    split = ctx.createChannelSplitter(4)
    merge = ctx.createChannelMerger(2)
    fold = gain(.5)
    quad.connect(split)
    for (let i = 0; i < 4; i++) split.connect(merge, i, i % 2)
    merge.connect(fold).connect(dry)
    if (processor) quad.connect(processor, 0, 1)
    return quad
  }

  function retire() {
    release?.()
    release = undefined
    if (processor) {
      processor.onprocessorerror = null
      processor.port.onmessage = null
      processor.port.postMessage(null)
      processor.port.close()
      stereo.disconnect(processor)
      quad?.disconnect(processor)
      processor.disconnect()
      wet?.disconnect()
      processor = undefined
      wet = undefined
    }
    again = 0
    previous = []
    levels.fill(0)
  }

  function blend() {
    // Both paths begin with the same loop. Complementary gains avoid adding a
    // second dry signal at the middle of the comparison slider.
    const amount = on && wet ? settings.audioFieldRigReturn >= .5 ? 1 : Math.sin(settings.audioFieldRigMix * Math.PI / 200) ** 2 : 0
    set(dry.gain, 1 - amount, .014)
    if (wet) set(wet.gain, amount, .014)
  }

  function unavailable() {
    if (closed) return
    failure.note()
    retire()
    blend()
  }

  function start() {
    loading = true
    ready = load(ctx).then(() => {
      if (closed || !on || ctx.state === 'closed') return
      const node = new AudioWorkletNode(ctx, fieldRoomProcessor, {
        numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2],
        channelCountMode: 'max', channelInterpretation: 'discrete',
        processorOptions: fieldFrame(settings, space),
      })
      node.onprocessorerror = unavailable
      node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => { levels.set(data) }
      wet = gain(0)
      stereo.connect(node, 0, 0)
      quad?.connect(node, 0, 1)
      node.connect(wet).connect(target)
      processor = node
      blend()
    }).catch(unavailable).finally(() => { loading = false })
  }

  function update(s: FieldMix, area?: FieldArea) {
    if (closed) return
    settings = s
    space = area
    on = s.audioFieldRigEnable >= .5 && (s.audioFieldRigMix > 0 || s.audioFieldRigReturn >= .5)
    if (!on) {
      if (processor && !release) {
        blend()
        release = afterFade(ctx, .19, retire)
      }
      return
    }
    release?.()
    release = undefined
    if (!processor) {
      if (!loading && !failure.lasts) start()
      return
    }
    blend()
    if (ctx.currentTime < again) return
    again = ctx.currentTime + .02
    const room = Math.round(s.audioFieldRigSpace) === 0 ? area : undefined
    const values = micKeys.map(key => s[key])
    if (room) values.push(room.decay, room.cutoff, room.scatter, room.predelay)
    if (previous.length === values.length && values.every((v, i) => previous[i] === v)) return
    previous = values
    processor.port.postMessage(fieldFrame(s, room))
  }

  return {
    input, update, levels,
    get area() { return space },
    get ready() { return ready },
    state(): RoomState {
      if (!on) return 'off'
      if (processor) return 'active'
      return failure.lasts ? 'unavailable' : 'loading'
    },
    close() {
      if (closed) return
      closed = true
      retire()
      for (const node of [stereo, dry, quad, split, merge, fold]) node?.disconnect?.()
    },
  }
}
