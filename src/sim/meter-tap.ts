import { meterKernel, meterPlan, weighting, type MeterBlock, type MeterInput, type Weight } from '@waterfallsim/studio/audio/meter-kernel'
import { MeterSession, type MeterOptions } from '@waterfallsim/studio/audio/meter-session'
import { audioModule } from '@waterfallsim/sdk/audio/module'

declare const sampleRate: number
declare class AudioWorkletProcessor { readonly port: MessagePort }
type Options = { processorOptions: ReturnType<typeof meterPlan> }
declare function registerProcessor(name: string, ctor: new (options: Options) => AudioWorkletProcessor): void

function register(make: typeof meterKernel) {
  class Observer extends AudioWorkletProcessor {
    private closed = false
    private readonly read: ReturnType<typeof meterKernel>
    private readonly silence = new Float32Array(128)
    constructor({ processorOptions }: Options) {
      super()
      this.read = make(sampleRate, processorOptions, block => this.port.postMessage(block))
      this.port.onmessage = () => { this.closed = true }
    }
    process(inputs: Float32Array[][]) {
      if (this.closed) return false
      const left = inputs[0]?.[0] ?? this.silence
      this.read(left, inputs[0]?.[1] ?? left)
      return true
    }
  }
  registerProcessor('waterfall-meter', Observer)
}

export const meterSource = () => `(${register.toString()})(${meterKernel.toString()})`
const install = audioModule(meterSource)

// An input-only node observes an existing tap. A late worklet load after a
// change of source must never connect to the retired deck.
export function observeMeter(tap: AudioNode, input: MeterInput, receive: (block: MeterBlock) => void, fail: () => void) {
  const ctx = tap.context
  let active = true, node: AudioWorkletNode | undefined
  function close() {
    active = false
    if (!node) return
    node.onprocessorerror = null
    node.port.onmessage = null
    node.port.postMessage('close')
    node.port.close()
    try { tap.disconnect(node) } catch { /* A retired deck has already disconnected. */ }
    node = undefined
  }
  function failed() {
    if (!active) return
    close()
    fail()
  }
  void install(ctx).then(() => {
    if (!active || ctx.state === 'closed') return
    node = new AudioWorkletNode(ctx, 'waterfall-meter', {
      numberOfInputs: 1, numberOfOutputs: 0, channelCountMode: 'explicit', channelCount: 2,
      processorOptions: meterPlan(ctx.sampleRate, input),
    })
    node.onprocessorerror = failed
    node.port.onmessage = (e: MessageEvent<MeterBlock>) => { if (active) receive(e.data) }
    tap.connect(node)
  }).catch(failed)
  return close
}

export const maxTrail = 1.5

/** One pass per visible scope tap. Keep just enough stereo points for the
 * longest trail. History entries are immutable once the session posts them. */
export function measureSpectra(tap: AudioNode) {
  // This display plots loudness history, but only reads the current levels.
  const session = new MeterSession('current')
  const options: MeterOptions = {
    peak: 'truePeak', average: 'rms', aes17: false, hold: 1.5, fallout: 24, latch: false,
    gate: 10, psr: 'TP 3s', dialogue: 'Off',
  }
  const trail: Float32Array[] = []
  let failed = false
  const close = observeMeter(tap, { matrix: 'L/R', weight: 'Flat', integration: 300 }, block => {
    session.push(block, options)
    trail.push(block.scope)
    if (trail.length > maxTrail * 20) trail.shift()
  }, () => { failed = true })
  return {
    close,
    options,
    reading(hold = false) {
      return {
        failed, levels: session.current,
        loud: hold ? session.loud.slice() : session.loud,
        trail: hold ? trail.slice() : trail,
      }
    },
  }
}
export type SpectraReading = ReturnType<ReturnType<typeof measureSpectra>['reading']>

// Called only by an explicit listening gesture on the final speaker output.
// Replace just its direct speaker connection. Capture, stream and all meter
// branches stay upstream of the preview. Never audition an isolated strip.
export function previewWeight(speakers: AudioNode, weight: Weight) {
  const ctx = speakers.context
  const sections = weighting(ctx.sampleRate, weight)
  if (!sections.length) return
  const trim = ctx.createGain()
  trim.gain.value = .5
  let tail: AudioNode = trim
  for (const f of sections) tail = tail.connect(ctx.createIIRFilter(f.b, f.a))
  tail.connect(ctx.destination)
  try {
    speakers.connect(trim)
    speakers.disconnect(ctx.destination)
  } catch (error) {
    tail.disconnect()
    try { speakers.disconnect(trim) } catch { /* The connection failed. */ }
    throw error
  }
  let active = true
  return () => {
    if (!active) return
    active = false
    tail.disconnect()
    try { speakers.disconnect(trim) } catch { /* Output already retired. */ }
    if (ctx.state !== 'closed') speakers.connect(ctx.destination)
  }
}
