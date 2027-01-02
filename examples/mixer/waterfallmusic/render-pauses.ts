import { prepareEQ } from '@waterfallsim/sdk/audio/dynamic-eq'
import { prepareFourier } from '@waterfallsim/sdk/audio/fourier'
import { audioModule, everyModule } from '@waterfallsim/sdk/audio/module'
import { analyserWindow, peakReader } from '@waterfallsim/sdk/audio/nodes'
import { prepareCassette } from '@waterfallsim/studio/audio/cassette-block'
import { prepareStudioBlock } from '@waterfallsim/studio/audio/field/block'
import type { EarReader } from '@waterfallsim/studio/scene/input-detector'

/** Lets the page change the graph of a render at exact places. The render stands
 * there until the page has made its changes. */
export interface RenderPauses {
  /** It can stand at every multiple of this many frames. */
  readonly step: number
  /** Resolves when the render stands at this frame. Ask for the next place before
   * start() or resume(). Rejects with a RenderSlip. */
  at(frame: number): Promise<unknown>
  /** Render all of it. */
  start(signal?: AbortSignal): Promise<AudioBuffer>
  resume(): Promise<unknown>
  /** Reads the peaks of the last 1024 frames before a stop, left and right. */
  meter(tap: AudioNode): { peaks(): readonly number[]; disconnect(): void }
  /** Reads the samples before a stop for the one follower of a pass. It is only there when
   * an analyser cannot do it. */
  ears?: EarReader
  /** Ask this when the render is over. Rejects with a RenderSlip, too. */
  settled?(): Promise<unknown>
}

/** The render went on before the page was ready, so what it made is not the song. */
export class RenderSlip extends Error {
  override name = 'RenderSlip'
  constructor() {
    super('Offline export missed a timing boundary. No file was saved.')
  }
}

/** How often a render may slip before the export gives up. */
const tries = 6

/** How long the render waits at each stop, in milliseconds. One slow turn of the page
 * is enough for a slip, and a busy computer has many. What was rendered is then thrown
 * away, and the song starts over in a new context with more time. */
export class RenderPace {
  private recent = [30]
  /** What the page needed at each frame, the longest of all tries. */
  private readonly took = new Map<number, number>()
  private slips = 0

  /** For the stop at this frame. Each slip doubles the time to spare. */
  wait(frame: number) {
    return 8 * 2 ** this.slips + 1.25 * Math.max(...this.recent, this.took.get(frame) ?? 0)
  }

  observe(frame: number, milliseconds: number) {
    // About five seconds of stops. Firefox clears its memory after some fifty of
    // them, and that turn has to stay in the estimate until the next one.
    this.recent = [...this.recent.slice(-255), milliseconds]
    this.took.set(frame, Math.max(milliseconds, this.took.get(frame) ?? 0))
  }

  /** Returns when the song may start over, and throws everything else. */
  again(error: unknown) {
    if (!(error instanceof RenderSlip) || ++this.slips === tries) throw error
  }
}

/** Most browsers can stop a render by themselves, between any two blocks. Firefox has
 * no suspend() for it, and there a processor does the same. `pairs` is how many taps
 * get a meter. `follows` keeps one more place for the tap of a follower. */
export function renderPauses(
  ctx: OfflineAudioContext,
  pairs: number,
  pace: RenderPace,
  signal?: AbortSignal,
  follows = false,
): RenderPauses | Promise<RenderPauses> {
  if ('suspend' in ctx)
    return {
      step: 128,
      at: frame => ctx.suspend(frame / ctx.sampleRate),
      start: () => ctx.startRendering(),
      resume: () => ctx.resume(),
      meter: tap => peakReader(ctx, tap),
    }
  return sleepingPauses(ctx, pairs, pace, signal, follows)
}

declare const currentFrame: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
declare function registerProcessor(
  name: string,
  ctor: new (options: GateOptions) => AudioWorkletProcessor,
): void

