// The desk owns the clips, transport and device. The SDK owns each EQ.
import {
  createEqualizer,
  eqDelay,
  eqPlan,
  outputEQDefaults,
  type OutputEQSettings,
} from '@waterfallsim/sdk/audio/eq'
import { readyToMove } from '@waterfallsim/sdk/audio/eq/moving-path'
import { matchedEngine } from '@waterfallsim/sdk/audio/mastering'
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

/** Seconds to fade between two chains that play the same clip. */
const swap = 0.01

/** Seconds that a strip has to start early to be on the beat. A song that was
 * saved with one of the first linear engines plays its clip late, and still
 * does. The newer engines and spectral bands are on time from the start. */
function lateness({ settings }: Strip, rate: number) {
  const plan = eqPlan('audio', settings)
  if (!plan.wet) return 0
  return (plan.engine >= matchedEngine ? eqDelay(plan, rate) : plan.spectral ? spectralDelay(rate) : 0) / rate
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

  /** Pan and level of a strip. */
  function fade(ctx: BaseAudioContext, strip: Strip, destination: AudioNode) {
    const fader = ctx.createGain()
    const pan = ctx.createStereoPanner()
    pan.channelCountMode = 'explicit'
    pan.pan.value = strip.pan
    fader.gain.value = strip.volume
    pan.connect(fader).connect(destination)
    return {
      input: pan,
      update() {
        pan.pan.setTargetAtTime(strip.pan, ctx.currentTime, 0.008)
        fader.gain.setTargetAtTime(strip.volume, ctx.currentTime, 0.008)
      },
      release() {
        pan.disconnect()
        fader.disconnect()
      },
    }
  }

  /** A clip and its EQ. */
  function chain(ctx: BaseAudioContext, strip: Strip, buffer: AudioBuffer, destination: AudioNode) {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const eq = createEqualizer(ctx, 'audio')
    eq.update(strip.settings)
    source.connect(eq.input)
    eq.output.connect(destination)
    return {
      source,
      input: eq.input,
      get seconds() {
        return eq.seconds
      },
      ready: eq.ready,
      update() {
        const before = eq.seconds
        eq.update(strip.settings)
        return before !== eq.seconds
      },
      release() {
        source.disconnect()
        eq.disconnect()
      },
    }
  }

  function connect(
    ctx: BaseAudioContext,
    strip: Strip,
    buffer: AudioBuffer,
    destination: AudioNode = ctx.destination,
  ) {
    const mix = fade(ctx, strip, destination),
      path = chain(ctx, strip, buffer, mix.input)
    return {
      source: path.source,
      get seconds() {
        return path.seconds
      },
      ready: path.ready,
      update() {
        const changed = path.update()
        mix.update()
        return changed
      },
      release() {
        path.release()
        mix.release()
      },
    }
  }

  /** Seconds a host has to leave before its first bar, so that every strip can
   * be heard on it. A bounce cuts them off again. */
  function lead(rate: number) {
    return Math.max(0, ...strips.map(strip => (strip.buffer && !strip.printed ? lateness(strip, rate) : 0)))
  }

  /** What the EQ of each strip plays that a host will hear. It has the printed
   * takes in its own tracks. */
  function plans() {
    return strips
      .filter(({ buffer, printed }) => buffer && !printed)
      .map(({ settings }) => eqPlan('audio', settings))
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
      return buffer && !strip.printed ? [port(strip, buffer, destinations[i]!)] : []
    })
    // Without that lead a bounce has no time before its first bar. There every
    // pass waits for the latest strip that is heard, and the clips stay together.
    const latest = Math.max(0, ...ports.map(({ strip, late }) => (strip.volume ? late : 0)))
    const wait = live || !latest ? 0 : Math.max(0, ctx.currentTime - when + latest)

    /** One strip. Its delay belongs to the chain that plays it, so a new delay
     * gets a new chain. The old one plays on, as it was, until that one is
     * filled. There are never more than these two, however often it changes. */
    function port(strip: Strip, buffer: AudioBuffer, destination: AudioNode) {
      const mix = fade(ctx, strip, destination)
      function open(level: number) {
        const gate = ctx.createGain()
        gate.gain.value = level
        gate.connect(mix.input)
        const path = chain(ctx, strip, buffer, gate),
          late = lateness(strip, ctx.sampleRate)
        const sources = new Set<AudioBufferSourceNode>()
        let first: AudioBufferSourceNode | undefined = path.source
        return {
          path,
          gate,
          late,
          cue(lap: number) {
            const start = origin + lap * cycle
            // A late strip starts early. If the time for that has passed, it joins
            // further into the clip and is still on the beat.
            const at = Math.max(ctx.currentTime, Math.max(when, start) + wait - late)
            const place = Math.max(0, at - (start + wait - late))
            if (place >= buffer.duration) return
            const source = first ?? ctx.createBufferSource()
            if (!first) {
              source.buffer = buffer
              source.connect(path.input)
            }
            first = undefined
            sources.add(source)
            source.onended = () => {
              sources.delete(source)
              source.disconnect()
            }
            source.start(at, place)
          },
          close() {
            for (const source of sources) {
              source.onended = null
              source.stop()
              source.disconnect()
            }
            sources.clear()
            path.release()
            gate.disconnect()
          },
        }
      }
      let voice = open(1),
        coming: ReturnType<typeof open> | undefined
      /** When the coming chain is first heard, and how to call that off. */
      let from = Infinity,
        cancel: (() => void) | undefined
      /** The passes that are cued and not yet over. A source ends before its
       * sound does, so a new chain cannot ask the sources of the old one. */
      let laps: number[] = []
      const over = (lap: number) => origin + lap * cycle + wait + buffer.duration
      function change() {
        const next = open(0)
        coming = next
        from = Infinity
        const begin = () => {
          if (coming !== next) return
          for (const lap of laps) next.cue(lap)
          // Its first sound arrives after its delay. Give the filters a moment too.
          from = ctx.currentTime + next.path.seconds + 0.03
          const to = from + swap
          for (const [
            {
              gate: { gain },
            },
            start,
            end,
          ] of [
            [next, 0, 1],
            [voice, 1, 0],
          ] as const) {
            gain.setValueAtTime(start, from)
            gain.linearRampToValueAtTime(end, to)
          }
          cancel = atAudioTime(
            ctx,
            to,
            () => {
              cancel = undefined
              voice.close()
              voice = next
              coming = undefined
              follow()
            },
            destination,
          )
        }
        // The first spectral band of all still has to load its processor.
        if (next.path.seconds < next.late) void next.path.ready?.then(begin)
        else begin()
      }
      function follow() {
        const late = lateness(strip, ctx.sampleRate),
          now = ctx.currentTime
        if (coming && coming.late !== late) {
          // Too late to turn back. The end of the fade looks again.
          if (now > from - 0.02) return
          cancel?.()
          cancel = undefined
          coming.close()
          coming = undefined
          voice.gate.gain.cancelScheduledValues(now)
          voice.gate.gain.setValueAtTime(1, now)
        }
        if (coming) coming.path.update()
        else if (late === voice.late) voice.path.update()
        else change()
      }
      const item = {
        strip,
        get late() {
          return voice.late
        },
        ready: voice.path.ready,
        cue(lap: number) {
          laps = [...laps.filter(old => over(old) > ctx.currentTime), lap]
          voice.cue(lap)
          // Until its processor has loaded it has no place in time.
          if (from < Infinity) coming?.cue(lap)
        },
        update() {
          follow()
          mix.update()
        },
        close() {
          cancel?.()
          coming?.close()
          coming = undefined
          voice.close()
          mix.release()
          if (hosted.get(strip) === item) hosted.delete(strip)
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
      // The next pass is ready almost half a second before its first strip starts.
      const until = ctx.currentTime + 0.45 + lead(ctx.sampleRate)
      while (lap === 0 || (cycle > 0 && origin + lap * cycle <= until)) {
        for (const { cue } of ports) cue(lap)
        lap++
      }
    }
    schedule()
    return {
      schedule,
      ready: Promise.all(ports.map(({ ready }) => ready)).then(() => {}),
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
      const heard = () =>
        strips.flatMap(strip =>
          strip.buffer && strip.buffer.duration > offset ? [{ strip, buffer: strip.buffer }] : [],
        )
      await readyToMove(ctx, () => heard().map(({ strip }) => eqPlan('audio', strip.settings)))
      if (revision !== request) return
      for (const { strip, buffer } of heard()) voices.set(strip, connect(ctx, strip, buffer))
      // The cursor follows the audible signal. Start slower processors first
      // and keep them connected until the last sample reaches the output.
      await Promise.all([...voices.values()].map(track => track.ready))
      if (revision !== request) return
      // A clip can be cleared while its processors load.
      for (const [strip, track] of voices) {
        if (strip.buffer === track.source.buffer) continue
        track.release()
        voices.delete(strip)
      }
      const tracks = [...voices.values()]
      if (!tracks.length) {
        stop()
        ended()
        return
      }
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
    plans,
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
