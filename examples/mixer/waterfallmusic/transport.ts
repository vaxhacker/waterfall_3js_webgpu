import { startRack } from '@waterfallmusic/sdk/constellation/scheduler'
import { renderDevices, renderLaps, type Lap, type RenderedPart } from '@waterfallmusic/sdk/devices/audio'
import { MidiOutput, type MidiClock } from '@waterfallmusic/sdk/midi-output'
import { MidiGates } from '@waterfallmusic/sdk/gates'
import { SoundMixer } from '@waterfallsim/studio/scene/sound-morph'
import type { Bus } from '@waterfallsim/studio/scene/mixer'
import type { ClipDeck } from '@waterfallmusic/sdk/clip-transport'
import { wave } from '@waterfallmusic/sdk/wave'
import { AudioRoutingChange, everyTrack, MusicProject } from '@waterfallmusic/sdk/project'
import { Metronome } from '@waterfallmusic/sdk/metronome'
import { loopTakes, playTake } from '@waterfallmusic/sdk/loop-audio'
import {
  checkedRange,
  fittedRange,
  LoopClock,
  songTime,
  type StepRange,
} from '@waterfallmusic/sdk/loop-clock'
import { TapTempo } from '@waterfallmusic/sdk/tap-tempo'
import { beatSteps } from '@waterfallmusic/sdk/time-signature'
import { returnGraph } from '@waterfallmusic/sdk/returns'

type PatchBay = { input(bus: Bus): GainNode | undefined }
function input(mix: PatchBay, bus: Bus) {
  const node = mix.input(bus)
  if (!node) throw Error('No input on ' + bus)
  return node
}
/** Fade the output, never the player. A quick A → B → A move reuses the
 * still-fading edge. Retired edges are detached only after the audio clock
 * passes their ramp, and transport cleanup closes them synchronously. */
function routedOutput(source: AudioNode, initial?: GainNode) {
  const ctx = source.context
  const edges = new Map<GainNode, GainNode>()
  let target = initial
  let timer: number | undefined
  const attach = (destination: GainNode, level: number) => {
    const edge = ctx.createGain()
    edge.gain.value = level
    source.connect(edge).connect(destination)
    edges.set(destination, edge)
  }
  if (initial) attach(initial, 1)
  const remove = (bus: GainNode, edge: GainNode) => {
    source.disconnect(edge)
    edge.disconnect()
    edges.delete(bus)
  }
  return {
    move(next?: GainNode) {
      if (target === next) return
      target = next
      const now = ctx.currentTime
      const end = now + 0.006
      if (next && !edges.has(next)) attach(next, 0)
      for (const [bus, edge] of edges) {
        const gain = edge.gain
        const held = gain.value
        gain.cancelScheduledValues(now)
        gain.setValueAtTime(held, now)
        gain.linearRampToValueAtTime(bus === next ? 1 : 0, end)
      }
      clearTimeout(timer)
      const retire = () => {
        if (ctx.state !== 'closed' && ctx.currentTime < end) {
          timer = window.setTimeout(retire, 40)
          return
        }
        for (const [bus, edge] of edges) if (bus !== target) remove(bus, edge)
      }
      timer = window.setTimeout(retire, 20)
    },
    close() {
      clearTimeout(timer)
      for (const [bus, edge] of edges) remove(bus, edge)
    },
  }
}
function clips(
  mix: PatchBay,
  ctx: BaseAudioContext,
  song: MusicProject,
  deck: ClipDeck,
  start: number,
  offset: number,
  live: boolean,
  cycle = 0,
  cut?: Parameters<ClipDeck['patchClips']>[6],
) {
  if (song.instruments.legacy) {
    return deck.patchClips(
      ctx,
      [song.instruments.source(input(mix, 'Field')), song.instruments.source(input(mix, 'Grains'))],
      start,
      offset,
      live,
      cycle,
      cut,
    )
  }
  const sends: [GainNode, GainNode] = [ctx.createGain(), ctx.createGain()]
  const target = (index: 0 | 1) => {
    const bus = song.clipTo(index)
    if (bus === 'off') return undefined
    const feed = song.stripFeeds[bus]
    return feed && (feed.monitor ?? 'in') === 'in' ? undefined : input(mix, bus)
  }
  const outputs = ([0, 1] as const).map(index => routedOutput(sends[index], target(index)))
  const route = () => {
    for (const index of [0, 1] as const) outputs[index]!.move(target(index))
  }
  const voices = deck.patchClips(ctx, sends, start, offset, live, cycle, cut)
  if (live) song.addEventListener('clip-route', route)
  return {
    schedule: voices.schedule,
    follow: voices.follow,
    close() {
      song.removeEventListener('clip-route', route)
      voices.close()
      for (const output of outputs) output.close()
    },
  }
}
/** A stopped generator can still be armed. Resolve its first tick before
 * planning any later pages on the export copy. */
function startGenerators(sequence: MusicProject['sequence'], offset: number, bounce?: number) {
  sequence.advanceGenerators(offset)
  if (bounce !== undefined) sequence.turnAhead(bounce)
}

/** Render the two note receivers before reading the start clock. An expensive
 * patch must not consume the preroll or move a resumed part out of sync. */
