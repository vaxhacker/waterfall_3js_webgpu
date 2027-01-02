import { failLiveTakes, openLiveMonitor, type LiveMonitor } from '@waterfallmusic/sdk/live-monitor'
import { liveReason, liveRoute, renderLive } from '@waterfallmusic/sdk/live-render'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { routedOutput } from '@waterfallmusic/sdk/routed-output'
import { onSoundBreak } from '@waterfallsim/studio/scene/audio-lifecycle'

export type PlayerPort = number | `midi:${number}`
type Port = PlayerPort | undefined
type Motion = { bend: number; tone: number }
type Sound = ReturnType<typeof renderLive>[number]
type Part = ReturnType<typeof playPart>
type Voice = {
  port: Port
  channel: number
  pitch: number
  velocity: number
  pressed: number
  targets?: number[]
  /** The tracks that this note plays on, from key-down to the end of its ring. */
  tracks: string[]
  /** Seconds the key was down, once it is up. */
  held?: number
  /** Its start on the audio clock, and 0 while the mixer still opens. */
  start: number
  /** Place in the sound at key-up, and that time on the audio clock. */
  place: number
  up: number
  /** How far the source had run at key-up, its repeats included. */
  run: number
  /** A channel is silent so far. It can still play at key-up, as Reed Gate does. */
  waits: boolean
  /** What sounds now. */
  parts: Set<Part>
  /** The channels that have sounded, also those whose sound is over. */
  sounded: Set<number>
  clean: Set<() => void>
  cancel: () => void
}

const neutral = { bend: 0, tone: 0 }
const silent = () => {}
const trim = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value || 0))

// Seconds. A held key renders this much, and a steady sound repeats in it.
const heldLength = 2
// A sound that is not over by then goes on in longer renders, up to this length. One
// Wave's tones last 4 s at their root, and 16 s two octaves lower. That is 6 MB of sound.
const longest = 16
// After key-up a sound rings for up to this long. At 120 BPM the longest of our
// plucked instruments needs 1.05 s to fall 40 dB.
const ringLength = 1.5
// Key-up can arrive in the same poll as down. The attack still sounds.
const shortest = 0.032
// Notes that are ready start this far ahead, so all of them make the same block.
const lead = 0.005
// The held sound and its ring are one waveform up to key-up, so the cross-fade
// can be short. Without a ring the longer fade ends the note without a click.
const join = 0.02
const fadeLength = 0.04
// The rings of a big chord are rendered one after another. A note whose ring is not
// ready this long after key-up ends without it and does not hang on.
const patience = 0.25
// Milliseconds. An output that has not started by then may never do so. The pads and
// the WF-33 preview wait as long.
const startupTimeout = 5000
// Seconds. Taps from before a cold mixer opened hold the newest key back for up to this
// long, so that their rhythm stays. That is an eighth note at 100 BPM.
const phrase = 0.3
// Milliseconds. A mixer without notes stays open for send tails and the next gesture.
const rest = 8000
// A ring costs as much time on the page as a press. A key pressed right after
// this one came up goes first.
const ringDelay = 12

/** Whether two sounds are the same just before a place in them. Some effects shape a
 * note by its length, a gate at half of it or a roll over all of it. The ring is then
 * another sound or another level, and going over to it would jump. A tenth of the
 * energy may differ. 40 ms hold at least one wave of 25 Hz. */
function alike(held: Sound, ring: Sound, seconds: number) {
  const count = Math.min(held.left.length, ring.left.length, Math.round(seconds * held.rate))
  const first = Math.max(0, count - Math.round(0.04 * held.rate))
  let sum = 0
  let apart = 0
  for (const side of ['left', 'right'] as const) {
    const a = held[side]
    const b = ring[side]
    for (let i = first; i < count; i++) {
      sum += a[i]! ** 2
      apart += (a[i]! - b[i]!) ** 2
    }
  }
  return apart <= sum / 10
}

/** Render, then start what is ready. Firefox can show one audio time for a whole task,
 * however long the render took. The start would then lie in the past, so the
 * device first gets a turn to publish its new time. */
