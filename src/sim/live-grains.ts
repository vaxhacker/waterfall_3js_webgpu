import type { audioNodes } from './audio-nodes'
import { grainKernel, type GrainMeter, type LiveGrain } from './grain-kernel'
import type { GrainScore } from './grain-score'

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
      if (p.paused![0]) {
        if (!this.asleep) this.dsp.pause()
        this.asleep = true
        return true
      }
      this.asleep = false
      this.dsp.process(
        currentFrame, input[0]?.[0], input[0]?.[1], output[0]![0]!, output[0]![1]!,
        p.freeze![0]! >= 0.5, p.history![0]!, p.key![0]!,
      )
      return true
    }
  }
  registerProcessor(name, River)
}

const processor = 'cascade-river-grains'
const modules = new WeakMap<BaseAudioContext, Promise<void>>()

async function install(ctx: BaseAudioContext) {
  const source = `(${register.toString()})(${grainKernel.toString()}, '${processor}')`
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
  try {
    await ctx.audioWorklet.addModule(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** One pre-fader tap per active cue. No route from the Grains strip,
 * common mix or analysis graph ever returns to this inlet. */
export function liveGrains(nodes: ReturnType<typeof audioNodes>, falls: AudioNode, grains: AudioNode) {
  const { ctx, gain, set } = nodes
  const wet = gain(0)
  wet.connect(grains)
  let node: AudioWorkletNode | undefined
  let loading: Promise<void> | undefined
  let closed = false, paused = false, reading = false, readAfter = 0
  let key = 0, amount = 0, freeze = 0, history = 4000, release = 0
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

  function retire() {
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
    info = { state: 'loading', seconds: 0, peaks: new Float32Array(0) }
    try {
      if (!modules.has(ctx)) modules.set(ctx, install(ctx))
      await modules.get(ctx)
      if (!amount || closed || ctx.state === 'closed') return
      node = new AudioWorkletNode(ctx, processor, {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
        channelCountMode: 'explicit',
        channelCount: 2,
        processorOptions: { notes: waiting },
        parameterData: { key, freeze, history, paused: Number(paused) },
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
    if (amount && !s.audioGrainLive) release = now + 0.16
    amount = s.audioGrainLive
    set(wet.gain, Math.sin(amount * Math.PI / 200), 0.016)
    if (node && now >= release && !amount) return retire()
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
      waiting.length = 0
      // Hold the capture head immediately. Give overlapping notes a
      // short fade before retiring them, also on fast pause/resume.
      set(wet.gain, 0, 0.006)
      if (node) {
        node.parameters.get('freeze')!.setValueAtTime(1, ctx.currentTime)
        node.parameters.get('paused')!.setValueAtTime(1, ctx.currentTime + 0.075)
      }
    },
    close() {
      closed = true
      retire()
      wet.disconnect()
    },
  }
}
