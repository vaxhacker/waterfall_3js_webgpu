/**
 * What the newer strip effects share: one audio worklet beside a dry wire. The
 * worklet loads only when the effect is on, and blends dry and wet itself, so
 * both arrive together. Until it runs, and where worklets are missing, the dry
 * sound passes. BLKH0LE has its own wiring, because its tail outlives a move.
 */
import { workletInput } from '@waterfallsim/studio/scene/worklet-input'
import { fourierNode, prepareFourier } from '@waterfallsim/sdk/audio/fourier'
import { audioModule, sceneFailure } from '@waterfallsim/sdk/audio/module'
import { afterFade, audioNodes, peakReader } from '@waterfallsim/sdk/audio/nodes'

/** What a kernel offers. `meter` holds its latest readings. */
export interface StripKernel<Frame> {
  process(time: number, left: Float32Array | undefined, right: Float32Array | undefined, outL: Float32Array, outR: Float32Array): void
  update(frame: Frame): void
  /** Leave the stored sound running while the host fades this voice away. */
  retire?(): void
  readonly meter: Float32Array
  readonly valves?: Float32Array | undefined
}

export interface StripReading {
  state: 'idle' | 'loading' | 'active' | 'unavailable'
  values: Float32Array
  valves?: Float32Array | undefined
}

/** At most one request in flight even when several displays share a strip.
 * Plain strips retain their fixed-length arrays, including both scope rings. */
export function meterReader(port: MessagePort, reading: Pick<StripReading, 'values' | 'valves'>) {
  let asked = false
  port.onmessage = ({ data }: MessageEvent<Float32Array | { values: Float32Array; valves: Float32Array }>) => {
    if (ArrayBuffer.isView(data)) {
      reading.values.set(data)
      reading.valves = undefined
    } else {
      reading.values.set(data.values)
      reading.valves = data.valves
    }
    asked = false
  }
  return () => {
    if (!asked) {
      asked = true
      port.postMessage('read')
    }
    return reading.valves
  }
}

// AudioWorkletGlobalScope has its own globals outside the DOM library.
declare const sampleRate: number
declare const currentTime: number
declare class AudioWorkletProcessor { readonly port: MessagePort }
declare function registerProcessor(name: string, processor: new (options: { processorOptions: object }) => AudioWorkletProcessor): void

function register(name: string, channel: typeof workletInput, make: (rate: number, first: object) => StripKernel<object>) {
  class Strip extends AudioWorkletProcessor {
    private readonly dsp: StripKernel<object>
    private readonly left = channel()
    private readonly right = channel()
    private open = true
    constructor({ processorOptions }: { processorOptions: object }) {
      super()
      this.dsp = make(sampleRate, processorOptions)
      this.port.onmessage = ({ data }: MessageEvent<'close' | 'read' | 'retire' | object>) => {
        if (data === 'close') this.open = false
        else if (data === 'retire') this.dsp.retire?.()
        else if (data === 'read') {
          const valves = this.dsp.valves
          this.port.postMessage(valves ? { values: this.dsp.meter, valves } : this.dsp.meter)
        } else this.dsp.update(data as object)
      }
    }
    process([input]: Float32Array[][], [output]: [[Float32Array, Float32Array]]) {
      if (!this.open) return false
      // Keep the distinction between a mono feed and a disconnected
      // strip. Kernels use it to drain their tails or sleep. Remove a
      // bad sample before it can reach either the dry tap or a loop.
      const l = input?.[0], r = input?.[1]
      this.dsp.process(currentTime, l && this.left(l), r && this.right(r), output[0], output[1])
      return true
    }
  }
  registerProcessor(name, Strip)
}
/** The text of a worklet. `make` is the source of a function of rate and first frame. */
export const stripProcessor = (name: string, make: string) => `(${register.toString()})('${name}', ${workletInput.toString()}, ${make})`

type VolumeFrame = { loudness?: number }

/** Compensate a level-sensitive kernel for the gain ahead of the Master.
 * Keep its feedback buffers at the reference level. Turning Master down
 * also fades echoes already in memory. Other strips take the unity path. */
