import { audioProcessorFailure } from '@waterfallsim/sdk/audio/kernel'
import { confirms } from '@waterfallsim/sdk/audio/nodes'
import { failRender } from '@waterfallsim/sdk/audio/render'
import type { Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

/** Some instruments keep making sound for a key on each tick of the host.
 * Give them the song and its controls at the time of the sound. On disconnect
 * the host can still feed the releases, without passing any more edits. */
export interface StreamPlayer extends Processor {
  /** Comes before each update, with the patch of the device itself. An update can
   * bring a copy in which a modulator moved some of the settings. */
  stream?(song: object, patch: Patch, patchAt?: (time: number) => Patch): void
  heldKeys?(): Set<number>
  releaseKeys?(time: number): () => void
  /** When everything it plays is over, in seconds. The host waits for the sources
   * of each strike. A device that later reads on with others tells it here. */
  lastSound?(): number
}

/** Hard pan adds the two sides of an instrument after its own limiter. Leave
 * everything up to 0.94, the usual ceiling of one, alone and round off the last
 * 6% before full scale.
 * Web Audio holds the curve's endpoints for peaks outside [-1, 1]. */
export function panGuard(ctx: BaseAudioContext) {
  const guard = ctx.createWaveShaper()
  guard.curve = Float32Array.from({ length: 2001 }, (_, i) => {
    const x = (i - 1000) / 1000
    const over = Math.max(0, Math.abs(x) - 0.94)
    return x - (Math.sign(x) * over * over) / (2 * 0.06)
  })
  return guard
}

/** How long an export waits for an answer, in ms. The start of a render has the same limit. */
const patience = 30_000
/** One such wait. Without an `end` it fails with this text. */
function openWait(late: string) {
  let end: (error?: Error) => void = () => {}
  const done = new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(Error(late)), patience)
    end = error => {
      clearTimeout(timer)
      if (error) reject(error)
      else resolve()
    }
  })
  return { done, end }
}

/** A simulator can explicitly drive the original JS-only instruments one buffer at
 * a time. Never select this mode because worklets are missing or have failed.
 * In particular it cannot stand in for a Wasm processor. */
export function bufferedHost(ctx: BaseAudioContext) {
  return 'bufferedInstruments' in ctx && ctx.bufferedInstruments === true
}

/** Playback and export both require the chosen processor. Offline callers await
 * the rejection. The live clock cannot wait, so notify the host as well. Closing
 * a rack cancels its wait and a late rejection cannot affect the next rack. */
export function processorLoad(ctx: BaseAudioContext, device: string, loading: Promise<void>) {
  const { done, end } = openWait(device + ' does not load')
  loading.then(
    () => end(),
    cause => end(cause instanceof Error ? cause : Error(String(cause))),
  )
  void done.catch(error => {
    if (!('startRendering' in ctx) && ctx.state !== 'closed')
      audioProcessorFailure(device, 'processor setup failed', error)
  })
  return { ready: done, close: () => end() }
}

/** The way to the audio processor of an instrument. An export renders ahead of the page.
 * A message still on its way when the render goes on is heard late, and with it the first
 * beat or a setting that an LFO moves. `ready` asks the processor to send 'received' back
 * and resolves when it has done so. Then it has all that was sent before. There is nothing
 * to wait for when all has arrived, in playback, or while Firefox renders. */
export function processorPort(ctx: BaseAudioContext, node: AudioWorkletNode, device: string) {
  let sent = 0,
    arrived = 0
  let failure: Error | undefined
  /** Ends each wait, in the order of the questions. */
  const waits: ((error?: Error) => void)[] = []
  node.port.onmessage = () => waits.shift()?.()
  node.onprocessorerror = () => {
    // Firefox gives no answer on the way, so the end of the export asks for this as well.
    if (failure || ctx.state === 'closed') return
    if ('startRendering' in ctx) {
      failRender(ctx, device)
      failure = Error(device + ' stopped during export')
    } else failure = audioProcessorFailure(device, 'processor stopped')
    for (const end of waits.splice(0)) end(failure)
  }
  return {
    send(data: unknown) {
      sent++
      node.port.postMessage(data)
    },
    get ready(): Promise<void> | undefined {
      if (failure) return Promise.reject(failure)
      if (!confirms(ctx) || ctx.state === 'closed') return undefined
      if (arrived === sent) return undefined
      const last = sent
      const { done, end } = openWait(device + ' does not answer')
      waits.push(error => {
        if (!error) arrived = last
        end(error)
      })
      node.port.postMessage('received')
      return done
    },
    close() {
      if (!('startRendering' in ctx)) node.onprocessorerror = null
      node.port.postMessage(null)
      node.port.close()
      node.disconnect()
      // No answer comes any more.
      for (const end of waits.splice(0)) end()
    },
  }
}

