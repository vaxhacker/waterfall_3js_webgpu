// The rendered sounds that play on the strips of a song, and how they change places.
//
// Each sound has a player of its own. The player knows what it plays at any time: the
// clock and the loop range it was started for, its own fades and when it is over. It
// never knows the one it replaced, so a sound is free as soon as its fade has ended.
//
// A strip can have several at a time: one that is heard, those that still fade, and one
// that is booked to follow. Fades multiply. An edit, a new tempo or a mute in the middle
// of a fade therefore lowers all that is heard at that moment, from the level it has.

import { blendOf, sameAudio, type RenderedPart } from '@waterfallmusic/sdk/devices/audio'
import {
  crossLevels,
  hearTakes,
  likeness,
  lingerTakes,
  loadTake,
  loopTakes,
  playTake,
  RoundTrips,
  type LoopTake,
  type Timeline,
} from '@waterfallmusic/sdk/loop-audio'
import type { LoopClock, StepRange } from '@waterfallmusic/sdk/loop-clock'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { decodePart } from '@waterfallmusic/sdk/receiver'
import { routedOutput } from '@waterfallmusic/sdk/routed-output'
import type { Bus } from '@waterfallsim/studio/scene/mixer'

/** Absolute AudioContext times, including after a seek. */
export interface PlaybackClock {
  origin: number
  start: number
  end: number
  loop?: LoopClock | undefined
}
/** All sounds of one render of the song, with what is needed to start them. */
export interface SongParts {
  song: MusicProject
  score: MusicProject['sequence']
  /** The first and the last lap that the render has. */
  from: number
  last: number
  returning: Map<number, number[]>
  /** The channels with a drone that is up where these parts take over. */
  risen: ReadonlySet<number>
  voices: RenderedPart[]
  tails: RenderedPart[]
  /** The channels whose instruments a worker still has to render. */
  missing?: ReadonlySet<number>
}
type PatchBay = { input(bus: Bus): GainNode | undefined }

const rate = 48000
/** Two render quanta, in seconds. A ramp that is booked that far ahead arrives in time. */
const soon = 256 / rate
// Long enough to avoid a click, too short to hear as a fade.
export const declick = 0.002
/** How long a live edit takes to swap one rendered sound for the next, in seconds.
 * Very dense notes can leave less time than this between two of them. */
export const crossing = 0.006
export const lapFrame = (lap: number, seconds: number) => Math.round(lap * seconds * rate)
/** A sixteenth of the straight grid, in seconds. */
export const sixteenth = ({ tempo }: { tempo: number }) => 15 / tempo
/** The start of lap 0 on the audio clock. A loop range that was dropped while
 * the song played has moved it. */
export const lapOrigin = ({ origin, loop }: PlaybackClock, score: { tempo: number }) =>
  loop ? origin + loop.lapsFrom * sixteenth(score) : origin

const none: ReadonlySet<number> = new Set()
/** True for all sounds of a channel that has an instrument which a worker still has to render.
 * The others wait for it, or two layers of one channel would play different notes. */
export const isMissing = ({ channel }: RenderedPart, missing: ReadonlySet<number>) => missing.has(channel)
/** Whether a part that plays goes on, as its channel has nothing new yet. WF-33 can have moved to
 * another channel, where it plays already. */
const isHeld = (song: MusicProject, part: RenderedPart, missing: ReadonlySet<number>) =>
  isMissing(part, missing) && (part.source === 'Synth' || song.receiver.channel === part.channel)
const stripOf = ({ source, channel }: RenderedPart) => source + '/' + channel

/** Two players that change places: when, for how many seconds, and how alike they are there,
 * from 0 for two sounds that have nothing in common to 1 for the same one. */
type Swap = { at: number; seconds: number; alike: number }

