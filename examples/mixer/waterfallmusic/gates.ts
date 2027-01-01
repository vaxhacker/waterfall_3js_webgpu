import { decodePart } from '@waterfallmusic/sdk/receiver'
import type { MidiEvent } from '@waterfallmusic/sdk/sequence'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { InstrumentVoice, VoiceInput } from '@waterfallsim/studio/scene/voice'
import { mixerBuses, type Bus } from '@waterfallsim/studio/scene/mixer'
import {
  type LoopClock,
  type SoundingLap,
  recallAfter,
  songTime,
  soundingLap,
  soundingLaps,
} from '@waterfallmusic/sdk/loop-clock'

export type InputId = Bus
export const musicInputs = mixerBuses

/** The first choice is used for new devices. Existing songs keep their velocity gate. */
export type StudioMode = 'gate' | 'free' | 'notes'
const played = ['notes', 'free', 'gate'] as const
const autonomous = ['free', 'gate'] as const
export function studioModes(bus: InputId): readonly StudioMode[] {
  if (bus === 'Wf33' || !musicInputs.some(strip => strip.id === bus)) return []
  return bus === 'PanFord' || bus === 'LeakyPipe' || bus === 'Steel' || bus === 'Sankyoku'
    ? played
    : autonomous
}

interface Edge {
  seconds: number
  level: number
}

/** One envelope per MIDI part. An overlapping release must leave the
 * loudest remaining note in control, even for unison notes on two tracks. */
export function gateEnvelope(
  channel: number,
  messages: readonly MidiEvent[],
  returning?: { tick: number; turn: number },
): Edge[] {
  const part = decodePart(channel, messages)
  const { notes, volume, expressionChanges } = part
  let expression = part.expression
  const events = [
    ...notes.flatMap(({ start, duration, velocity }) => {
      let end = start + duration
      // On the way back, only notes still down at the turn can carry
      // through a cut. A shorter note opens its own sixteenth just once.
      if (returning && end < returning.turn - 1e-9) {
        const { tick } = returning
        end = Math.min(end, (Math.floor((start + 1e-9) / tick) + 1) * tick)
      }
      return [
        { seconds: start, velocity },
        { seconds: end, velocity: -velocity },
      ]
    }),
    ...(expressionChanges ?? []),
  ].sort((a, b) => a.seconds - b.seconds)
  const edges: Edge[] = [{ seconds: 0, level: 0 }]
  const counts = new Map<number, number>()
  let high = 0
  for (const event of events) {
    const { seconds } = event
    if ('expression' in event) expression = event.expression
    else {
      const v = Math.abs(event.velocity)
      const count = (counts.get(v) ?? 0) + Math.sign(event.velocity)
      if (count) counts.set(v, count)
      else counts.delete(v)
      if (v < high) continue
      high = Math.max(0, ...counts.keys())
    }
    const level = (high * volume * expression) / 127 ** 3
    const last = edges[edges.length - 1]!
    if (last.seconds === seconds) last.level = level
    else if (last.level !== level) edges.push({ seconds, level })
  }
  return edges
}

/** Independent source taps keep a gate upstream of the destination's
 * inserts. Two senders can share a destination without gating one another. */
export class InstrumentInputs {
  constructor(
    private readonly mode: VoiceInput['mode'] = () => 'gate',
    private readonly tuning: () => number = () => 1,
  ) {}
  private readonly voices = new WeakMap<GainNode, InstrumentVoice>()
  voice(strip: GainNode) {
    return this.voices.get(strip)
  }
  private paths = new WeakMap<
    GainNode,
    { source: GainNode; destination?: GainNode; pan?: StereoPannerNode }
  >()
  /** Every source stays silent until a MIDI channel connects it. */
  readonly patch = (strips: Record<Bus, GainNode>) => {
    const voiceInput: VoiceInput = {
      mode: this.mode,
      tuning: this.tuning,
      bind: (id, voice) => {
        if (voice) this.voices.set(strips[id], voice)
        else this.voices.delete(strips[id])
      },
    }
    const sources = { ...strips, genericStrips: true, voiceInput }
    for (const id of Object.keys(strips) as Bus[]) {
      const source = strips[id].context.createGain()
      this.paths.set(strips[id], { source })
      sources[id] = source
    }
    return sources
  }
  /** Send the source of a strip to a strip, placed by a MIDI pan from 0 to 127
   * where 64 is the center. Without a destination it is disconnected. */
  connect(strip: GainNode, destination?: GainNode, pan = 64) {
    const path = this.paths.get(strip)
    if (!path) throw Error('Missing instrument input')
    if (path.destination !== destination) {
      path.source.disconnect()
      path.pan?.disconnect()
      delete path.pan
      delete path.destination
      if (destination) {
        path.destination = destination
        path.pan = strip.context.createStereoPanner()
        // A mono instrument fills both ears before its pan, like every other one.
        path.pan.channelCountMode = 'explicit'
        path.source.connect(path.pan).connect(destination)
      }
    }
    if (path.pan) path.pan.pan.value = (pan - 64) / (pan < 64 ? 64 : 63)
    return path.source.gain
  }
}

