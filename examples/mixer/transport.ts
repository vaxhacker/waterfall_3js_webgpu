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
  // The first player of a strip has its buffer already. A browser takes only one.
  if (source.buffer !== take.buffer) source.buffer = take.buffer
  if (take.loop) {
    source.loop = true
    source.loopStart = take.loop.from
    source.loopEnd = take.loop.to
  }
  source.start(take.at, take.offset)
  if (take.until !== undefined) source.stop(take.until)
}

/** How long one clip player takes to hand over to the next, in seconds. */
const joinSeconds = 0.005
/** Seconds to fade between two chains that play the same clip. */
const swap = 0.01
/** Seconds for a player to be ready before it takes over from another one. */
const turnLead = 0.01

/** Seconds that a strip has to start early to be on the beat. A song that was
 * saved with one of the first linear engines plays its clip late, and still
 * does. The newer engines and spectral bands are on time from the start. */
function lateness({ settings }: Strip, rate: number) {
  const plan = eqPlan('audio', settings)
  if (!plan.wet) return 0
  return (plan.engine >= matchedEngine ? eqDelay(plan, rate) : plan.spectral ? spectralDelay(rate) : 0) / rate
}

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
   * subscribe to subsequent fader edits. A song that repeats only a part of
   * itself passes `cut`, which says what to play of each clip from a moment on.
   * Clips that take over from others pass `handover`, the time from `retire`. */
  function patchClips(
    ctx: BaseAudioContext,
    destinations: readonly [AudioNode, AudioNode],
    when: number,
    offset: number,
    live: boolean,
    cycle = 0,
    cut?: (buffer: AudioBuffer, at: number) => LoopTake[],
    handover = -Infinity,
  ) {
    let origin = when - offset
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
      function link(level: number, joins = -Infinity) {
        const gate = ctx.createGain()
        gate.gain.value = level
        gate.connect(mix.input)
        const path = chain(ctx, strip, buffer, gate),
          late = lateness(strip, ctx.sampleRate)
        if (!late) joins = -Infinity
        // Every player that is running or booked. Live ones have a gain of their own,
        // so that one can hand over to the next without a click.
        const players = new Map<
          AudioBufferSourceNode,
          { edge: GainNode | undefined; at: number; leaving: boolean }
        >()
        let first: AudioBufferSourceNode | undefined = path.source
        // When players last handed over, and from when on the next ones are heard.
        let joined = joins,
          opens = joins + late
        /** Connect a player that starts at this time. */
        function keep(source: AudioBufferSourceNode, at: number) {
          const edge = live ? ctx.createGain() : undefined
          if (edge) {
            source.disconnect()
            source.connect(edge).connect(path.input)
            if (Math.abs(at - joined) < 1e-6) {
              edge.gain.value = 0
              edge.gain.setValueAtTime(0, at)
              edge.gain.linearRampToValueAtTime(1, at + joinSeconds)
            }
          } else source.connect(path.input)
          players.set(source, { edge, at, leaving: false })
          source.onended = () => {
            players.delete(source)
            source.disconnect()
            edge?.disconnect()
          }
        }
        /** Play this so that it is heard at its time. A late strip starts early. If
         * the time for that has passed, it joins further in and is still on the beat. */
        function start({ buffer: sound, at: heard, offset, loop, until }: LoopTake) {
          const due = heard - late,
            at = Math.max(ctx.currentTime, due)
          let place = offset + at - due
          if (loop && place >= loop.to) place = loop.from + ((place - loop.from) % (loop.to - loop.from))
          const end = until === undefined ? Infinity : until - late
          if (end <= at || (!loop && place >= sound.duration)) return
          const source = first && sound === buffer ? first : ctx.createBufferSource()
          if (source === first) first = undefined
          keep(source, at)
          playTake(source, {
            buffer: sound,
            at,
            offset: place,
            ...(loop && { loop }),
            ...(end < Infinity && { until: end }),
          })
        }
        return {
          path,
          gate,
          late,
          /** One pass of the whole song. */
          cue(lap: number) {
            const begins = origin + lap * cycle,
              at = Math.max(when, opens, begins)
            start({ buffer, at: at + wait, offset: at - begins })
          },
          /** The part of the song that repeats, from this moment on. */
          repeat(at: number) {
            for (const take of cut?.(buffer, Math.max(at, opens)) ?? []) start(take)
          },
          /** Go on with the part that repeats now, heard from this moment on. A late
           * strip can need until after it. */
          follow(heard: number) {
            let margin = turnLead
            for (;;) {
              const began = ctx.currentTime,
                at = turn(heard, margin),
                takes = cut?.(buffer, at + late) ?? []
              // Copying a long part takes time, and the sound goes on meanwhile. If the
              // moment has passed, the old player would stop before the new one begins.
              if (takes.length && ctx.currentTime >= at && margin < 1) {
                margin = 2 * (margin + ctx.currentTime - began)
                continue
              }
              leave(at)
              for (const take of takes) start(take)
              return
            }
          },
          /** Stop at the source, at once. What is in the EQ still comes out. */
          drain() {
            const at = turn(ctx.currentTime, turnLead)
            leave(at)
            return at
          },
          close() {
            for (const [source, { edge }] of players) {
              source.onended = null
              source.stop()
              source.disconnect()
              edge?.disconnect()
            }
            players.clear()
            path.release()
            gate.disconnect()
          },
        }
        /** When the next players can take over from the ones that play, if they are
         * to be heard at this time. */
        function turn(heard: number, margin: number) {
          const soon = ctx.currentTime + margin,
            at = Math.max(soon, heard - late)
          if (at >= joined + joinSeconds) return at
          // A drag can replace the next player before its fade has even begun.
          return joined >= soon ? joined : Math.max(soon, joined + joinSeconds)
        }
        /** Let everything that plays end at this moment. */
        function leave(at: number) {
            for (const [node, player] of players) {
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
            opens = at + late
        }
      }
      let closed = false
      let voice = link(1, handover),
        coming: ReturnType<typeof link> | undefined
      /** When the coming chain is first heard, and how to call that off. */
      let from = Infinity,
        cancel: (() => void) | undefined
      /** The passes that are cued and not yet over. A source ends before its
       * sound does, so a new chain cannot ask the sources of the old one. */
      let laps: number[] = []
      const over = (lap: number) => origin + lap * cycle + wait + buffer.duration
      function change() {
        const next = link(0)
        coming = next
        from = Infinity
        const begin = () => {
          if (coming !== next) return
          // Right after Play the song has yet to begin.
          if (cut) next.repeat(Math.max(when, ctx.currentTime + next.late))
          else for (const lap of laps) next.cue(lap)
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
              settle()
            },
            destination,
          )
        }
        // The first spectral band of all still has to load its processor.
        if (next.path.seconds < next.late) void next.path.ready?.then(begin)
        else begin()
      }
      /** Bring the chain that plays to the settings of the strip. */
      function settle() {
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
      /** Until its processor has loaded the coming chain has no place in time. */
      const chains = () => (coming && from < Infinity ? [voice, coming] : [voice])
      const item = {
        strip,
        get late() {
          return voice.late
        },
        ready: voice.path.ready,
        cue(lap: number) {
          laps = [...laps.filter(old => over(old) > ctx.currentTime), lap]
          for (const each of chains()) each.cue(lap)
        },
        repeat(at: number) {
          for (const each of chains()) each.repeat(at)
        },
        /** Go on with another part of the song, or with whole passes again. */
        follow(at: number) {
          laps = []
          for (const each of chains()) each.follow(at)
        },
        drain: () => Math.max(...chains().map(each => each.drain())),
        update() {
          settle()
          mix.update()
        },
        close() {
          if (closed) return
          closed = true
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
      if (!ports.length || cut) return
      if (cycle > 0) lap = Math.max(lap, Math.floor((ctx.currentTime - origin) / cycle))
      // The next pass is ready almost half a second before its first strip starts.
      const until = ctx.currentTime + 0.45 + lead(ctx.sampleRate)
      while (lap === 0 || (cycle > 0 && origin + lap * cycle <= until)) {
        for (const { cue } of ports) cue(lap)
        lap++
      }
    }
    if (cut) for (const { repeat } of ports) repeat(when)
    else schedule()
    return {
      schedule,
      ready: Promise.all(ports.map(({ ready }) => ready)).then(() => {}),
      /** Go on from this moment with a part of the song, or with whole laps of
       * `cycle` seconds that count from `origin`. */
      follow(at: number, next: { cut: NonNullable<typeof cut> } | { origin: number; cycle: number }) {
        if ('cut' in next) {
          cut = next.cut
          for (const { follow } of ports) follow(at)
          return
        }
        cut = undefined
        when = at
        origin = next.origin
        cycle = next.cycle
        lap = Math.max(0, Math.floor((at - origin) / cycle))
        for (const { follow } of ports) follow(at)
        schedule()
      },
      /** Make room for other clips from here on. A late strip still plays what is on
       * its way, so that it does not fall silent until theirs arrives. Returns when
       * they can start, if there is such a strip, and when to close it. */
      retire() {
        let at = -Infinity,
          until = -Infinity
        for (const port of ports) {
          if (!port.late) {
            port.close()
            continue
          }
          at = Math.max(at, port.drain())
          until = Math.max(until, at + port.late + 0.05)
        }
        return { at, until }
      },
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
    const ctx = open()
    device = ctx
    try {
      await resume(ctx, () => revision === request)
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
    takes,
    clearClip,
    elapsed,
    stop,
    play,
    mixdown,
  }
}

export type ClipDeck = ReturnType<typeof createClipDeck>
