import { renderAhead } from '@waterfallmusic/sdk/loop-clock'
import type { decodePart } from '@waterfallmusic/sdk/receiver'

// Regenerate from tools/buffer-wasm/kernel.wat. Only the immutable program
// is cached across desks. A song never shares a queue, clock or mutable view.
const bufferBytes =
  'AGFzbQEAAAABLgdgAAF/YAJ8fAF8YAR8fHx8AXxgAn9/AX9gAX8Bf2ADf3x8AX9gBX98fHx8AXwCDwEDZW52Bm1lbW9yeQIAAQMMCwABAgICAgMEBAUGBzwHBGVkaXQAAQRwbGFuAAIHcmVzZXJ2ZQADBGdhdGUABAdwcmV2aWV3AAUEcGFjawAJCGhhbmRvdmVyAAoKwQkLCgA/AEELdEEhawtLACAARAAAAAAAAAAAZCAARPyp8dJNYqA/ZXEgAUR7FK5H4Xq0P2VxBHxE/Knx0k1icD8gAEQAAAAAAADQP6KlBUT8qfHSTWKQPwsLjgEBAnwgA0QAAAAAAAAAAGYEQEEAIAM5AwAgAw8LRHsUrkfherQ/IABE/Knx0k1ioD+gpSEEIAFEAAAAAAAA4D9lBEAgAiABRJqZmZmZmak/oqEhBSABIARE/Knx0k1ikD+hZARAIAUgAUT6fmq8dJOoP6ClIQULC0EAIAQgBUQzMzMzMzPTP6SlOQMAIAQLDQAgAyAAIAGgIAKlpAs+ACADRAAAAAAAAAAAZARAIAIgACADoKQPCyABIABEmpmZmZmZ2T+gZARAIAAPCyACIABEmpmZmZmZ6T+gpAsuAQF8IABEAAAAAAAAAEAgAqIgACACoKSlIQREAAAAAAAA8D8gBCABo5ugIAOhCwwAIAAgASAAIAFJGwsOAEGADD8AQQ90aiAAawvWAQEMf0GACCEBIABBBHQhBEEQIQMCQANAIAMgBE8NASABEAchAiACIQogASEFIAEgBGohCQNAIAUgA2ogCRAGIQcgByEGIAcgA2ogCRAGIQgDQCAGIAhGIQwgBSAHSSAGIAhJcQRAIAUrAwAgBisDAGUhDAsgDARAIAUhCyAFQRBqIQUFIAYhCyAGQRBqIQYLIAogCykDADcDACAKIAspAwg3AwggCkEQaiEKIAUgB0kgBiAISXINAAsgCCEFIAUgCUkNAAsgAiEBIANBAXQhAwwACwsgAQvJAgUEfwF8BH8BfAF/IAAQAEsEQEEADwtBgAFBAEGABPwLACAAEAghAyADIABBBHRqIQQgAxAHIQUgBSEGIAZBAEEQ/AsAAkADQCADIARPDQEgAysDACEHIAMrAwj8AiEIIANBEGohAyAIRSAIQf8AakH+AktyBEBBAA8LIAhBgAFOBEAgCEGAAWu3IQIFIAhBACAIayAIQQBKGyEJIAlBAnQhCyALKAKAAUEBQX8gCEEAShtqIQ0gDUEASARAQQAPCyALIA02AoABIAkgCkkNASAJIQoCQANAIApFDQEgCkECdCgCgAENASAKQQFrIQoMAAsLCyAKuCABoiACokQAAAAAf0E/QaMhDCAHIAYrAwBiBEAgDCAGKwMIYQ0BIAZBEGohBiAGIAc5AwALIAYgDDkDCAwACwtBEEEBIAYgBWtBBHZqNgIAIAULnAICBH8HfCAAEABLBEBEAAAAAAAA8L8PCyAAQQR0IQhBCCADOQMAA0AgASAFuCACoqAhCUGACCEGAkADQCAGQYAIIAhqTwRAIAkPCyAGKwMAIQsgCyAJIAShZiALIAkgA6BlcQ0BIAZBEGohBgwACwsgBUEBaiEFIAVBBUkNAAsgCSEKIAQhDyAAEAghBiAGIAhqIQcgASAERAAAAAAAAABAoqEhCwJAA0AgASALIAREAAAAAAAAAECioKUhDCAMIApkDQEgBiAHRgR8IAogA6AgBKAFIAYrAwALIQsgCyAEoSENIAMgDSAMoaQhDiAOIA9kBEAgDiEPIAogDSAOoaQhCQsgBkEQaiEGIAYgB00NAAsLQQggDzkDACAJCw=='

type Part = ReturnType<typeof decodePart>
type Kernel = {
  edit(batch: number, lead: number): number
  plan(batch: number, elapsed: number, prior: number, fixed: number): number
  reserve(now: number, seconds: number, prepared: number, end: number): number
  gate(now: number, until: number, stop: number, extra: number): number
  preview(batch: number, block: number, delay: number, queued: number): number
  pack(count: number, volume: number, expression: number): number
  handover(count: number, first: number, stride: number, fade: number, sample: number): number
}