function renderThenStart(ctx: AudioContext, render: () => void, start: (at: number) => void) {
  const before = ctx.currentTime
  const began = performance.now()
  render()
  const go = () => start(ctx.currentTime + lead)
  if (ctx.currentTime === before && performance.now() - began >= lead * 1000) window.setTimeout(go, 0)
  else go()
}

/** One source on its way to its channel. It knows its place in the buffer,
 * which follows pitch bend and the repeat of a steady sound. */
function playPart(
  ctx: AudioContext,
  sound: Sound,
  destination: AudioNode,
  { bend, tone }: Motion,
  ended: () => void,
) {
  const { left, right, rate, sustain } = sound
  const buffer = ctx.createBuffer(2, left.length, rate)
  buffer.getChannelData(0).set(left)
  buffer.getChannelData(1).set(right)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  if (sustain) {
    source.loopStart = sustain.start
    source.loopEnd = sustain.end
    source.loop = true
  }
  const color = ctx.createBiquadFilter()
  color.type = 'highshelf'
  color.frequency.value = 1400
  const gate = ctx.createGain()
  source.connect(color).connect(gate).connect(destination)
  source.detune.value = 100 * bend
  color.gain.value = 12 * tone
  let speed = 2 ** (bend / 12)
  // The place `from` was reached at the time `since`. Not started yet.
  let since = Infinity
  let from = 0
  // When a sound that takes over is at its full level, and when the last fade begins.
  let full = 0
  let fading: number | undefined
  const reach = (time: number) => from + Math.max(0, time - since) * speed
  const place = (time: number) => {
    const at = reach(time)
    if (sustain && at >= sustain.end)
      return sustain.start + ((at - sustain.start) % (sustain.end - sustain.start))
    // A page that stood still can be late to learn that a sound has ended.
    return Math.min(at, buffer.duration)
  }
  source.onended = ended
  return {
    sound,
    destination,
    reach,
    place,
    /** `joins` takes over from a sound that fades out at the same time. */
    start(time: number, offset = 0, joins = false) {
      if (joins) {
        full = time + join
        gate.gain.setValueAtTime(0, time)
        gate.gain.linearRampToValueAtTime(1, full)
      }
      source.start(time, offset)
      // A start that fails leaves nothing to stop.
      since = time
      from = offset
    },
    move(next: Motion) {
      const now = ctx.currentTime
      from = reach(now)
      since = Math.max(since, now)
      speed = 2 ** (next.bend / 12)
      source.detune.setTargetAtTime(100 * next.bend, now, 0.004)
      color.gain.setTargetAtTime(12 * next.tone, now, 0.006)
    },
    /** A later call replaces a fade that has not begun. The start of a sound that takes
     * over stays, and its fade waits for that. Both sounds would else be at full level. */
    fade(time: number, seconds: number) {
      if (fading !== undefined) gate.gain.cancelScheduledValues(fading)
      fading = Math.max(time, full)
      gate.gain.setValueAtTime(1, fading)
      gate.gain.linearRampToValueAtTime(0, fading + seconds)
      source.stop(fading + seconds + 0.002)
    },
    close() {
      source.onended = null
      // A chord can fail before any of its notes has started.
      if (since !== Infinity) source.stop()
      source.disconnect()
      color.disconnect()
      gate.disconnect()
    },
  }
}

