import { kernelNode } from '@waterfallsim/sdk/audio/kernel'
import { prepareCassette } from '@waterfallsim/studio/audio/cassette-block'
import { failRender, listenWorklet, renderEnd } from '@waterfallsim/sdk/audio/render'
import { audioModule, sceneFailure } from '@waterfallsim/sdk/audio/module'
import { glideLead } from '@waterfallsim/sdk/audio/nodes'
import { logger } from '@waterfallsim/studio/scene/event-log'
import {tapeSignalKeys, tapeKey, type TapeDesign, type TapeId} from '@waterfallsim/studio/scene/tape-design'
import type { TapeFrame, TapeMeter } from '@waterfallsim/studio/scene/tape-kernel'
import { tapeProcessor, tapeSource } from '@waterfallsim/studio/scene/tape-processor'
import { watchMeter } from '@waterfallsim/studio/scene/worklet-meter'

/** The dials, and what a host chooses once. See TapeOptions.extraOversampling. */
type StageFrame = TapeDesign & { extraOversampling?: boolean; differentialCrosstalk?: boolean }
export type TapeReading = TapeMeter & { state: 'loading' | 'active' | 'unavailable' }

const install = audioModule(tapeSource)

export function stripTapeSeed(track: string) {
  // Names survive insert reordering and newly added strips. Keep the old
  // generator untouched until the user explicitly chooses Per strip.
  let x = 10493
  for (let i = 0; i < track.length; i++) x = Math.imul(x ^ track.charCodeAt(i), 16777619)
  return x | 1
}

// Inserts send a correction to an already connected bus. A return
// contributes only the processed signal. Live playback can keep the dry path
// after a failure. An export must report it before handing off the file.
export function tapeStage(source: AudioNode, target: AudioNode, id: TapeId, track: string = id === 'Tape' ? 'Master' : id) {
  const ctx = source.context
  const lead = glideLead(ctx)
  let opening: Promise<void> | undefined
  let node: AudioWorkletNode | undefined
  let closePort: (() => void) | undefined
  let frame: StageFrame | undefined
  let mix = 0
  let release = 0
  let closed = false
  const params = tapeSignalKeys.map((name) => ({ name, key: tapeKey(id, name) }))
  const previous: Partial<TapeFrame> = {}
  const failure = sceneFailure(ctx)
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
    closePort?.()
    closePort = undefined
    node = undefined
    meter.valves = undefined
    meter.inputL = meter.inputR = meter.outputL = meter.outputR = meter.cents = meter.peakL = meter.peakR = 0
  }

  function unavailable(cause?: unknown) {
    if (!closed && !('startRendering' in ctx) && meter.state !== 'unavailable')
      logger('Sound').warn('The tape effect stopped. The sound goes on without it', cause)
    failure.note()
    meter.state = 'unavailable'
    retire()
  }

  function quality(s: StageFrame) {
    const machine = Math.round(s[tapeKey(id, 'Machine')])
    return machine >= 7 && machine <= 12 ? (s[tapeKey(id, 'ShellRate')] >= .5 ? 8 : 4) : 0
  }
  let lastQuality = 0

  // Let the audio kernel smooth continuously between these k-rate targets.
  function apply(initial = false) {
    if (!node || !frame) return
    const now = ctx.currentTime
    const next = quality(frame)
    // Avoid allocating the wrap rings on every reel. This optional hint
    // never substitutes for the scheduled Machine and ShellRate values.
    if (!initial && next && next !== lastQuality) node.port.postMessage(next === 8 ? 'prime8' : 'prime4')
    lastQuality = next
    for (const { name, key } of params) {
      const value = frame[key]
      if (!initial && value === previous[name]) continue
      node.parameters.get(name)!.setValueAtTime(value, now)
      previous[name] = value
    }
    // The tape of a return crosses with the wire it replaces, which has the lead.
    const from = initial && id === 'Tape' ? now : now + lead
    if (initial || mix !== previous.Mix) node.parameters.get('Mix')!.setValueAtTime(mix, from)
    previous.Mix = mix
  }

  async function start() {
    try {
      const [, modules] = await Promise.all([install(ctx), prepareCassette()])
      if (closed || !mix || !frame || ctx.state === 'closed') return
      node = kernelNode(ctx, tapeProcessor, {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
        channelCount: 2,
        channelCountMode: 'explicit',
        processorOptions: {
          live: !('startRendering' in ctx), renderEnd: renderEnd(ctx),
          cassetteQuality: quality(frame),
          extraOversampling: !!frame?.extraOversampling,
          differentialCrosstalk: !!frame?.differentialCrosstalk,
          insert: id === 'Tape',
          stripSeed: stripTapeSeed(track),
          seed: id === 'Tape' ? 10493 : id === 'TapeA' ? 52637 : 83063,
        },
      }, modules)
      closePort = listenWorklet<TapeMeter>(ctx, node, 'Tape', data => Object.assign(meter, data), unavailable)
      source.connect(node).connect(target)
      apply(true)
      meter.state = 'active'
    } catch (error) {
      if (closed || !mix || ctx.state === 'closed') return
      failRender(ctx, 'Tape')
      unavailable(error)
    } finally {
      opening = undefined
    }
  }

  function update(s: StageFrame, amount: number) {
    if (closed) return
    frame = s
    // Mix reaches the worklet after lead. From full scale its bypass fade falls as
    // exp(−t / 12 ms) until the kernel zeros it below 10⁻⁶. That takes 12 ln(10⁶)
    // ≈ 165.8 ms, or 7,958 frames at 48 kHz. The 180 ms grace period starts once,
    // even if every update still reads zero.
    if (!amount && mix) release = ctx.currentTime + lead + 0.18
    mix = amount
    if (failure.lasts) return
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
