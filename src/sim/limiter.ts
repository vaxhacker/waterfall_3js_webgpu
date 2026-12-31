import { limiterReadings } from '@waterfallsim/studio/audio/peak-limiter'
import { audioModule, sceneFailure } from '@waterfallsim/sdk/audio/module'
import { limiter, type LimiterDesign } from '@waterfallsim/studio/scene/limiter-design'
import {
  limiterAhead, limiterKeys, limiterName, limiterSource, type LimiterMeter, type LimiterOptions,
} from '@waterfallsim/studio/scene/limiter-processor'

type Reading = LimiterMeter & { state: 'loading' | 'active' | 'unavailable' }

const install = audioModule(limiterSource)

import { outputGuardCurve } from '@waterfallsim/studio/audio/output-guard'
export { guardKnee, outputGuardCurve } from '@waterfallsim/studio/audio/output-guard'

export function createOutputGuard(ctx: BaseAudioContext) {
  const guard = ctx.createWaveShaper()
  guard.curve = outputGuardCurve()
  return guard
}

/** Both the delayed and bypass paths feed one stable stereo destination.
 * The mixer owns recording and playback protection downstream. */
export function masterLimiter(source: AudioNode, destination: AudioNode) {
  const ctx = source.context
  source.connect(destination)
  const reading: Reading = { state: 'loading', ...limiterReadings() }
  const previous: Partial<LimiterDesign> = {}
  const failure = sceneFailure(ctx)
  let node: AudioWorkletNode | undefined
  let opening: Promise<void> | undefined
  let frame: (LimiterDesign & LimiterOptions) | undefined
  let active = false, closed = false, through = false, release = 0

  function detach() {
    if (!node) return
    // The direct route also covers a failed load. Restore it before
    // taking down a live processor, including on processorerror.
    // An incomplete worklet can throw while we set its first controls.
    // Web Audio throws again if we disconnect an edge that was never made.
    if (through) {
      source.connect(destination)
      source.disconnect(node)
      through = false
    }
    node.disconnect()
    node.onprocessorerror = null
    node.port.postMessage('close')
    node.port.close()
    node = undefined
    Object.assign(reading, limiterReadings())
  }
  function fail() {
    failure.note()
    reading.state = 'unavailable'
    detach()
  }
  function apply(initial: boolean) {
    if (!node || !frame) return
    const now = ctx.currentTime
    for (const key of limiterKeys) {
      const value = frame[key] ?? limiter.defaults[key]
      if (!initial && previous[key] === value) continue
      const param = node.parameters.get(key)
      if (!param) throw Error(`Missing limiter control ${key}`)
      param.setValueAtTime(value, now)
      previous[key] = value
    }
  }
  async function start() {
    try {
      await install(ctx)
      if (closed || !active || ctx.state === 'closed') return
      node = new AudioWorkletNode(ctx, limiterName, {
        numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
        channelCountMode: 'explicit', channelCount: 2,
        // A host makes this choice once, before the limiter is first switched on.
        processorOptions: {
          immediate: ctx.currentTime === 0, limiterCountsMainCut: !!frame?.limiterCountsMainCut,
          limiterRecoversInGaps: !!frame?.limiterRecoversInGaps,
        },
      })
      node.onprocessorerror = fail
      node.port.onmessage = (e: MessageEvent<LimiterMeter>) => {
        if (e.target === node?.port) Object.assign(reading, e.data)
      }
      apply(true)
      node.connect(destination)
      source.connect(node)
      through = true
      // The limiter carries the entire crossfade, including its dry
      // end. A second copy here would defeat the ceiling.
      source.disconnect(destination)
      reading.state = 'active'
    } catch {
      fail()
    } finally {
      opening = undefined
    }
  }
  function update(s: LimiterDesign & LimiterOptions) {
    if (closed) return
    frame = s
    const on = s.audioLimiterBypass < 0.5
    if (!on && active) release = ctx.currentTime + 0.14
    active = on
    if (failure.lasts) return
    if (!on && (!node || ctx.currentTime >= release)) return detach()
    if (node) apply(false)
    else if (!opening) {
      reading.state = 'loading'
      opening = start()
    }
  }
  function retire() {
    active = false
    frame = undefined
    detach()
  }
  return {
    update,
    get ready() { return opening },
    get meter() { return active ? reading : undefined },
    /** How late the limited sound plays. */
    get seconds() { return active && node ? limiterAhead : 0 },
    // A bypassed limiter can still be fading out its delayed signal.
    get tail() { return node ? limiterAhead : 0 },
    retire,
    close() {
      if (closed) return
      closed = true
      retire()
      source.disconnect(destination)
    },
  }
}