/** With `follows` the last input is the tap of a follower. */
type GateOptions = { numberOfInputs: number; processorOptions?: { follows: boolean } }

/** The next place to stand at, for how many milliseconds, and the number of this order.
 * Frame -1 lets the render run to its end. */
type Order = { frame: number; wait: number; count: number }
/** `ready` confirms the first order, which has to be there before the start. `at` comes
 * with the time of day when the render got there, and with the peaks of each tap. `heard`
 * has the blocks of 128 frames that the follower's tap played since the last stop. */
type Answer =
  | 'ready'
  | 'on'
  | 'slip'
  | { at: number; time: number; peaks: number[]; heard?: Float32Array[][] }

/* Firefox renders in steps of 10 ms. Between two of them it takes what the page has
 * done to the graph, and hands the processors their messages. Nothing gets through
 * during a step, and a processor can only make a step last longer. So this one sleeps
 * at the end of the last step before a stop, and all of the render waits for it.
 *
 * It has to know beforehand how long the page will take. When it was wrong, the next
 * step shows it. The page sends its changes first, then sets `count`, then sends the
 * next order. If both are there, so are all changes. Otherwise this is a slip. */
function register() {
  // This word belongs only to the offline processor. Check both shared
  // memory and permission to wait before acknowledging a single frame.
  // Polling the clock instead would pin a CPU for every pause in the song.
  const bed = new Int32Array(new WebAssembly.Memory({ initial: 1, maximum: 1, shared: true }).buffer)
  Atomics.wait(bed, 0, 0, 0)
  function sleep(wait: number) {
    if (!Number.isFinite(wait) || wait > 30_000) throw Error('Offline render wait exceeded 30 seconds.')
    Atomics.wait(bed, 0, 0, wait)
  }
  class Pauses extends AudioWorkletProcessor {
    static get parameterDescriptors() {
      return [{ name: 'count', defaultValue: 0, automationRate: 'k-rate' }]
    }
    private next: Order = { frame: -1, wait: 0, count: 0 }
    private answer: Order | undefined
    /** The first frame that needs the changes of the page. */
    private held = 0
    /** Peaks of the last eight blocks, for each ear of each tap. */
    private readonly peaks: Float32Array[]
    private readonly follows: boolean
    private heard: Float32Array[][] = []
    constructor({ numberOfInputs, processorOptions }: GateOptions) {
      super()
      this.follows = !!processorOptions?.follows
      this.peaks = Array.from({ length: 2 * numberOfInputs }, () => new Float32Array(8))
      this.port.onmessage = ({ data }: MessageEvent<Order>) => {
        this.answer = data
        if (data.count === 1) this.port.postMessage('ready')
      }
    }
    private measure(inputs: Float32Array[][]) {
      const place = (currentFrame / 128) % 8
      for (const [pair, ears] of inputs.entries())
        for (const ear of [0, 1]) {
          let peak = 0
          // A tap that is silent has no channels.
          for (const x of ears[ear] ?? []) peak = Math.max(peak, Math.abs(x))
          this.peaks[2 * pair + ear]![place] = Number.isFinite(peak) ? peak : 0
        }
    }
    process(inputs: Float32Array[][], _: unknown, { count }: Record<string, Float32Array>) {
      if (currentFrame === this.held) {
        const ready = this.answer && count![0] === this.answer.count
        this.next = ready ? this.answer! : { frame: -1, wait: 0, count: 0 }
        this.answer = undefined
        this.held = -1
        this.port.postMessage(ready ? 'on' : 'slip')
      }
      this.measure(inputs)
      // The engine uses its arrays again, so keep a copy. Behind the last stop nobody asks.
      if (this.follows && currentFrame < this.next.frame)
        this.heard.push(inputs[inputs.length - 1]!.map(ear => ear.slice()))
      if (currentFrame + 128 === this.next.frame) {
        this.held = this.next.frame
        this.port.postMessage({
          at: this.held,
          time: Date.now(),
          peaks: this.peaks.map(blocks => Math.max(...blocks)),
          ...(this.follows && { heard: this.heard }),
        })
        if (this.follows) this.heard = []
        sleep(this.next.wait)
      }
      return true
    }
  }
  registerProcessor('waterfall-render-pauses', Pauses)
}
const install = audioModule(() => `(${register.toString()})()`)