// Both the pad worklet and a rendered instrument enter before Audio To.
// The desk owns inserts, sends, Main, monitoring and the tape copies.
function channelInput(project: MusicProject, monitor: LiveMonitor, channel: number, retire: () => void) {
  const { ctx } = monitor
  const inlet = monitor.input(channel)
  if (!inlet) throw Error('No mixer input · check Audio To')
  const { sequence } = project
  const owner = project.trackId(channel)
  const level = ctx.createGain()
  const pan = ctx.createStereoPanner()
  const route = routedOutput(level.connect(pan), inlet)
  // A parameter can still be ramping towards its last target. Comparing
  // its current value would restart that ramp on unrelated channel edits.
  let lastGain: number, lastPan: number
  const update = (initial: boolean) => {
    if (!project.tracks.midi.includes(channel) || owner !== project.trackId(channel)) return retire()
    const part = sequence.channel(channel)
    const gain = sequence.channelAudible(channel) ? (part.volume * part.expression) / (127 * 127) : 0
    const position = (part.pan - 64) / (part.pan < 64 ? 64 : 63)
    if (initial) {
      level.gain.value = gain
      pan.pan.value = position
    } else {
      if (gain !== lastGain) level.gain.setTargetAtTime(gain, ctx.currentTime, 0.003)
      if (position !== lastPan) pan.pan.setTargetAtTime(position, ctx.currentTime, 0.003)
    }
    lastGain = gain
    lastPan = position
  }
  const mix = () => update(false)
  const move = () => route.move(monitor.input(channel))
  // The inlet went with the old decks, and this player may be what broke them.
  const release = onSoundBreak(ctx, () => retire())
  update(true)
  project.addEventListener('tracks', mix)
  project.addEventListener('audio-route', move)
  sequence.addEventListener('change', mix)
  return {
    input: level,
    close() {
      release()
      project.removeEventListener('tracks', mix)
      project.removeEventListener('audio-route', move)
      sequence.removeEventListener('change', mix)
      route.close()
      level.disconnect()
      pan.disconnect()
    },
  }
}

/** Play is opening the mixer, whose strips take no notes until the song is scheduled.
 * A key or a pad that comes meanwhile is early for the song. It ends, and is no fault. */
function playStarts({ audio, tracks }: MusicProject) {
  const [strip] = tracks.audio
  return audio.state === 'starting' || (audio.state === 'running' && !!strip && !audio.input(strip))
}

/** A device with its own real-time player keeps that player, including
 * choke groups, slice state and edits. It borrows only the desk inlet, and
 * leaves the mixer open behind it for the tails of its sends. */
export function padOutput(project: MusicProject, channel: number, stop: () => void) {
  const owner = project.trackId(channel)
  const pending = new AbortController()
  liveInput(project).leaveStopped()
  const opening = openLiveMonitor(project, undefined, { signal: pending.signal })
  const ctx = project.audio.context
  let closed = false
  let release = silent
  // Registered before `ready`, so the pads are closed when that one fails.
  void opening.catch(() => {
    if (!closed && playStarts(project)) stop()
  })
  const ready = opening.then(monitor => {
    try {
      if (closed || monitor.ctx !== ctx || project.trackId(channel) !== owner)
        throw Error('Pad track changed')
      const path = channelInput(project, monitor, channel, stop)
      release = () => {
        path.close()
        liveInput(project).keep(monitor)
      }
      return path.input
    } catch (error) {
      monitor.close()
      throw error
    }
  })
  return {
    ctx,
    ready,
    fail(reason: string) {
      // A pad that is not connected yet feeds no take.
      if (release !== silent && !closed && ctx) failLiveTakes(project, ctx, reason, [channel])
    },
    close() {
      if (closed) return
      closed = true
      pending.abort()
      release()
    },
  }
}

class LiveInput extends EventTarget {
  private readonly voices = new Set<Voice>()
  private readonly motion = new Map<Port, Motion>()
  // Pressed in this turn of the page, and waiting for their ring.
  private readonly chord: Voice[] = []
  private readonly lifted: Voice[] = []
  private lifting: number | undefined
  private monitor: LiveMonitor | undefined
  private opening: number | undefined
  private idle: number | undefined
  private poll: number | undefined
  private problem = ''

  constructor(private readonly project: MusicProject) {
    super()
  }

  /** One time for all keys of this turn of the page. They come from one pad or one MIDI
   * poll and are a chord, however long each of them takes here. */
  private now() {
    if (this.poll === undefined) {
      this.poll = performance.now()
      queueMicrotask(() => {
        this.poll = undefined
      })
    }
    return this.poll
  }

  get error() {
    return this.problem
  }

  private report(text: string) {
    if (this.problem === text) return
    this.problem = text
    this.dispatchEvent(new Event('change'))
  }

  reason(channel: number) {
    if (!this.project.tracks.midi.includes(channel)) return 'No MIDI track selected'
    return liveReason(this.project, channel)
  }

