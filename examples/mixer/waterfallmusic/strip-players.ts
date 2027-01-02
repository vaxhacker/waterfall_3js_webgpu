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
  likeness,
  lingerTakes,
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
/** True for the sound of a channel whose instruments a worker still has to render. */
export const isMissing = ({ source, channel }: RenderedPart, missing: ReadonlySet<number>) =>
  source === 'Synth' && missing.has(channel)
const stripOf = ({ source, channel }: RenderedPart) => source + '/' + channel

/** Two players that change places: when, for how many seconds, and how alike they are there,
 * from 0 for two sounds that have nothing in common to 1 for the same one. */
type Swap = { at: number; seconds: number; alike: number }

/** A gain of straight lines that knows its level at any time, also later on. */
class Envelope {
  private steps: { at: number; to: number; line: boolean }[] = []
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
  /** Keep to the plan up to `at`, and go on along these levels, evenly spaced. */
  private follow(at: number, seconds: number, levels: readonly number[]) {
    const { gain } = this
    const level = this.level(at)
    const line = !!this.steps.find(step => step.at > at)?.line
    // End the line that is on its way first, and only then drop the rest. The device
    // plays on meanwhile, and would jump back to the start of that line. Drop it from the
    // next frame on, as an engine that counts in frames would take this end with it.
    if (line) gain.linearRampToValueAtTime(level, at)
    else gain.setValueAtTime(level, at)
    gain.cancelScheduledValues(at + 1 / rate)
    this.steps = [...this.steps.filter(step => step.at <= at), { at, to: level, line }]
    for (const [i, to] of levels.entries()) {
      const time = at + ((i + 1) / levels.length) * seconds
      if (seconds) gain.linearRampToValueAtTime(to, time)
      else gain.setValueAtTime(to, time)
      this.steps.push({ at: time, to, line: !!seconds })
    }
  }
  raise({ at, seconds, alike }: Swap) {
    this.follow(
      at,
      seconds,
      ramps(alike < 1).map(up => crossLevels(up, alike)[0]),
    )
  }
  /** What is planned already goes on under this fade. */
  lower({ at, seconds, alike }: Swap) {
    if (!seconds) return this.follow(at, 0, [0])
    const curved = alike < 1 || this.steps.some(step => step.at > at)
    const levels = ramps(curved).map(up => this.level(at + up * seconds) * crossLevels(up, alike)[1])
    this.follow(at, seconds, levels)
  }
  /** Back to full level, without any fade to come. */
  reset(now: number) {
    this.steps = []
    this.gain.cancelScheduledValues(now)
    this.gain.setValueAtTime(1, now)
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
/** See `Device.blend`. Only instruments drone, and a receiver or a recording does not. */
const blendFor = ({ sequence }: MusicProject, { source, channel }: RenderedPart) =>
  source === 'Synth' ? blendOf(sequence.chainLayout(channel)) : 0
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
  for (const part of voices) trips.get(timelineFor(parts, part, returning.get(part.channel)), range, tick)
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
const sidesOf = (buffer: AudioBuffer) => [buffer.getChannelData(0), buffer.getChannelData(1)]

interface Start {
  /** The earliest time at which it can begin. */
  booked: number
  /** It comes up in a fade. */
  rises: boolean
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
  private readonly rise: Envelope | undefined
  private readonly fall: Envelope
  private readonly entry: GainNode
  private readonly inlet: GainNode
  private readonly first: AudioBufferSourceNode
  private readonly output: ReturnType<typeof routedOutput>
  private readonly cut: boolean
  private readonly settled: boolean
  /** It plays a sound of before the edit. Keep no reference to the player that had it. */
  private readonly standsIn: boolean
  /** It goes round in the end of a sound that has no more, and only until that comes. */
  private lingers = false
  private readonly sources: { voice: AudioBufferSourceNode; until?: number | undefined }[] = []
  private takes: readonly LoopTake[] = []
  private begins = Infinity
  private ends = Infinity
  /** A hand-over that is booked and can still be taken back. */
  private leaving: Swap | undefined
  private retiring: Set<Player> | undefined

  constructor(
    private readonly mix: PatchBay,
    private readonly ctx: BaseAudioContext,
    parts: SongParts,
    readonly part: RenderedPart,
    private readonly clock: PlaybackClock,
    { booked, rises, ring, cut = false, settled = false, standIn }: Start,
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
    this.entry = rises ? ctx.createGain() : gate
    if (this.entry !== gate) this.entry.connect(gate)
    this.rise = rises ? new Envelope(this.entry.gain, 0) : undefined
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
    this.first = ctx.createBufferSource()
    this.output = routedOutput(gate, this.target())
  }
  get rises() {
    return !!this.rise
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
  private plan(when: number): readonly LoopTake[] {
    const { clock, score, timeline } = this
    const { buffer, blend, risen } = timeline
    if (clock.loop?.jumps) return loopTakes(timeline, clock, sixteenth(score), when, trips)
    // A device batch can land during node setup. Web Audio clamps a
    // past start time but leaves its offset behind the MIDI clock.
    const at = Math.max(when, this.ctx.currentTime)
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
  /** Cut what it needs for a range ahead of time. */
  prepare(at: number) {
    if (this.clock.loop?.jumps) this.plan(at)
  }
  /** `heard` is for a stand-in whose song has another length now. It goes on from there. */
  begin(when: number, heard?: Heard) {
    const { ctx, clock, inlet, sources } = this
    const { buffer, loop } = heard ?? {}
    if (heard && buffer && loop) {
      const place = heard.frame / rate
      const only = this.timeline.blend && !loop.from
      this.takes = only
        ? this.linger(buffer, when, place, loop.to)
        : [{ buffer, at: when, offset: place, loop }]
      this.lingers = true
    } else this.takes = this.plan(when)
    this.begins = when
    const end = this.cut ? clock.end + declick : clock.end
    for (const [i, take] of this.takes.entries()) {
      const voice = i ? ctx.createBufferSource() : this.first
      voice.connect(inlet)
      playTake(voice, take, ctx)
      if (Number.isFinite(end) && (take.until ?? Infinity) > end) voice.stop(end)
      sources.push({ voice, until: take.until })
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
  raise(swap: Swap) {
    this.rise?.raise(swap)
  }
  private endAt(end: number, retiring?: Set<Player>) {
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
  /** Make room for another player, or for none. It stays in `retiring` until its fade is over. */
  leave({ at, seconds, alike }: Swap, retiring: Set<Player>) {
    if (this.ends <= at) return
    // One that has not begun must not begin under the fade.
    const end = at > this.begins ? Math.min(this.ends, this.clock.end, at + seconds) : at
    if (end > at) this.fall.lower({ at, seconds: end - at, alike })
    this.endAt(end, retiring)
  }
  /** Leave at a booked time, unless `stay` takes that back. Nothing stops yet. */
  yield(swap: Swap) {
    this.leaving = swap
    this.fall.lower(swap)
  }
  stay() {
    if (!this.leaving) return
    this.leaving = undefined
    this.fall.reset(this.ctx.currentTime)
  }
  /** The booked time has come. */
  turn(now: number, retiring: Set<Player>) {
    const { at, seconds } = this.leaving ?? { at: now, seconds: 0 }
    this.endAt(Math.max(now, at + seconds), retiring)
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
    for (const { voice } of this.sources) {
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
  /** Whether that player goes on here, as its channel has nothing new yet. */
  private holds({ part, strip }: Player) {
    return isMissing(part, this.missing) && !this.swaps.has(strip)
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
  book(next: Players) {
    for (const player of this.routes)
      if (!next.holds(player)) player.yield(next.swaps.get(player.strip) ?? next.exit)
  }
  /** Go on after all. */
  unbook() {
    for (const player of this.routes) player.stay()
  }
  /** The time of `next` has come. */
  turn(next: Players, now: number, retiring: Set<Player>) {
    next.adopt(this)
    // What an edit just before that time still fades out has to go as well.
    const exit = { at: now + soon, seconds: crossing, alike: 1 }
    for (const player of [...retiring]) if (next.swaps.has(player.strip)) player.leave(exit, retiring)
    for (const player of this.routes) player.turn(now, retiring)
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

/** How a new player and the one before it change places. Listen to both: a fader that moved
 * a little needs just the time to hide the join. */
function swapFor(player: Player, blend: number, at: number, cross: number, before?: Players): Swap {
  const quick = { at, seconds: cross, alike: 1 }
  if (!blend) return quick
  const old = [...(before?.routes ?? [])].findLast(({ strip }) => strip === player.strip)
  // A player that begins in silence rises as slowly as one that replaces another.
  if (!old) return { at, seconds: blend, alike: 0 }
  const [a, b] = [old.reads(at), player.reads(at)]
  const frames = Math.round(blend * rate)
  const alike = a && b ? likeness(sidesOf(a.buffer), a.frame, sidesOf(b.buffer), b.frame, frames) : 0
  // Small moves are at 0.99, another root, mode or program is below 0.3. From
  // 0.5 up a straight line loses at most 1.2 dB on the way.
  return alike < 0.5 ? { at, seconds: blend, alike: Math.max(0, alike) } : quick
}

/** Start the parts of a render. The caller lets the players before them leave, see `Players`. */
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
    /** Where to change places instead, if building the players took too long for `change`. */
    later?: (ready: number) => { at: number; cross: number }
    fade?: boolean
    ring?: boolean
    settled?: boolean
  } = {},
) {
  const { running, before = running, later, ring, settled, change = ctx.currentTime } = options
  const { song, score, voices, returning, missing = none } = parts
  const { loop, end } = clock
  const booked = Math.max(start, change)
  const fades = !!options.fade || (!!running && change > start)
  const cut = ring && score.patternTime(end - lapOrigin(clock, score)) > 1e-6
  const fresh: { player: Player; blend: number; old: Player | undefined }[] = []
  const keep: Player[] = []
  let players: Players | undefined
  try {
    const build = (part: RenderedPart, standIn?: Player) => {
      const blend = blendFor(song, part)
      const rises = fades || (!!before && blend > 0)
      const opens = loop?.bounce ? returning.get(part.channel) : undefined
      const begin = { booked, rises, ring, cut, settled, standIn }
      const player = new Player(mix, ctx, parts, part, clock, begin, opens)
      fresh.push({ player, blend, old: standIn })
      return player
    }
    // An edit changes a few receivers, or only a panel. The others play on.
    for (const part of voices) {
      const opens = loop?.bounce ? returning.get(part.channel) : undefined
      const same = [...(running?.routes ?? [])].find(player => player.plays(part, opens, clock, parts))
      if (same) keep.push(same)
      else build(part)
    }
    for (const old of before?.routes ?? [])
      if (isMissing(old.part, missing) && !old.goesOn(clock, score.seconds))
        build(old.part, old).prepare(booked)
    // A fade that lies in the past is a cut, and building the players takes time. So they
    // are all built by now, and begin together at one moment that is still to come.
    const ready = ctx.currentTime + soon
    const planned = { at: booked, cross: options.cross ?? crossing }
    const late = booked < ready
    const { at, cross } = late && fades && later ? later(ready) : { ...planned, at: late ? ready : booked }
    players = new Players(song, missing, fades ? at : change, {
      at: fades ? at : booked,
      seconds: fades ? cross : 0,
      alike: 1,
    })
    for (const { player, blend, old } of fresh) {
      // Without a fade a late player need not wait for one.
      const when = player.rises ? at : booked
      player.begin(when, old?.fits(score.seconds) ? undefined : old?.reads(when))
      const swap = player.rises
        ? swapFor(player, blend, when, cross, before)
        : { at: booked, seconds: 0, alike: 1 }
      player.raise(swap)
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