/** An insert that only receives settings and pulses. During playback
 * keep the direct port and the mixer's per-output failure handling.
 * A short export can outrun the first message, so confirm its delivery
 * and any later edits before the host advances the render. */
export function effectPort(ctx: BaseAudioContext, node: AudioWorkletNode, device: string, output: AudioNode) {
  if ('startRendering' in ctx) return processorPort(ctx, node, device)
  node.onprocessorerror = () => processorStopped(ctx, device, output)
  return {
    ready: undefined,
    send: (data: unknown) => node.port.postMessage(data),
    close() {
      node.port.postMessage(null)
      node.port.close()
      node.disconnect()
    },
  }
}

/** The outputs of crashed processors. Nothing but silence comes out of them any more. */
const silenced = new WeakSet<AudioNode>()
export const isSilenced = (output: AudioNode) => silenced.has(output)

/** For an effect whose processor crashed. An export then fails instead of losing that sound.
 * Live, the strip finds the `output` that the effect played into, and the song pauses. */
export function processorLost(ctx: BaseAudioContext, device: string, output: AudioNode) {
  silenced.add(output)
  failRender(ctx, device)
}

/** The same for a processor that nobody else watches. A live desk also shows the cause. */
export function processorStopped(ctx: BaseAudioContext, device: string, output: AudioNode) {
  processorLost(ctx, device, output)
  if (!('startRendering' in ctx) && ctx.state !== 'closed') audioProcessorFailure(device, 'processor stopped')
}

/** One note of a channel while it sounds or waits to sound. */
export interface Voice {
  /** When its key goes down, in seconds. */
  readonly at: number
  /** When its last sound is over. */
  readonly end: number
  /** Give way at this moment, with a short fade if it already sounds. */
  yield(time: number): void
  /** Take that back and play to the end. */
  resume(): void
  /** Stop now and leave the graph. */
  close(): void
}

// The same instant, reached by two different sums.
const epsilon = 1e-9

/** The voices of one device. Scheduled times decide which one gives way, never
 * the clock, so playback and an export keep the same notes. A voice stays until
 * its time is over, because Stop and an edit still have to reach it. */
export function voicePool<V extends Voice>(ctx: BaseAudioContext, limit: number, slack = 0) {
  const voices = new Set<V>()
  const yielded = new Map<V, number>()
  const manual = new WeakSet<V>()
  const playing = (time: number) => [...voices].filter(v => !yielded.has(v) && v.end > time + slack)
  function remove(voice: V) {
    voices.delete(voice)
    yielded.delete(voice)
  }
  return {
    voices,
    remove,
    /** A queued replacement owns a slot, but the displaced voice still
     * sounds until that replacement begins. */
    playing(time: number) {
      return [...voices].filter(
        v => v.at <= time && v.end > time + slack && (yielded.get(v) ?? Infinity) > time,
      )
    },
    add(voice: V, panel = false) {
      if (panel) manual.add(voice)
      voices.add(voice)
      return voice
    },
    /** Call this before a new voice. The oldest gives way when all are in use. */
    room(time: number, panel = false) {
      for (const voice of [...voices]) if (voice.end <= ctx.currentTime) remove(voice)
      const sounding = playing(time)
      if (sounding.length < limit) return
      const oldest = sounding[0]!
      oldest.yield(time)
      // A manual strike and its steal survive a score recall at this instant.
      yielded.set(oldest, panel ? -Infinity : time)
    },
    /** Take back the notes that have not begun, and what they pushed out. */
    recall(now: number) {
      for (const voice of [...voices]) {
        if (voice.at >= now - epsilon && !manual.has(voice)) {
          voice.close()
          remove(voice)
        } else if ((yielded.get(voice) ?? -1) >= now - epsilon) {
          voice.resume()
          yielded.delete(voice)
        }
      }
    },
    close() {
      for (const voice of voices) voice.close()
      voices.clear()
      yielded.clear()
    },
  }
}

