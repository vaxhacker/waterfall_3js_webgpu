import { glueKeys, type GlueDesign } from './glue-design'
import { processorName, processorSource, type GlueMeter } from './glue-processor'

export type KeyReader = (source: number) => number | undefined
export type GlueReading = GlueMeter & { state: 'loading' | 'active' | 'waiting' | 'unavailable' }
const modules = new WeakMap<BaseAudioContext, Promise<void>>()

async function load(ctx: BaseAudioContext) {
  const url = URL.createObjectURL(new Blob([processorSource()], { type: 'text/javascript' }))
  try {
    await ctx.audioWorklet.addModule(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** The dry signal already goes straight to the safety limiter. A single
 * optional insert adds a synchronized stereo correction on that same bus. */
export function busGlue(source: AudioNode, limiter: AudioNode, read?: KeyReader) {
  const ctx = source.context
  let node: AudioWorkletNode | undefined
  let opening: Promise<void> | undefined
  let frame: GlueDesign | undefined
  let offSince = 0
  let failed = false
  let closed = false
  const reading: GlueReading = { state: 'loading', reduction: 0, match: 0, input: 0 }
  const last: Partial<GlueDesign> = {}

  function detach() {
    if (node) {
      source.disconnect(node)
      node.disconnect()
      node.port.postMessage('close')
      node.port.close()
      node.onprocessorerror = null
      node = undefined
    }
    reading.reduction = reading.match = reading.input = 0
  }

  function unavailable() {
    failed = true
    reading.state = 'unavailable'
    detach()
  }

  function apply(s: GlueDesign, initial = false) {
    const now = ctx.currentTime
    const params = node!.parameters
    for (const key of glueKeys) {
      const value = s[key]
      if (!initial && value === last[key]) continue
      const param = params.get(key)!
      if (initial || key === 'audioGlueSource') param.setValueAtTime(value, now)
      else param.setTargetAtTime(value, now, 0.008)
      last[key] = value
    }
    const external = s.audioGlueSource !== 0
    const level = external ? read?.(s.audioGlueSource) : undefined
    reading.state = external && level === undefined ? 'waiting' : 'active'
    if (external) {
      // Only a scalar crosses contexts. A hidden page or a disconnected
      // source must not pin the gain down indefinitely.
      const param = params.get('detector')!
      param.cancelScheduledValues(now)
      param.setValueAtTime(level ?? -1, now)
      if (level !== undefined) param.setValueAtTime(-1, now + 0.5)
    }
  }

  async function start() {
    try {
      if (!modules.has(ctx)) modules.set(ctx, load(ctx))
      await modules.get(ctx)
      if (closed || !frame?.audioGlueMix || ctx.state === 'closed') return
      node = new AudioWorkletNode(ctx, processorName, {
        numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
        channelCount: 2, channelCountMode: 'explicit',
      })
      node.onprocessorerror = unavailable
      node.port.onmessage = (e: MessageEvent<GlueMeter>) => {
        if (e.target === node?.port) Object.assign(reading, e.data)
      }
      source.connect(node).connect(limiter)
      apply(frame, true)
    } catch {
      unavailable()
    } finally {
      opening = undefined
    }
  }

  function update(s: GlueDesign) {
    if (closed || failed) return
    const on = s.audioGlueMix > 0
    // A caller may reuse its live modulation frame. Compare the parameters
    // last sent to the processor, not the potentially mutated frame.
    if (!on && node && last.audioGlueMix) offSince = ctx.currentTime
    frame = s
    if (!on && (!node || ctx.currentTime - offSince > 0.14)) {
      if (node) detach()
      return
    }
    if (node) apply(s)
    else if (!opening) {
      reading.state = 'loading'
      opening = start()
    }
  }

  function retire() {
    frame = undefined
    detach()
  }

  return {
    update,
    retire,
    get ready() { return opening },
    get meter() { return frame?.audioGlueMix ? reading : undefined },
    close() {
      closed = true
      retire()
    },
  }
}
