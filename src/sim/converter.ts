import { converterKeys, type ConverterDesign } from './converter-design'
import { converterDelay, converterTables, type ConverterMeter } from './converter-kernel'
import { converterName, converterSource } from './converter-processor'
import { peakReader } from './audio-nodes'

const modules = new WeakMap<BaseAudioContext, Promise<void>>()
async function load(ctx: BaseAudioContext) {
  const url = URL.createObjectURL(new Blob([converterSource()], { type: 'text/javascript' }))
  try {
    await ctx.audioWorklet.addModule(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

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

type Reading = ConverterMeter & {
  state: 'loading' | 'active' | 'unavailable'
  spectrum(input: Float32Array, output: Float32Array): boolean
}

/** A correction on the shared Master. The permanent wire keeps the
 * input connected to the next device during startup or a worklet failure. */
export function masterConverter(source: AudioNode, target: AudioNode) {
  const ctx = source.context
  source.connect(target)
  let opening: Promise<void> | undefined
  let node: AudioWorkletNode | undefined
  let frame: ConverterDesign | undefined
  let before: ReturnType<typeof analyser> | undefined
  let after: ReturnType<typeof analyser> | undefined
  let active = false, closed = false, release = 0, watching = 0
  const last: Partial<ConverterDesign> = {}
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
    meter.input = meter.output = meter.overload = 0
  }
  function fail() {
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
      if (!modules.has(ctx)) modules.set(ctx, load(ctx))
      await modules.get(ctx)
      if (closed || !active || ctx.state === 'closed') return
      node = new AudioWorkletNode(ctx, converterName, {
        numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
        channelCountMode: 'explicit', channelCount: 2,
        processorOptions: { immediate: ctx.currentTime === 0, tables: converterTables(ctx.sampleRate) },
      })
      node.onprocessorerror = fail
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
  function update(s: ConverterDesign) {
    if (closed) return
    frame = s
    const on = s.audioConverterBypass < 0.5 && s.audioConverterMix > 0
    if (!on && active) release = ctx.currentTime + 0.04
    active = on
    if (meter.state === 'unavailable') return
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
    get meter() { return active ? meter : undefined },
    get seconds() {
      return active && node && frame && frame.audioConverterClock < 0.5 && frame.audioConverterRate < ctx.sampleRate
        ? converterDelay(ctx.sampleRate) / ctx.sampleRate : 0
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
