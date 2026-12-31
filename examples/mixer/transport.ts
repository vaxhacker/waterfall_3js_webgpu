// The desk owns the clips, transport and device. The SDK owns each EQ.
import { createEqualizer, eqPlan, outputEQDefaults, type OutputEQSettings } from '@waterfallsim/sdk/audio/eq'
import { masterDelay } from '@waterfallsim/sdk/audio/mastering'
import { atAudioTime } from '@waterfallsim/sdk/audio/nodes'
import { wave } from '@waterfallmusic/sdk/wave'

export { wave }

interface Strip {
  load: number
  settings: OutputEQSettings
  volume: number
  pan: number
  printed?: boolean
  buffer?: AudioBuffer
}

/** One player to start. Times are absolute, offsets are seconds in the buffer. */
export interface LoopTake {
  readonly buffer: AudioBuffer
  readonly at: number
  readonly offset: number
  readonly loop?: { readonly from: number; readonly to: number }
  readonly until?: number
}
/** Start one of them. The caller connects it and closes it. */
export function playTake(source: AudioBufferSourceNode, take: LoopTake) {
  source.buffer = take.buffer
  if (take.loop) {
    source.loop = true
    source.loopStart = take.loop.from
    source.loopEnd = take.loop.to
  }
  source.start(take.at, take.offset)
  if (take.until !== undefined) source.stop(take.until)
}

// How long one clip player takes to hand over to the next, in seconds.
const joinSeconds = 0.005
const newStrip = (): Strip => ({ load: 0, settings: outputEQDefaults, volume: 0.5, pan: 0 })
/** Independent playback, EQ and buffers for one project. A host with its own
 * audio settings supplies `open` and `resume`, so clips play through the same
 * output. `active` turns false once this playback has been replaced. */
