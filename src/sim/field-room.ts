import { watchMeter } from '@waterfallsim/studio/scene/worklet-meter'
import { audioModule, sceneFailure } from '@waterfallsim/sdk/audio/module'
import { afterFade } from '@waterfallsim/sdk/audio/nodes'
import { fieldFrame, followsScene, sceneIR, micKeys, type FieldArea, type FieldMix } from '@waterfallsim/studio/scene/field-mic-design'
import { prepareStudioBlock } from '@waterfallsim/studio/audio/field/block'
import { fieldRoomProcessor, fieldRoomSource } from '@waterfallsim/studio/audio/field/room-processor'
import type { VoiceNodes } from '@waterfallsim/studio/scene/voice'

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
  let impulse = false
  let loading = false, closed = false, on = false
  let settings: FieldMix
  let space: FieldArea | undefined
  let again = 0
  let previous: number[] = []
  const levels = new Float32Array(8)
  let lastReading = -Infinity

  function input(channels: number) {
    if (channels !== 4) return stereo
    if (quad) return quad
    quad = gain(1)
    // Keep front left, front right, rear left and rear right separate until the pickup
    // matrix in audio/field/pickup.ts. Only the direct comparison path averages front
    // and rear on each side. The worklet gets all four channels on input 1.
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
    impulse = false
    again = 0
    previous = []
    levels.fill(0)
  }

  function blend() {
    // Both paths begin with the same loop. Complementary gains avoid adding a
    // second dry signal at the middle of the comparison slider.
    const amount = on && wet ? Math.sin(settings.audioFieldRigMix * Math.PI / 200) ** 2 : 0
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
    ready = Promise.all([load(ctx), prepareStudioBlock()]).then(([, module]) => {
      if (closed || !on || ctx.state === 'closed') return
      const frame = fieldFrame(settings, space)
      const create = (block?: WebAssembly.Module) => new AudioWorkletNode(ctx, fieldRoomProcessor, {
        numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2],
        channelCountMode: 'max', channelInterpretation: 'discrete',
        processorOptions: { ...frame, live: !('startRendering' in ctx), block },
      })
      let node: AudioWorkletNode
      try {
        node = create(module)
      } catch (error) {
        // Some hosts can compile a module but cannot clone it into a worklet.
        if (!module) throw error
        node = create()
      }
      node.onprocessorerror = unavailable
      node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
        levels.set(data)
        lastReading = ctx.currentTime
      }
      wet = gain(0)
      stereo.connect(node, 0, 0)
      quad?.connect(node, 0, 1)
      node.connect(wet).connect(target)
      processor = node
      impulse = !!frame.space.paths?.some(tap => tap.gain > 0)
      blend()
    }).catch(unavailable).finally(() => { loading = false })
  }

  function update(s: FieldMix, area?: FieldArea) {
    if (closed) return
    settings = s
    space = area
    on = s.audioFieldRigEnable >= .5 && s.audioFieldRigMix > 0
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
    const room = followsScene(s.audioFieldRigSpace) ? area : undefined
    const frame = Math.round(s.audioFieldRigSpace) === sceneIR ? fieldFrame(s, room) : undefined
    const values = micKeys.map(key => s[key])
    if (room) values.push(room.decay, room.cutoff, room.scatter, room.predelay)
    if (frame?.space.paths) for (const tap of frame.space.paths) values.push(tap.delay, tap.gain, tap.pan)
    if (previous.length === values.length && values.every((v, i) => previous[i] === v)) return
    previous = values
    processor.port.postMessage(frame ?? fieldFrame(s, room))
    impulse = !!frame?.space.paths?.some(tap => tap.gain > 0)
  }

  return {
    input, update,
    get levels() {
      if (on && processor) watchMeter(processor)
      if (ctx.currentTime - lastReading > .4) levels.fill(0)
      return levels
    },
    get impulse() { return on && impulse },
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