  expression(port: Port, bend: number, tone: number) {
    const change = { bend: trim(bend, 2), tone: trim(tone, 1) }
    if (bend || tone) this.motion.set(port, change)
    else this.motion.delete(port)
    for (const voice of this.voices)
      if (voice.port === port) for (const part of voice.parts) part.move(change)
  }

  private readonly closed = () => {
    if (this.monitor?.ctx.state === 'closed') this.stop()
  }

  private disconnect() {
    clearTimeout(this.idle)
    const monitor = this.monitor
    this.monitor = undefined
    monitor?.ctx.removeEventListener('statechange', this.closed)
    monitor?.close()
  }

  private opened() {
    clearTimeout(this.opening)
    this.opening = undefined
  }

  /** The notes that wait for the mixer end, and the next key opens another one. Once the
   * output runs only the effects of the strips still load. A held key can wait for them. */
  private readonly expire = () => {
    this.opening = undefined
    if (this.project.audio.state === 'running') return
    for (const voice of this.voices) voice.cancel()
    this.report('The mixer output did not start')
  }

  /** The system can stop the output, as a phone does for a call. Notes on a clock that
   * stands still would all sound at once when it goes on. Leave that mixer, so that the
   * next gesture opens a new one. */
  leaveStopped() {
    const { monitor } = this
    if (monitor && (monitor.ctx !== this.project.audio.context || monitor.ctx.state !== 'running'))
      this.stop()
  }

  /** Share one hold on the mixer. False when its device is no longer the song's. */
  private adopt(monitor: LiveMonitor) {
    if (!this.monitor) {
      this.opened()
      this.monitor = monitor
      monitor.ctx.addEventListener('statechange', this.closed)
    } else if (this.monitor !== monitor) monitor.close()
    return this.monitor.ctx === monitor.ctx && monitor.ctx === this.project.audio.context
  }

  // Leave space for send tails and the next gesture. Four has its own
  // hold on a stopped mixer for as long as a take is running.
  private settle() {
    clearTimeout(this.idle)
    if (!this.voices.size) this.idle = window.setTimeout(() => this.ringOut(this.monitor?.tail()), rest)
  }

  /** A long reverb can outlast that. Close the mixer once it is over. */
  private ringOut(sounds?: () => boolean) {
    let sounding = false
    try {
      sounding = !!sounds?.()
    } finally {
      // After an error the end cannot be heard. Close then too, and let the error show.
      if (sounding) this.idle = window.setTimeout(() => this.ringOut(sounds), 300)
      else this.disconnect()
    }
  }

  /** Take over the hold of a pad player that fell silent. All notes off and
   * a closed device then end it as they do for the keys. */
  keep(monitor: LiveMonitor) {
    if (monitor.ctx !== this.project.audio.context || monitor.ctx.state !== 'running') return monitor.close()
    if (this.monitor && this.monitor.ctx !== monitor.ctx) this.stop()
    this.adopt(monitor)
    this.settle()
  }

  // A layout change can arrive after key-up but before a cold open
  // delivers the tap, or while the tap waits for its turn after that.
  // Never cancel another player's pending unison.
  cancelPending(affected: (port: Port) => boolean) {
    const now = this.monitor?.ctx.currentTime ?? 0
    for (const voice of this.voices)
      if ((!voice.start || voice.start > now || !voice.parts.size) && affected(voice.port)) voice.cancel()
  }

  stop(port?: PlayerPort) {
    for (const voice of this.voices) if (port === undefined || voice.port === port) voice.cancel()
    // One player leaving must not cut the tails of the others.
    if (port === undefined) {
      // Every note is silent now, and none of them has a ring to come.
      this.lifted.length = 0
      clearTimeout(this.lifting)
      this.lifting = undefined
      this.motion.clear()
      this.disconnect()
    } else this.motion.delete(port)
    this.report('')
  }