function renderLap(song: MusicProject, sources: MusicProject, loop: boolean, lap?: Lap) {
  const rendered: RenderedPart[] = []
  if (song.receiver.channel) {
    rendered.push({
      source: 'Wf33',
      channel: song.receiver.channel,
      buffer: song.receiver.render(sources.clips.clipBuffer(1), song.performance, true),
    })
  }
  const sampler = sources.sampler.render(song.sequence)
  if (sampler) rendered.push({ source: 'Grains', channel: sources.sampler.routing.channel, buffer: sampler })
  return renderDevices(song, sources, rendered, loop, lap)
}
const rate = 48000
const lapFrame = (lap: number, seconds: number) => Math.round(lap * seconds * rate)
/** A delayed PX attack may first sound after one or more downbeats. Prefix
 * those passes to the repeating one. Ringing devices also provide a clean
 * opening, so the attack cannot leave a tail before it has played. */
function joinLaps(laps: RenderedPart[][], seconds: number): RenderedPart[] {
  if (laps.length === 1) return laps[0]!
  const joined = new Map<string, RenderedPart>()
  const last = laps.length - 1
  const length = lapFrame(last, seconds) + Math.ceil(seconds * rate)
  laps.forEach((parts, lap) => {
    const at = lapFrame(lap, seconds)
    const frames = (lap < last ? lapFrame(lap + 1, seconds) : length) - at
    for (const { source, channel, buffer, opening } of parts) {
      const id = channel + '/' + source
      const lead = Math.round((opening ?? 0) * rate)
      const part = joined.get(id) ?? {
        source,
        channel,
        buffer: new AudioBuffer({ numberOfChannels: 2, length: length + lead, sampleRate: rate }),
        ...(opening && { opening }),
      }
      joined.set(id, part)
      for (let side = 0; side < 2; side++) {
        const dest = part.buffer.getChannelData(side)
        const src = buffer.getChannelData(side)
        if (!lead) dest.set(src.subarray(0, frames), at)
        else {
          // Each new pass starts with the previous pass's residual tail.
          // Only the last repeating pass contains its own tail.
          const size = lap === last ? lead : frames
          // Rounded lap boundaries can differ by one frame. Never borrow
          // the first attack of the repeating pass to fill a longer opening.
          for (let i = 0; i < size; i++) dest[at + i] = dest[at + i]! + src[Math.min(i, lead - 1)]!
          if (lap === last) dest.set(src.subarray(lead), at + lead)
          else {
            const count = Math.min(lead, lapFrame(lap + 2, seconds) - at - frames)
            for (let i = 0; i < count; i++) dest[at + frames + i] = src[lead + i]! - src[i]!
          }
        }
      }
    }
  })
  return [...joined.values()]
}
/** Render from one lap on. `to` is the last lap that can sound. */
export function renderParts(
  song: MusicProject,
  sources: MusicProject,
  loop: boolean,
  from = 0,
  to = Infinity,
) {
  const { sequence } = song
  // First see how many laps there are, and which of them are alike.
  const plan = sequence.laps((): Lap['takes'] => new Map(), from, to)
  const last = plan.length - 1
  const own = [...new Set(plan)]
  let index = 0
  const laps = sequence.laps(
    () => {
      const takes = own[index]!
      const lap = { takes, index, last: ++index === own.length }
      return renderLap(song, sources, loop, last ? lap : undefined)
    },
    from,
    to,
  )
  const voices = joinLaps(laps, sequence.seconds)
  if (last) voices.push(...renderLaps(song, plan))
  return { song, score: sequence, from, last, voices }
}
type PartRoute = {
  gate: GainNode
  part: RenderedPart
  update(): void
  close(): void
}
type PlayingParts = { routes: Set<PartRoute>; from: number; last: number; version: number }

/** How far ahead a new loop range takes over, in seconds. The audio device has to
 * hear of it before the moment comes. */
const swapLead = 0.02
/** A sixteenth of the straight grid, in seconds. */
const sixteenth = ({ tempo }: { tempo: number }) => 15 / tempo
/** The start of lap 0 on the audio clock. A loop range that was dropped while
 * the song played has moved it. */
const lapOrigin = ({ origin, loop }: MidiClock, score: { tempo: number }) =>
  loop ? origin + loop.lapsFrom * sixteenth(score) : origin

// A channel edit invalidates the score for all receivers. Keep playing a
// matching render at its original sample position, including its tail.
function sameAudio(a: AudioBuffer, b: AudioBuffer) {
  if (a === b) return true
  if (a.length !== b.length || a.numberOfChannels !== b.numberOfChannels || a.sampleRate !== b.sampleRate)
    return false
  for (let side = 0; side < a.numberOfChannels; side++) {
    const x = a.getChannelData(side)
    const y = b.getChannelData(side)
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false
  }
  return true
}