/** One step of a gain: where it is at that time, and whether a line leads there. */
type Step = { at: number; to: number; line: boolean }
/** A gain of straight lines that knows its level at any time, also later on. */
class Envelope {
  private steps: Step[] = []
  constructor(
    private readonly gain: AudioParam,
    private readonly rest: number,
  ) {
    // A fractional start can render one frame before its timed gain.
    if (rest !== 1) gain.value = rest
  }
  level(time: number) {
    let level = this.rest
    let since = 0
    for (const { at, to, line } of this.steps) {
      if (at > time) return line ? level + ((to - level) * (time - since)) / (at - since) : level
      level = to
      since = at
    }
    return level
  }
  private book({ at, to, line }: Step) {
    if (line) this.gain.linearRampToValueAtTime(to, at)
    else this.gain.setValueAtTime(to, at)
  }
  /** Keep to the plan up to `at`, and go on along these levels, evenly spaced. Until then
   * the function that comes back can still undo this. */
  private follow(at: number, seconds: number, levels: readonly number[]) {
    const { gain, steps: planned } = this
    const level = this.level(at)
    const end = { at, to: level, line: !!planned.find(step => step.at > at)?.line }
    // End the line that is on its way first, and only then drop the rest. The device
    // plays on meanwhile, and would jump back to the start of that line. Drop it from the
    // next frame on, as an engine that counts in frames would take this end with it.
    const drop = () => gain.cancelScheduledValues(at + 1 / rate)
    this.book(end)
    drop()
    const fade = levels.map((to, i) => ({
      at: at + ((i + 1) / levels.length) * seconds,
      to,
      line: !!seconds,
    }))
    for (const step of fade) this.book(step)
    this.steps = [...planned.filter(step => step.at <= at), end, ...fade]
    return () => {
      drop()
      // A cut has its step at the very time that stays. The last one there counts.
      gain.setValueAtTime(level, at)
      for (const step of planned) if (step.at > at) this.book(step)
      this.steps = planned
    }
  }
  raise({ at, seconds, alike }: Swap) {
    const levels = ramps(alike < 1).map(up => crossLevels(up, alike)[0])
    this.follow(at, seconds, levels)
  }
  /** What is planned already goes on under this fade. */
  lower({ at, seconds, alike }: Swap) {
    if (!seconds) return this.follow(at, 0, [0])
    const curved = alike < 1 || this.steps.some(step => step.at > at)
    const levels = ramps(curved).map(up => this.level(at + up * seconds) * crossLevels(up, alike)[1])
    return this.follow(at, seconds, levels)
  }
}
/** The ends of the lines that make up a fade. Lines and no curve, which a later edit could
 * not cut short. Sixteen are within 0.02 dB. */
function ramps(curved: boolean) {
  const count = curved ? 16 : 1
  return Array.from({ length: count }, (_, i) => (i + 1) / count)
}

// Only the transport can share a render across edits. Weak keys let a
// discarded sound take its cut with it, even when a loop keeps playing.
const trips = new RoundTrips()
/** See `Device.blend`. A strip drones if all of its instruments do, and none of them waits for
 * notes. One with attacks needs the quick change, and its loops are cut by its notes. A receiver
 * or a recording never drones. */
const blendFor = ({ sequence }: MusicProject, { source, channel }: RenderedPart) =>
  source === 'Synth' && sequence.runsFree(channel) ? blendOf(sequence.chainLayout(channel)) : 0
function timelineFor(
  { song, score, risen }: SongParts,
  part: RenderedPart,
  returning?: readonly number[],
): Timeline {
  const { buffer, prefix = 0, opening = 0, channel } = part
  const from = lapFrame(prefix, score.seconds) / rate + opening
  const repeat = { from, to: from + score.seconds }
  return { buffer, returning, repeat, blend: blendFor(song, part), risen: risen.has(channel) }
}
/** Where the notes of a part open the way back of Ping-Pong, see `Timeline.returning`. A drone
 * plays all of it, whatever notes its channel has. */
const opensOf = ({ song, returning }: SongParts, part: RenderedPart) =>
  blendFor(song, part) ? undefined : returning.get(part.channel)
