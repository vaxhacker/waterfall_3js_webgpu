// The desk owns the clips, transport and device. The SDK owns each EQ.
import { createEqualizer, eqDelay, eqPlan, outputEQDefaults, type OutputEQSettings } from '@waterfallsim/sdk/audio/eq'
import { atAudioTime } from '@waterfallsim/sdk/audio/nodes'
import { spectralDelay } from '@waterfallsim/sdk/audio/spectral-eq'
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

/** Seconds to fade between two places in a clip. */
const swap = .006

/** Seconds that spectral bands hold a strip back. They are new, so nothing
 * else makes up for their delay. */
function lateness({ settings }: Strip, rate: number) {
  const plan = eqPlan('audio', settings)
  return plan.wet && plan.spectral ? spectralDelay(rate) / rate : 0
}

const newStrip = (): Strip => ({ load: 0, settings: outputEQDefaults, volume: 0.5, pan: 0 })
/** Independent playback, EQ and buffers for one project. */
export function createClipDeck({ allowFileImport = true } = {}) {
  let filesAllowed = allowFileImport
  const events = new EventTarget()
  const strips = [newStrip(), newStrip()] as const
  let device: AudioContext | undefined
  function playbackContext() {
    return device
  }
  let cancelEnd: (() => void) | undefined
  let startTime = 0
  let revision = 0
  let started = false
  const voices = new Map<Strip, ReturnType<typeof connect>>()
  const hosted = new Map<Strip, { update(): void }>()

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
      get seconds() { return eq.seconds },
      ready: eq.ready,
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

  /** Seconds a host has to leave before its first bar, so that every strip can
   * be heard on it. A bounce cuts them off again. */
  function lead(rate: number) {
    return Math.max(0, ...strips.map(strip => strip.buffer && !strip.printed ? lateness(strip, rate) : 0))
  }

  /** Use the same clip EQ and pan in an external desk. Offline renders never
   * subscribe to subsequent fader edits. */
  function patchClips(
    ctx: BaseAudioContext,
    destinations: readonly [AudioNode, AudioNode],
    when: number,
    offset: number,
    live: boolean,
    cycle = 0,
  ) {
    const origin = when - offset
    const ports = strips.flatMap((strip, i) => {
      const buffer = strip.buffer
      if (!buffer || strip.printed) return []
      return [port(strip, buffer, connect(ctx, strip, buffer, destinations[i]!))]
    })
    // Without that lead a bounce has no time before its first bar. There every
    // pass waits for the latest strip that is heard, and the clips stay together.
    const wait = live ? 0 : Math.max(0, ctx.currentTime - when +
      Math.max(0, ...ports.map(({ strip, late }) => strip.volume ? late : 0)))

    function port(strip: Strip, buffer: AudioBuffer, voice: ReturnType<typeof connect>) {
      /** Each source with its pass, the time it starts, and a fade if it has one. */
      const pending = new Map<AudioBufferSourceNode, { lap: number; at: number; edge: GainNode | undefined }>()
      let late = lateness(strip, ctx.sampleRate), first: AudioBufferSourceNode | undefined = voice.source
      function drop(source: AudioBufferSourceNode) {
        source.onended = null
        source.stop()
        source.disconnect()
        pending.get(source)?.edge?.disconnect()
        pending.delete(source)
      }
      function cue(lap: number, soft = false) {
        const start = origin + lap * cycle
        // A late strip starts early. If the time for that has passed, it joins
        // further into the clip and is still on the beat.
        const at = Math.max(ctx.currentTime, Math.max(when, start) + wait - late)
        const place = Math.max(0, at - (start + wait - late))
        if (place >= buffer.duration) return
        const source = first ?? ctx.createBufferSource()
        const edge = soft ? ctx.createGain() : undefined
        if (!first) {
          source.buffer = buffer
          if (edge) {
            edge.gain.setValueAtTime(0, at)
            edge.gain.linearRampToValueAtTime(1, at + swap)
            source.connect(edge).connect(voice.input)
          } else source.connect(voice.input)
        }
        first = undefined
        pending.set(source, { lap, at, edge })
        source.onended = () => {
          pending.delete(source)
          source.disconnect()
          edge?.disconnect()
        }
        source.start(at, place)
      }
      /** Fade out a pass that already plays. */
      function leave(source: AudioBufferSourceNode, faded: GainNode | undefined) {
        const now = ctx.currentTime, edge = faded ?? ctx.createGain()
        if (!faded) {
          source.disconnect()
          source.connect(edge).connect(voice.input)
        }
        const level = edge.gain.value
        edge.gain.cancelScheduledValues(now)
        edge.gain.setValueAtTime(level, now)
        edge.gain.linearRampToValueAtTime(0, now + swap)
        pending.delete(source)
        source.onended = () => {
          source.disconnect()
          edge.disconnect()
        }
        source.stop(now + swap)
      }
      const item = {
        voice, strip, cue,
        get late() { return late },
        update() {
          voice.update()
          const next = lateness(strip, ctx.sampleRate)
          if (next === late) return
          late = next
          // Every pass was cued for the old delay, also the one that plays now.
          // Walk a copy, because each one is cued again.
          for (const [source, { lap, at, edge }] of [...pending]) {
            const playing = at <= ctx.currentTime
            if (playing) leave(source, edge)
            else drop(source)
            cue(lap, playing)
          }
        },
        close() {
          for (const source of pending.keys()) drop(source)
          if (hosted.get(strip) === item) hosted.delete(strip)
          voice.release()
        },
      }
      if (live) hosted.set(strip, item)
      return item
    }
    // Use one processing chain per strip across repeats. A short clip has
    // silence until the next downbeat, even when another clip is longer.
    let lap = 0
    function schedule() {
      if (!ports.length) return
      if (cycle > 0) lap = Math.max(lap, Math.floor((ctx.currentTime - origin) / cycle))
      while (lap === 0 || (cycle > 0 && origin + lap * cycle <= ctx.currentTime + 0.45)) {
        for (const { cue } of ports) cue(lap)
        lap++
      }
    }
    schedule()
    return {
      schedule,
      ready: Promise.all(ports.map(({ voice }) => voice.ready)).then(() => {}),
      close() {
        for (const port of ports) port.close()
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
      // A source that still waits for its EQ has nothing to stop.
      if (started) voice.source.stop()
      voice.release()
    }
    started = false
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
    const ctx = new AudioContext({ sampleRate: 48000 })
    device = ctx
    try {
      await ctx.resume()
      if (revision !== request) return
      for (const strip of strips) {
        if (!strip.buffer || strip.buffer.duration <= offset) continue
        voices.set(strip, connect(ctx, strip, strip.buffer))
      }
      // The cursor follows the audible signal. Start slower processors first
      // and keep them connected until the last sample reaches the output.
      const tracks = [...voices.values()]
      await Promise.all(tracks.map(track => track.ready))
      if (revision !== request) return
      startTime = ctx.currentTime + 0.05 + Math.max(...tracks.map(track => track.seconds))
      for (const track of tracks) track.source.start(startTime - track.seconds, offset)
      started = true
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
        return plan.wet ? eqDelay(plan, 48000) : 0
      }),
    )
    const ctx = new OfflineAudioContext(2, frames + lead, 48000)
    const tracks = strips.flatMap(strip => (strip.buffer ? [connect(ctx, strip, strip.buffer)] : []))
    try {
      await Promise.all(tracks.map(track => track.ready))
      for (const track of tracks) track.source.start(lead / ctx.sampleRate - track.seconds)
      return wave(await ctx.startRendering(), lead)
    } finally {
      for (const track of tracks) track.release()
    }
  }

  return {
    events,
    playbackContext,
    lead,
    patchClips,
    setStrip,
    loadClip,
    refuseFiles,
    loadBuffer,
    clipBuffer,
    clearClip,
    elapsed,
    stop,
    play,
    mixdown,
  }
}

export type ClipDeck = ReturnType<typeof createClipDeck>
