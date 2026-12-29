import { audioModule, sceneFailure } from '@waterfallsim/studio/scene/audio-module'
import { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { afterFade } from '@waterfallsim/studio/scene/audio-timing'
import { holeFields, type HoleFrame } from '@waterfallsim/studio/scene/blkhole-design'
import { holeProcessor, holeSource } from '@waterfallsim/studio/scene/blkhole-processor'

const install = audioModule(holeSource)

/** Load only when inserted and wet. The dry route remains available on
 * failure. A moving rack crossfades sends into one shared, persistent tank. */
export function blkholeInsert(destination: AudioNode) {
  const ctx = destination.context
  const nodes = audioNodes(ctx)
  const inlet = nodes.gain(1), outlet = nodes.gain(0)
  const current = {} as HoleFrame
  const meters = { state: 'idle' as 'idle' | 'loading' | 'active' | 'unavailable', values: new Float32Array(4) }
  const paths = new Set<() => void>()
  const failure = sceneFailure(ctx)
  let node: AudioWorkletNode | undefined
  let ready: Promise<void> | undefined
  let serial = 0, level = 1
  let mix = 0, pending = false, generation = 0
  let retire: (() => void) | undefined
  // The live pedal never changes the stored Freeze bit or the undo history.
  let pedal = false
  function publish() {
    node?.port.postMessage(pedal ? { ...current, audioHoleHold: 1 } : current)
  }
  function hold(down: boolean) {
    if (!node || !mix || pedal === down) return false
    pedal = down
    publish()
    return true
  }
  function adjust(parameter: AudioParam, value: number) {
    if (ctx.currentTime === 0) nodes.initialize(parameter, value)
    else nodes.set(parameter, value, .009)
  }
  function sync() {
    adjust(outlet.gain, node ? mix : 0)
    for (const route of paths) route()
  }
  function release() {
    pedal = false
    generation++
    retire?.()
    retire = undefined
    if (node) {
      inlet.disconnect(node)
      node.disconnect()
      node.onprocessorerror = null
      node.port.onmessage = null
      node.port.postMessage('close')
      node.port.close()
      node = undefined
    }
    pending = false
    ready = undefined
    meters.values.fill(0)
    meters.state = 'idle'
  }
  function failed() {
    release()
    failure.note()
    meters.state = 'unavailable'
    sync()
  }
  async function load(token: number) {
    meters.state = 'loading'
    try {
      await install(ctx)
      if (token !== generation || ctx.state === 'closed') return
      node = new AudioWorkletNode(ctx, holeProcessor, {
        channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2], processorOptions: current,
      })
      node.onprocessorerror = failed
      node.port.onmessage = (event: MessageEvent<Float32Array>) => {
        meters.values.set(event.data)
        pending = false
      }
      inlet.connect(node).connect(outlet)
      meters.state = 'active'
      sync()
    } catch {
      if (token === generation) failed()
    }
  }
  function silence() {
    if (pedal) hold(false)
    mix = 0
    sync()
    if (!ready || retire) return
    if (ctx.currentTime === 0) release()
    else retire = afterFade(ctx, 0.22, release)
  }
  function update(frame: HoleFrame, enabled: boolean, strength: number) {
    level = strength
    if (!enabled || frame.audioHoleBypass >= .5 || !frame.audioHoleMix) return silence()
    retire?.()
    retire = undefined
    let changed = false
    for (const key of holeFields) {
      if (current[key] === frame[key]) continue
      current[key] = frame[key]
      changed = true
    }
    mix = frame.audioHoleMix / 100
    if (meters.state === 'idle' || (meters.state === 'unavailable' && !failure.lasts)) ready = load(++generation)
    else if (node && changed) publish()
    sync()
  }
  function excite(semitones: number) {
    if (!node || !mix || !level || pedal || current.audioHoleHold >= .5 || !Number.isFinite(semitones)) return false
    const strike = node.parameters.get('strike')
    if (!strike) return false
    // Parameter events reach the very first offline render quantum too.
    // Carry a serial number so repeated notes at the same pitch retrigger.
    // The processor decodes semitones as code % 32 − 1. Adding one reserves 0 for
    // idle even when the serial wraps. The maximum is 8191 × 32 + 25 = 262137, so
    // Float32 represents all 204800 codes exactly.
    serial = (serial + 1) % 8192
    node.parameters.get('level')?.setValueAtTime(level, ctx.currentTime)
    strike.setValueAtTime(32 * serial + 1 + Math.min(24, Math.max(0, Math.round(semitones))), ctx.currentTime)
    return true
  }
  function read() {
    if (node && mix && !pending) {
      pending = true
      node.port.postMessage('read')
    }
    return meters
  }
  function attach(target: AudioNode) {
    const input = nodes.gain(1), dry = nodes.gain(1), send = nodes.gain(paths.size ? 0 : 1)
    input.connect(dry).connect(target)
    input.connect(send).connect(inlet)
    outlet.connect(target)
    let audible = true
    const route = () => adjust(dry.gain, audible ? 1 - (node ? mix : 0) : 0)
    paths.add(route)
    return {
      input, feed: send.gain, attach, update, silence, read, excite, hold,
      get ready() { return ready },
      get processing() { return !!node && mix > 0 },
      route(open: boolean) {
        audible = open
        route()
      },
      close() {
        input.disconnect()
        dry.disconnect()
        send.disconnect()
        outlet.disconnect(target)
        paths.delete(route)
        if (!paths.size) release()
      },
    }
  }
  return attach(destination)
}