/** Milliseconds that the last word of the processor may take after the render. */
const overdue = 3000
/** Firefox can still be building the song's processors before the first reply. */
const startupLimit = 30_000
/** One turn of the page's own queue. Firefox collects what is done to the graph and
 * sends it off at the end of a turn. */
function turn() {
  return new Promise<void>(resolve => {
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = () => {
      port1.close()
      resolve()
    }
    port2.postMessage(null)
  })
}

/** A cancelled export must not have to wait for another render or a module
 * installation. Only startup has a time limit. */
export async function waitForRender<T>(pending: Promise<T>, signal?: AbortSignal, limit?: number) {
  if (!signal && !limit) return pending
  let timer: ReturnType<typeof setTimeout> | undefined
  let cancel: (() => void) | undefined
  try {
    return await new Promise<T>((resolve, reject) => {
      pending.then(resolve, reject)
      if (signal) {
        signal.throwIfAborted()
        cancel = () => reject(signal.reason)
        signal.addEventListener('abort', cancel)
      }
      if (limit) timer = setTimeout(() => reject(Error('The render processor timed out')), limit)
    })
  } finally {
    if (timer !== undefined) clearTimeout(timer)
    if (cancel) signal?.removeEventListener('abort', cancel)
  }
}

async function sleepingPauses(
  ctx: OfflineAudioContext,
  pairs: number,
  pace: RenderPace,
  signal: AbortSignal | undefined,
  follows: boolean,
): Promise<RenderPauses> {
  const gateReady = install(ctx).catch(cause => {
    throw new Error('Offline export requires an audio worklet, shared WebAssembly memory and Atomics.wait.', {
      cause,
    })
  })
  await waitForRender(gateReady, signal, startupLimit)
  // A lane can open an effect at any bar. Its module cannot load while the render
  // sleeps, and the page has no time to compile a kernel then. So all of them come first.
  const kernels = [prepareEQ(), prepareFourier(), prepareCassette(), prepareStudioBlock()]
  await waitForRender(Promise.allSettled([everyModule(ctx), ...kernels]), signal, startupLimit)
  signal?.throwIfAborted()
  const gate = new AudioWorkletNode(ctx, 'waterfall-render-pauses', {
    numberOfInputs: pairs + Number(follows),
    channelCount: 2,
    channelCountMode: 'explicit',
    ...(follows && { processorOptions: { follows } }),
  })
  // It is silent, and only has to belong to the render.
  gate.connect(ctx.destination)
  const count = gate.parameters.get('count')!
  // Firefox tells the page the time of a render late, or only at its end.
  let now = 0
  Object.defineProperty(ctx, 'currentTime', { configurable: true, get: () => now / ctx.sampleRate })

  let failure: Error | undefined
  let arrived: ((value?: unknown) => void) | undefined
  let fail: ((error: Error) => void) | undefined
  let peaks: readonly number[] = []
  /** What the follower's tap played last, for each ear, with the newest sample at the end. */
  let tape: Float32Array<ArrayBuffer>[] = []
  function hear(blocks: Float32Array[][]) {
    for (const [side, samples] of tape.entries()) {
      samples.copyWithin(0, 128 * blocks.length)
      let at = samples.length - 128 * blocks.length
      for (const ears of blocks) {
        // A tap that is silent has no channels.
        samples.set(ears[side] ?? new Float32Array(128), at)
        at += 128
      }
    }
  }
  /** Places where the render still has to say that the changes came in time. */
  let unsure = 1
  function answer(start: (resolve: (value?: unknown) => void) => void) {
    const promise = new Promise<unknown>((resolve, reject) => {
      fail = reject
      if (failure) reject(failure)
      else start(resolve)
    })
    // The page may still be busy with the last place when this one fails.
    promise.catch(() => {})
    return promise
  }
  let opening: ((error: Error) => void) | undefined
  function stop(error: Error) {
    failure ??= error
    opening?.(failure)
    fail?.(failure)
  }
  function slip() {
    stop(new RenderSlip())
  }
  gate.onprocessorerror = () => stop(Error('The render processor stopped'))
  gate.port.onmessageerror = () => stop(Error('The render processor reply could not be decoded.'))
  let ready: (() => void) | undefined
  let sure: (() => void) | undefined
  let from = 0
  let sent = 0
  let next = -1
  function send() {
    const wait = pace.wait(next)
    count.value = ++sent
    gate.port.postMessage({ frame: next, wait, count: sent } satisfies Order)
    next = -1
  }
  gate.port.onmessage = ({ data }: MessageEvent<Answer>) => {
    if (data === 'ready') ready?.()
    else if (data === 'slip') slip()
    else if (data === 'on') {
      if (!--unsure) sure?.()
    } else {
      now = data.at
      from = data.time
      peaks = data.peaks
      if (data.heard) hear(data.heard)
      unsure++
      arrived?.()
    }
  }
  // No answer comes any more once the render is over, apart from those on their way.
  ctx.addEventListener('complete', () => setTimeout(slip, overdue))
  let taps = 0
  return {
    // 10 ms, rounded up to whole blocks.
    step: Math.ceil(ctx.sampleRate / 100 / 128) * 128,
    at(frame) {
      next = frame
      return answer(resolve => {
        arrived = resolve
      })
    },
    async start(signal) {
      // The first order has to arrive before frame zero. If it never arrives,
      // there is no complete event to release either start() or the first at().
      await turn()
      const cancel = () => stop(signal!.reason)
      const timer = setTimeout(() => stop(Error('The render processor timed out')), startupLimit)
      try {
        signal?.addEventListener('abort', cancel)
        signal?.throwIfAborted()
        if (failure) throw failure
        await new Promise<void>((resolve, reject) => {
          ready = resolve
          opening = reject
          send()
        })
        signal?.throwIfAborted()
        if (failure) throw failure
        return ctx.startRendering()
      } catch (error) {
        stop(error as Error)
        throw error
      } finally {
        clearTimeout(timer)
        signal?.removeEventListener('abort', cancel)
        opening = ready = undefined
      }
    },
    async resume() {
      await turn()
      pace.observe(now, Math.max(0, Date.now() - from))
      send()
    },
    meter(tap) {
      const pair = taps++
      tap.connect(gate, 0, pair)
      return {
        peaks: () => peaks.slice(2 * pair, 2 * pair + 2),
        disconnect() {
          try {
            tap.disconnect(gate, 0, pair)
          } catch {
            // The tap closed first.
          }
        },
      }
    },
    ...(follows && {
      // The gate hears the same samples as an analyser. They come with its word that the
      // render stands, so none of them can be late.
      ears: (_: BaseAudioContext, tap: AudioNode, history?: number) => {
        const { size, frames } = analyserWindow(ctx.sampleRate, history)
        tape = [new Float32Array(size), new Float32Array(size)]
        tap.connect(gate, 0, pairs)
        return {
          meters: tape.map(ear => ({
            getFloatTimeDomainData: (samples: Float32Array<ArrayBuffer>) => samples.set(ear),
          })),
          samples: new Float32Array(size),
          start: Math.max(0, size - frames),
          disconnect() {
            try {
              tap.disconnect(gate, 0, pairs)
            } catch {
              // The tap closed first.
            }
          },
        }
      },
    }),
    settled: () =>
      answer(resolve => {
        if (unsure) sure = () => resolve()
        else resolve()
      }),
  }
}