interface GateLap {
  edges: Edge[]
  returning: Edge[] | undefined
  strikes?: ReturnType<typeof decodePart>['notes']
}
interface GateSchedule {
  current: GateLap[]
  next: GateLap[] | undefined
}

/** The rack carries a held key across the far turn, up to the step
 * which strikes it again. Each returning sixteenth ends at its own cut. */
function releaseAt(
  start: number,
  duration: number,
  piece: SoundingLap,
  bounce: LoopClock['bounce'],
  tick: number,
) {
  const end = start + duration
  const { to } = piece
  if (bounce && piece.returning && start < to - tick - 1e-9) {
    // Starting on the return can find a long note tied through the turn.
    // Wait for a shorter note's own step instead of anticipating its attack.
    if (end < (bounce.start + bounce.length) * tick - 1e-9) return start
    const step = Math.max(bounce.start, Math.floor((start + 1e-9) / tick))
    return to + Math.max(0, Math.round(to / tick) - 2 - step) * tick
  }
  if (!piece.ends || end < to - 1e-9) return end
  if (!bounce || piece.returning) return to
  const turn = bounce.start + bounce.length
  // A cue beyond the range plays out the song before the first loop.
  if (Math.abs(to - turn * tick) > 1e-9) return to
  const step = Math.max(bounce.start, Math.floor((start + 1e-9) / tick))
  return to + Math.max(0, turn - 2 - step) * tick
}

// Keys start the instrument itself. Releasing one leaves its natural
// decay and the room audible. Expression still rides the whole part.
function playedPart(ch: number, messages: readonly MidiEvent[], mode: StudioMode, audible: boolean): GateLap {
  const { notes, volume, expression, expressionChanges = [] } = decodePart(ch, messages)
  const scale = audible ? volume / (127 * 127) : 0
  return {
    edges: [
      { seconds: 0, level: scale * expression },
      ...expressionChanges.map(e => ({ seconds: e.seconds, level: scale * e.expression })),
    ],
    returning: undefined,
    ...(mode === 'notes' && audible ? { strikes: notes } : {}),
  }
}

/** Sample-accurate strip gates, shared by online and offline playback.
 * Schedule short notes on the Web Audio clock. Frame updates only refill
 * lookahead and never decide whether an individual note will sound. */
