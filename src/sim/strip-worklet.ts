/**
 * What the newer strip effects share: one audio worklet beside a dry wire. The
 * worklet loads only when the effect is on, and blends dry and wet itself, so
 * both arrive together. A required program never opens the dry wire in
 * place of the selected effect. BLKH0LE has its own wiring, because its tail outlives a move.
 */
import { workletInput } from '@waterfallsim/studio/scene/worklet-input'
import { fourierNode, prepareFourier } from '@waterfallsim/sdk/audio/fourier'
import { audioKernelFailure, audioStartLimit, kernelNode } from '@waterfallsim/sdk/audio/kernel'
import { failRender, listenWorklet, renderEnd } from '@waterfallsim/sdk/audio/render'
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
  error?: Error | undefined
  valves?: Float32Array | undefined
}

/** At most one request in flight even when several displays share a strip.
 * Plain strips retain their fixed-length arrays, including both scope rings. */
type MeterData = Float32Array | { values: Float32Array; valves: Float32Array }
function stripMeter(port: MessagePort, reading: Pick<StripReading, 'values' | 'valves'>) {
  let asked = false
  function receive(data: MeterData) {
    if (ArrayBuffer.isView(data)) {
      reading.values.set(data)
      reading.valves = undefined
    } else {
      reading.values.set(data.values)
      reading.valves = data.valves
    }
    asked = false
  }
  function read() {
    if (!asked) {
      asked = true
      port.postMessage('read')
    }
    return reading.valves
  }
  return { read, receive }
}
export function meterReader(port: MessagePort, reading: Pick<StripReading, 'values' | 'valves'>) {
  const meter = stripMeter(port, reading)
  port.onmessage = ({ data }: MessageEvent<MeterData>) => meter.receive(data)
  return meter.read
}

// AudioWorkletGlobalScope has its own globals outside the DOM library.
declare const sampleRate: number
declare const currentTime: number
declare const currentFrame: number
declare class AudioWorkletProcessor { readonly port: MessagePort }
declare function registerProcessor(name: string, processor: new (options: { processorOptions: object }) => AudioWorkletProcessor): void

function register(name: string, channel: typeof workletInput, make: (rate: number, first: object) => StripKernel<object>,
  required: string, moduleKey: string) {
  class Strip extends AudioWorkletProcessor {
    private readonly dsp?: StripKernel<object>
    private readonly left = channel()
    private readonly right = channel()
    private open = true
    private end = 0
    constructor({ processorOptions }: { processorOptions: object }) {
      super()
      try {
        if (required && !Reflect.get(processorOptions, moduleKey))
          throw Error('missing WebAssembly module')
        if (required && 'renderEnd' in processorOptions) this.end = Number(processorOptions.renderEnd)
        this.dsp = make(sampleRate, processorOptions)
        if (required && 'confirm' in processorOptions && processorOptions.confirm)
          this.port.postMessage({ activated: true })
      } catch (cause) {
        this.stop('setup', cause)
        return
      }
      const dsp = this.dsp
      this.port.onmessage = ({ data }: MessageEvent<'close' | 'read' | 'retire' | object>) => {
        if (!this.open) return
        try {
          if (data === 'close') {
            this.open = false
            this.finish()
          } else if (data === 'retire') dsp.retire?.()
          else if (data === 'read') {
            const valves = dsp.valves
            this.port.postMessage(valves ? { values: dsp.meter, valves } : dsp.meter)
          } else dsp.update(data as object)
        } catch (cause) {
          this.stop('control update', cause)
        }
      }
    }
    private finish() {
      if (!this.end) return
      this.end = 0
      this.port.postMessage('finished')
    }
    private stop(stage: string, cause: unknown) {
      if (!required) throw cause
      this.open = false
      this.port.postMessage({ kernelFailure: required + ' ' + stage + ' failed · ' + String(cause) })
      this.port.postMessage('failed')
    }
    process([input]: Float32Array[][], [output]: [[Float32Array, Float32Array]]) {
      if (this.open && this.dsp) {
        // Preserve the distinction between mono and disconnected inputs.
        const l = input?.[0], r = input?.[1]
        try {
          this.dsp.process(currentTime, l && this.left(l), r && this.right(r), output[0], output[1])
          if (this.end && currentFrame + output[0].length >= this.end) this.finish()
          return true
        } catch (cause) {
          this.stop('render', cause)
        }
      }
      // A trap can interrupt either stereo lane halfway through a quantum.
      // Retire the instance and discard the entire incomplete output.
      output?.[0]?.fill(0)
      output?.[1]?.fill(0)
      return false
    }
  }
  registerProcessor(name, Strip)
}
/** Require the module in production source, independently of cloning the frame.
 * This also lets a direct numerical test construct an isolated scalar reference. */