function startParts(
  mix: PatchBay,
  ctx: BaseAudioContext,
  parts: ReturnType<typeof renderParts>,
  start: number,
  clock: MidiClock,
  running?: PlayingParts,
) {
  const { song, score, from, last } = parts
  const { loop, end: stop } = clock
  const version = loop?.version ?? 0
  const origin = lapOrigin(clock, score)
  const routes = new Set<PartRoute>()
  const route = () => {
    for (const path of routes) path.update()
  }
  const release = () => {
    song.removeEventListener('audio-route', route)
    for (const path of routes) path.close()
    routes.clear()
  }
  try {
    const keep: PartRoute[] = []
    // An edit changes a few receivers, or only a panel. The others play on.
    const previous =
      running?.last === last && running.version === version && (!last || running.from === from)
        ? [...running.routes]
        : []
    for (const part of parts.voices) {
      const { source: id, channel, buffer, opening = 0 } = part
      const match = previous.find(
        ({ part: old }) =>
          old.channel === channel &&
          old.source === id &&
          old.opening === part.opening &&
          sameAudio(old.buffer, buffer),
      )
      if (match) {
        keep.push(match)
        continue
      }
      const when = Math.max(start, ctx.currentTime)
      const gate = ctx.createGain()
      const loopStart = lapFrame(last, score.seconds) / rate + opening
      const voices: AudioBufferSourceNode[] = []
      if (loop?.jumps) {
        const repeat = { from: loopStart, to: loopStart + score.seconds }
        for (const take of loopTakes({ buffer, repeat }, clock, sixteenth(score), when)) {
          const voice = ctx.createBufferSource()
          voices.push(voice)
          voice.connect(gate)
          playTake(voice, take)
        }
      } else {
        const voice = ctx.createBufferSource()
        voices.push(voice)
        voice.buffer = buffer
        voice.loop = true
        voice.loopStart = loopStart
        voice.loopEnd = loopStart + score.seconds
        if (opening && Number.isFinite(stop)) {
          // A ringing pass has no quiet end of its own.
          const fade = ctx.createGain()
          fade.gain.setValueAtTime(1, Math.max(when, stop - 0.002))
          fade.gain.linearRampToValueAtTime(0, stop)
          voice.connect(fade).connect(gate)
        } else voice.connect(gate)
        const lap = Math.max(0, score.lapNumber(when - origin) - from)
        const offset = lap > last ? loopStart : lapFrame(lap, score.seconds) / rate
        voice.start(when, offset + score.patternTime(when - origin))
      }
      const target = () => {
        const bus = song.destination(channel, id)
        return bus && input(mix, bus)
      }
      const output = routedOutput(gate, target())
      routes.add({
        gate,
        part,
        update: () => output.move(target()),
        close() {
          output.close()
          for (const voice of voices) {
            voice.stop()
            voice.disconnect()
          }
        },
      })
      if (Number.isFinite(stop)) for (const voice of voices) voice.stop(stop)
    }
    for (const path of keep) {
      running?.routes.delete(path)
      routes.add(path)
    }
    song.addEventListener('audio-route', route)
    // A scheduled mute can be cancelled when a recall is changed before
    // the downbeat. Stopping the source here would make that irreversible.
    return Object.assign(release, {
      routes,
      from,
      last,
      version,
      muteAt(time?: number) {
        for (const { gate } of routes) {
          gate.gain.cancelScheduledValues(ctx.currentTime)
          gate.gain.setValueAtTime(1, ctx.currentTime)
          if (time !== undefined) gate.gain.setValueAtTime(0, time)
        }
      },
    })
  } catch (error) {
    release()
    throw error
  }
}

/** Keep the device clock authoritative. Painting meters or changing windows
 * never advances the song. A late resume can't revive a cancelled start. */