/** Cut the range out of each sound, before the time at which it has to play is chosen. */
export function prepareTrips(parts: SongParts, range: StepRange, bounce: boolean) {
  const { returning, voices, score, from } = parts
  returning.clear()
  if (!voices.length) return
  const tick = sixteenth(score)
  const turn = range.start + range.length
  if (!bounce || range.length <= 2) {
    if (!range.start && turn === score.length * score.bars) return
    for (const part of voices) trips.forward(timelineFor(parts, part), range.start * tick, turn * tick)
    return
  }
  // A selected range replays the same cut. Across the whole song, read
  // the opening laps too, until all delayed attacks have arrived.
  const last = !range.start && turn === score.length * score.bars ? parts.last : 0
  const schedules = score.laps(() => score.midiSchedule(), from, from + last)
  for (const channel of new Set(voices.map(part => part.channel))) {
    const opens = Array<number>(turn * schedules.length).fill(Infinity)
    let keyed = false
    for (const [lap, schedule] of schedules.entries()) {
      const { notes } = decodePart(channel, schedule.channel(channel))
      if (!notes.length) continue
      keyed = true
      const base = lap * turn
      let pad = turn
      for (const { start, duration } of notes) {
        const step = Math.floor((start + 1e-9) / tick)
        if (step >= turn) continue
        opens[base + step] = Math.min(opens[base + step]!, lap * score.seconds + start)
        // As in gateEnvelope, only keys held through the turn open later steps.
        if (start + duration >= turn * tick - 1e-9) pad = Math.min(pad, step + 1)
      }
      opens.fill(0, base + pad, base + turn)
    }
    if (keyed) returning.set(channel, opens)
  }
  for (const part of voices) trips.get(timelineFor(parts, part, opensOf(parts, part)), range, tick)
}

/** What a chain of takes plays at a time. */
function readTake(takes: readonly LoopTake[], time: number) {
  const take = takes.findLast(({ at }) => at <= time) ?? takes[0]
  if (!take) return
  const { buffer, at, offset, loop } = take
  const place = offset + Math.max(0, time - at)
  const past = loop && place >= loop.to
  const now = past ? loop.from + ((place - loop.to) % (loop.to - loop.from)) : place
  // A drone is up from its second pass on.
  const risen = take.risen ?? (!!loop && place >= loop.from)
  return { buffer, loop, frame: Math.round(now * rate), risen }
}
type Heard = NonNullable<ReturnType<typeof readTake>>

interface Start {
  /** The earliest time at which it can begin. */
  booked: number
  /** Another player sounds on the desk, so it can have to come up in a fade. */
  joins: boolean
  /** Let the desk ring past the stop, for a file that repeats. */
  ring?: boolean | undefined
  /** The file ends in the middle of a pass, where notes have no release of their own. */
  cut?: boolean | undefined
  /** Start on the pass that repeats, past the opening. */
  settled?: boolean | undefined
  /** A sound of before the edit that plays until a worker has the new one. */
  standIn?: Player | undefined
}

/** One sound on one strip, until its last fade is over. */
export class Player {
  readonly strip: string
  /** What it was started for. */
  private readonly version: number
  private readonly from: number
  private readonly last: number
  private readonly seconds: number
  private readonly timeline: Timeline
  private readonly score: SongParts['score']
  private readonly song: MusicProject
  private readonly fall: Envelope
  private readonly entry: GainNode
  private readonly inlet: GainNode
  private readonly output: ReturnType<typeof routedOutput>
  private readonly cut: boolean
  private readonly settled: boolean
  /** It plays a sound of before the edit. Keep no reference to the player that had it. */
  private readonly standsIn: boolean
  /** It goes round in the end of a sound that has no more, and only until that comes. */
  private lingers = false
  private takes: readonly LoopTake[] = []
  /** What is ready to start, and what has been started. */
  private readonly loaded: { voice: AudioBufferSourceNode; take: LoopTake }[] = []
  private readonly sources: { voice: AudioBufferSourceNode; until?: number | undefined }[] = []
  private begins = Infinity
  /** When it is up, after the fade in which it came. */
  private up = 0
  private ends = Infinity
  /** A hand-over that is booked and can still be taken back. */
  private leaving: { end: number; undo: () => void } | undefined
  private retiring: Set<Player> | undefined