export class MidiGates {
  private routed = new Set<InputId>()
  // One envelope per lap until every delayed note has come round. The last repeats.
  private strips = new Map<AudioParam, GateSchedule>()
  private players = new Map<AudioParam, { strip: GainNode; voice: InstrumentVoice | undefined }>()
  private started = new WeakSet<InstrumentVoice>()
  private until = 0
  private dirty = true
  private loopVersion = 0
  private invalidate = () => {
    this.dirty = true
  }
  constructor(
    readonly project: MusicProject,
    readonly mixer: { input(bus: Bus): GainNode | undefined },
    readonly context: BaseAudioContext,
    readonly origin: number,
    readonly start = origin,
    readonly stop = Infinity,
    readonly loop?: LoopClock,
  ) {
    project.sequence.addEventListener('change', this.invalidate)
    project.sequence.addEventListener('generator-recall', this.invalidate)
    project.addEventListener('gate-change', this.invalidate)
    this.schedule()
  }
  private release(at = this.context.currentTime) {
    for (const { voice } of this.players.values()) voice?.cancelNotes?.(at)
    this.players.clear()
    for (const gain of this.strips.keys()) {
      gain.cancelScheduledValues(at)
      gain.setValueAtTime(1, at)
    }
    this.strips.clear()
  }
  /** An edit leaves all edges before the audio handover in place. */
  schedule(now = this.context.currentTime) {
    const { sequence } = this.project
    // A source may have woken or retired since the last clock tick.
    for (const { strip, voice } of this.players.values())
      if (voice !== this.project.instruments.voice(strip)) this.dirty = true
    if (this.dirty || this.loopVersion !== (this.loop?.version ?? 0)) {
      this.release(now)
      this.dirty = false
      this.loopVersion = this.loop?.version ?? 0
      this.until = 0
      const routes = this.project.gateRouting()
      for (const bus of this.routed) {
        if (routes.has(bus)) continue
        this.project.instruments.connect(this.mixer.input(bus)!)
      }
      this.routed = new Set(routes.keys())
      if (!routes.size) return
      const read = () => sequence.laps(() => sequence.messages())
      const laps = sequence.currentLap(songTime(this, sequence, Math.max(this.start, now)), read)
      const upcoming = sequence.nextLap(read)
      const range = this.loop?.bounce
      const tick = 15 / sequence.tempo
      const back = range && { tick, turn: (range.start + range.length) * tick }
      const cache = new Map<string, GateSchedule>()
      for (const [id, ch] of routes) {
        const strip = this.mixer.input(id)
        const bus = this.project.destination(ch)
        const destination = bus && this.mixer.input(bus)
        if (!strip || (bus && !destination)) throw Error('No input on ' + id)
        const { pan } = sequence.channel(ch)
        const gain = this.project.instruments.connect(strip, destination, pan)
        const mode = this.project.studioMode?.(id) ?? 'gate'
        if (mode === 'notes') this.players.set(gain, { strip, voice: this.project.instruments.voice(strip) })
        const plan = (messages: readonly MidiEvent[]) =>
          mode === 'gate'
            ? { edges: gateEnvelope(ch, messages), returning: back && gateEnvelope(ch, messages, back) }
            : playedPart(ch, messages, mode, sequence.channelAudible(ch))
        const key = ch + mode
        const edges = cache.get(key) ?? { current: laps.map(plan), next: upcoming?.map(plan) }
        cache.set(key, edges)
        this.strips.set(gain, edges)
        gain.setValueAtTime(0, now)
      }
    }
    if (!this.strips.size || this.until > now + 0.4) return
    const from = Math.max(this.origin, this.start, this.until, now)
    const end = Math.min(this.stop, now + 0.8)
    if (from >= end) return
    const at = Math.max(this.start, now)
    const heard = recallAfter(this, sequence, at, soundingLap(this, sequence, at).id)
    const ahead = [...soundingLaps(this, sequence, from, end)].filter(
      ({ base, from: opens, to }) => base + opens < end && base + to > from,
    )
    for (const [gain, envelope] of this.strips) {
      const player = this.players.get(gain)?.voice
      const first = player && !this.started.has(player)
      if (player) this.started.add(player)
      for (const piece of ahead) {
        const { id, lap, base, from: opens, to, returning } = piece
        const laps = id > heard && envelope.next ? envelope.next : envelope.current
        const plan = laps[Math.min(lap, laps.length - 1)]!
        const edges = returning && plan.returning ? plan.returning : plan.edges
        // Restore the velocity that is held here, after a seek, an edit, a late
        // refill or a jump into the middle of a note.
        const begin = Math.max(from, base + opens)
        if (player?.perform && plan.strikes) {
          // Chase a held bass on entry or when a range jumps back into
          // the note. Normal clock refills and edits must not restrike it.
          const chase =
            player.sustains &&
            ((first && begin === from) || (piece.opens && !returning && begin === base + opens))
          for (const hit of plan.strikes) {
            const at = base + hit.start
            // A return trip reads each sixteenth forwards exactly once.
            if (
              (!chase && at < begin - 1e-9) ||
              at >= end - 1e-9 ||
              hit.start >= to - 1e-9 ||
              hit.duration <= 0
            )
              continue
            const off = releaseAt(hit.start, hit.duration, piece, this.loop?.bounce, 15 / sequence.tempo)
            const onset = Math.max(begin, at)
            if (base + off > onset + 1e-9)
              player.perform(hit.note, hit.velocity / 127, onset, base + off - onset)
          }
        }
        let current = 0
        for (const { seconds, level } of edges) {
          const at = base + seconds
          if (at > begin + (returning ? 1e-9 : 0) || seconds >= to) break
          current = level
        }
        gain.setValueAtTime(current, begin)
        for (const { seconds, level } of edges) {
          const at = base + seconds
          if (at >= end || seconds >= to) break
          if (at > begin) gain.setValueAtTime(level, at)
        }
      }
      if (end === this.stop) gain.setValueAtTime(0, end)
    }
    this.until = end
  }
  close() {
    this.project.sequence.removeEventListener('change', this.invalidate)
    this.project.sequence.removeEventListener('generator-recall', this.invalidate)
    this.project.removeEventListener('gate-change', this.invalidate)
    this.release()
    for (const bus of this.routed) {
      const strip = this.mixer.input(bus)
      if (strip) this.project.instruments.connect(strip)
    }
    this.routed.clear()
  }
}