export class MusicTransport extends EventTarget {
  private offset = 0
  // How often the whole song has played before that place. An echo or a delayed
  // note from the round before is missing from the first one. It has to be there
  // after a pause.
  private rounds = 0
  // The same in seconds, for the performance that plays now.
  private earlier = 0
  private start = 0
  private ticket = 0
  private closed = false
  readonly midi: MidiOutput
  /** The metronome and the count-in. They belong to the desk, not to the song. */
  readonly metronome = new Metronome()
  private readonly taps = new TapTempo()
  // The bars that are counted before this start of the song.
  private countIn = 0
  // A file can change the score but never the output grants of this desk.
  // Only a deliberate deletion revokes the grant for a recycled channel.
  private readonly trackRemoved = (event: Event) => {
    const n = (event as CustomEvent<number>).detail
    if (this.midi.describe().armed.includes(n)) this.midi.arm(n, false)
  }
  private clock?: MidiClock
  private timer: number | undefined
  private pending: number | undefined
  private previous = 0
  private tempo: number
  private gates: MidiGates | undefined
  // The rack reads queued recalls itself. Swapping rendered parts must
  // neither cut its tails nor start a second rack at the downbeat.
  private rack: ReturnType<typeof startRack> | undefined
  private activeDuration = 0
  private activePatch: string | undefined
  private readonly invalidateNotes = () => {
    this.activePatch = undefined
  }
  private readonly recallEdited = () => {
    const ctx = this.project.audio.context
    if (!this.playing || !ctx || !this.clock) return
    this.rack?.pump(ctx.currentTime, true)
    this.cancelRecall()
    this.midi.schedule(this.clock, ctx.currentTime)
    this.gates?.schedule()
    this.prepareRecall()
  }
  private stopVoice: ReturnType<typeof startParts> | undefined
  // The render that is playing, so that moving the loop needs no new one.
  private rendered: ReturnType<typeof renderParts> | undefined
  // Parts that take over at a booked moment: a recall on the next bar, or the
  // same song with another loop range in a few milliseconds.
  private upcoming:
    | {
        at: number
        parts: ReturnType<typeof renderParts>
        release: ReturnType<typeof startParts>
        loop: boolean
      }
    | undefined
  private cancelRecall(loop = false) {
    if (!this.upcoming || (this.upcoming.loop && !loop)) return
    this.upcoming.release()
    this.upcoming = undefined
    this.stopVoice?.muteAt()
  }
  private renderFrom(lap: number) {
    const { sequence } = this.project
    const end = this.earlier + this.duration
    const to = this.repeat ? Infinity : Math.ceil(end / sequence.seconds - 1e-9) - 1
    return renderParts(this.project, this.project, this.repeat || end > this.span, lap, to)
  }
  private prepareRecall() {
    const { audio, sequence } = this.project
    const ctx = audio.context
    if (!ctx || !this.clock || !this.stopVoice || this.upcoming || this.pending !== undefined) return
    const { clock } = this
    const { at, jumps } = this.nextDownbeat(Math.max(ctx.currentTime, clock.start))
    if (at >= clock.end || at - ctx.currentTime > 0.4) return
    // Past a jump nothing is left of the pages that this run began with.
    if (!sequence.recallQueued && !(jumps && sequence.hasPlayedBars())) return
    const place = songTime(clock, sequence, at)
    // The bars that this cycle has played keep their page. Their echoes and
    // tails still sound after the downbeat.
    const played = jumps ? 0 : sequence.barNumber(place) - 1
    const lap = clock.loop?.jumps ? 0 : played ? this.firstLap(at) : sequence.lapNumber(place)
    const parts = sequence.nextLap(() => this.renderFrom(lap), played)
    if (parts) this.takeOver(parts, at, false)
  }
  private takeOver(parts: ReturnType<typeof renderParts>, at: number, loop: boolean) {
    const { audio } = this.project
    const release = startParts(audio, audio.context!, parts, at, this.clock!)
    this.stopVoice?.muteAt(at)
    this.upcoming = { at, parts, release, loop }
  }
  /** The next start of a bar on the audio clock. Where the song jumps a bar
   * starts too, so a queued recall never waits for a bar that is not reached. */
  private nextDownbeat(now: number) {
    const { sequence } = this.project
    const clock = this.clock!
    const { origin, loop } = clock
    if (!loop?.jumps) {
      const first = lapOrigin(clock, sequence)
      return { at: first + sequence.nextBar(now - first), jumps: false }
    }
    const tick = sixteenth(sequence)
    const place = songTime(clock, sequence, now)
    const { shift, to } = loop.stretch(loop.passAt((now - origin) / tick))
    const jump = origin + (shift + to) * tick
    const bar = now + sequence.nextBar(place) - place
    // Both sums can name the same moment, less than a sample apart.
    return bar < jump - 1e-6 ? { at: bar, jumps: false } : { at: jump, jumps: true }
  }
  /** The first lap to render for what sounds from now on. Preserve a ringing
   * tail, without inventing a previous pass before a seek or a delayed attack. */
  private firstLap(now: number) {
    const { sequence } = this.project
    const clock = this.clock!
    if (clock.loop?.jumps) return 0
    const first = lapOrigin(clock, sequence)
    const begun = sequence.lapNumber(clock.start - first) - (this.earlier ? 1 : 0)
    return Math.max(0, begun, sequence.lapNumber(now - first) - 1)
  }
  private voices: ReturnType<typeof clips> | undefined
  private span: number
  private readonly beforePreview = () => {
    this.project.sampler.stopAudition()
  }
  private readonly clipsChanged = () => {
    this.recue(this.position)
  }
  private state: 'stopped' | 'starting' | 'playing' | 'paused' = 'stopped'
  private repeat = true
  // The loop range somebody asked for, in sixteenths of the song. The song can
  // be shorter at the moment. Undefined is the whole song, however long it is.
  private wish: StepRange | undefined
  private barLength: number
  private pass: number | undefined
  /** The sixteenth where playback last stopped. Shift+Space goes on from there. */
  stopPoint: number | undefined
  private stopRounds = 0
  error = ''
  constructor(readonly project: MusicProject) {
    super()
    this.midi = new MidiOutput(project.sequence)
    this.tempo = project.sequence.tempo
    this.span = project.sequence.seconds
    this.barLength = project.sequence.length
    project.clips.events.addEventListener('preview', this.beforePreview)
    project.clips.events.addEventListener('clips-change', this.clipsChanged)
    project.sequence.addEventListener('change', this.invalidateNotes)
    project.sequence.addEventListener('generator-recall', this.recallEdited)
    project.sampler.addEventListener('change', this.invalidateNotes)
    project.addEventListener('change', this.edited)
    project.addEventListener('midi-track-removed', this.trackRemoved)
    this.metronome.addEventListener('change', this.tickOn)
  }
  /** Whether a track is armed. The desk records in passes, not from Play, so for
   * now this is what the count-in and "only while recording" go by. */
  get armed() {
    const { sequence, stripFeeds } = this.project
    // A host can play a smaller project that has no strips.
    return !!sequence.armedInputs.length || Object.values(stripFeeds ?? {}).some(feed => feed?.armed)
  }
  /** Whether the bars before the song are being counted. */
  get countingIn() {
    const ctx = this.project.audio.context
    return this.playing && !!this.countIn && !!ctx && ctx.currentTime < this.start
  }
  private readonly tickOn = () => {
    const ctx = this.project.audio.context
    if (!this.playing || !ctx || !this.clock) return
    const { sequence } = this.project
    const { tempo, length, bars, seconds, signature } = sequence
    const score = { tempo, length, bars, seconds, unit: signature.unit }
    this.metronome.schedule(ctx, this.clock, score, this.armed, this.countIn)
  }
  /** Tap once for every beat of the signature. The tempo changes when the taps
   * are even, because it starts the song's clock again. `at` is the time of the
   * tap in milliseconds, as in event.timeStamp. */
  tap = (at = performance.now()) => {
    const { sequence } = this.project
    const tempo = this.taps.tap(at, beatSteps(sequence.signature.unit) / 4)
    if (tempo === undefined) return
    // More taps make it more exact by a little. That is worth no gap in a
    // running song.
    const least = this.playing || this.starting ? 2 : 1
    if (Math.abs(tempo - sequence.tempo) >= least) sequence.clock(tempo)
  }
  get playing() {
    return this.state === 'playing'
  }
  get starting() {
    return this.state === 'starting'
  }
  get loop() {
    return this.repeat
  }
  set loop(value: boolean) {
    if (this.repeat === value) return
    const t = this.position
    const { played } = this
    this.repeat = value
    this.recue(t, played)
  }
  /** The part of the song that repeats, in sixteenths. The whole song at first. */
  get loopRange(): StepRange {
    return this.fitted ?? { start: 0, length: this.songSteps }
  }
  /** What was asked for, if it is not the whole song. An edit can shorten the
   * song below it, and the range comes back when the song grows again. */
  get chosenRange(): StepRange | undefined {
    return this.wish
  }
  /** Repeat a part of the song, or all of it. Nothing that sounds is cut off, and
   * the song goes on from where it is. */
  setLoopRange(range?: StepRange) {
    let next = range && checkedRange(range)
    if (next && !next.start && next.length >= this.songSteps) next = undefined
    if (next?.start === this.wish?.start && next?.length === this.wish?.length) return
    const before = this.loopRange
    this.wish = next
    const { start, length } = this.loopRange
    if (this.playing && this.repeat && (start !== before.start || length !== before.length)) this.moveLoop()
    this.notify()
  }
  private get fitted() {
    return fittedRange(this.wish, this.songSteps)
  }
  /** The length of the song in sixteenths, and in whole patterns. */
  get songSteps() {
    const { length, bars } = this.project.sequence
    return length * bars * this.patterns
  }
  private readonly cutClip = (buffer: AudioBuffer, at: number) =>
    loopTakes({ buffer }, this.clock!, sixteenth(this.project.sequence), at)
  /** Bring the running clock to the present range and song length. The clock and
   * the place in the bar stay, so nothing starts again. */
  private updateClock() {
    const { audio, sequence } = this.project
    const { clock } = this
    const loop = clock?.loop
    if (!clock || !loop) return
    const now = audio.context!.currentTime
    // Bars count from another place now.
    sequence.forgetPlayedBars()
    loop.change(this.fitted, (now - clock.origin) / sixteenth(sequence), this.songSteps)
    this.activeDuration = this.duration
    this.voices?.follow(
      Math.max(clock.start, now + swapLead),
      loop.jumps ? { cut: this.cutClip } : { origin: lapOrigin(clock, sequence), cycle: this.duration },
    )
  }
  private moveLoop() {
    const { audio, sequence, receiver, performance } = this.project
    const ctx = audio.context
    if (!ctx || !this.clock) return
    this.updateClock()
    this.cancelRecall(true)
    // An edit that waits for its new render reads the new range by itself.
    if (this.pending === undefined) {
      const patch = receiver.staticPatch(performance)
      const fresh = patch !== undefined && patch === this.activePatch && this.rendered?.from === 0
      if (!fresh) this.rendered = this.renderFrom(0)
      this.activePatch = patch
      // Read the clock after a render, which can take longer than the lead.
      this.takeOver(this.rendered!, Math.max(this.clock.start, ctx.currentTime + swapLead), true)
    }
    this.midi.schedule(this.clock, ctx.currentTime)
    this.gates?.schedule()
    this.rack?.pump(ctx.currentTime, true)
    this.pass = this.passAt(ctx.currentTime)
  }
  private passAt(now: number) {
    const { clock } = this
    if (!clock?.loop?.jumps) return
    return clock.loop.passAt((now - clock.origin) / sixteenth(this.project.sequence))
  }
  /** Edits can remove the current lap. Keep the beat when cycling, and
   * finish a single take that now ends before its running cursor. */
  private recue(position: number, rounds = this.played) {
    if (this.state === 'stopped') return this.notify()
    const duration = this.duration
    if (!this.repeat && position >= duration && (this.playing || this.starting)) return this.stop()
    this.moveTo(this.repeat ? position % duration : Math.min(position, duration), rounds)
  }
  private get longest() {
    const { clips, sequence } = this.project
    return Math.max(sequence.seconds, clips.clipBuffer(0)?.duration ?? 0, clips.clipBuffer(1)?.duration ?? 0)
  }
  // A full number of patterns keeps the waveform and MIDI downbeat aligned.
  private get patterns() {
    return Math.ceil(this.longest / this.project.sequence.seconds - 1e-9)
  }
  get duration() {
    return this.repeat ? this.patterns * this.project.sequence.seconds : this.longest
  }
  get position() {
    const place = this.elapsed
    if (place === undefined) return this.offset
    if (this.clock?.loop?.jumps) return place
    // A tempo or clip edit changes duration before its event is delivered.
    // Capture the cursor against the cycle that is still sounding.
    return this.repeat ? place % this.activeDuration : Math.min(place - this.earlier, this.activeDuration)
  }
  /** The place in the song with all rounds of it that have played, in seconds.
   * Undefined while nothing plays. A view of the notes needs it, because the first
   * round can lack some of them. */
  get elapsed() {
    const ctx = this.project.audio.context
    if (!this.playing || !ctx) return
    const t = this.earlier + this.offset + Math.max(0, ctx.currentTime - this.start)
    const { clock } = this
    // The tempo of the sound, not of an edit that is about to arrive.
    return clock ? songTime(clock, { tempo: this.tempo }, clock.origin + t) : t
  }
  /** The rounds of the whole song that have played. A loop range has none, because
   * it starts over each time. */
  private get played() {
    const place = this.elapsed
    if (place === undefined) return this.rounds
    if (this.clock?.loop?.jumps) return 0
    return this.repeat ? Math.floor(place / this.activeDuration) : this.rounds
  }
  get step() {
    return this.project.sequence.sixteenth(this.position) + 1
  }
  /** The sixteenth of the song at the cursor, counted from 0. It is below 0 while
   * the bars before the song are counted. */
  get place() {
    if (this.countingIn) {
      const left = this.start - this.project.audio.context!.currentTime
      return Math.min(-1, Math.floor(-left / sixteenth(this.project.sequence) + 1e-6))
    }
    return this.project.sequence.stepAt(this.position)
  }
  /** Go to a sixteenth of the song, playing or stopped. Swing can make it sound
   * later than its place on the straight grid, and the cursor waits there. */
  cue = (step: number) => {
    if (!Number.isFinite(step)) throw RangeError('Invalid position')
    const last = this.songSteps - 1
    this.seek(this.project.sequence.stepTime(Math.max(0, Math.min(last, Math.round(step)))))
  }
  describe() {
    return {
      state: this.state,
      position: this.position,
      step: this.step,
      duration: this.duration,
      tempo: this.tempo,
      loop: this.loop,
      error: this.error,
    }
  }
  private notify() {
    this.dispatchEvent(new Event('change'))
  }
  private edited = (event: Event) => {
    if (event instanceof AudioRoutingChange) {
      // A mixer edge can make an armed capture feed its own input.
      const ctx = this.project.audio.context
      if (ctx) this.rack?.pump(ctx.currentTime, true)
      return
    }
    const { sequence } = this.project
    const { tempo, length } = sequence
    if (this.tempo !== tempo || this.barLength !== length) {
      this.span = sequence.seconds
      const cue = (this.position * this.tempo) / tempo
      this.tempo = tempo
      this.rebar(length)
      this.recue(cue)
      return
    }
    if (this.span !== sequence.seconds) {
      // The song became longer or shorter by whole bars.
      const cue = this.position
      this.span = sequence.seconds
      if (!this.playing || !this.repeat) return this.recue(cue)
      this.updateClock()
      this.notify()
    }
    if (!this.playing) return
    // An attack may be due before either the next tick or the buffer refresh.
    const context = this.project.audio.context
    if (context) this.rack?.pump(context.currentTime, true)
    if (this.pending !== undefined) return
    this.cancelRecall()
    // Coalesce controller sweeps without waiting for the end of a drag.
    this.pending = window.setTimeout(() => {
      this.pending = undefined
      const ctx = this.project.audio.context
      if (!this.playing || !ctx) return
      // Mixer moves stay on the running graph. They need neither a new
      // sampler buffer nor a restart of the synth at an arbitrary sample.
      const patch = this.project.receiver.staticPatch(this.project.performance)
      if (patch !== undefined && this.activePatch === patch) return
      this.activePatch = patch
      const clock = this.clock!
      const parts = this.renderFrom(this.firstLap(Math.max(ctx.currentTime, clock.start)))
      this.cancelRecall(true)
      const playing = this.stopVoice
      const refresh = startParts(this.project.audio, ctx, parts, clock.start, clock, playing)
      playing?.()
      this.stopVoice = refresh
      this.keepRender(parts)
    }, 32)
  }
  /** Keep whole bars of the loop range whole when the bar gets another length. */
  private rebar(length: number) {
    const was = this.barLength
    this.barLength = length
    if (!this.wish || this.wish.start % was || this.wish.length % was) return
    this.wish = { start: (this.wish.start / was) * length, length: (this.wish.length / was) * length }
  }
  private keepRender(parts: ReturnType<typeof renderParts>) {
    this.rendered = this.project.sequence.hasPlayedBars() ? undefined : parts
  }
  private tick = () => {
    const { audio } = this.project
    if (!this.playing) return
    if (!audio.context || audio.lost) {
      this.pause()
      this.error = 'Playback device disconnected'
      this.notify()
      return
    }
    const t = this.position
    if (!this.repeat && t >= this.duration) {
      this.stop()
      return
    }
    const recall = this.upcoming
    if (recall && recall.at <= audio.context.currentTime) {
      this.upcoming = undefined
      this.stopVoice?.()
      this.stopVoice = recall.release
      this.keepRender(recall.parts)
    }
    this.turnPages(Math.max(audio.context.currentTime, this.start))
    this.midi.schedule(this.clock!, audio.context.currentTime)
    this.gates?.schedule()
    this.prepareRecall()
    this.rack?.pump(audio.context.currentTime)
    this.voices?.schedule()
    this.tickOn()
    const now = audio.context.currentTime
    this.project.update(t, Math.max(0, now - this.previous))
    this.previous = now
    this.dispatchEvent(new Event('tick'))
  }
  /** Apply the recalls that are due on this bar. */
  private turnPages(now: number) {
    const { sequence } = this.project
    const loop = this.clock?.loop
    const pass = this.passAt(now)
    const jumped = pass !== undefined && this.pass !== undefined && pass !== this.pass
    this.pass = pass
    if (jumped) {
      sequence.forgetPlayedBars(true)
      sequence.advanceGenerators(0)
    }
    const place = songTime({ origin: this.start - this.offset - this.earlier, loop }, sequence, now)
    sequence.advanceGenerators(place, true)
    if (!loop?.jumps && !sequence.hasPlayedBars(sequence.lapNumber(place))) sequence.forgetPlayedBars()
  }
  /** Start the song. With an armed track the chosen bars are counted first. */
  play() {
    return this.begin(this.armed ? this.metronome.describe().countIn : 0)
  }
  private async begin(countIn: number) {
    if (this.closed || this.playing || this.starting) return
    this.countIn = countIn
    this.project.sampler.stopAudition()
    if (this.offset >= this.duration) this.offset = this.rounds = 0
    if (this.project.clips.playbackContext())
      this.project.clips.events.dispatchEvent(new Event('stop-preview'))
    this.state = 'starting'
    this.error = ''
    const ticket = ++this.ticket
    const { audio } = this.project
    this.notify()
    if (ticket !== this.ticket) return
    try {
      await audio.resume()
      if (ticket !== this.ticket) return
      const ctx = audio.context!
      const { sequence } = this.project
      sequence.forgetPlayedBars()
      // A range starts over from its own first notes.
      if (this.repeat && this.fitted) this.rounds = 0
      this.earlier = this.rounds * this.patterns * sequence.seconds
      const place = this.earlier + this.offset
      startGenerators(sequence, place)
      if (ticket !== this.ticket) return
      this.activePatch = this.project.receiver.staticPatch(this.project.performance)
      const loop = this.repeat
        ? new LoopClock(this.fitted, this.songSteps, place / sixteenth(sequence))
        : undefined
      // After a pause the lap before has left its tail.
      const lap = sequence.lapNumber(place) - (this.rounds ? 1 : 0)
      const parts = this.renderFrom(loop?.jumps ? 0 : lap)
      this.keepRender(parts)
      this.previous = ctx.currentTime
      this.start = this.previous + 0.055 + countIn * sequence.length * sixteenth(sequence)
      const origin = this.start - place
      this.activeDuration = this.duration
      const end = this.repeat ? Infinity : this.start - this.offset + this.activeDuration
      this.clock = { start: this.start, origin, end, loop }
      this.pass = this.passAt(this.start)
      // The device, not the next paint or timer, silences the complete mix.
      audio.playbackWindow(this.start, end)
      this.project.update(this.offset, 0, origin)
      if (ticket !== this.ticket) return
      this.gates = new MidiGates(this.project, audio, ctx, origin, this.start, end, loop)
      this.stopVoice = startParts(audio, ctx, parts, this.start, this.clock)
      this.rack = startRack(this.project, audio, ctx, this.start, origin, end, loop)
      this.voices = clips(
        audio,
        ctx,
        this.project,
        this.project.clips,
        this.start,
        this.offset,
        true,
        this.repeat ? this.duration : 0,
        loop?.jumps ? this.cutClip : undefined,
      )
      this.midi.schedule(this.clock, ctx.currentTime)
      this.state = 'playing'
      this.tickOn()
      this.timer = window.setInterval(this.tick, 16)
      this.notify()
    } catch (error) {
      if (ticket !== this.ticket) return
      this.stop()
      this.error = (error as Error).message
      this.notify()
    }
  }
  togglePlayback = () => {
    if (this.playing || this.starting) this.pause()
    else void this.play()
  }
  /** Go on from where playback last stopped, wherever the cursor is now. While
   * the song plays it stops, like the other play switch. */
  playOn = () => {
    if (this.playing || this.starting) return this.pause()
    if (this.stopPoint !== undefined)
      this.moveTo(this.stopPoint * sixteenth(this.project.sequence), this.stopRounds)
    void this.play()
  }
  private markStop() {
    if (!this.playing) return
    this.stopPoint = this.position / sixteenth(this.project.sequence)
    this.stopRounds = this.played
  }
  private halt(offset: number, paused: boolean, rounds = 0) {
    this.ticket++
    clearInterval(this.timer)
    clearTimeout(this.pending)
    this.pending = undefined
    this.midi.stop()
    delete this.clock
    this.cancelRecall(true)
    this.stopVoice?.()
    this.stopVoice = undefined
    this.rendered = undefined
    this.pass = undefined
    this.project.sequence.forgetPlayedBars()
    this.rack?.close()
    this.rack = undefined
    this.gates?.close()
    this.gates = undefined
    this.metronome.stop()
    this.voices?.close()
    this.voices = undefined
    this.project.audio.close()
    this.state = paused ? 'paused' : 'stopped'
    this.offset = offset
    this.rounds = rounds
    this.earlier = 0
    this.project.update(offset, 0)
    this.notify()
  }
  pause = () => {
    this.markStop()
    this.halt(this.position, true, this.played)
  }
  stop = () => {
    this.markStop()
    this.project.sampler.stopAudition()
    this.project.clips.events.dispatchEvent(new Event('stop-preview'))
    this.project.clips.stop()
    this.halt(0, false)
  }
  /** Go to a place in the song. It plays from there like a song that starts there. */
  seek = (seconds: number) => this.moveTo(seconds)
  private moveTo(seconds: number, rounds = 0) {
    if (!Number.isFinite(seconds)) throw RangeError('Invalid position')
    const playing = this.playing || this.starting
    // Moving on in a running song counts nothing. A song that has not begun yet
    // counts again.
    const countIn = this.starting || this.countingIn ? this.countIn : 0
    this.halt(Math.max(0, Math.min(this.duration, seconds)), true, rounds)
    if (playing) void this.begin(countIn)
  }
  close() {
    if (this.closed) return
    this.closed = true
    this.stop()
    this.midi.disconnect()
    this.metronome.removeEventListener('change', this.tickOn)
    this.project.clips.events.removeEventListener('preview', this.beforePreview)
    this.project.clips.events.removeEventListener('clips-change', this.clipsChanged)
    this.project.sequence.removeEventListener('change', this.invalidateNotes)
    this.project.sequence.removeEventListener('generator-recall', this.recallEdited)
    this.project.sampler.removeEventListener('change', this.invalidateNotes)
    this.project.removeEventListener('change', this.edited)
    this.project.removeEventListener('midi-track-removed', this.trackRemoved)
  }
}