export function createClipDeck({
  allowFileImport = true,
  strips = [newStrip(), newStrip()] as readonly [Strip, Strip],
  open = () => new AudioContext({ sampleRate: 48000 }),
  resume = (ctx: AudioContext, _active: () => boolean) => ctx.resume(),
} = {}) {
  let filesAllowed = allowFileImport
  const events = new EventTarget()
  let device: AudioContext | undefined
  function playbackContext() {
    return device
  }
  let cancelEnd: (() => void) | undefined
  let startTime = 0
  let revision = 0
  const voices = new Map<Strip, ReturnType<typeof connect>>()
  const hosted = new Map<Strip, ReturnType<typeof connect>>()

  function connect(
    ctx: BaseAudioContext,
    strip: Strip,
    buffer: AudioBuffer,
    destination: AudioNode = ctx.destination,
  ) {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const eq = createEqualizer(ctx, 'audio')
    const fader = ctx.createGain()
    const pan = ctx.createStereoPanner()
    pan.channelCountMode = 'explicit'
    pan.pan.value = strip.pan
    eq.update(strip.settings)
    fader.gain.value = strip.volume
    source.connect(eq.input)
    eq.output.connect(pan).connect(fader).connect(destination)
    return {
      source,
      input: eq.input,
      seconds: eq.seconds,
      update() {
        const before = eq.seconds
        eq.update(strip.settings)
        pan.pan.setTargetAtTime(strip.pan, ctx.currentTime, 0.008)
        fader.gain.setTargetAtTime(strip.volume, ctx.currentTime, 0.008)
        return before !== eq.seconds
      },
      release() {
        source.disconnect()
        eq.disconnect()
        pan.disconnect()
        fader.disconnect()
      },
    }
  }

  /** Use the same clip EQ and pan in an external desk. Offline renders never
   * subscribe to subsequent fader edits. A song that repeats only a part of
   * itself passes `cut`, which says what to play of each clip from a moment on. */
  function patchClips(
    ctx: BaseAudioContext,
    destinations: readonly [AudioNode, AudioNode],
    when: number,
    offset: number,
    live: boolean,
    cycle = 0,
    cut?: (buffer: AudioBuffer, at: number) => LoopTake[],
  ) {
    // Every player that is running or booked. Live ones have a gain of their own,
    // so that one can hand over to the next without a click.
    const pending = new Map<
      AudioBufferSourceNode,
      { edge: GainNode | undefined; at: number; leaving: boolean }
    >()
    const ports = strips.flatMap((strip, i) => {
      const buffer = strip.buffer
      if (!buffer || strip.printed) return []
      const voice = connect(ctx, strip, buffer, destinations[i]!)
      if (live) hosted.set(strip, voice)
      return [{ voice, strip, buffer }]
    })
    // Use one processing chain per strip across repeats. A short clip has
    // silence until the next downbeat, even when another clip is longer.
    let lap = 0
    let origin = when - offset
    let fresh = true
    let joined = -Infinity
    /** Connect a player that starts at this time. */
    function keep(source: AudioBufferSourceNode, input: AudioNode, at: number) {
      const edge = live ? ctx.createGain() : undefined
      if (edge) {
        source.disconnect()
        source.connect(edge).connect(input)
        if (at === joined) {
          edge.gain.value = 0
          edge.gain.setValueAtTime(0, at)
          edge.gain.linearRampToValueAtTime(1, at + joinSeconds)
        }
      } else source.connect(input)
      pending.set(source, { edge, at, leaving: false })
      source.onended = () => {
        pending.delete(source)
        source.disconnect()
        edge?.disconnect()
      }
    }
    function loopFrom(at: number, takes: NonNullable<typeof cut>) {
      for (const { voice, buffer } of ports)
        for (const take of takes(buffer, at)) {
          const source = ctx.createBufferSource()
          keep(source, voice.input, take.at)
          playTake(source, take)
        }
    }
    function schedule() {
      if (!ports.length || cut) return
      if (cycle > 0) lap = Math.max(lap, Math.floor((ctx.currentTime - origin) / cycle))
      while (lap === 0 || (cycle > 0 && origin + lap * cycle <= ctx.currentTime + 0.45)) {
        const start = origin + lap * cycle
        const time = Math.max(when, start, ctx.currentTime)
        for (const { voice, buffer } of ports) {
          if (time - start >= buffer.duration) continue
          const source = fresh ? voice.source : ctx.createBufferSource()
          if (!fresh) source.buffer = buffer
          keep(source, voice.input, time)
          source.start(time, Math.max(0, time - start))
        }
        fresh = false
        lap++
      }
    }
    if (cut) loopFrom(when, cut)
    else schedule()
    return {
      schedule,
      /** Go on from this moment with a part of the song, or with whole laps of
       * `cycle` seconds that count from `origin`. */
      follow(at: number, next: { cut: NonNullable<typeof cut> } | { origin: number; cycle: number }) {
        // A drag can replace the next player before its fade has even begun.
        if (at < joined + joinSeconds) at = joined > ctx.currentTime ? joined : joined + joinSeconds
        for (const [node, player] of pending) {
          if (player.leaving) continue
          player.leaving = true
          const { edge } = player
          if (player.at >= at) {
            node.stop()
            continue
          }
          edge?.gain.setValueAtTime(1, at)
          edge?.gain.linearRampToValueAtTime(0, at + joinSeconds)
          node.stop(at + joinSeconds)
        }
        joined = at
        if ('cut' in next) {
          cut = next.cut
          loopFrom(at, cut)
          return
        }
        cut = undefined
        when = at
        origin = next.origin
        cycle = next.cycle
        lap = Math.max(0, Math.floor((at - origin) / cycle))
        schedule()
      },
      close() {
        for (const [node, { edge }] of pending) {
          node.onended = null
          node.stop()
          node.disconnect()
          edge?.disconnect()
        }
        pending.clear()
        for (const { voice, strip } of ports) {
          if (hosted.get(strip) === voice) hosted.delete(strip)
          voice.release()
        }
      },
    }
  }

  function setStrip(track: 0 | 1, settings: OutputEQSettings, level: number, pan: number, muted: boolean) {
    const strip = strips[track]
    const volume = muted ? 0 : level
    if (strip.volume === volume && strip.pan === pan && strip.settings === settings) return
    strip.settings = settings
    strip.volume = volume
    strip.pan = pan
    hosted.get(strip)?.update()
    return voices.get(strip)?.update()
  }

  // The preview is the peak across channels in each time bin, before processing.
  // Build it once per decode, outside the render and playback loops.
  function waveform(buffer: AudioBuffer) {
    const bins = 320
    const samples = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i))
    let path = ''
    for (let i = 0; i < bins; i++) {
      const left = Math.floor((i * buffer.length) / bins)
      const right = Math.ceil(((i + 1) * buffer.length) / bins)
      let peak = 0
      for (const channel of samples) {
        for (let j = left; j < right; j++) peak = Math.max(peak, Math.abs(channel[j]!))
      }
      const height = Math.max(1, Math.min(48, Math.round(peak * 48)))
      path += `M${i + 0.5} ${50 - height}v${height * 2}`
    }
    return path
  }

  async function loadClip(track: 0 | 1, file: File) {
    if (!filesAllowed) throw Error('This deck accepts internal recordings only.')
    const strip = strips[track]
    const request = ++strip.load
    // Decoding a file never opens the output device.
    const decoder = new OfflineAudioContext(2, 1, 48000)
    const buffer = await decoder.decodeAudioData(await file.arrayBuffer())
    if (request !== strip.load) throw Error('Clip selection changed')
    return loadBuffer(track, buffer)
  }

  /** A host can turn file import off for good. Nothing turns it back on. */
  function refuseFiles() {
    filesAllowed = false
  }

  function clipBuffer(track: 0 | 1) {
    // A printed take is available in the clip audition, never doubled in the live mix.
    return strips[track].printed ? undefined : strips[track].buffer
  }

  /** The clips and their channel settings as they are now. Another deck can
   * play them without following later edits here. */
  function takes(): readonly [Strip, Strip] {
    return [{ ...strips[0] }, { ...strips[1] }]
  }

  function loadBuffer(track: 0 | 1, buffer: AudioBuffer, printed = false) {
    const strip = strips[track]
    strip.load++
    const path = waveform(buffer)
    stop()
    strip.buffer = buffer
    strip.printed = printed
    events.dispatchEvent(new Event('clips-change'))
    return { duration: buffer.duration, path }
  }

  function clearClip(track: 0 | 1) {
    const strip = strips[track]
    strip.load++
    delete strip.buffer
    events.dispatchEvent(new Event('clips-change'))
  }

  function elapsed() {
    return device && voices.size ? Math.max(0, device.currentTime - startTime) : 0
  }

  function stop() {
    revision++
    cancelEnd?.()
    cancelEnd = undefined
    for (const voice of voices.values()) {
      voice.source.stop()
      voice.release()
    }
    voices.clear()
    if (device) {
      void device.close()
      device = undefined
    }
  }

  async function play(offset: number, ended: () => void) {
    stop()
    if (!strips.some(strip => strip.buffer && strip.buffer.duration > offset))
      throw Error('No audio after the cursor')
    events.dispatchEvent(new Event('preview'))
    const request = revision
    const ctx = open()
    device = ctx
    try {
      await resume(ctx, () => revision === request)
      if (revision !== request) return
      for (const strip of strips) {
        if (!strip.buffer || strip.buffer.duration <= offset) continue
        voices.set(strip, connect(ctx, strip, strip.buffer))
      }
      // The cursor follows the audible signal. Start slower processors first
      // and keep them connected until the last sample reaches the output.
      const tracks = [...voices.values()]
      startTime = ctx.currentTime + 0.05 + Math.max(...tracks.map(track => track.seconds))
      for (const track of tracks) track.source.start(startTime - track.seconds, offset)
      const duration = Math.max(...tracks.map(track => track.source.buffer!.duration))
      cancelEnd = atAudioTime(ctx, startTime + duration - offset, () => {
        if (request !== revision) return
        cancelEnd = undefined
        stop()
        ended()
      })
    } catch (error) {
      if (request !== revision) return
      stop()
      throw error
    }
  }

  // Use exactly the same connections as playback. Capture strip values at the
  // start, so an edit while encoding cannot change half the exported file.
  async function mixdown() {
    const frames = Math.max(...strips.map(strip => strip.buffer?.length ?? 0))
    if (!frames) throw Error('Load an audio file first')
    // OfflineAudioContext needs its final length before the first node exists.
    const lead = Math.max(
      ...strips.map(strip => {
        if (!strip.buffer) return 0
        const plan = eqPlan('audio', strip.settings)
        return plan.wet ? masterDelay(48000, plan.engine, plan.oversample) : 0
      }),
    )
    const ctx = new OfflineAudioContext(2, frames + lead, 48000)
    const tracks = strips.flatMap(strip => (strip.buffer ? [connect(ctx, strip, strip.buffer)] : []))
    try {
      for (const track of tracks) track.source.start(lead / ctx.sampleRate - track.seconds)
      return wave(await ctx.startRendering(), lead)
    } finally {
      for (const track of tracks) track.release()
    }
  }

  return {
    events,
    playbackContext,
    patchClips,
    setStrip,
    loadClip,
    refuseFiles,
    loadBuffer,
    clipBuffer,
    takes,
    clearClip,
    elapsed,
    stop,
    play,
    mixdown,
  }
}

export type ClipDeck = ReturnType<typeof createClipDeck>
