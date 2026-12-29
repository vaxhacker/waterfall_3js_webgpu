import { audioModule } from '@waterfallsim/studio/scene/audio-module'
import { atAudioTime, type audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { grainKernel, type GrainMeter, type LiveGrain } from '@waterfallsim/studio/scene/grain-kernel'
import type { GrainScore } from '@waterfallsim/studio/scene/grain-score'

// Serialize a self-contained processor for both the site and the local
// single-file build. Only frame numbers and note settings cross the port.
declare const currentFrame: number, sampleRate: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
type Options = { processorOptions: { notes: LiveGrain[] } }
declare function registerProcessor(name: string, processor: new (options: Options) => AudioWorkletProcessor): void

function register(make: typeof grainKernel, name: string) {
  class River extends AudioWorkletProcessor {
    static get parameterDescriptors() {
      return [
        { name: 'freeze', defaultValue: 0, automationRate: 'k-rate' },
        { name: 'history', defaultValue: 4000, automationRate: 'k-rate' },
        { name: 'key', defaultValue: 0, automationRate: 'k-rate' },
        { name: 'paused', defaultValue: 0, automationRate: 'k-rate' },
      ]
    }
    private readonly dsp = make(sampleRate)
    private closed = false
    private asleep = false

    constructor({ processorOptions }: Options) {
      super()
      for (const note of processorOptions.notes) this.dsp.schedule(note)
      this.port.onmessage = ({ data }: MessageEvent<LiveGrain | 'read' | 'close' | 'ready'>) => {
        if (data === 'read') this.port.postMessage(this.dsp.meter())
        else if (data === 'ready') this.port.postMessage('ready')
        else if (data === 'close') this.closed = true
        else this.dsp.schedule(data)
      }
    }
    process(input: Float32Array[][], output: Float32Array[][], p: Record<string, Float32Array>) {
      if (this.closed) return false
      // First stop capture, then retire voices once their output has faded.
      const pause = p.paused![0]!
      if (pause >= 2) {
        if (!this.asleep) this.dsp.pause()
        this.asleep = true
        return true
      }
      this.asleep = false
      this.dsp.process(
        currentFrame, input[0]?.[0], input[0]?.[1], output[0]![0]!, output[0]![1]!,
        p.freeze![0]! >= 0.5, p.history![0]!, p.key![0]!, pause === 0,
      )
      return true
    }
  }
  registerProcessor(name, River)
}

const processor = 'cascade-river-grains'

const install = audioModule(() => `(${register.toString()})(${grainKernel.toString()}, '${processor}')`)

/** One pre-fader tap per active cue. No route from the Grains strip,
 * common mix or analysis graph ever returns to this inlet. */
export function liveGrains(nodes: ReturnType<typeof audioNodes>, falls: AudioNode, grains: AudioNode) {
  const { ctx, lead, gain, set } = nodes
  const wet = gain(0)
  wet.connect(grains)
  let node: AudioWorkletNode | undefined
  let loading: Promise<void> | undefined
  let closed = false, paused = false, reading = false, readAfter = 0
  let key = 0, amount = 0, freeze = 0, history = 4000
  let release = Infinity
  let cancelRelease: (() => void) | undefined
  let pausedWhileLoading = false
  let generation = 0
  let info: GrainMeter = { state: 'loading', seconds: 0, peaks: new Float32Array(0) }
  const waiting: LiveGrain[] = []
  const awaiting: (() => void)[] = []

  // OfflineAudioContext may run its entire graph before another message
  // from this port is delivered. Let the caller await queued notes after
  // scheduling, including at a suspended scene change.
  function ready() {
    const active = node
    if (!active || !('startRendering' in ctx) || ctx.state === 'closed') return
    return new Promise<void>((resolve) => {
      awaiting.push(resolve)
      active.port.postMessage('ready')
    })
  }

  function keep() {
    cancelRelease?.()
    cancelRelease = undefined
    release = Infinity
  }

  function retire() {
    keep()
    waiting.length = 0
    while (awaiting.length) awaiting.shift()!()
    if (!node) return
    falls.disconnect(node)
    node.disconnect()
    node.port.postMessage('close')
    node.port.close()
    node.onprocessorerror = null
    node = undefined
    reading = false
  }

  function unavailable() {
    retire()
    info = { state: 'unavailable', seconds: 0, peaks: new Float32Array(0) }
  }

  async function start() {
    generation++
    info = { state: 'loading', seconds: 0, peaks: new Float32Array(0) }
    try {
      await install(ctx)
      if (!amount || closed || ctx.state === 'closed') return
      // The score retains future beats across a quick pause, including
      // beats queued before the processor existed.
      // At .5 s and 48 kHz a pause during startup discards a queued start on frame
      // 23,999 and keeps one on 24,000. Without a pause the kernel can still admit
      // a recently late note.
      const frame = Math.round(ctx.currentTime * ctx.sampleRate)
      const notes = pausedWhileLoading ? waiting.filter(note => note.frame >= frame) : waiting
      node = new AudioWorkletNode(ctx, processor, {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
        channelCountMode: 'explicit',
        channelCount: 2,
        processorOptions: { notes },
        parameterData: { key, freeze, history, paused: paused ? 2 : 0 },
      })
      node.onprocessorerror = unavailable
      node.port.onmessage = (event: MessageEvent<GrainMeter | 'ready'>) => {
        if (node?.port !== event.target) return
        if (event.data === 'ready') return awaiting.shift()?.()
        reading = false
        info = event.data
      }
      falls.connect(node).connect(wet)
    } catch {
      unavailable()
    } finally {
      waiting.length = 0
      pausedWhileLoading = false
      loading = undefined
    }
  }

  function update(s: GrainScore) {
    if (closed) return
    if (info.state === 'unavailable') {
      amount = s.audioGrainLive
      return
    }
    const now = ctx.currentTime
    // An update after a long gap can beat the marker's onended event.
    if (now >= release) retire()
    if (node && amount && !s.audioGrainLive) {
      release = now + lead + 0.16
      cancelRelease = atAudioTime(ctx, release, retire)
    } else if (s.audioGrainLive && cancelRelease) keep()
    amount = s.audioGrainLive
    // The field and live gains are cos(θ) and sin(θ), θ = amount × π/200. Their
    // squares sum to 1. For uncorrelated inputs of equal power the mix keeps that
    // power. At 50% identical waves add 3.01 dB and opposite waves cancel.
    set(wet.gain, Math.sin(amount * Math.PI / 200), 0.016)
    if (node) {
      if (paused) node.parameters.get('paused')!.cancelScheduledValues(now).setValueAtTime(0, now)
      if (paused || freeze !== s.audioGrainFreeze) node.parameters.get('freeze')!.setValueAtTime(s.audioGrainFreeze, now)
      if (history !== s.audioGrainHistory) node.parameters.get('history')!.setValueAtTime(s.audioGrainHistory, now)
    }
    paused = false
    freeze = s.audioGrainFreeze
    history = s.audioGrainHistory
    if (!node && !loading && amount) loading = start()
  }

  return {
    update,
    get generation() { return generation },
    key(id: number) {
      if (key === id) return
      key = id
      if (node) node.parameters.get('key')!.setValueAtTime(id, ctx.currentTime)
    },
    schedule(note: LiveGrain) {
      if (node) node.port.postMessage(note)
      else if (loading && waiting.length < 2048) waiting.push(note)
    },
    read() {
      if (!amount || paused || closed) return
      // A routed control can redraw the panel at display rate. Never
      // enqueue a second preview until both the port and timer are ready.
      if (node && !reading && ctx.currentTime >= readAfter) {
        if (!('startRendering' in ctx)) readAfter = ctx.currentTime + 0.07
        reading = true
        node.port.postMessage('read')
      }
      return info
    },
    get ready() { return loading ? loading.then(ready) : ready() },
    pause() {
      if (paused) return
      paused = true
      if (loading) pausedWhileLoading = true
      // Hold the capture head immediately. Give overlapping notes a
      // short fade before retiring them, also on fast pause/resume.
      set(wet.gain, 0, 0.006)
      if (node) {
        const now = ctx.currentTime
        const pause = node.parameters.get('paused')!
        // State 1 lets the tails render with capture stopped. At τ = 6 ms the
        // extra 75 ms gives 12.5 time constants, leaving exp(−12.5) ≈ .0000037 of
        // the gain when state 2 puts the processor to sleep.
        pause.setValueAtTime(1, now)
        pause.setValueAtTime(2, now + lead + 0.075)
      }
    },
    close() {
      closed = true
      retire()
      wet.disconnect()
    },
  }
}
