import { audioModule } from '@waterfallsim/studio/scene/audio-module'
import { tapKeys, type TapFrame } from '@waterfallsim/studio/scene/multitap-design'
import { tapProcessor, tapSource, tapVoices } from '@waterfallsim/studio/scene/multitap-processor'

const fields = ['audioTempo', ...tapKeys] as const

const install = audioModule(tapSource)

export interface TapReading {
  state: 'loading' | 'active' | 'unavailable'
  peaks: Float32Array
  /** Seconds on the audio clock since the last accepted test strike. */
  pingAge?: number
}

/** One wet branch per active cue. A failed processor leaves the original
 * source and its other sends alone. No dry copy leaks onto Return A. */
export function createMultitap(input: AudioNode, target: AudioNode, frame: TapFrame) {
  const ctx = input.context
  const reading: TapReading = { state: 'loading', peaks: new Float32Array(17) }
  let node: AudioWorkletNode | undefined
  let lastPing: number | undefined
  let pending = false, closed = false
  const current = {} as TapFrame

  function detach() {
    if (!node) return
    input.disconnect(node)
    node.disconnect()
    node.port.postMessage('close')
    node.port.close()
    node.onprocessorerror = null
    node = undefined
    reading.peaks.fill(0)
  }
  function unavailable() {
    reading.state = 'unavailable'
    detach()
  }
  function update(settings: TapFrame) {
    let changed = false
    for (const key of fields) {
      if (current[key] === settings[key]) continue
      changed = true
      current[key] = settings[key]
    }
    if (changed && node) node.port.postMessage(tapVoices(current, ctx.sampleRate))
  }
  async function start() {
    try {
      await install(ctx)
      if (closed || ctx.state === 'closed') return
      node = new AudioWorkletNode(ctx, tapProcessor, {
        channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2],
        processorOptions: tapVoices(current, ctx.sampleRate),
      })
      node.onprocessorerror = unavailable
      node.port.onmessage = (e: MessageEvent<Float32Array>) => {
        // Only a reply from this processor frees its pending request. A late reply
        // from an old port could otherwise overwrite the new peaks and let a
        // second request through.
        if (e.target !== node?.port) return
        reading.peaks = e.data
        pending = false
      }
      input.connect(node).connect(target)
      reading.state = 'active'
    } catch {
      unavailable()
    }
  }
  update(frame)
  return {
    update, ready: start(),
    // A test strike is silent at its leading edge. Feed it past the
    // source ramp so a freshly opened bank plays it at the normal level.
    ping(strike: (target: AudioNode) => boolean) {
      if (!node || !strike(node)) return false
      lastPing = ctx.currentTime
      return true
    },
    read() {
      if (lastPing !== undefined) reading.pingAge = ctx.currentTime - lastPing
      // Only the visible meter requests a snapshot. Bound the queue even
      // when rendering has been suspended with the window still open.
      if (node && !pending) {
        pending = true
        node.port.postMessage('read')
      }
      // This call returns the last completed snapshot. Even a thousand reads
      // before the reply share one request for the 16 line peaks and their
      // pre-limiter sum.
      return reading
    },
    close() {
      closed = true
      detach()
    },
  }
}
