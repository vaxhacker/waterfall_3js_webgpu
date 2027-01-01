import { audioModule, sceneFailure } from '@waterfallsim/sdk/audio/module'
import { converterKeys, type ConverterDesign } from '@waterfallsim/studio/scene/converter-design'
import { converterLatency, converterTables, type ConverterMeter } from '@waterfallsim/studio/scene/converter-kernel'
import { converterName, converterSource } from '@waterfallsim/studio/scene/converter-processor'
import { watchMeter } from '@waterfallsim/studio/scene/worklet-meter'
import { peakReader } from '@waterfallsim/sdk/audio/nodes'

const install = audioModule(converterSource)

// Each analyser sees both ears independently. Connecting only on demand
// keeps the stage cheap when its editor is folded or another strip is open.
function analyser(tap: AudioNode) {
  const feed = tap.connect(tap.context.createGain())
  const reader = peakReader(tap.context, feed)
  return {
    read: reader.spectrum,
    close() {
      tap.disconnect(feed)
      feed.disconnect()
    },
  }
}

type ConverterFrame = ConverterDesign & { bandlimitClock?: boolean }

type Reading = ConverterMeter & {
  state: 'loading' | 'active' | 'unavailable'
  spectrum(input: Float32Array, output: Float32Array): boolean
}

/** A correction on the shared Master. The permanent wire keeps the
 * input connected to the next device during startup or a worklet failure. */
export function masterConverter(source: AudioNode, target: AudioNode) {
  const ctx = source.context
  // The worklet adds a correction to this wire. The output analyser sees x +
  // correction, the input to the next stage. The worklet alone would show silence
  // on a perfect pass-through.
  source.connect(target)
  let opening: Promise<void> | undefined
  let node: AudioWorkletNode | undefined
  let frame: ConverterFrame | undefined
  let before: ReturnType<typeof analyser> | undefined
  let after: ReturnType<typeof analyser> | undefined
  let active = false, closed = false, release = 0, watching = 0
  let lost: (() => void) | undefined
  const last: Partial<ConverterDesign> = {}
  const failure = sceneFailure(ctx)
  const meter: Reading = {
    state: 'loading', input: 0, output: 0, overload: 0,
    spectrum(input, output) {
      if (!node || !active || closed || !target.numberOfOutputs) return false
      before ??= analyser(source)
      after ??= analyser(target)
      watching = ctx.currentTime + 0.5
      return before.read(input) && after.read(output)
    },
  }

  function unwatch() {
    before?.close()
    after?.close()
    before = after = undefined
  }
  function detach() {
    unwatch()
    if (!node) return
    source.disconnect(node)
    node.disconnect()
    node.onprocessorerror = null
    node.port.postMessage('close')
    node.port.close()
    node = undefined
    meter.valves = undefined
    meter.input = meter.output = meter.overload = 0
  }
  function fail() {
    failure.note()
    meter.state = 'unavailable'
    detach()
  }
  function apply(initial = false) {
    if (!node || !frame) return
    const now = ctx.currentTime
    for (const name of converterKeys) {
      const value = frame[name]
      if (!initial && last[name] === value) continue
      node.parameters.get(name)!.setValueAtTime(value, now)
      last[name] = value
    }
  }
  async function start() {
    try {
      await install(ctx)
      if (closed || !active || ctx.state === 'closed') return
      node = new AudioWorkletNode(ctx, converterName, {
        numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
        channelCountMode: 'explicit', channelCount: 2,
        processorOptions: {
          live: !('startRendering' in ctx), immediate: ctx.currentTime === 0,
          tables: converterTables(ctx.sampleRate, { bandlimitClock: !!frame?.bandlimitClock }),
        },
      })
      node.onprocessorerror = () => {
        fail()
        lost?.()
      }
      node.port.onmessage = (event: MessageEvent<ConverterMeter>) => {
        if (event.target === node?.port) Object.assign(meter, event.data)
      }
      apply(true)
      source.connect(node).connect(target)
      meter.state = 'active'
    } catch {
      fail()
    } finally {
      opening = undefined
    }
  }
  function update(s: ConverterFrame) {
    if (closed) return
    frame = s
    const on = s.audioConverterBypass < 0.5 && s.audioConverterMix > 0
    // The converter unwinds its correction over 8 ms (384 frames at 48 kHz). The
    // 40 ms deadline governs disconnection. Switching back on within it reuses the
    // same node, even if the correction has already reached zero.
    if (!on && active) release = ctx.currentTime + 0.04
    active = on
    if (failure.lasts) return
    if (before && (!on || ctx.currentTime > watching)) unwatch()
    if (!on && !node) return
    if (!on && ctx.currentTime >= release) return detach()
    if (node) apply()
    else if (!opening) {
      meter.state = 'loading'
      opening = start()
    }
  }
  function retire() {
    frame = undefined
    active = false
    detach()
  }
  return {
    update,
    unwatch,
    get ready() { return opening },
    /** Act when the worklet stops after it has run. `ready` tells of one that never starts. */
    whenLost(act: () => void) { lost = act },
    // Routing inspects the meter every frame, even when the panel is closed.
    // Only a display read should ask the worklet for more measurements.
    get meter() { return active ? meter : undefined },
    readMeter() {
      if (!active) return undefined
      watchMeter(node)
      return meter
    },
    get seconds() {
      return active && node && frame ? converterLatency(ctx.sampleRate,
        frame.audioConverterClock, frame.audioConverterRate, frame.audioConverterBank,
        frame.audioConverterWideHz, frame.audioConverterValve) / ctx.sampleRate : 0
    },
    retire,
    close() {
      if (closed) return
      closed = true
      retire()
      source.disconnect(target)
    },
  }
}