const firstWord = 1024 / 8
const midi = (value: number) => Number.isInteger(value) && value >= 0 && value <= 127
const bytes = () => Uint8Array.from(atob(bufferBytes), c => c.charCodeAt(0))
let program: WebAssembly.Module | undefined
let preparing: Promise<void> | undefined
let unavailable: Error | undefined
let firstWorkspace: ReturnType<typeof instantiate> | undefined

function instantiate(module: WebAssembly.Module, pages: number) {
  const memory = new WebAssembly.Memory({ initial: pages, maximum: pages })
  const instance = new WebAssembly.Instance(module, { env: { memory } })
  return { kernel: instance.exports as unknown as Kernel, memory }
}

function startupError(stage: string, cause: unknown) {
  const detail = cause instanceof Error ? cause.message : String(cause)
  return new Error(
    `WaterfallMusic needs WebAssembly to prepare playback. Buffer ${stage} failed. ${detail}`,
    { cause },
  )
}

/** The page awaits the one required module under its existing cover.
 * Standalone synchronous SDK callers instantiate the same small program
 * on first use. Neither path ever schedules notes in a second engine. */
export function prepareBuffering(): Promise<void> {
  if (unavailable) return Promise.reject(unavailable)
  if (program) return Promise.resolve()
  preparing ??= (async () => {
    let stage = 'compilation'
    try {
      const compiled = await WebAssembly.compile(bytes())
      // The first desk takes this workspace exactly once. A successful
      // compile alone cannot promise that the host will allow an instance.
      stage = 'instantiation'
      firstWorkspace = instantiate(compiled, 1)
      program = compiled
    } catch (cause) {
      unavailable = startupError(stage, cause)
      throw unavailable
    }
  })()
  return preparing
}

/**
 * One transport, one adventurer. Each clock tick updates two frontiers.
 *
 *                now             base           speculative
 *                 @...............|.................+
 *  streams        [===============)                 |
 *  reversible     [=================================)
 *  MIDI gates     [=======================================)
 *  live keys      ^ respond directly, outside the song queue
 *
 * A blindfold hides the future. Keep the last committed score playing
 * until both audio and notes can change together. Absolute seconds come
 * from the audio context, including after a device switch. A refill gap
 * says nothing about whether the sound card dropped a sample.
 */
export class MusicBuffering {
  private kernel: Kernel | undefined
  private words!: Float64Array
  private header!: Int32Array
  private capacity = 0
  private previous: number | undefined
  private longest = 0
  private late = 0
  private run = 0
  private observed = 0
  private uncovered = 0
  private unreserved = 0
  private base = 0
  private lead = 0
  private booked = 0
  private held = 0
  private packs = 0

  //     1 KiB header + two banks of (events + one) x 16 bytes
  // No bytes of PCM cross here. Account for the initial zero gain even
  // when every event after it emits a distinct edge. Replace scratch only
  // between calls. A failed allocation cannot publish a partial timeline.
  private engine(count = 0) {
    if (this.kernel && count <= this.capacity) return this.kernel
    const pages = Math.ceil((1024 + 32 * (count + 1)) / 65536)
    if (pages > 16384) throw RangeError('The playback plan exceeds the Wasm address budget.')
    if (unavailable) throw unavailable
    if (!program && preparing) throw Error('Await prepareBuffering() before opening the transport.')
    let stage = 'compilation'
    try {
      program ??= new WebAssembly.Module(bytes())
      stage = 'instantiation'
      const { kernel, memory } = pages === 1 && firstWorkspace ? firstWorkspace : instantiate(program, pages)
      if (pages === 1) firstWorkspace = undefined
      this.words = new Float64Array(memory.buffer)
      this.header = new Int32Array(memory.buffer, 0, 5)
      this.capacity = pages * 2048 - 33
      this.kernel = kernel
      return kernel
    } catch (cause) {
      const error = startupError(stage, cause)
      if (!program) unavailable = error
      throw error
    }
  }

  /** Claim a private workspace before the first scheduling deadline. */
  ready() {
    this.engine()
  }

  /** Start another run at Play, seek or device replacement. Keep the
   * private scratch page warm, forget the old device's timing entirely. */
  reset() {
    this.run++
    this.observed = this.uncovered = this.unreserved = 0
    this.previous = undefined
    this.longest = this.late = this.base = this.lead = this.booked = this.held = 0
    this.packs = 0
  }
  /** Snapshot on demand only. All times are seconds of the audio clock. */
  get status() {
    return {
      backend: this.kernel ? 'wasm' : 'pending',
      workspaceBytes: this.words?.byteLength ?? 0,
      rackSeconds: this.base,
      reversibleSeconds: this.lead,
      longestRefillSeconds: this.longest,
      run: this.run,
      lateRefills: this.late,
      uncoveredSeconds: this.uncovered,
      unreservedSeconds: this.unreserved,
      scheduledUntil: this.booked,
      reservedUntil: this.held,
      wasmEnvelopes: this.packs,
    } as const
  }
  get reversible() {
    return this.lead
  }