function followMaster(rate: number, first: VolumeFrame, kernel: StripKernel<VolumeFrame>): StripKernel<VolumeFrame> {
  // The .001 floor caps the inverse gain at 1000. It also keeps the division
  // finite at a silent Master.
  const volume = (frame: VolumeFrame) => Math.max(.001, frame.loudness ?? 1)
  let target = volume(first), current = target
  let l = new Float32Array(128), r = new Float32Array(128)
  return {
    meter: kernel.meter,
    get valves() { return kernel.valves },
    retire: () => kernel.retire?.(),
    update(frame) {
      target = volume(frame)
      kernel.update(frame)
    },
    process(t, left, right, outL, outR) {
      if (target === 1 && current === 1) return kernel.process(t, left, right, outL, outR)
      const count = outL.length
      if (count !== l.length) {
        l = new Float32Array(count)
        r = new Float32Array(count)
      }
      // Follow the fader over 22 ms. Undo and restore the same ramp so
      // that any dry component remains continuous while the fader moves.
      const distance = current - target
      // Block endpoints follow the exponential. From 1 toward .001, the endpoint
      // after 1056 frames at 48 kHz is .001 + .999/e ≈ .36851. The samples between
      // them follow a straight ramp, with the next block owning its first point.
      const next = Math.abs(distance) < 1e-6 ? target : target + distance * Math.exp(-count / (.022 * rate))
      const step = (next - current) / count
      for (let i = 0; i < count; i++) {
        const gain = current + step * i
        if (left) l[i] = left[i]! / gain
        if (right) r[i] = right[i]! / gain
      }
      kernel.process(t, left && l, right && r, outL, outR)
      for (let i = 0; i < count; i++) {
        const gain = current + step * i
        outL[i] = outL[i]! * gain
        outR[i] = outR[i]! * gain
      }
      current = next
    },
  }
}

/** For processors with drive, envelopes or stored tails on Master. */
export const volumeStripProcessor = (name: string, make: string) =>
  stripProcessor(name, `(rate,frame)=>(${followMaster.toString()})(rate,frame,(${make})(rate,frame))`)

interface StripEffect<Frame extends object> {
  processor: string
  source: () => string
  /** Use the shared audio program for this strip. Only a compiled module
   * crosses the worklet boundary. Each processor owns its delay history. */
  fourier?: boolean
  /** How many readings the kernel keeps. */
  readings: number
  /** Whether these settings change the sound at all. */
  heard(frame: Frame): boolean
  /** A live kernel can accept a smaller update. Startup always uses the full frame. */
  message?(before: Readonly<Frame>, next: Readonly<Frame>): Partial<Frame>
  /** Keep working while a strip fades out. For an effect that holds sound
   * back, or the dry wire would let it out for that moment. */
  lasts?: boolean
  /** Seconds of history to keep for a brief bypass on an open strip. */
  bypassHold?(frame: Frame): number
}