/** Notes of a channel stack higher than a pattern does. They meet here at a
 * quarter of their level and never pass full scale. */
export function chordGuard(ctx: BaseAudioContext, output: AudioNode) {
  let shaper: WaveShaperNode | undefined
  return {
    input() {
      if (!shaper) {
        shaper = ctx.createWaveShaper()
        shaper.curve = Float32Array.from({ length: 4097 }, (_, i) => 0.94 * Math.tanh((i - 2048) / 512))
        shaper.connect(output)
      }
      return shaper
    },
    close() {
      shaper?.disconnect()
    },
  }
}

/** How many notes of one device can sound at once. */
const limit = 64
/** Notes that play a buffer each, through nodes of their own if they need any. */
export function bufferNotes(ctx: BaseAudioContext, output: AudioNode) {
  const pool = voicePool<Voice>(ctx, limit)
  const guard = chordGuard(ctx, output)
  const fade = 0.005
  return {
    play(
      source: AudioBufferSourceNode,
      {
        at,
        seconds,
        velocity,
        offset = 0,
      }: { at: number; seconds: number; velocity: number; offset?: number },
      ...through: AudioNode[]
    ) {
      const touch = ctx.createGain()
      const level = velocity / 508
      const end = at + seconds
      touch.gain.value = level
      const chain = [source, ...through, touch]
      chain.reduce((from, to) => from.connect(to)).connect(guard.input())
      const leave = () => {
        for (const node of chain) node.disconnect()
      }
      let changed = 0
      pool.room(at)
      pool.add({
        at,
        end,
        yield(time) {
          changed = Math.max(at, time)
          if (time > at) {
            touch.gain.setValueAtTime(level, time)
            touch.gain.linearRampToValueAtTime(0, time + fade)
          }
          source.stop(time > at ? Math.min(end, time + fade) : at)
        },
        resume() {
          touch.gain.cancelScheduledValues(changed)
          source.stop(end)
        },
        close() {
          source.onended = null
          source.stop()
          leave()
        },
      })
      source.onended = leave
      source.start(at, offset)
      source.stop(end)
    },
    recall: pool.recall,
    close() {
      pool.close()
      guard.close()
    },
  }
}

/** A limit on overlapping sounds, independent of lookahead or the callback
 * that removes an ended source. Delayed grains can start out of order. */
export function strikeCapacity(ctx: BaseAudioContext, limit: number) {
  type Strike = { requested: number; start: number; end: number }
  let slots: Strike[] = []
  return {
    take(requested: number, start: number, end: number) {
      // Offline time stands still until all pulses have been queued. Pulses
      // arrive in order, even when a grain has its own start delay.
      const elapsed = 'startRendering' in ctx ? requested : ctx.currentTime
      slots = slots.filter(s => s.end > elapsed)
      const overlapping = slots.filter(s => s.start < end && s.end > start)
      if (overlapping.length >= limit) {
        // Occupancy can increase only at a start. Check the incoming start
        // and each later one within its span, including simultaneous heads.
        for (const at of new Set([start, ...overlapping.filter(s => s.start > start).map(s => s.start)]))
          if (overlapping.filter(s => s.start <= at && s.end > at).length >= limit) return false
      }
      slots.push({ requested, start, end })
      return true
    },
    recall(now: number) {
      slots = slots.filter(s => s.requested < now - epsilon)
    },
  }
}

/** Rendered strikes of one device. An audio buffer belongs to no context, so
 * they outlive Stop and a seek, which open a new one. The strike that was used
 * longest ago makes way, but as many stay as can sound at once. */
export function strikeStore(bytes = 32 * 2 ** 20) {
  const kept = new Map<string, AudioBuffer>()
  const size = (buffer: AudioBuffer) => 4 * buffer.length * buffer.numberOfChannels
  let total = 0
  return {
    has: (key: string) => kept.has(key),
    get(key: string, render: () => AudioBuffer) {
      const found = kept.get(key)
      const buffer = found ?? render()
      kept.delete(key)
      kept.set(key, buffer)
      if (found) return buffer
      total += size(buffer)
      for (const [id, old] of kept) {
        if (total <= bytes || kept.size <= limit) break
        total -= size(old)
        kept.delete(id)
      }
      return buffer
    },
  }
}