  /** Sample the device clock, never a future edit timestamp. Fixed
   * horizons used by offline renders and callers bypass the estimator. */
  plan(now: number, batch: number, fixed?: number, end = Infinity) {
    if (fixed !== undefined && (!Number.isFinite(fixed) || fixed < 0))
      throw RangeError('Choose a finite nonnegative lookahead.')
    const gap = this.previous === undefined ? 0 : Math.max(0, now - this.previous)
    // Rejected refills must not shorten the next gap or count twice.
    this.base = this.engine().plan(batch, gap, this.lead, fixed ?? -1)
    this.previous = now
    this.longest = Math.max(this.longest, gap)
    // Crossing the requested stop or mute is never a refill failure.
    // Count short-window misses separately from native device underruns.
    if (this.booked && now < end && now > this.booked + 1e-9) this.late++
    this.observe(now, end)
    this.lead = this.words[0]!
    return this.base
  }
  /** Seconds to collect adjacent note changes before preparing one replacement. */
  editDelay(batch: number) {
    return this.engine().edit(batch, this.lead)
  }
  // Measure time beyond each published horizon. A reservation can extend
  // either one between refills, but cannot cover time that already elapsed.
  private observe(now: number, end: number) {
    const until = Math.min(now, end)
    if (this.booked && until > this.booked + 1e-9) {
      this.uncovered += Math.max(0, until - Math.max(this.observed, this.booked))
      this.unreserved += Math.max(0, until - Math.max(this.observed, this.held))
    }
    this.observed = now
  }
  /** Publish only after the corresponding native calls have succeeded. */
  coverage(through: number, reserved = through, now = this.observed, end = Infinity) {
    this.observe(now, end)
    this.booked = through
    this.held = Math.max(through, reserved)
  }
  reserve(now: number, prepared: number, end: number) {
    return this.engine().reserve(now, renderAhead, prepared, end)
  }
  gate(now: number, until: number, stop: number, editing = false) {
    return this.engine().gate(now, until, stop, editing ? renderAhead : 0)
  }
  preview(batch: number, seconds: number, delay: number, queued: number) {
    return this.engine().preview(batch, seconds, delay, queued)
  }

  /**
   * One batch per part, no calls per strike. A complete result escapes
   * as ordinary edges so the next lap can reuse the same page immediately.
   *
   *      A   +v   -v   +v   -v   CC11+128   (write pairs in wire order)
   *           |    |    |    |       |
   *      A/B stable merge by f64 seconds, then count held velocities
   *           |    |    |    |       |
   *      B/A [time, gain] ...              (at most event count + 1)
   *
   * An overfull bag of holding gets another page before the first write.
   * Never truncate a release to fit. Reject malformed public MIDI before
   * integer conversion can turn it into a different event.
   */
  envelope(part: Part, returning?: { tick: number; turn: number }) {
    const { notes, volume, expression, expressionChanges } = part
    const count = notes.length * 2 + (expressionChanges?.length ?? 0)
    if (!midi(volume) || !midi(expression)) throw RangeError('Invalid MIDI level')
    const kernel = this.engine(count)
    const words = this.words
    let cursor = firstWord
    for (const { start, duration, velocity } of notes) {
      if (!midi(velocity) || !velocity || !Number.isFinite(start) || duration < 0)
        throw RangeError('Invalid MIDI note')
      let end = start + duration
      if (returning && end < returning.turn - 1e-9) {
        const { tick } = returning
        end = Math.min(end, (Math.floor((start + 1e-9) / tick) + 1) * tick)
      }
      if (!Number.isFinite(end)) throw RangeError('Invalid release')
      words[cursor++] = start
      words[cursor++] = velocity
      words[cursor++] = end
      words[cursor++] = -velocity
    }
    if (expressionChanges)
      for (const change of expressionChanges) {
        if (!midi(change.expression) || !Number.isFinite(change.seconds)) throw RangeError('Invalid CC11')
        words[cursor++] = change.seconds
        words[cursor++] = 128 + change.expression
      }
    const bank = kernel.pack(count, volume, expression)
    const size = this.header[4]!
    if ((bank !== 1024 && bank !== 512 + words.byteLength / 2) || size < 1 || size > count + 1)
      throw Error('Invalid gate plan')
    const edges = new Array<{ seconds: number; level: number }>(size)
    let at = bank / 8
    for (let i = 0; i < size; i++) {
      const seconds = words[at++]!
      const level = words[at++]!
      edges[i] = { seconds, level }
    }
    this.packs++
    return edges
  }

  /** Select one edit boundary for the retiring and incoming voices. */
  handover(attacks: readonly number[], first: number, stride: number, fade: number, sample: number) {
    const kernel = this.engine(attacks.length)
    const words = this.words
    for (let i = 0; i < attacks.length; i++) words[firstWord + i * 2] = attacks[i]!
    const at = kernel.handover(attacks.length, first, stride, fade, sample)
    const cross = words[1]!
    if (!(at >= first && at <= first + 4 * stride && cross >= sample && cross <= fade))
      throw Error('Invalid audio handover')
    return { at, cross }
  }
}
