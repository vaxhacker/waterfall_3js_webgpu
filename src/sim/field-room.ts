import { audioProcessorFailure, kernelNode } from '@waterfallsim/sdk/audio/kernel'
import { failRender } from '@waterfallsim/sdk/audio/render'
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
  let stereoConnected = false, quadConnected = false
  let release: (() => void) | undefined
  const failure = sceneFailure(ctx)
  let ready: Promise<void> | undefined
  let impulse = false
  let loading = false, closed = false, on = false
  // Whether the recording has played without the mics.
  let played = false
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
    if (processor) {
      try {
        quad.connect(processor, 0, 1)
        quadConnected = true
      } catch (cause) {
        unavailable('quad input failed', cause)
      }
    }
    return quad
  }

  function retire() {
    release?.()
    release = undefined
    if (processor) {
      processor.onprocessorerror = null
      processor.port.onmessage = null
      processor.port.onmessageerror = null
      try {
        processor.port.postMessage(null)
      } catch (cause) {
        audioProcessorFailure('Field Room', 'could not close processor', cause)
      }
      processor.port.close()
      if (stereoConnected) stereo.disconnect(processor)
      if (quadConnected) quad?.disconnect(processor)
      stereoConnected = quadConnected = false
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
    if ('startRendering' in ctx && ctx.currentTime === 0) {
      // Offline startup follows the mute at the same sample. Do not ramp
      // from silence or keep the earlier mute event over the first attack.
      dry.gain.cancelScheduledValues(0)
      nodes.initialize(dry.gain, 1 - amount)
      if (wet) nodes.initialize(wet.gain, amount)
      return
    }
    set(dry.gain, 1 - amount, .014)
    if (wet) set(wet.gain, amount, .014)
  }

  // A selected mic rig owns both sides of the comparison slider. Cancel
  // pending dry ramps too, so a previous bypass cannot reopen this feed.
  function muteDry() {
    dry.gain.cancelScheduledValues(ctx.currentTime)
    nodes.initialize(dry.gain, 0)
    dry.gain.setValueAtTime(0, ctx.currentTime)
  }

  function unavailable(stage: string, cause: unknown) {
    if (closed || ctx.state === 'closed') return
    if (on) {
      failure.note()
      muteDry()
      failRender(ctx, 'Field Room')
    }
    retire()
    if (on) audioProcessorFailure('Field Room', stage + '. Recording muted.', cause)
  }

  function start() {
    loading = true
    ready = Promise.all([load(ctx), prepareStudioBlock()]).then(([, module]) => {
      if (closed || !on || ctx.state === 'closed') return
      const frame = fieldFrame(settings, space)
      const node = kernelNode(ctx, fieldRoomProcessor, {
        numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2],
        channelCountMode: 'max', channelInterpretation: 'discrete',
        processorOptions: { ...frame, live: !('startRendering' in ctx) },
      }, { block: module })
      processor = node
      node.onprocessorerror = event => {
        if (processor === node) unavailable('processor stopped', event)
      }
      node.port.onmessageerror = event => {
        if (processor === node) unavailable('could not read processor response', event)
      }
      node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
        levels.set(data)
        lastReading = ctx.currentTime
      }
      wet = gain(0)
      stereo.connect(node, 0, 0)
      stereoConnected = true
      if (quad) {
        quad.connect(node, 0, 1)
        quadConnected = true
      }
      node.connect(wet).connect(target)
      impulse = !!frame.space.paths?.some(tap => tap.gain > 0)
      blend()
    }).catch(cause => unavailable('startup failed', cause)).finally(() => { loading = false })
  }

  function update(s: FieldMix, area?: FieldArea) {
    if (closed) return
    settings = s
    space = area
    const wasOn = on
    on = s.audioFieldRigEnable >= .5 && s.audioFieldRigMix > 0
    if (!on) {
      played = true
      if (wasOn) blend()
      if (processor && !release) {
        release = afterFade(ctx, .19, retire)
      }
      return
    }
    release?.()
    release = undefined
    if (!processor) {
      // A recording that sounds already goes on until the mics can take over, and then
      // both fade together. One that begins with them waits in silence, as does a failed one.
      if (!wasOn && !(played && ctx.currentTime && !failure.lasts)) muteDry()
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
    try {
      processor.port.postMessage(frame ?? fieldFrame(s, room))
    } catch (cause) {
      return unavailable('could not send microphone settings', cause)
    }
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