  press(channel: number, pitch: number, velocity: number, port?: PlayerPort) {
    const project = this.project
    const reason = this.reason(channel)
    if (
      reason ||
      !Number.isFinite(velocity) ||
      !Number.isInteger(pitch) ||
      pitch < 0 ||
      pitch > 127 ||
      !(velocity > 0)
    ) {
      this.report(reason)
      return silent
    }
    this.leaveStopped()
    clearTimeout(this.idle)
    if (this.voices.size >= 32) this.voices.values().next().value?.cancel()
    const owner = project.trackId(channel)
    const check = () => {
      if (!project.tracks.midi.includes(channel) || project.trackId(channel) !== owner) voice.cancel()
    }
    const pending = this.monitor ? undefined : new AbortController()
    const voice: Voice = {
      port,
      channel,
      pitch,
      velocity: Math.min(127, velocity),
      pressed: this.now(),
      tracks: [],
      start: 0,
      place: 0,
      up: 0,
      run: 0,
      waits: false,
      parts: new Set(),
      sounded: new Set(),
      clean: new Set(),
      cancel: () => {
        if (!this.voices.delete(voice)) return
        pending?.abort()
        project.removeEventListener('tracks', check)
        for (const part of voice.parts) part.close()
        for (const dispose of voice.clean) dispose()
        voice.parts.clear()
        voice.clean.clear()
        if (!this.voices.size) this.opened()
        this.settle()
      },
    }
    this.voices.add(voice)
    project.addEventListener('tracks', check)
    if (!this.monitor) this.opening ??= window.setTimeout(this.expire, startupTimeout)
    const opening = this.monitor
      ? Promise.resolve(this.monitor)
      : openLiveMonitor(project, undefined, { signal: pending?.signal })
    void opening
      .then(monitor => {
        if (!this.voices.has(voice)) {
          if (monitor !== this.monitor) monitor.close()
        } else if (this.adopt(monitor)) this.gather(voice)
        else voice.cancel()
      })
      .catch(error => {
        if (playStarts(project)) voice.cancel()
        else this.fail(voice, error)
      })
    return () => {
      if (voice.held !== undefined) return
      // Still opening. The first render then gets the real length, up to that of a
      // held key. A mixer can take long to open.
      const seconds = (performance.now() - voice.pressed) / 1000
      voice.held = Math.min(heldLength, Math.max(shortest, seconds))
      if (voice.start) this.letGo(voice)
    }
  }

  private letGo(voice: Voice) {
    if (!this.monitor) return
    const { start } = voice
    const { currentTime } = this.monitor.ctx
    const [part] = voice.parts
    // Key-up can come while the note still waits. It then sounds as long as the key was down.
    const up = currentTime < start ? start + voice.held! : currentTime
    voice.up = up
    // A steady sound repeats in its first two seconds. A longer one beside it is further on.
    voice.place = part
      ? Math.max(...Array.from(voice.parts, part => part.place(up)))
      : Math.min(heldLength, up - start)
    voice.held = Math.max(shortest, voice.place)
    voice.run = part?.reach(up) ?? 0
    for (const part of voice.parts) part.fade(up + patience, fadeLength)
    this.lifted.push(voice)
    this.lifting ??= window.setTimeout(this.lift, ringDelay)
  }

  private fail(voice: Voice, error: unknown) {
    if (!this.voices.has(voice)) return
    const reason = error instanceof Error ? error.message : 'Could not play this MIDI input'
    if (this.monitor) failLiveTakes(this.project, this.monitor.ctx, reason, voice.targets)
    voice.cancel()
    this.report(reason)
  }

  private sounds({ channel, pitch, velocity, held }: Voice) {
    return held === undefined
      ? renderLive(this.project, channel, pitch, velocity, heldLength)
      : renderLive(this.project, channel, pitch, velocity, held + ringLength, 0, 0, held)
  }

  private route(voice: Voice, monitor: LiveMonitor, { channel }: Sound) {
    const path = channelInput(this.project, monitor, channel, voice.cancel)
    voice.clean.add(path.close)
    return path.input
  }

  private add(voice: Voice, ctx: AudioContext, sound: Sound, destination: AudioNode) {
    const part: Part = playPart(ctx, sound, destination, this.motion.get(voice.port) ?? neutral, () => {
      part.close()
      voice.parts.delete(part)
      voice.clean.delete(part.close)
      if (!voice.parts.size && !voice.waits) voice.cancel()
    })
    voice.parts.add(part)
    voice.sounded.add(sound.channel)
    return part
  }

