import { logger } from './event-log'
import {headKeys, tapeKey, type TapeDesign, type TapeId} from './tape-design'
import type { TapeFrame, TapeMeter } from './tape-kernel'
import { tapeProcessor, tapeSource } from './tape-processor'
import { watchMeter } from './worklet-meter'

export type TapeReading = TapeMeter & { state: 'loading' | 'active' | 'unavailable' }
const modules = new WeakMap<BaseAudioContext, Promise<void>>()

async function install(ctx: BaseAudioContext) {
  const url = URL.createObjectURL(new Blob([tapeSource()], { type: 'text/javascript' }))
  try {
    await ctx.audioWorklet.addModule(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

// The master sends a correction to an already connected bus. A return
// contributes only the processed signal. Failure leaves the original path.
export function tapeStage(source: AudioNode, target: AudioNode, id: TapeId) {
  const ctx = source.context
  let opening: Promise<void> | undefined
  let node: AudioWorkletNode | undefined
  let frame: TapeDesign | undefined
  let mix = 0
  let release = 0
  let closed = false
  const params = headKeys.map((name) => ({ name, key: tapeKey(id, name) }))
  const previous: Partial<TapeFrame> = {}
  const meter: TapeReading = {
    state: 'loading',
    inputL: 0,
    inputR: 0,
    outputL: 0,
    outputR: 0,
    peakL: 0,
    peakR: 0,
    cents: 0,
  }

  function retire() {
    if (!node) return
    source.disconnect(node)
    node.disconnect()
    node.port.postMessage('close')
    node.port.close()
    node.onprocessorerror = null
    node = undefined
    meter.inputL = meter.inputR = meter.outputL = meter.outputR = meter.cents = meter.peakL = meter.peakR = 0
  }

  function unavailable(cause?: unknown) {
    if (!closed && meter.state !== 'unavailable') logger('Sound').warn('The tape effect stopped. The sound goes on without it', cause)
    meter.state = 'unavailable'
    retire()
  }

  // Let the audio kernel smooth continuously between these k-rate targets.
  function apply(initial = false) {
    if (!node || !frame) return
    const now = ctx.currentTime
    for (const { name, key } of params) {
      const value = frame[key]
      if (!initial && value === previous[name]) continue
      node.parameters.get(name)!.setValueAtTime(value, now)
      previous[name] = value
    }
    if (initial || mix !== previous.Mix) node.parameters.get('Mix')!.setValueAtTime(mix, now)
    previous.Mix = mix
  }

  async function start() {
    try {
      if (!modules.has(ctx)) modules.set(ctx, install(ctx))
      await modules.get(ctx)
      if (closed || !mix || ctx.state === 'closed') return
      node = new AudioWorkletNode(ctx, tapeProcessor, {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
        channelCount: 2,
        channelCountMode: 'explicit',
        processorOptions: {
          live: !('startRendering' in ctx),
          insert: id === 'Tape',
          seed: id === 'Tape' ? 10493 : id === 'TapeA' ? 52637 : 83063,
        },
      })
      node.onprocessorerror = () => unavailable()
      node.port.onmessage = (e: MessageEvent<TapeMeter>) => {
        if (e.target === node?.port) Object.assign(meter, e.data)
      }
      source.connect(node).connect(target)
      apply(true)
      meter.state = 'active'
    } catch (error) {
      unavailable(error)
    } finally {
      opening = undefined
    }
  }

  function update(s: TapeDesign, amount: number) {
    if (closed) return
    frame = s
    if (!amount && mix) release = ctx.currentTime + 0.18
    mix = amount
    if (meter.state === 'unavailable') return
    if (!mix && (!node || ctx.currentTime >= release)) return retire()
    if (node) apply()
    else if (!opening) {
      meter.state = 'loading'
      opening = start()
    }
  }

  function stop() {
    mix = 0
    frame = undefined
    retire()
  }
  return {
    update,
    stop,
    get ready() {
      return opening
    },
    get state() { return mix ? meter.state : undefined },
    get meter() {
      if (!mix) return undefined
      watchMeter(node)
      return meter
    },
    get unavailable() {
      return meter.state === 'unavailable'
    },
    close() {
      closed = true
      stop()
    },
  }
}
