import { audioProcessorFailure, audioStartLimit, kernelNode } from '@waterfallsim/sdk/audio/kernel'
import { prepareCassette } from '@waterfallsim/studio/audio/cassette-block'
import { failRender, listenWorklet, renderEnd } from '@waterfallsim/sdk/audio/render'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import { glideLead } from '@waterfallsim/sdk/audio/nodes'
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

// A rack can switch off its own dry wire. Standalone callers with an
// existing external wire still receive just the correction.
export function tapeStage(source: AudioNode, target: AudioNode, id: TapeId,
  track: string = id === 'Tape' ? 'Master' : id, rack?: { route(): void }) {
  const ctx = source.context
  const lead = glideLead(ctx)
  let opening: Promise<void> | undefined
  let node: AudioWorkletNode | undefined
  let connected = false
  let cancel: (() => void) | undefined
  let closePort: (() => void) | undefined
  let frame: StageFrame | undefined
  let mix = 0
  let release = 0
  let closed = false
  const params = tapeSignalKeys.map((name) => ({ name, key: tapeKey(id, name) }))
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
    if (connected) source.disconnect(node)
    connected = false
    node.disconnect()
    node.port.onmessageerror = null
    closePort?.()
    closePort = undefined
    node = undefined
    meter.valves = undefined
    meter.inputL = meter.inputR = meter.outputL = meter.outputR = meter.cents = meter.peakL = meter.peakR = 0
    rack?.route()
  }

  function unavailable(cause?: unknown) {
    if (closed || meter.state === 'unavailable') return
    const stage = meter.state === 'active' ? 'processing failed' : 'startup failed'
    meter.state = 'unavailable'
    failRender(ctx, 'Tape')
    retire()
    rack?.route()
    audioProcessorFailure('Tape · ' + track, stage, cause)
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
    // Return mix targets keep the same lead as other scheduled sends.
    const from = initial && id === 'Tape' ? now : now + lead
    if (initial || mix !== previous.Mix) node.parameters.get('Mix')!.setValueAtTime(mix, from)
    previous.Mix = mix
  }

  async function start() {
    const stopped = () => closed || !mix || ctx.state === 'closed'
    let pending: AudioWorkletNode | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    // The page can be busy for seconds while WaterfallSim starts. Wait as long as its program may take.
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(Error('Tape startup timed out.')), audioStartLimit)
      cancel = () => reject(Error('Tape retired.'))
    })
    try {
      const [, modules] = await Promise.race([Promise.all([install(ctx), prepareCassette()]), deadline])
      if (stopped() || !frame) return
      const live = !('startRendering' in ctx)
      const unit = kernelNode(ctx, tapeProcessor, {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
        channelCount: 2,
        channelCountMode: 'explicit',
        processorOptions: {
          live, renderEnd: renderEnd(ctx),
          engaged: !live && ctx.currentTime === 0,
          cassetteQuality: quality(frame),
          extraOversampling: !!frame?.extraOversampling,
          differentialCrosstalk: !!frame?.differentialCrosstalk,
          insert: id === 'Tape',
          sumInput: id === 'Tape' && !!rack,
          stripSeed: stripTapeSeed(track),
          seed: id === 'Tape' ? 10493 : id === 'TapeA' ? 52637 : 83063,
        },
      }, modules)
      pending = unit
      // Offline processors are checked by their final ordered reply.
      // Live processors acknowledge construction and priming before connection.
      if (live) {
        const prepared = new Promise<void>((resolve, reject) => {
          unit.onprocessorerror = () => reject(Error('Tape processor failed to initialize.'))
          unit.port.onmessageerror = () => reject(Error('Tape readiness message failed.'))
          unit.port.onmessage = ({ data }) => {
            if (data === 'prepared') resolve()
            else reject(Error('Invalid Tape startup reply.'))
          }
          unit.port.postMessage('prepare')
        })
        await Promise.race([prepared, deadline])
        if (stopped() || !frame) return
      }
      node = unit
      pending = undefined
      closePort = listenWorklet<TapeMeter>(ctx, node, 'Tape', data => Object.assign(meter, data), unavailable)
      node.port.onmessageerror = unavailable
      apply(true)
      node.connect(target)
      source.connect(node)
      connected = true
      meter.state = 'active'
      rack?.route()
    } catch (error) {
      if (stopped()) return
      unavailable(error)
    } finally {
      clearTimeout(timer)
      cancel = undefined
      if (pending) {
        pending.onprocessorerror = null
        pending.port.onmessage = pending.port.onmessageerror = null
        // Even an unconnected deck can keep rendering silence in Chromium.
        // Before listenWorklet takes over, we own the stop message.
        try { pending.port.postMessage('close') } catch { /* The port may already be lost. */ }
        pending.port.close()
        pending.disconnect()
      }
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
    if (meter.state === 'unavailable') return
    if (!mix && (!node || ctx.currentTime >= release)) return retire()
    if (node) {
      try { apply() } catch (error) { unavailable(error) }
    } else if (!opening) {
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
    get connected() { return connected },
    get meter() {
      if (!mix) return undefined
      try { watchMeter(node) } catch (error) { unavailable(error) }
      return meter
    },
    get unavailable() {
      return meter.state === 'unavailable'
    },
    close() {
      closed = true
      cancel?.()
      stop()
    },
  }
}