  /** A long recording goes on where its buffer ends. When half of the `length` in seconds
   * is over and the key is still down, render the note twice as long and go on in that.
   * A tap never pays for it. */
  private prolong(voice: Voice, monitor: LiveMonitor, length: number) {
    if (length >= longest || ![...voice.parts].some(({ sound }) => sound.more)) return
    const { ctx } = monitor
    const next = 2 * length
    const longer = () => {
      if (voice.held !== undefined) return
      let sounds: Sound[] = []
      const render = () => {
        try {
          sounds = renderLive(this.project, voice.channel, voice.pitch, voice.velocity, next)
        } catch (error) {
          this.fail(voice, error)
        }
      }
      renderThenStart(ctx, render, at => {
        if (voice.held !== undefined || !this.voices.has(voice)) return
        try {
          let joined = false
          for (const part of [...voice.parts]) {
            const place = part.place(at)
            const sound = part.sound.more && sounds.find(({ channel }) => channel === part.sound.channel)
            // An edit under the key makes another sound. This one then ends by itself.
            if (!sound || !alike(part.sound, sound, place)) continue
            // The old part only fades from here, and key-up must not raise it again.
            part.fade(at, join)
            voice.parts.delete(part)
            voice.clean.add(part.close)
            this.add(voice, ctx, sound, part.destination).start(at, place, true)
            joined = true
          }
          if (joined) this.prolong(voice, monitor, next)
        } catch (error) {
          this.fail(voice, error)
        }
      })
    }
    const timer = window.setTimeout(longer, (voice.start + length / 2 - ctx.currentTime) * 1000)
    voice.clean.add(() => clearTimeout(timer))
  }

  /** Tells when each note starts. All keys pressed while the mixer opened come here
   * together. Starting them together would make one late chord of them, so they are played
   * as far apart as they were pressed. A key that comes while some of them still wait for
   * their turn keeps its distance too, and never overtakes them. A tap that would hold the
   * newest key back for longer than a phrase ends unheard. A key that is still down stays. */
  private takeTurns(voices: readonly Voice[], { currentTime }: AudioContext) {
    const soon = currentTime + lead
    const now = performance.now()
    const waiting = [...this.voices].filter(({ start }) => start > soon)
    const newest = Math.max(...voices.map(({ pressed }) => pressed))
    let first: Voice | undefined
    for (const voice of [...waiting, ...voices]) {
      const { held, pressed, start } = voice
      // How long the newest key waits if it keeps its distance to this note.
      const wait = Math.max(0, start - soon) + (newest - pressed) / 1000
      if (wait <= phrase && (start || now - pressed <= startupTimeout)) first ??= voice
      else if (held !== undefined) voice.cancel()
    }
    const last = Math.max(0, ...waiting.map(voice => (this.voices.has(voice) ? voice.start : 0)))
    return ({ pressed }: Voice, at: number) =>
      Math.max(at, last, first ? (first.start || at) + (pressed - first.pressed) / 1000 : 0)
  }

  /** Every note takes 20 to 55 ms of the page to render. Notes of one pad or one
   * MIDI poll therefore wait for each other and start as a chord, not a strum. */
  private gather(note: Voice) {
    if (this.chord.push(note) > 1) return
    queueMicrotask(() => {
      const voices = this.chord.splice(0)
      const { monitor } = this
      if (!monitor) return
      this.report('')
      const turn = this.takeTurns(voices, monitor.ctx)
      const down = voices.filter(voice => voice.held === undefined)
      const render = () => {
        for (const voice of voices) if (this.voices.has(voice)) this.prepare(voice, monitor)
      }
      renderThenStart(monitor.ctx, render, at => {
        for (const voice of voices) {
          if (!this.voices.has(voice)) continue
          try {
            voice.start = turn(voice, at)
            for (const part of voice.parts) part.start(voice.start)
            this.prolong(voice, monitor, heldLength)
          } catch (error) {
            this.fail(voice, error)
          }
        }
        // A key that came up since then has sounded as if it stayed down.
        for (const voice of down) if (voice.held !== undefined && this.voices.has(voice)) this.letGo(voice)
      })
    })
  }