/** Get the wiring for one kind of effect. The module loads once per audio context. */
export function stripWorklet<Frame extends object>(effect: StripEffect<Frame>) {
  const install = audioModule(effect.source)

  return (destination: AudioNode) => {
    const ctx = destination.context
    const nodes = audioNodes(ctx)
    const input = nodes.gain(1), dry = nodes.gain(1), wet = nodes.gain(0), output = nodes.gain(1)
    // The kernel answers in stereo, whatever comes in.
    for (const node of [input, dry, wet]) {
      node.channelCountMode = 'explicit'
      node.channelCount = 2
    }
    input.connect(dry).connect(output)
    wet.connect(output)
    output.connect(destination)

    const reading: StripReading = { state: 'idle', values: new Float32Array(effect.readings) }
    const failure = sceneFailure(ctx)
    const sent = {} as Frame
    let node: AudioWorkletNode | undefined
    let ready: Promise<void> | undefined
    let on = false, open = true, leaving = false
    let measure: ReturnType<typeof meterReader> | undefined
    let installing = false
    let cancelRelease: (() => void) | undefined
    let scope: { reader: ReturnType<typeof peakReader>; before?: ReturnType<typeof peakReader>; until: number } | undefined

    function adjust(param: AudioParam, value: number) {
      if (ctx.currentTime === 0) nodes.initialize(param, value)
      else nodes.set(param, value, .009)
    }
    // Both the control frame and the rack route call sync. The private gains
    // start dry and only need the audio clock when their targets change.
    let path: 'dry' | 'wet' | 'muted' = 'dry'
    function sync() {
      const next = node && (on || leaving) ? 'wet' : open ? 'dry' : 'muted'
      if (next === path) return
      path = next
      adjust(wet.gain, +(next === 'wet'))
      adjust(dry.gain, +(next === 'dry'))
    }
    function unwatch() {
      scope?.reader.disconnect()
      scope?.before?.disconnect()
      scope = undefined
    }
    function release() {
      cancelRelease?.()
      cancelRelease = undefined
      unwatch()
      if (node) {
        input.disconnect(node)
        node.disconnect()
        node.onprocessorerror = null
        node.port.onmessage = null
        node.port.postMessage('close')
        node.port.close()
        node = undefined
      }
      measure = undefined
      reading.valves = undefined
      if (!installing) ready = undefined
      reading.values.fill(0)
      reading.state = 'idle'
    }
    function failed() {
      release()
      failure.note()
      reading.state = 'unavailable'
      sync()
    }
    async function load() {
      installing = true
      try {
        // Prepare in parallel with registration. A slow or denied compile
        // leaves the JS processor in place for the life of this node.
        if (effect.fourier) await Promise.all([install(ctx), prepareFourier()])
        else await install(ctx)
        if (reading.state !== 'loading' || ctx.state === 'closed') return
        // Keep the module out of the editable frame. fourierNode retries
        // with these original options if a host refuses the structured clone.
        const options: AudioWorkletNodeOptions = {
          channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2], processorOptions: sent,
        }
        node = effect.fourier ? fourierNode(ctx, effect.processor, options)
          : new AudioWorkletNode(ctx, effect.processor, options)
        node.onprocessorerror = failed
        measure = meterReader(node.port, reading)
        input.connect(node).connect(wet)
        reading.state = 'active'
        sync()
      } catch {
        if (reading.state !== 'idle') failed()
      } finally {
        installing = false
        if (!node) ready = undefined
      }
    }
    function finish() {
      release()
      leaving = false
      sync()
    }
    /** `fading` tells that the strip closes, not only this effect. */
    function silence(fading = true) {
      leaving = !!effect.lasts && fading && (on || leaving)
      on = false
      sync()
      if (reading.state === 'idle' || !ready || cancelRelease) return
      // A pending processor has no tail. Retire this activation before the
      // shared install completes, without scheduling a silent fade marker.
      if (!node || ctx.currentTime === 0) finish()
      else {
        const hold = !fading && effect.bypassHold ? effect.bypassHold(sent) : 0
        cancelRelease = afterFade(ctx, Math.max(.22, hold), finish)
      }
    }

    return {
      input, silence: () => silence(),
      update(frame: Frame, enabled: boolean) {
        if (scope && ctx.currentTime > scope.until) unwatch()
        if (!enabled || !effect.heard(frame)) return silence(!enabled)
        cancelRelease?.()
        cancelRelease = undefined
        on = true
        leaving = false
        let message: Partial<Frame> | undefined
        let changed = false
        for (const key in frame) {
          if (sent[key] === frame[key]) continue
          // Build a delta only for a real edit, before changing the old frame.
          if (!changed && node) message = effect.message?.(sent, frame)
          sent[key] = frame[key]
          changed = true
        }
        if (reading.state === 'idle' || (reading.state === 'unavailable' && !failure.lasts)) {
          // Automation can cross bypass many times before one module arrives.
          // Keep one waiter per strip, using the latest active frame.
          reading.state = 'loading'
          if (!installing) ready = load()
        } else if (node && changed) node.port.postMessage(message ?? sent)
        sync()
      },
      /** A parallel return is fed past its effects. It must not get a second dry copy here. */
      route(audible: boolean) {
        open = audible
        sync()
      },
      get ready() { return reading.state === 'loading' || reading.state === 'active' ? ready : undefined },
      // A brief bypass can leave a delay line running behind the dry wire.
      get running() { return !!node },
      get unavailable() { return reading.state === 'unavailable' },
      get processing() { return !!node && on },
      /** The latest readings. Each call asks the audio thread for the next. */
      read(): StripReading {
        if (on) measure?.()
        else reading.valves = undefined
        return reading
      },
      /** What comes out, as levels along the frequencies. Listens only while it is asked. */
      spectrum(bins: Float32Array, before?: Float32Array) {
        if (!node || !on) return false
        scope ??= { reader: peakReader(ctx, output), until: 0 }
        scope.until = ctx.currentTime + .5
        if (before) {
          scope.before ??= peakReader(ctx, input)
          scope.before.spectrum(before)
        }
        return scope.reader.spectrum(bins)
      },
      close() {
        release()
        for (const part of [input, dry, wet, output]) part.disconnect()
      },
    }
  }
}
export type StripUnit = ReturnType<ReturnType<typeof stripWorklet<object>>>