  constructor(
    private readonly mix: PatchBay,
    private readonly ctx: BaseAudioContext,
    parts: SongParts,
    readonly part: RenderedPart,
    private readonly clock: PlaybackClock,
    { booked, joins, ring, cut = false, settled = false, standIn }: Start,
    private readonly returning?: readonly number[],
  ) {
    const { end, loop } = clock
    this.cut = cut
    this.settled = settled
    this.standsIn = !!standIn
    this.strip = stripOf(part)
    this.song = parts.song
    this.score = parts.score
    this.version = loop?.version ?? 0
    this.from = standIn?.from ?? parts.from
    this.last = standIn?.last ?? parts.last
    this.seconds = standIn?.seconds ?? parts.score.seconds
    this.timeline = timelineFor(parts, part, returning)
    const gate = ctx.createGain()
    // A queued recall can be revoked while an edit is still fading in.
    // Its mute must never cancel the ramp or jump the new player to unity.
    this.entry = joins ? ctx.createGain() : gate
    if (this.entry !== gate) this.entry.connect(gate)
    this.fall = new Envelope(gate.gain, 1)
    this.inlet = this.entry
    // A ringing pass has no quiet end of its own.
    const rings = !loop?.jumps && part.opening && !ring && Number.isFinite(end)
    if (cut || rings) {
      this.inlet = ctx.createGain()
      this.inlet.connect(this.entry)
      const from = cut ? end : Math.max(booked, end - declick)
      this.inlet.gain.setValueAtTime(1, from)
      this.inlet.gain.linearRampToValueAtTime(0, cut ? end + declick : end)
    }
    this.output = routedOutput(gate, this.target())
  }
  private target() {
    const bus = this.song.destination(this.part.channel)
    if (!bus) return
    const node = this.mix.input(bus)
    if (!node) throw Error('No input on ' + bus)
    return node
  }
  /** Go to the strip that the channel is routed to now. */
  update() {
    this.output.move(this.target())
  }
  /** Whether it plays this part already, on this clock and in this range. */
  plays(part: RenderedPart, returning: readonly number[] | undefined, clock: PlaybackClock, at: SongParts) {
    const old = this.part
    return (
      !this.lingers &&
      this.clock === clock &&
      this.version === (clock.loop?.version ?? 0) &&
      this.last === at.last &&
      (!at.last || this.from === at.from) &&
      this.strip === stripOf(part) &&
      this.returning?.join() === returning?.join() &&
      old.prefix === part.prefix &&
      old.opening === part.opening &&
      sameAudio(old.buffer, part.buffer)
    )
  }
  /** Whether it can sound on as it is while a worker renders the song of this clock. In another
   * range, or past the end that it was booked for, it needs a stand-in. */
  goesOn(clock: PlaybackClock, seconds: number) {
    if (this.clock === clock && this.version === (clock.loop?.version ?? 0)) return true
    return this.seconds !== seconds && this.clock.end >= clock.end
  }
  /** Whether its sound was rendered for a song of this length. */
  fits(seconds: number) {
    return this.seconds === seconds
  }
  /** What it plays at this time, and whether a drone is past its rise there. */
  reads(time: number) {
    return readTake(this.takes, time)
  }
  /** The next frames of both sides from this time on. */
  hears(time: number, frames: number) {
    return hearTakes(this.takes, time, frames)
  }
  /** Seconds that the fade in which it came still needs then. */
  rises(time: number) {
    return Math.max(0, this.up - time)
  }
  private plan(at: number): readonly LoopTake[] {
    const { clock, score, timeline } = this
    const { buffer, blend, risen } = timeline
    if (clock.loop?.jumps) return loopTakes(timeline, clock, sixteenth(score), at, trips)
    const { from, to } = timeline.repeat!
    const run = at - lapOrigin(clock, score)
    const lap = Math.max(0, score.lapNumber(run) - this.from)
    const up = this.settled || lap > (this.part.prefix ?? 0) || (blend && risen)
    const place = (up ? from : lapFrame(lap, this.seconds) / rate) + score.patternTime(run)
    if (this.standsIn && blend && !from) return this.linger(buffer, at, place, to)
    return [{ buffer, at, offset: place, loop: { from, to } }]
  }
  private linger(buffer: AudioBuffer, at: number, place: number, end: number) {
    this.lingers = true
    return lingerTakes({ buffer, blend: this.timeline.blend }, at, place, end)
  }
  /** Get ready to play from this time on. To cut a range and to hand over the samples takes
   * time, so do it before the clock is read. `begin` can then be later than this.
   * `heard` is for a stand-in whose song has another length now. It goes on from there. */
  load(at: number, heard?: Heard) {
    const { buffer, loop } = heard ?? {}
    if (heard && buffer && loop) {
      const place = heard.frame / rate
      const only = this.timeline.blend && !loop.from
      this.takes = only ? this.linger(buffer, at, place, loop.to) : [{ buffer, at, offset: place, loop }]
      this.lingers = true
    } else this.takes = this.plan(at)
    for (const take of this.takes) {
      const voice = this.ctx.createBufferSource()
      voice.connect(this.inlet)
      loadTake(voice, take)
      this.loaded.push({ voice, take })
    }
  }
  /** Start, and come up in this fade if it has a length. */
  begin(swap: Swap) {
    const { clock, sources } = this
    if (swap.seconds) new Envelope(this.entry.gain, 0).raise(swap)
    this.begins = swap.at
    this.up = swap.at + swap.seconds
    const end = this.cut ? clock.end + declick : clock.end
    for (const { voice, take } of this.loaded.splice(0)) {
      const { until } = take
      // A late start can be past the first of them.
      if (until !== undefined && until <= swap.at) {
        voice.disconnect()
        continue
      }
      playTake(voice, take, swap.at)
      sources.push({ voice, until })
      if (Number.isFinite(end) && (until ?? Infinity) > end) voice.stop(end)
    }
  }
  /** The release after the end of a file that repeats. */
  ring(tail: RenderedPart) {
    const voice = this.ctx.createBufferSource()
    voice.buffer = tail.buffer
    voice.connect(this.entry)
    voice.start(this.clock.end)
    this.sources.push({ voice })
  }
  private endAt(end: number, retiring?: Set<Player>) {
    this.leaving = undefined
    this.ends = Math.min(this.ends, end)
    // A later stop replaces the earlier one. An edit may shorten
    // the lead or seam but must never extend it under the next take.
    for (const { voice, until } of this.sources)
      if (until === undefined || this.ends < until) voice.stop(this.ends)
    if (this.ends <= this.ctx.currentTime || !retiring) return this.drop()
    this.retiring = retiring
    retiring.add(this)
    // The last one sounds the longest.
    this.sources.at(-1)!.voice.onended = () => this.drop()
  }
  /** Fade out for another player. One that has not begun must not begin under the fade. */
  private lower({ at, seconds, alike }: Swap) {
    const end = at > this.begins ? Math.min(this.ends, this.clock.end, at + seconds) : at
    return { end, undo: this.fall.lower({ at, seconds: Math.max(0, end - at), alike }) }
  }
  /** Make room for another player, or for none. It stays in `retiring` until its fade is over. */
  leave(swap: Swap, retiring: Set<Player>) {
    if (this.ends > swap.at) this.endAt(this.lower(swap).end, retiring)
  }
  /** Leave at a booked time, unless `stay` takes that back. Nothing stops yet. */
  yield(swap: Swap) {
    if (this.ends > swap.at) this.leaving = this.lower(swap)
  }
  /** Go on after all, with any fade that was planned before. */
  stay() {
    this.leaving?.undo()
    this.leaving = undefined
  }
  /** The booked time has come. One that was to be silent by then goes on with its own fade. */
  turn(now: number, retiring: Set<Player>) {
    if (this.leaving || !this.retiring) this.endAt(Math.max(now, this.leaving?.end ?? now), retiring)
  }
  /** End here, with nothing left on the strip. */
  close() {
    if (this.sources.length) this.endAt(this.ctx.currentTime)
    else this.drop()
  }
  private drop() {
    this.retiring?.delete(this)
    this.output.close()
    this.inlet.disconnect()
    this.entry.disconnect()
    for (const { voice } of [...this.loaded, ...this.sources]) {
      voice.onended = null
      voice.disconnect()
    }
  }
}