  private prepare(voice: Voice, monitor: LiveMonitor) {
    try {
      const { reason, channels } = liveRoute(this.project, voice.channel)
      // A mute or an unplug while waiting for the mixer is a normal edit.
      if (reason) {
        voice.cancel()
        this.report(reason)
        return
      }
      voice.targets = channels
      voice.tracks = channels.map(n => this.project.trackId(n))
      const sounds = this.sounds(voice)
      voice.waits = voice.held === undefined && sounds.length < channels.length
      if (!sounds.length && !voice.waits) voice.cancel()
      for (const sound of sounds) this.add(voice, monitor.ctx, sound, this.route(voice, monitor, sound))
    } catch (error) {
      this.fail(voice, error)
    }
  }

  // One ring in a task of its own, so that a key pressed meanwhile goes first.
  private readonly lift = () => {
    const voice = this.lifted.shift()
    this.lifting = this.lifted.length ? window.setTimeout(this.lift, 0) : undefined
    if (voice && this.voices.has(voice)) this.ring(voice)
  }

  /** Render the note again with its real length, as the song would play it, and
   * go on from the same place. */
  private ring(voice: Voice) {
    const { monitor } = this
    if (!monitor) return
    if (voice.sounded.size && monitor.ctx.currentTime + lead >= voice.up + patience) {
      // Too late, and the page has other notes to render. What sounds ends by itself.
      voice.waits = false
      if (!voice.parts.size) voice.cancel()
      return
    }
    let sounds: Sound[] = []
    const render = () => {
      try {
        // A track that was muted or not connected at key-down stays out of this note,
        // and so does a new one in the place of a removed one. Its sound would begin
        // in the middle, without an attack.
        if (!liveRoute(this.project, voice.channel).reason)
          sounds = this.sounds(voice).filter(({ channel }) =>
            voice.tracks.includes(this.project.trackId(channel)),
          )
      } catch (error) {
        this.fail(voice, error)
      }
    }
    renderThenStart(monitor.ctx, render, at => {
      if (this.voices.has(voice)) this.takeOver(voice, monitor, sounds, at)
    })
  }

  private takeOver(voice: Voice, monitor: LiveMonitor, sounds: Sound[], ready: number) {
    try {
      const { ctx } = monitor
      // The key-up of a note that waited for its turn can still be to come.
      const at = Math.max(ready, voice.up)
      const [first] = voice.parts
      const offset = voice.place + (first ? first.reach(at) - voice.run : 0)
      // Past its time a note that has sounded is already fading, and only ends. One
      // that was silent until now can begin however late it is.
      const timely = at < voice.up + patience
      // A channel without a sound so far starts with what key-up plays on it.
      const fresh =
        timely || !voice.sounded.size ? sounds.filter(({ channel }) => !voice.sounded.has(channel)) : []
      for (const part of timely ? [...voice.parts] : []) {
        const sound = sounds.find(({ channel }) => channel === part.sound.channel)
        // Beside a longer sound a steady one has repeated. Its waves cannot match there,
        // so compare them before the part that repeats. An edit can have changed the sound.
        const { sustain } = part.sound
        const place = sustain && voice.place > sustain.end ? sustain.start : voice.place
        const joins = !!sound && alike(part.sound, sound, place)
        part.fade(at, joins ? join : fadeLength)
        if (joins) this.add(voice, ctx, sound, part.destination).start(at, offset, true)
      }
      for (const sound of fresh)
        this.add(voice, ctx, sound, this.route(voice, monitor, sound)).start(at, voice.place)
      voice.waits = false
      if (!voice.parts.size) voice.cancel()
    } catch (error) {
      this.fail(voice, error)
    }
  }
}

const inputs = new WeakMap<MusicProject, LiveInput>()
export function liveInput(project: MusicProject) {
  let input = inputs.get(project)
  if (!input) {
    input = new LiveInput(project)
    inputs.set(project, input)
  }
  return input
}
