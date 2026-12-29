import { pcmTapName, pcmTapSource } from '@waterfallsim/studio/audio/pcm-master'
import { audioModule } from '@waterfallsim/sdk/audio/module'

const install = audioModule(pcmTapSource)
export type PcmChunk = { left: Float32Array, right: Float32Array, at: number, done: boolean }

/** Expose a bounded recording operation, never the live output node or
 * context controls. A view cannot reroute, pause or disconnect the mix. */
export function pcmSource(source: AudioNode) {
  const ctx = source.context
  let retired = false
  const taps = new Set<() => void>()
  function capture(seconds: number, receive: (chunk: PcmChunk) => void, fail: () => void) {
    if (!Number.isFinite(seconds) || seconds <= 0 || seconds > (ctx.sampleRate > 96000 ? 30 : 120)) throw RangeError('Invalid capture length')
    let node: AudioWorkletNode | undefined, closed = false
    function close() {
      if (closed) return
      closed = true
      taps.delete(interrupt)
      if (node) {
        node.onprocessorerror = null
        node.port.onmessage = null
        node.port.postMessage('close')
        node.port.close()
        try { source.disconnect(node) } catch { /* Already disconnected on shutdown. */ }
      }
    }
    function interrupt() {
      if (!closed) {
        close()
        fail()
      }
    }
    async function start() {
      if (retired) throw Error('Capture retired')
      await install(ctx)
      if (closed) return
      if (ctx.state !== 'running' || retired) throw Error('Playback stopped')
      const frames = Math.max(1, Math.round(seconds * ctx.sampleRate))
      node = new AudioWorkletNode(ctx, pcmTapName, {
        numberOfInputs: 1, numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit',
        processorOptions: { frames },
      })
      node.onprocessorerror = interrupt
      node.port.onmessage = ({ data }: MessageEvent<PcmChunk>) => {
        if (closed) return
        if (data.done) close()
        receive(data)
      }
      source.connect(node)
    }
    taps.add(interrupt)
    return { ready: start(), stop() { node?.port.postMessage('stop') }, close }
  }
  const port = {
    get sampleRate() { return ctx.sampleRate },
    get running() { return !retired && ctx.state === 'running' },
    get supported() { return !!ctx.audioWorklet },
    watch(change: () => void) {
      ctx.addEventListener('statechange', change)
      return () => ctx.removeEventListener('statechange', change)
    },
    capture,
  }
  return {
    port,
    close() {
      retired = true
      for (const stop of taps) stop()
    },
  }
}
export type PcmSource = ReturnType<typeof pcmSource>['port']