/** The players that are heard together, one for each part of the song. */
export class Players {
  readonly routes = new Set<Player>()
  /** How each new one came in. The ones before it leave in the same way. */
  private readonly swaps = new Map<string, Swap>()
  constructor(
    private readonly song: MusicProject,
    private readonly missing: ReadonlySet<number>,
    /** When an edit took over. Another one has to wait until then. */
    readonly change: number,
    /** How the players that get no successor leave. */
    private readonly exit: Swap,
  ) {}
  private readonly route = () => {
    for (const player of this.routes) player.update()
  }
  /** Follow the routing of the song. */
  listen() {
    this.song.addEventListener('audio-route', this.route)
  }
  add(player: Player, swap: Swap) {
    this.routes.add(player)
    this.swaps.set(player.strip, swap)
  }
  /** Whether that player goes on here. */
  private holds({ part, strip }: Player) {
    return isHeld(this.song, part, this.missing) && !this.swaps.has(strip)
  }
  /** Take over the players that go on. */
  adopt(before?: Players) {
    for (const player of before?.routes ?? [])
      if (this.holds(player)) {
        before!.routes.delete(player)
        this.routes.add(player)
      }
  }
  /** Let all others leave, with those that still fade on a strip that has a new sound. */
  replace(before: Players | undefined, retiring: Set<Player>) {
    const stays = new Set<string>()
    for (const { strip } of this.routes) if (!this.swaps.has(strip)) stays.add(strip)
    for (const player of [...retiring, ...(before?.routes ?? [])])
      if (!stays.has(player.strip)) player.leave(this.swaps.get(player.strip) ?? this.exit, retiring)
    before?.detach()
  }
  /** Leave to `next` at its time. */
  book(next: Players, retiring: ReadonlySet<Player>) {
    for (const player of this.routes)
      if (!next.holds(player)) player.yield(next.swaps.get(player.strip) ?? next.exit)
    // One that an edit just before that time still fades out goes in the same fade, or it
    // would add up with the new one. If there is none, as the new one comes in at once or
    // not at all, it goes on with its own.
    for (const player of retiring) {
      const swap = next.swaps.get(player.strip)
      if (swap?.seconds) player.yield(swap)
    }
  }
  /** Go on after all. */
  unbook(retiring: ReadonlySet<Player>) {
    for (const player of [...retiring, ...this.routes]) player.stay()
  }
  /** The time of `next` has come. */
  turn(next: Players, now: number, retiring: Set<Player>) {
    next.adopt(this)
    for (const player of [...retiring, ...this.routes]) player.turn(now, retiring)
    this.detach()
  }
  /** Fade these out now. That needs no new sound, so it waits for none. */
  silence(silent: (part: RenderedPart) => boolean, now: number, retiring: Set<Player>) {
    let found = false
    for (const player of [...this.routes]) {
      if (!silent(player.part)) continue
      found = true
      this.routes.delete(player)
      // One that still fades on this strip goes too.
      for (const other of [player, ...retiring])
        if (other.strip === player.strip)
          other.leave({ at: now + soon, seconds: crossing, alike: 1 }, retiring)
    }
    return found
  }
  private detach() {
    this.routes.clear()
    this.song.removeEventListener('audio-route', this.route)
  }
  close() {
    for (const player of this.routes) player.close()
    this.detach()
  }
}

