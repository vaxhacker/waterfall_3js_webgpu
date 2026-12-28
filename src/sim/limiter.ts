import { audioModule, sceneFailure } from './audio-module'
import type { LimiterDesign } from './limiter-design'
import { limiterAhead, limiterKeys, limiterName, limiterSource, type LimiterMeter } from './limiter-processor'

type Reading = LimiterMeter & { state: 'loading' | 'active' | 'unavailable' }

const install = audioModule(limiterSource)

// A coherent return can push reconstructed peaks above full scale even
// when every stored sample fits. Leave extra room around loud attacks.
// This static transfer reduces that risk. It cannot bound every waveform.
export const guardKnee = 37 / 64
export function outputGuardCurve() {
  // The knee falls exactly on a table entry. Interpolation below it is unity.
  // The positive knee is table index 2048 + 2048 × 37/64 = 3232. tanh starts with
  // slope 1, so the shoulder meets the straight line smoothly. As tanh tends to 1
  // the output tends to 38/64, about −4.53 dBFS.
  const width = 1 / 64
  return Float32Array.from({ length: 4097 }, (_, i) => {
    const x = i / 2048 - 1
    const excess = Math.abs(x) - guardKnee
    return excess <= 0 ? x : Math.sign(x) * (guardKnee + width * Math.tanh(excess / width))
  })
}

export function createOutputGuard(ctx: BaseAudioContext) {
  const guard = ctx.createWaveShaper()
  guard.curve = outputGuardCurve()
  return guard
}

/** This single processor follows Glue on the shared output. The fixed
 * guard after it also protects capture while loading, bypassed or failed. */
export function masterLimiter(source: AudioNode, guard: AudioNode) {
  const ctx = source.context
  source.connect(guard)
  const reading: Reading = { state: 'loading', input: 0, left: 0, right: 0, reduction: 0 }
  const previous: Partial<LimiterDesign> = {}
  const failure = sceneFailure(ctx)
  let node: AudioWorkletNode | undefined
  let opening: Promise<void> | undefined
  let frame: LimiterDesign | undefined
  let active = false, closed = false, through = false, release = 0

  function detach() {
    if (!node) return
    // The direct route also covers a failed load. Restore it before
    // taking down a live processor, including on processorerror.
    // An incomplete worklet can throw while we set its first controls.
    // Web Audio throws again if we disconnect an edge that was never made.
    if (through) {
      source.connect(guard)
      source.disconnect(node)
      through = false
    }
    node.disconnect()
    node.onprocessorerror = null
    node.port.postMessage('close')
    node.port.close()
    node = undefined
    reading.input = reading.left = reading.right = reading.reduction = 0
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
      const value = frame[key]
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
        processorOptions: { immediate: ctx.currentTime === 0 },
      })
      node.onprocessorerror = fail
      node.port.onmessage = (e: MessageEvent<LimiterMeter>) => {
        if (e.target === node?.port) Object.assign(reading, e.data)
      }
      apply(true)
      node.connect(guard)
      source.connect(node)
      through = true
      // The limiter carries the entire crossfade, including its dry
      // end. A second copy here would defeat the ceiling. Leave the
      // fixed guard downstream on both routes, also during capture.
      source.disconnect(guard)
      reading.state = 'active'
    } catch {
      fail()
    } finally {
      opening = undefined
    }
  }
  function update(s: LimiterDesign) {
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
      source.disconnect(guard)
    },
  }
}
