import { failLiveTakes, openLiveMonitor, type LiveMonitor } from '@waterfallmusic/sdk/live-monitor'
import { LiveKeys } from '@waterfallmusic/sdk/devices/background'
import { liveNeedsWorker, liveReason, liveRoute, planLive } from '@waterfallmusic/sdk/live-render'
import { strike, type Struck } from '@waterfallmusic/sdk/live-strike'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { routedOutput } from '@waterfallmusic/sdk/routed-output'

export type PlayerPort = number | `midi:${number}`
type Port = PlayerPort | undefined
type Motion = { bend: number; tone: number }
type Sound = Struck
type Part = ReturnType<typeof playPart>
type Voice = {
  port: Port
  channel: number
  pitch: number
  velocity: number
  pressed: number
  /** The channels that it plays on. */
  targets: readonly number[]
  /** It was rendered as a key that stays down. */
  down?: boolean
  /** Seconds the key was down, once it is up. */
  held?: number
  /** Place in the sound at key-up, and that time on the audio clock. Until
   * then `up` is the start of the note, and 0 while the mixer still opens. */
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
// After key-up a sound rings for up to this long. At 120 BPM the longest of our
// plucked instruments needs 1.05 s to fall 40 dB.
const ringLength = 1.5
// Key-up can arrive in the same poll as down. The attack still sounds.
const shortest = 0.032
// Notes that are ready start this far ahead, so all of them make the same block.
const lead = 0.005
// Milliseconds. Notes that are ready wait no longer than this for one of their chord that a
// worker still makes. It covers a quick render, and two notes this far apart still are a chord.
const chordWait = 40
// The held sound and its ring are one waveform up to key-up, so the cross-fade
// can be short. Without a ring the longer fade ends the note without a click.
const join = 0.02
const fadeLength = 0.04
// The rings of a big chord are rendered one after another. A note whose ring is not
// ready this long after key-up ends without it and does not hang on.
const patience = 0.25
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

/** Do what takes time, then start what is ready. Firefox can show one audio time for a whole
 * task, however long the work took. The start would then lie in the past, so the
 * device first gets a turn to publish its new time. */
function workThenStart(ctx: AudioContext, work: () => void, start: () => void) {
  const before = ctx.currentTime
  const began = performance.now()
  work()
  if (ctx.currentTime === before && performance.now() - began >= lead * 1000) window.setTimeout(start, 0)
  else start()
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
  const reach = (time: number) => from + Math.max(0, time - since) * speed
  const place = (time: number) => {
    const at = reach(time)
    return sustain && at >= sustain.end
      ? sustain.start + ((at - sustain.start) % (sustain.end - sustain.start))
      : at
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
        gate.gain.setValueAtTime(0, time)
        gate.gain.linearRampToValueAtTime(1, time + join)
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
    /** A later call replaces a fade that has not begun. */
    fade(time: number, seconds: number) {
      gate.gain.cancelScheduledValues(0)
      gate.gain.setValueAtTime(1, time)
      gate.gain.linearRampToValueAtTime(0, time + seconds)
      source.stop(time + seconds + 0.002)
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
  update(true)
  project.addEventListener('tracks', mix)
  project.addEventListener('audio-route', move)
  sequence.addEventListener('change', mix)
  return {
    input: level,
    close() {
      project.removeEventListener('tracks', mix)
      project.removeEventListener('audio-route', move)
      sequence.removeEventListener('change', mix)
      route.close()
      level.disconnect()
      pan.disconnect()
    },
  }
}

/** A device with its own real-time player keeps that player, including
 * choke groups, slice state and edits. It borrows only the desk inlet, and
 * leaves the mixer open behind it for the tails of its sends. */
export function padOutput(project: MusicProject, channel: number, stop: () => void) {
  const owner = project.trackId(channel)
  const pending = new AbortController()
  const opening = openLiveMonitor(project, undefined, { signal: pending.signal })
  const ctx = project.audio.context
  let closed = false
  let release = silent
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
      if (!closed && ctx) failLiveTakes(project, ctx, reason, [channel])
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
  /** Start the notes of the last chord that are ready, and wait for no others. */
  private hurry = silent
  private readonly lifted: Voice[] = []
  private lifting: number | undefined
  private monitor: LiveMonitor | undefined
  private idle: number | undefined
  private problem = ''
  // For instruments that take too long for the page. A press never waits for the ring of
  // an earlier key, as each has a worker of its own.
  private readonly presses = new LiveKeys()
  private readonly rings = new LiveKeys()

  constructor(private readonly project: MusicProject) {
    super()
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

  /** Share one hold on the mixer. False when its device is no longer the song's. */
  private adopt(monitor: LiveMonitor) {
    if (!this.monitor) {
      this.monitor = monitor
      monitor.ctx.addEventListener('statechange', this.closed)
    } else if (this.monitor !== monitor) monitor.close()
    return this.monitor.ctx === monitor.ctx && monitor.ctx === this.project.audio.context
  }

  // Leave space for send tails and the next gesture. Four has its own
  // hold on a stopped mixer for as long as a take is running.
  private settle() {
    clearTimeout(this.idle)
    if (!this.voices.size) this.idle = window.setTimeout(() => this.disconnect(), rest)
  }

  /** Take over the hold of a pad player that fell silent. All notes off and
   * a closed device then end it as they do for the keys. */
  keep(monitor: LiveMonitor) {
    if (monitor.ctx !== this.project.audio.context || monitor.ctx.state === 'closed') return monitor.close()
    if (this.monitor && this.monitor.ctx !== monitor.ctx) this.stop()
    this.adopt(monitor)
    this.settle()
  }

  // A layout change can arrive after key-up but before a cold open
  // delivers the tap. Never cancel another player's pending unison.
  cancelPending(affected: (port: Port) => boolean) {
    for (const voice of this.voices)
      if ((!voice.up || !voice.parts.size) && affected(voice.port)) voice.cancel()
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
    if (this.monitor && project.audio.context !== this.monitor.ctx) this.stop()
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
      pressed: performance.now(),
      targets: liveRoute(project, channel).channels,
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
        this.settle()
      },
    }
    this.voices.add(voice)
    project.addEventListener('tracks', check)
    // The mixer may have to open first. Use that time.
    if (this.needsWorker(voice.targets)) for (const keys of [this.presses, this.rings]) keys.warm()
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
      .catch(error => this.fail(voice, error))
    return () => {
      if (voice.held !== undefined) return
      // Still opening. The first render then gets the real length, up to that of a
      // held key. A mixer can take long to open.
      const seconds = (performance.now() - voice.pressed) / 1000
      voice.held = Math.min(heldLength, Math.max(shortest, seconds))
      if (voice.up) this.letGo(voice)
    }
  }

  /** `early` if the key came up before its note could start, as a worker may still have been
   * making it. The note then lasts as long as the key was down, whenever it starts. */
  private letGo(voice: Voice, early = false) {
    if (!this.monitor) return
    const start = voice.up
    const now = this.monitor.ctx.currentTime
    const [part] = voice.parts
    // A start is booked a few milliseconds ahead, so a key can also come up in between.
    const least = early || now < start ? voice.held! : 0
    voice.up = Math.max(start + least, now)
    // A page that stood still can be late to learn that a sound has ended.
    voice.place = Math.min(heldLength, part ? part.place(voice.up) : voice.up - start)
    voice.held = Math.max(shortest, voice.place)
    voice.run = part?.reach(voice.up) ?? 0
    for (const part of voice.parts) part.fade(voice.up + patience, fadeLength)
    this.lifted.push(voice)
    this.lifting ??= window.setTimeout(this.lift, ringDelay)
  }

  /** Only the takes that this key can be heard in have to end with it. With Audio To off that
   * is none of them. */
  private fail(voice: Voice, error: unknown) {
    if (!this.voices.has(voice)) return
    const reason = error instanceof Error ? error.message : 'Could not play this MIDI input'
    const heard = voice.targets.filter(channel => this.project.destination(channel))
    if (this.monitor && heard.length) failLiveTakes(this.project, this.monitor.ctx, reason, heard)
    voice.cancel()
    this.report(reason)
  }

  private strikes({ channel, pitch, velocity, held }: Voice) {
    return held === undefined
      ? planLive(this.project, channel, pitch, velocity, heldLength)
      : planLive(this.project, channel, pitch, velocity, held + ringLength, 0, 0, held)
  }
  private sounds(voice: Voice) {
    return this.strikes(voice).flatMap(job => strike(job) ?? [])
  }
  private needsWorker(channels: readonly number[]) {
    return this.presses.available && liveNeedsWorker(this.project, channels)
  }
  /** Have a worker render a note, and go on with it if the note is still wanted then. */
  private send(keys: LiveKeys, voice: Voice, monitor: LiveMonitor, finish: (sounds: Sound[]) => void) {
    try {
      keys.render({
        strikes: this.strikes(voice),
        wanted: () => this.voices.has(voice) && this.monitor === monitor,
        finish,
        failed: error => this.fail(voice, error),
      })
    } catch (error) {
      this.fail(voice, error)
    }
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
      if (!voice.parts.size && !voice.waits) voice.cancel()
    })
    voice.parts.add(part)
    voice.sounded.add(sound.channel)
    return part
  }

  /** Every note takes 20 to 55 ms of the page to render. Notes of one pad or one
   * MIDI poll therefore wait for each other and start as a chord, not a strum. */
  private gather(note: Voice) {
    if (this.chord.push(note) > 1) return
    queueMicrotask(() => {
      const voices = this.chord.splice(0).filter(voice => this.voices.has(voice))
      const { monitor } = this
      if (!monitor) return
      this.report('')
      // The notes before these may still wait for one of their chord. They go first.
      this.hurry()
      this.make(voices, monitor)
    })
  }

  /** What decides how a key sounds on its channels, apart from the key itself. */
  private program({ channel, targets }: Voice) {
    const { receiver, receiverPatch, sequence } = this.project
    const own = targets.includes(receiver.channel) && receiverPatch
    const chains = [channel, ...targets].map(n => sequence.chain(n))
    return JSON.stringify([targets, receiver.tuning, own, chains])
  }

  /** Make the notes of a chord, in a worker or here, and start them together. The ones that
   * are ready wait for the others no longer than `chordWait`. */
  private make(chord: readonly Voice[], monitor: LiveMonitor) {
    const { ctx } = monitor
    const { sequence } = this.project
    const waiting = new Set(chord)
    const ready = new Map<Voice, Sound[]>()
    let patient = true
    const start = () => {
      const made = [...ready].filter(([voice]) => this.voices.has(voice))
      const voices = made.map(([voice]) => voice)
      ready.clear()
      const prepare = () => {
        for (const [voice, sounds] of made) this.prepare(voice, monitor, sounds)
      }
      if (made.length) workThenStart(ctx, prepare, () => this.begin(voices, ctx.currentTime + lead))
    }
    /** Without sounds the key failed or was taken back, and holds up nobody. */
    const arrive = (voice: Voice, sounds?: Sound[]) => {
      if (!waiting.delete(voice)) return
      if (sounds) ready.set(voice, sounds)
      // One message from a worker brings several notes. Take them all.
      if (!patient || !waiting.size) queueMicrotask(start)
    }
    this.hurry = () => {
      patient = false
      start()
    }
    /** The notes that the page makes itself. */
    const here: Voice[] = []
    const render = () => {
      const made = new Map<Voice, Sound[]>()
      const work = () => {
        for (const voice of here.splice(0)) {
          try {
            if (this.voices.has(voice)) made.set(voice, this.sounds(voice))
          } catch (error) {
            this.fail(voice, error)
          }
        }
      }
      if (here.length)
        workThenStart(ctx, work, () => {
          for (const [voice, sounds] of made) arrive(voice, sounds)
        })
    }
    /** Have a worker make it, or the next `render`. */
    const ask = (voice: Voice, again = false) => {
      voice.targets = liveRoute(this.project, voice.channel).channels
      voice.down = voice.held === undefined
      if (!this.needsWorker(voice.targets)) {
        here.push(voice)
        return
      }
      const program = this.program(voice)
      const version = sequence.performanceVersion
      this.send(this.presses, voice, monitor, sounds => {
        // While a hand moves a dial the program is never quite the same, and the sound from
        // a moment ago will do. After a new program it will not. Ask once more, and only once.
        const turning = voice.targets.some(n => sequence.turningSince(n, version))
        voice.targets = liveRoute(this.project, voice.channel).channels
        if (again || turning || program === this.program(voice)) return arrive(voice, sounds)
        ask(voice, true)
        render()
      })
    }
    for (const voice of chord) {
      voice.clean.add(() => arrive(voice))
      ask(voice)
    }
    render()
    if (waiting.size) window.setTimeout(this.hurry, chordWait)
  }

  private begin(voices: readonly Voice[], at: number) {
    for (const voice of voices) {
      if (!this.voices.has(voice)) continue
      try {
        voice.up = at
        for (const part of voice.parts) part.start(at)
      } catch (error) {
        this.fail(voice, error)
      }
    }
    // A key that came up since then has sounded as if it stayed down.
    for (const voice of voices)
      if (voice.down && voice.held !== undefined && this.voices.has(voice)) this.letGo(voice, true)
  }

  private prepare(voice: Voice, monitor: LiveMonitor, sounds: readonly Sound[]) {
    try {
      // A mute or an unplug while waiting for the mixer or a worker is a normal edit.
      const { reason } = liveRoute(this.project, voice.channel)
      if (reason) {
        voice.cancel()
        this.report(reason)
        return
      }
      voice.waits = !!voice.down && sounds.length < voice.targets.length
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
    const { reason, channels } = liveRoute(this.project, voice.channel)
    if (!reason) voice.targets = channels
    if (this.needsWorker(channels))
      return this.send(this.rings, voice, monitor, sounds => this.takeOver(voice, monitor, sounds))
    let sounds: Sound[] = []
    const render = () => {
      try {
        if (!reason) sounds = this.sounds(voice)
      } catch (error) {
        this.fail(voice, error)
      }
    }
    workThenStart(monitor.ctx, render, () => {
      if (this.voices.has(voice)) this.takeOver(voice, monitor, sounds)
    })
  }

  private takeOver(voice: Voice, monitor: LiveMonitor, sounds: Sound[]) {
    try {
      const { ctx } = monitor
      const heard = voice.sounded.size > 0
      // A channel without a sound so far starts with what key-up plays on it.
      const fresh = sounds.filter(({ channel }) => !voice.sounded.has(channel))
      // To copy and compare sounds takes time, so all of that comes before the clock is read.
      const swaps = [...voice.parts].map(part => {
        const sound = sounds.find(({ channel }) => channel === part.sound.channel)
        const joins = !!sound && alike(part.sound, sound, voice.place)
        return { part, next: joins ? this.add(voice, ctx, sound, part.destination) : undefined }
      })
      const starts = fresh.map(sound => this.add(voice, ctx, sound, this.route(voice, monitor, sound)))
      const at = Math.max(voice.up, ctx.currentTime + lead)
      // Past its time a note that has sounded is already fading, and only ends. One
      // that was silent until now can begin however late it is.
      if (heard && at >= voice.up + patience) {
        for (const part of [...swaps.map(({ next }) => next), ...starts]) {
          part?.close()
          if (part) voice.parts.delete(part)
        }
      } else {
        const first = swaps[0]?.part
        const offset = voice.place + (first ? first.reach(at) - voice.run : 0)
        for (const { part, next } of swaps) {
          part.fade(at, next ? join : fadeLength)
          next?.start(at, offset, true)
        }
        for (const part of starts) part.start(at, voice.place)
      }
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