/** How a drone and the sound before it change places, which can take longer than to hide the
 * join. Listen to both: a fader that moved a little needs no more than that. */
function blendInto(player: Player, seconds: number, at: number, cross: number, before?: Players) {
  const old = [...(before?.routes ?? [])].findLast(({ strip }) => strip === player.strip)
  const frames = Math.round(seconds * rate)
  // A player that begins in silence rises as slowly as one that replaces another.
  const alike = old ? likeness(old.hears(at, frames), player.hears(at, frames)) : 0
  // Small moves are at 0.99, another root, mode or program is below 0.3. From
  // 0.5 up a straight line loses at most 1.2 dB on the way.
  if (!old || alike < 0.5) return { seconds, alike: Math.max(0, alike) }
  // In the middle of a fade it takes over what is left of that. The sound that is still on
  // its way out would otherwise be cut short, and it can be the louder one.
  return { seconds: Math.max(cross, old.rises(at)), alike: 1 }
}

/** Start the parts of a render. The caller lets the players before them leave, see `Players`.
 * Undefined if it took too long and `later` gives no other time. Then nothing has changed. */
export function startParts(
  mix: PatchBay,
  ctx: BaseAudioContext,
  parts: SongParts,
  start: number,
  clock: PlaybackClock,
  options: {
    /** An edit of the song that these play. Those with the same sound go on. */
    running?: Players | undefined
    /** The players that end when these begin. They go on for what `parts` is missing. */
    before?: Players | undefined
    /** They begin at a booked time, and the ones before them can go on after all. */
    booked?: boolean
    change?: number
    /** Seconds to cross from the running players to these. */
    cross?: number
    /** Where to change places instead, if it took too long for `change` to get ready. It counts
     * the tries from 1. */
    later?: (tries: number) => { at: number; cross: number } | undefined
    fade?: boolean
    ring?: boolean
    settled?: boolean
  } = {},
) {
  const { running, before = running, later, ring, settled, change = ctx.currentTime } = options
  const { song, score, voices, missing = none } = parts
  const { loop, end } = clock
  const booked = Math.max(start, change)
  const fades = !!options.fade || (!!running && change > start)
  const joins = fades || !!before
  const cut = ring && score.patternTime(end - lapOrigin(clock, score)) > 1e-6
  const fresh: { player: Player; blend: number; way?: Omit<Swap, 'at'> }[] = []
  /** Choose how the drones come in, if they do so at this time. */
  const compare = (at: number, cross: number) => {
    for (const one of fresh) if (one.blend) one.way = blendInto(one.player, one.blend, at, cross, before)
  }
  const keep: Player[] = []
  let players: Players | undefined
  try {
    const load = (part: RenderedPart, standIn?: Player) => {
      const opens = loop?.bounce ? opensOf(parts, part) : undefined
      const begin = { booked, joins, ring, cut, settled, standIn }
      const player = new Player(mix, ctx, parts, part, clock, begin, opens)
      fresh.push({ player, blend: joins ? blendFor(song, part) : 0 })
      player.load(booked, standIn?.fits(score.seconds) ? undefined : standIn?.reads(booked))
    }
    // An edit changes a few receivers, or only a panel. The others play on.
    for (const part of voices) {
      const opens = loop?.bounce ? opensOf(parts, part) : undefined
      const same = [...(running?.routes ?? [])].find(player => player.plays(part, opens, clock, parts))
      if (same) keep.push(same)
      else load(part)
    }
    for (const old of before?.routes ?? [])
      if (isHeld(song, old.part, missing) && !old.goesOn(clock, score.seconds)) load(old.part, old)
    const planned = { at: booked, cross: options.cross ?? crossing }
    compare(booked, planned.cross)
    let meet = planned
    let late = false
    // A start or a fade that lies in the past is a cut, and everything up to here takes time.
    // So the clock is read only now. If it is past the booked time, all of the players begin
    // and leave together at a moment that is still to come. Two sounds that were alike need not
    // be so there. To listen again takes time as well, so look at the clock once more after it.
    // Each try is further ahead, and the third one has to do, or a slow computer never gets there.
    for (let tries = 1; tries <= 3; tries++) {
      const now = ctx.currentTime
      if (meet.at >= (fades || (joins && late) ? now + soon : now)) break
      late = true
      const next = later ? later(tries) : { ...planned, at: joins ? now + tries * soon : now }
      if (!next) {
        for (const { player } of fresh) player.close()
        return
      }
      meet = next
      compare(meet.at, meet.cross)
    }
    const { at, cross } = meet
    const smooth = fades || (joins && late)
    const exit = { at, seconds: smooth ? cross : 0, alike: 1 }
    players = new Players(song, missing, smooth ? at : change, exit)
    for (const { player, way } of fresh) {
      const swap = { ...exit, ...way }
      player.begin(swap)
      players.add(player, swap)
      if (ring && !cut) for (const tail of parts.tails) if (stripOf(tail) === player.strip) player.ring(tail)
    }
    for (const player of keep) {
      running?.routes.delete(player)
      players.routes.add(player)
    }
    if (!options.booked) players.adopt(before)
    players.listen()
    return players
  } catch (error) {
    for (const { player } of fresh) player.close()
    throw error
  }
}