export const stripProcessor = (name: string, make: string, required = '', moduleKey = 'fourierModule') =>
  `(${register.toString()})('${name}', ${workletInput.toString()}, ${make}, ${JSON.stringify(required)}, ${JSON.stringify(moduleKey)})`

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
export const volumeStripProcessor = (name: string, make: string, required = '', moduleKey = 'fourierModule') =>
  stripProcessor(name, `(rate,frame)=>(${followMaster.toString()})(rate,frame,(${make})(rate,frame))`, required, moduleKey)

interface StripEffect<Frame extends object> {
  processor: string
  source: () => string
  /** Use the shared audio program for this strip. Only a compiled module
   * crosses the worklet boundary. Each processor owns its delay history. */
  fourier?: string
  /** A dedicated module with the same loading and failure rules as Fourier. */
  program?: { label: string; prepare(): Promise<Record<string, WebAssembly.Module>> }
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
  const required = effect.fourier ?? effect.program?.label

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
    let retire: (() => void) | undefined
    let confirm: (() => void) | undefined
    let wired = false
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
    // A strip that already played without the effect keeps its direct sound
    // until the processor takes over. One that begins with the effect waits
    // in silence, and a failed one stays silent.
    let played = false
    function sync() {
      const starting = played && reading.state === 'loading' && !('startRendering' in ctx)
      const next = node && !confirm && (on || leaving) ? 'wet' : open && (starting || !(on && required)) ? 'dry' : 'muted'
      if (next === path) return
      path = next
      adjust(wet.gain, +(next === 'wet'))
      if (required && next === 'muted' && on) {
        // Cancel even a previous bypass ramp. A failed load cannot leak a
        // decaying copy of the input while the host displays the error.
        dry.gain.cancelScheduledValues?.(ctx.currentTime)
        nodes.initialize(dry.gain, 0)
      } else adjust(dry.gain, +(next === 'dry'))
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
      confirm?.()
      confirm = undefined
      if (node) {
        if (wired) input.disconnect(node)
        wired = false
        node.disconnect()
        if (retire) {
          // The offline listener owns any in-flight fault until the terminal
          // report, including while a retired graph is being disconnected.
          retire()
          retire = undefined
        } else {
          node.onprocessorerror = null
          node.port.onmessage = null
          node.port.postMessage('close')
          node.port.close()
        }
        node = undefined
      }
      measure = undefined
      reading.valves = undefined
      if (!installing) ready = undefined
      reading.values.fill(0)
      reading.state = 'idle'
    }
    function failed(stage: string, cause?: unknown) {
      if (reading.state === 'unavailable' || reading.state === 'idle') return reading.error
      release()
      failure.note()
      reading.state = 'unavailable'
      sync()
      if (!required) return
      failRender(ctx, required)
      // Latch the fault before notifying the host. Reading the rack again
      // must expose the same rejection, even after the original load settled.
      const reason = cause instanceof Error ? cause.message : String(cause ?? '')
      const error = audioKernelFailure(required, reason ? stage + ' · ' + reason : stage, cause)
      reading.error = error
      ready = Promise.reject(error)
      void ready.catch(() => {})
      return error
    }
    async function load() {
      installing = true
      try {
        // No audio quantum runs on the reference engine while loading.
        let modules: Record<string, WebAssembly.Module> | undefined
        if (required) {
          // The page can be busy for seconds while WaterfallSim starts. Wait as long as its program may take.
          let timeout: ReturnType<typeof setTimeout> | undefined
          try {
            const [, prepared] = await Promise.race([
              Promise.all([install(ctx), effect.program ? effect.program.prepare() : prepareFourier()]),
              new Promise<never>((_, reject) => {
                if (typeof setTimeout === 'function')
                  timeout = setTimeout(() => reject(Error('worklet registration timed out')), audioStartLimit)
              }),
            ])
            if (effect.program) modules = prepared as Record<string, WebAssembly.Module>
          } finally {
            if (timeout !== undefined) clearTimeout(timeout)
          }
        } else await install(ctx)
        if (reading.state !== 'loading' || ctx.state === 'closed') return
        // Transfer exactly once. Updates never carry the compiled program.
        // Running contexts can confirm worklet construction before a live
        // crossfade. Offline and suspended contexts may not run the constructor
        // until rendering starts. Offline completion uses the render barrier.
        const acknowledge = !!required && ctx.state === 'running' && !('startRendering' in ctx)
        const options: AudioWorkletNodeOptions = {
          channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2],
          processorOptions: required ? { ...sent, renderEnd: renderEnd(ctx), confirm: acknowledge } : sent,
        }
        node = effect.program ? kernelNode(ctx, effect.processor, options, modules)
          : effect.fourier ? fourierNode(ctx, effect.processor, options)
          : new AudioWorkletNode(ctx, effect.processor, options)
        const active = node
        if (required) {
          const meter = stripMeter(node.port, reading)
          let detail: string | undefined
          retire = listenWorklet<MeterData | { kernelFailure: string } | { activated: true }>(ctx, node, required, data => {
            if ('activated' in data) confirm?.()
            else if ('kernelFailure' in data) detail = data.kernelFailure
            else meter.receive(data)
          }, () => {
            if (node === active) failed('processor stopped', detail)
          })
          measure = meter.read
        } else {
          node.onprocessorerror = event => {
            if (node === active) failed('processor stopped', event)
          }
          measure = meterReader(node.port, reading)
        }
        input.connect(node)
        wired = true
        node.connect(wet)
        if (acknowledge) {
          await new Promise<void>(resolve => {
            const timer = setTimeout(() => {
              if (node === active) failed('worklet activation timed out')
            }, audioStartLimit)
            confirm = () => {
              clearTimeout(timer)
              resolve()
            }
          })
          confirm = undefined
          if (reading.error) throw reading.error
          if (node !== active) return
        }
        reading.state = 'active'
        sync()
      } catch (cause) {
        const error = failed('activation failed', cause)
        if (error) throw error
      } finally {
        installing = false
        if (!node && !reading.error) ready = undefined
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
      played = true
      sync()
      if (reading.error || reading.state === 'idle' || !ready || cancelRelease) return
      // A pending processor has no tail. Retire this activation before the
      // shared install completes, without scheduling a silent fade marker.
      if (!node || confirm || ctx.currentTime === 0) finish()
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
        // EQ+ boards may be carried into a new scene with the same settings.
        // Keep the rejection visible for this scene and retry only on a new one.
        const retry = reading.state === 'unavailable' && !failure.lasts && (!reading.error || effect.program)
        if (reading.state === 'idle' || retry) {
          // Automation can cross bypass many times before one module arrives.
          // Keep one waiter per strip, using the latest active frame.
          reading.error = undefined
          reading.state = 'loading'
          if (!installing) {
            ready = load()
            // Live controls need not await ready. Offline consumers still get
            // its rejection and cannot treat a silent strip as a success.
            void ready.catch(() => {})
          }
        } else if (node && changed) {
          try { node.port.postMessage(message ?? sent) } catch (cause) {
            if (!required) throw cause
            failed('control transfer failed', cause)
          }
        }
        sync()
      },
      /** A parallel return is fed past its effects. It must not get a second dry copy here. */
      route(audible: boolean) {
        open = audible
        sync()
      },
      get ready() { return reading.state === 'loading' || reading.state === 'active' || (on && reading.error) ? ready : undefined },
      get starting() { return on && reading.state === 'loading' ? ready : undefined },
      // A brief bypass can leave a delay line running behind the dry wire.
      get running() { return !!node },
      get unavailable() { return reading.state === 'unavailable' },
      /** Unavailable and wanted. An effect that failed after it was switched off, while its
       * fade or its delay line was still running, is not missed. */
      get lost() { return on && reading.state === 'unavailable' },
      get processing() { return !!node && !confirm && on },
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