export interface AudioTap {
  bus: Bus
  stage: 'pre' | 'post' | 'mixer'
}

/** One pattern, without opening an output device or touching live playback. */
export function renderTap(project: MusicProject, source?: AudioTap) {
  return renderSong(project, project.sequence.seconds, source)
}

/** Snapshot the song before awaiting any audio modules. Drive the same mixer
 * at offline render boundaries, not with wall-clock timers. */
export async function renderSong(
  project: MusicProject,
  seconds = project.sequence.seconds,
  source?: AudioTap,
) {
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 600) throw RangeError('Export up to ten minutes')
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * 48000), 48000)
  const song = new MusicProject()
  // Older songs can hold more strips than a new song may open.
  song.restoreTracks(everyTrack)
  song.instruments.legacy = project.instruments.legacy
  for (const slot of [0, 1] as const) song.routeClip(slot, project.clipTo(slot))
  const mix = new SoundMixer(
    ctx,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    song.instruments.patch,
  )
  const { sequence, receiver } = song
  const data = project.describe()
  song.constellation = structuredClone(project.constellation)
  song.restoreReturns(project.returnLanes)
  // The clip deck stays on the live project. Freeze its monitor choices
  // once for both the mixer and the rack's feedback checks.
  const feeds = project.activeStripFeeds()
  song.replaceSubmix(data.submix, false, data.sendModes, feeds)
  mix.submix(data.submix, data.sendModes, feeds, returnGraph(project.returnLanes))
  sequence.replaceFrom(project.sequence)
  // Samples stay in the live bank. Its input still consumes the MIDI send
  // in the snapshot, just as any other instrument on that strip does.
  song.sampler.route(project.sampler.routing)
  // A bounce includes held controller values. Saved projects omit them.
  for (const [i, part] of data.sequence.channels.entries()) sequence.setChannel(i + 1, part)
  for (const [i, bus] of data.audioTo.entries()) song.routeAudio(i + 1, bus)
  for (const port of data.inputs) song.receive(port.id, port.channel)
  receiver.tuneA(project.receiver.tuning)
  receiver.setScene(project.performance)
  startGenerators(sequence, 0, seconds)
  const update = () => {
    mix.updateScene(song.frame(ctx.currentTime, true, true), ctx.currentTime, undefined, undefined, false, 0)
    gates?.schedule()
    mix.schedule(ctx.currentTime)
    rack?.pump(ctx.currentTime)
  }
  let gates: MidiGates | undefined
  let rack: ReturnType<typeof startRack> | undefined
  let tap: { node: GainNode; close(): void } | undefined
  let releaseParts: ReturnType<typeof startParts> | undefined
  let release: ReturnType<typeof clips> | undefined
  try {
    update()
    if (source) {
      tap = mix.tap(source.bus, source.stage)
      if (!tap) throw RangeError('Unavailable audio tap')
      // Replace the default destination edge only inside this offline graph.
      mix.output.disconnect(ctx.destination)
      tap.node.connect(ctx.destination)
    }
    gates = new MidiGates(song, mix, ctx, 0, 0, seconds)
    releaseParts = startParts(
      mix,
      ctx,
      renderParts(
        song,
        project,
        seconds > sequence.seconds,
        0,
        Math.ceil(seconds / sequence.seconds - 1e-9) - 1,
      ),
      0,
      { origin: 0, start: 0, end: seconds },
    )
    rack = startRack(song, mix, ctx, 0, 0, seconds)
    release = clips(mix, ctx, song, project.clips, 0, 0, false)
    await mix.ready
    // Install the next boundary while still suspended. Offline rendering can
    // outrun an awaited resume and pass the next boundary in a single callback.
    const drive = async () => {
      let frame = 1024
      if (frame >= ctx.length) return
      let next = ctx.suspend(frame / ctx.sampleRate)
      while (frame < ctx.length) {
        await next
        update()
        frame += 1024
        if (frame < ctx.length) next = ctx.suspend(frame / ctx.sampleRate)
        await ctx.resume()
      }
    }
    const pumping = drive()
    const [buffer] = await Promise.all([ctx.startRendering(), pumping])
    return buffer
  } finally {
    tap?.close()
    release?.close()
    gates?.close()
    rack?.close()
    releaseParts?.()
    mix.close()
    song.close()
  }
}
export async function exportSong(project: MusicProject, seconds?: number) {
  return wave(await renderSong(project, seconds), 0)
}
