import { prepareRack, startRack } from '@waterfallmusic/sdk/constellation/scheduler'
import { renderDevices, renderLaps, type Lap, type RenderedPart } from '@waterfallmusic/sdk/devices/audio'
import { MidiOutput, type MidiClock } from '@waterfallmusic/sdk/midi-output'
import { MidiGates } from '@waterfallmusic/sdk/gates'
import { SoundMixer } from '@waterfallsim/studio/scene/sound-morph'
import {
  directOutputs,
  mixerBuses,
  mixKey,
  reachesChannel,
  stripReaches,
  type Bus,
  type StripFeeds,
  type Submix,
} from '@waterfallsim/studio/scene/mixer'
import type { ChannelId } from '@waterfallsim/studio/scene/insert-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { peakReader } from '@waterfallsim/sdk/audio/nodes'
import { createClipDeck } from '@waterfallmusic/sdk/clip-transport'
import { wave } from '@waterfallmusic/sdk/wave'
import { AudioRoutingChange, everyTrack, MusicProject } from '@waterfallmusic/sdk/project'
import {
  isReturnId,
  isStudioReturn,
  readReturns,
  returnGraph,
  returnOn,
  studioReturns,
  withSends,
  type ReturnId,
} from '@waterfallmusic/sdk/returns'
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
  start: number,
  offset: number,
  live: boolean,
  cycle = 0,
  // Where the sound ends when the mixer keeps running after it.
  stop = Infinity,
  // What to play of a recording while only a part of the song repeats.
  cut?: Parameters<MusicProject['clips']['patchClips']>[6],
) {
  const sends: [GainNode, GainNode] = [ctx.createGain(), ctx.createGain()]
  if (Number.isFinite(stop)) for (const send of sends) fadeOut(send.gain, stop)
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
  const voices = song.clips.patchClips(ctx, sends, start, offset, live, cycle, cut)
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
// Long enough to avoid a click, too short to hear as a fade.
const declick = 0.002
/** How long a live edit takes to swap one rendered sound for the next. */
const crossing = 0.006
function fadeOut(gain: AudioParam, at: number, length = declick) {
  gain.setValueAtTime(1, at)
  gain.linearRampToValueAtTime(0, at + length)
}
/** A stopped generator can still be armed. Resolve its first tick before
 * planning any later pages on the export copy. */
function startGenerators(sequence: MusicProject['sequence'], offset: number, bounce?: number) {
  sequence.advanceGenerators(offset)
  if (bounce !== undefined) sequence.turnAhead(bounce, offset)
}
// Below −100 dBFS. No file offered here keeps that.
const silence = 1e-5
const longestTail = 60
/** WF-33 with its release. A loop keeps that for as long as it can be heard. */
function renderSynth(song: MusicProject, ring: boolean) {
  let tail = 1.5
  for (;;) {
    const buffer = song.receiver.render(song.clips.clipBuffer(1), song.performance, true, tail)
    if (!ring || tail === longestTail) return buffer
    // Every render fades over its last 10 ms. Listen before that.
    const end = buffer.length - 480
    const quiet = (data: Float32Array) =>
      data.subarray(end - rate / 4, end).every(x => Math.abs(x) <= silence)
    if (quiet(buffer.getChannelData(0)) && quiet(buffer.getChannelData(1))) return buffer
    tail = Math.min(longestTail, tail * 2)
  }
}
/** Render the two note receivers before reading the start clock. An expensive
 * patch must not consume the preroll or move a resumed part out of sync. */
function renderLap(song: MusicProject, loop: boolean, ring = false, lap?: Lap) {
  const rendered: RenderedPart[] = []
  if (song.receiver.channel) {
    rendered.push({
      source: 'Wf33',
      channel: song.receiver.channel,
      buffer: renderSynth(song, ring),
    })
  }
  const sampler = song.sampler.render(song.sequence)
  if (sampler) rendered.push({ source: 'Grains', channel: song.sampler.routing.channel, buffer: sampler })
  return renderDevices(song, song, rendered, loop, lap)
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
/** What a pass still sounds after its last moment, such as a release. A ringing
 * device already holds it: its repeating pass is the first one plus this. The
 * pass begins at frame `at` of the buffer. */
function lapTail({ source, channel, buffer, opening }: RenderedPart, seconds: number, at = 0) {
  const lead = at + Math.round((opening ?? seconds) * rate)
  const length = Math.min(opening ? lead - at : Infinity, buffer.length - lead)
  if (length <= 0) return []
  const tail = new AudioBuffer({ numberOfChannels: 2, length, sampleRate: rate })
  for (const side of [0, 1]) {
    const from = buffer.getChannelData(side)
    const to = tail.getChannelData(side)
    for (let i = 0; i < length; i++) to[i] = from[lead + i]! - (opening ? from[at + i]! : 0)
  }
  return [{ source, channel, buffer: tail }]
}
/** Read the song pass by pass. Most songs have just one, which repeats. A device
 * that carries its sound from one pass into the next leaves its notes in `plan`
 * and plays them all at the end. */
function readLaps(song: MusicProject, loop: boolean, from: number, to: number, ring = false) {
  const { sequence } = song
  // First see how many passes there are, and which of them are alike.
  const plan = sequence.laps((): Lap['takes'] => new Map(), from, to)
  const own = [...new Set(plan)]
  let index = 0
  const read = () => {
    const lap = { takes: own[index]!, index, last: ++index === own.length }
    return renderLap(song, loop, ring, plan.length > 1 ? lap : undefined)
  }
  return { plan, laps: sequence.eachLap(read, from, to) }
}
function gatherParts(
  song: MusicProject,
  laps: RenderedPart[][],
  plan: Lap['takes'][],
  from: number,
  ring = false,
) {
  const { sequence } = song
  const { seconds } = sequence
  const last = laps.length - 1
  const carried = last ? renderLaps(song, plan) : []
  return {
    song,
    score: sequence,
    from,
    last,
    voices: [...joinLaps(laps, seconds), ...carried],
    // The last pass read is also the last one to sound.
    tails: ring
      ? [
          ...laps[last]!.flatMap(part => lapTail(part, seconds)),
          ...carried.flatMap(part => lapTail(part, seconds, lapFrame(last, seconds))),
        ]
      : [],
  }
}
/** Render from one lap on. `to` is the last lap that can sound. */
export function renderParts(song: MusicProject, loop: boolean, from = 0, to = Infinity) {
  const { plan, laps } = readLaps(song, loop, from, to)
  return gatherParts(
    song,
    Array.from(laps, ({ lap }) => lap),
    plan,
    from,
  )
}
type PartRoute = {
  gate: GainNode
  part: RenderedPart
  update(): void
  /** After an edit it crosses to the sound that takes its place. */
  close(crossed?: boolean): void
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
  // Let releases and effects sound past the stop, for a file that repeats.
  ring = false,
) {
  const { song, score, from, last } = parts
  const { loop, end: stop } = clock
  const version = loop?.version ?? 0
  const origin = lapOrigin(clock, score)
  const routes = new Set<PartRoute>()
  const route = () => {
    for (const path of routes) path.update()
  }
  const release = (crossed = false) => {
    song.removeEventListener('audio-route', route)
    for (const path of routes) path.close(crossed)
    routes.clear()
  }
  try {
    // Notes cut in the middle of a pass have no release of their own.
    const cut = ring && score.patternTime(stop - origin) > 1e-6
    const tails = ring && !cut ? parts.tails : []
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
      if (running && when > start) {
        gate.gain.setValueAtTime(0, when)
        gate.gain.linearRampToValueAtTime(1, when + crossing)
      }
      const loopStart = lapFrame(last, score.seconds) / rate + opening
      const sources: AudioBufferSourceNode[] = []
      if (loop?.jumps) {
        const repeat = { from: loopStart, to: loopStart + score.seconds }
        for (const take of loopTakes({ buffer, repeat }, clock, sixteenth(score), when)) {
          const voice = ctx.createBufferSource()
          sources.push(voice)
          voice.connect(gate)
          playTake(voice, take)
        }
      } else {
        const voice = ctx.createBufferSource()
        sources.push(voice)
        voice.buffer = buffer
        voice.loop = true
        voice.loopStart = loopStart
        voice.loopEnd = loopStart + score.seconds
        if (cut) {
          const fade = ctx.createGain()
          fadeOut(fade.gain, stop)
          voice.connect(fade).connect(gate)
        } else if (opening && !ring && Number.isFinite(stop)) {
          // A ringing pass has no quiet end of its own.
          const fade = ctx.createGain()
          fade.gain.setValueAtTime(1, Math.max(when, stop - declick))
          fade.gain.linearRampToValueAtTime(0, stop)
          voice.connect(fade).connect(gate)
        } else voice.connect(gate)
        const lap = Math.max(0, score.lapNumber(when - origin) - from)
        const offset = lap > last ? loopStart : lapFrame(lap, score.seconds) / rate
        voice.start(when, offset + score.patternTime(when - origin))
        if (Number.isFinite(stop)) voice.stop(cut ? stop + declick : stop)
      }
      const target = () => {
        const bus = song.destination(channel)
        return bus && input(mix, bus)
      }
      const output = routedOutput(gate, target())
      // The last one sounds the longest. Tails only join it in a file.
      const main = sources.at(-1)!
      for (const tail of tails) {
        if (tail.source !== id || tail.channel !== channel) continue
        const rest = ctx.createBufferSource()
        rest.buffer = tail.buffer
        rest.connect(gate)
        rest.start(stop)
        sources.push(rest)
      }
      routes.add({
        gate,
        part,
        update: () => output.move(target()),
        close(crossed) {
          const drop = () => {
            output.close()
            for (const source of sources) source.disconnect()
          }
          const now = ctx.currentTime
          // An unplayed downbeat must not start under the fade.
          const end = crossed && now > start ? Math.min(stop, now + crossing) : now
          for (const source of sources) source.stop(end)
          if (end <= now) return drop()
          fadeOut(gate.gain, now, end - now)
          main.onended = drop
        },
      })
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
    return renderParts(this.project, this.repeat || end > this.span, lap, to)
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
    if (this.revising) this.takesChanged = true
    else this.recue(this.position)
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
    this.chooseRange(next)
  }
  /** A saved range may cover the whole song only because it got shorter. */
  restorePosition(range?: StepRange) {
    const next = range && checkedRange(range)
    this.stopPoint = undefined
    this.taps.reset()
    this.chooseRange(next)
  }
  private chooseRange(next?: StepRange) {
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
    const { length, bars, seconds } = this.project.sequence
    return length * bars * Math.round(songLength(this.project) / seconds)
  }
  /** The clock of a song that starts at a place, counted with its earlier rounds. */
  private loopFrom(place: number) {
    const from = place / sixteenth(this.project.sequence)
    return this.repeat ? new LoopClock(this.fitted, this.songSteps, from) : undefined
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
    const { audio, receiver, performance } = this.project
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
    } else this.invalidateNotes() // Even a pending fader edit must now replace the loop.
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
  get duration() {
    return songLength(this.project, this.repeat)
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
    if (!this.playing || !ctx) return undefined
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
  private revising = false
  private takesChanged = false
  /** A checked edit may replace the clock and score together. Keep the
   * device, meters and running timer. A normal seek would close all three. */
  revise(loop: boolean, range: StepRange | undefined, apply: () => boolean) {
    const { project } = this
    const duration = this.duration
    const previous = this.wish
    this.takesChanged = false
    this.revising = true
    try {
      if (!apply()) return false
    } finally {
      this.revising = false
    }
    this.midi.stop()
    project.sampler.stopAudition()
    project.clips.events.dispatchEvent(new Event('stop-preview'))
    const { sequence, audio } = project
    // A replacement print can have exactly the duration of its predecessor.
    const changed =
      this.takesChanged ||
      this.repeat !== loop ||
      this.tempo !== sequence.tempo ||
      this.barLength !== sequence.length ||
      duration !== this.duration
    // Read the running position on the old clock. An edit to tempo preserves
    // the beat, even when validating the score took more than one frame.
    const cue = (this.position * this.tempo) / sequence.tempo
    this.tempo = sequence.tempo
    this.span = sequence.seconds
    this.barLength = sequence.length
    this.repeat = loop
    this.wish = range
    const ctx = audio.context
    if (!this.playing || !ctx) {
      if (changed) this.offset = loop ? cue % this.duration : Math.min(cue, this.duration)
    } else if (changed) {
      clearTimeout(this.pending)
      this.pending = undefined
      this.cancelRecall(true)
      this.offset = cue % this.duration
      // The new parts begin with the first round again.
      this.rounds = this.earlier = 0
      this.start = Math.max(this.start, ctx.currentTime)
      this.gates?.close()
      this.rack?.close()
      this.voices?.close()
      this.metronome.stop()
      this.activePatch = project.receiver.staticPatch(project.performance)
      const parts = this.renderFrom(this.fitted ? 0 : sequence.lapNumber(this.offset))
      this.keepRender(parts)
      const playing = this.stopVoice
      this.scheduleParts(ctx, parts, this.loopFrom(this.offset))
      playing?.(true)
      this.tickOn()
    } else {
      this.cancelRecall(true)
      this.edited(new Event('change'))
      if (loop && (previous?.start !== range?.start || previous?.length !== range?.length)) this.moveLoop()
      else {
        this.midi.schedule(this.clock!, ctx.currentTime)
        this.gates?.schedule()
      }
    }
    this.notify()
    return true
  }
  private edited = (event: Event) => {
    if (this.revising) return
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
      // Count the rounds while the clock still has the tempo they were played in.
      const { played } = this
      this.tempo = tempo
      this.rebar(length)
      this.recue(cue, played)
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
      playing?.(true)
      this.stopVoice = refresh
      this.keepRender(parts)
    }, 32)
  }
  /** Keep whole bars of the loop range whole when the bar gets another length. */
  private rebar(length: number) {
    const was = this.barLength
    this.barLength = length
    if (!this.wish || this.wish.start % was || this.wish.length % was) return
    if (!Number.isSafeInteger(((this.wish.start + this.wish.length) / was) * length)) return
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
      this.earlier = this.rounds * songLength(this.project)
      const place = this.earlier + this.offset
      startGenerators(sequence, place)
      if (ticket !== this.ticket) return
      const ready = prepareRack(this.project, ctx, place, () => ticket === this.ticket, this.loopFrom(place))
      if (ready) {
        // Stay silent meanwhile. The real window opens once the clock is set.
        audio.playbackWindow(ctx.currentTime + 60)
        await ready
      }
      if (ticket !== this.ticket) return
      this.activePatch = this.project.receiver.staticPatch(this.project.performance)
      // The loop may have moved while the notes were made ready.
      const loop = this.loopFrom(place)
      // After a pause the lap before has left its tail.
      const lap = sequence.lapNumber(place) - (this.rounds ? 1 : 0)
      const parts = this.renderFrom(loop?.jumps ? 0 : lap)
      this.keepRender(parts)
      this.previous = ctx.currentTime
      this.start = this.previous + 0.055 + countIn * sequence.length * sixteenth(sequence)
      this.scheduleParts(ctx, parts, loop)
      if (ticket !== this.ticket) return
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
  /** Schedule from the current offset on the existing audio clock. */
  private scheduleParts(
    ctx: AudioContext,
    parts: ReturnType<typeof renderParts>,
    loop: LoopClock | undefined,
  ) {
    const { audio } = this.project
    const { ticket } = this
    // The rounds before a pause count too, so that generators go on where they were.
    const origin = this.start - this.earlier - this.offset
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
    this.rack = startRack(this.project, audio, ctx, this.start, origin, end, end, loop)
    this.voices = clips(
      audio,
      ctx,
      this.project,
      this.start,
      this.offset,
      true,
      this.repeat ? this.duration : 0,
      undefined,
      loop?.jumps ? this.cutClip : undefined,
    )
    this.midi.schedule(this.clock, ctx.currentTime)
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

/** The length of the song in seconds, with room for its longest recording.
 * Played as a loop, it lasts a full number of patterns. */
export function songLength({ clips, sequence }: MusicProject, loop = true) {
  const length = Math.max(
    sequence.seconds,
    clips.clipBuffer(0)?.duration ?? 0,
    clips.clipBuffer(1)?.duration ?? 0,
  )
  // A full number of patterns keeps the waveform and MIDI downbeat aligned.
  return loop ? Math.ceil(length / sequence.seconds - 1e-9) * sequence.seconds : length
}

export interface AudioTap {
  bus: Bus
  stage: 'pre' | 'post' | 'mixer'
}

export interface RenderOptions {
  /** Where the file begins, in seconds. It sounds as if Play were pressed there. */
  start?: number
  /** Add what still rings after the end to the beginning. The file repeats
   * without a gap and keeps its length. */
  wrap?: boolean
  /** Aborting stops the render, which then rejects with the signal's reason. */
  signal?: AbortSignal
  /** Receives the part that is done, up to one. */
  progress?: (done: number) => void
  /** Called when a sound after the end never died away and had to be faded. */
  faded?: () => void
}

/** The longest render in seconds. */
export const renderLimit = 600

/** One pattern, without opening an output device or touching live playback. */
export function renderTap(project: MusicProject, source?: AudioTap) {
  return renderSong(project, project.sequence.seconds, source)
}

/** Copy everything that sounds, so later edits cannot reach a render. */
function snapshot(project: MusicProject) {
  const song = new MusicProject(createClipDeck({ allowFileImport: false, strips: project.clips.takes() }))
  // Every part below can then be copied whatever the tracks are.
  song.restoreTracks(everyTrack)
  for (const slot of [0, 1] as const) song.routeClip(slot, project.clipTo(slot))
  const { sequence, receiver } = song
  const data = project.describe()
  song.constellation = structuredClone(data.constellation)
  song.placements.restore(data.devices)
  song.restoreReturns(project.returnLanes)
  // Freeze the monitor choices once for both the mixer and the rack's feedback checks.
  song.replaceSubmix(data.submix, false, data.sendModes, project.activeStripFeeds())
  sequence.replaceFrom(project.sequence)
  song.sampler.replaceFrom(project.sampler)
  // A bounce includes held controller values. Saved projects omit them.
  for (const [i, part] of data.sequence.channels.entries()) sequence.setChannel(i + 1, part)
  for (const [i, bus] of data.audioTo.entries()) song.routeAudio(i + 1, bus)
  for (const port of data.inputs) song.receive(port.id, port.channel)
  receiver.tuneA(project.receiver.tuning)
  receiver.setScene(project.performance)
  return song
}

/** Close every way to Main but that of one strip and of what is mixed into
 * it. The others keep playing, so whatever follows their level still does. */
export function onlyStrip(song: MusicProject, bus: Bus, printed?: ReadonlySet<Bus>) {
  const paths: { [id in Bus]?: Submix[id] } = { ...song.submix }
  const closed: Partial<Settings> = {}
  let returns = song.returnLanes
  // The cycle check omits delayed sends between returns. A stem needs those paths too.
  const graph = returnGraph(returns)
  const lanes = song.returns
  // A send at the bottom stop can still open later in this file. Keep its
  // receiving strip ready for those notes, with its own sources isolated.
  const moving = new Set<string>()
  if (Object.values(graph).some(lane => lane.to && lane.to !== 'sends')) {
    const { routes, macroMap, octopus } = song.settings
    for (const key of Object.keys(routes)) moving.add(key)
    for (const { targets } of [...macroMap, octopus]) for (const { key } of targets) moving.add(key)
    if (song.sequence.hasAutomation)
      for (const n of song.tracks.midi) {
        const pattern = song.sequence.pattern(n)
        if (pattern.on && song.sequence.enabled(n))
          for (const lane of pattern.lanes) if (!lane.muted) moving.add(lane.key)
      }
  }
  const sends = (from: Bus | ReturnId) =>
    lanes
      .filter(
        to =>
          song.sendLevel(from, to) > -60 ||
          (moving.size &&
            isStudioReturn(to) &&
            !isReturnId(from) &&
            moving.has(mixKey(from, studioReturns[to]))),
      )
      .map(to => song.returnChannel(to))
  const next = (id: ChannelId, feeds: StripFeeds = {}) => {
    const out = directOutputs(id, song.submix, feeds, graph, sends)
    const lane = lanes.find(to => song.returnChannel(to) === id)
    return lane ? [...out, ...sends(lane)] : out
  }
  // Listen to the selected strip's inputs without printing other monitors of its output.
  const feeds = song.activeStripFeeds()
  const feedsStrip = (id: ChannelId) => reachesChannel(id, bus, node => next(node, feeds))
  const others = lanes.filter(id => !feedsStrip(song.returnChannel(id)))
  for (const id of lanes) {
    if (others.includes(id) || reachesChannel(bus, song.returnChannel(id), next)) continue
    // This return is an input. Keep only its branches that go through the strip.
    const target = song.returnOutput(id)
    if (target === 'main' || (target !== 'sends' && !feedsStrip(target)))
      returns = readReturns({ ...returns, [id]: { ...returns[id], to: 'sends' } })
    for (const to of others)
      if (song.sendEnabled(id, to)) returns = withSends(returns, id, { [to]: undefined })
  }
  const downstream: Bus[] = []
  for (const { id } of mixerBuses) {
    // The returns stay open for the strip that plays. Only the sends of the others close.
    if (returnOn(returns, id)) continue
    if (stripReaches(song.submix, {}, id, bus)) continue
    if (reachesChannel(bus, id, next)) {
      downstream.push(id)
      continue
    }
    // A group can feed this strip through a return even when its dry output must close.
    const group = paths[id]
    if (!group || group === 'sends' || !feedsStrip(group)) paths[id] = 'sends'
    // A single receiving track includes its wet inputs. In a set of stems
    // each sender's file already follows its sends through this track.
    for (const to of printed?.has(id) ? lanes : others) {
      if (isStudioReturn(to)) closed[mixKey(id, studioReturns[to])] = -60
      else returns = withSends(returns, id, { [to]: -60 })
    }
  }
  return { paths, closed, returns, downstream }
}

const block = 1024
/** Seconds until the last audible moment of tails that are rendered already. */
export function tailSeconds(tails: readonly { buffer: AudioBuffer }[]) {
  let end = 0
  for (const { buffer } of tails)
    for (let side = 0; side < buffer.numberOfChannels; side++) {
      const samples = buffer.getChannelData(side)
      let i = samples.length
      while (i > end && Math.abs(samples[i - 1]!) < silence) i--
      end = i
    }
  return end / rate
}
/** Follow the level after the last note, one block at a time, until it is
 * known how much belongs to the song. `sure` is how many seconds belong to it in
 * any case. A device that runs on can need its whole pass, and an even pass
 * would look like a sound that never ends. */
export function followTail(sure = 0) {
  // The longest echo on the desk waits six seconds. Silence has to outlast it.
  const wait = Math.ceil((7 * rate) / block)
  const due = Math.ceil((sure * rate) / block)
  const peaks: number[] = []
  const at = (blocks: number) => (blocks * block) / rate
  return {
    /** Returns the seconds to keep and the length of the fade at their end. */
    read(peak: number, last = false) {
      peaks.push(peak)
      if (peaks.length < due && !last) return
      const recent = Math.max(...peaks.slice(-wait))
      if (peaks.length >= wait && recent < silence)
        return { seconds: at(peaks.findLastIndex(p => p >= silence) + 1), fade: 0, audible: false }
      const earlier = Math.max(...peaks.slice(-2 * wait, -wait))
      // A level that stopped falling is a steady sound, such as hiss or an
      // endless echo. Keep what came before it and fade from there.
      if (peaks.length >= due + 2 * wait && recent > earlier * 0.9) {
        const steady = Math.max(due, peaks.findLastIndex(p => p > recent * 2) + 1)
        return { seconds: at(steady) + 0.5, fade: 0.5, audible: recent > 1e-3 }
      }
      return last ? { seconds: at(peaks.length), fade: 0.5, audible: recent > 1e-3 } : undefined
    },
  }
}
type Tail = NonNullable<ReturnType<ReturnType<typeof followTail>['read']>>

/** Take one stereo pair, with the sound after its end added to its start. */
function takePair(raw: AudioBuffer, pair: number, frames: number, tail: Tail | undefined) {
  const buffer = new AudioBuffer({ numberOfChannels: 2, length: frames, sampleRate: rate })
  const end = tail ? Math.min(raw.length, frames + Math.round(tail.seconds * rate)) : frames
  const fade = Math.max(1, (tail?.fade ?? 0) * rate)
  for (const side of [0, 1]) {
    const from = raw.getChannelData(pair * 2 + side)
    const to = buffer.getChannelData(side)
    to.set(from.subarray(0, frames))
    for (let i = frames; i < end; i++)
      to[i % frames] = to[i % frames]! + from[i]! * Math.min(1, (end - i) / fade)
  }
  return buffer
}

interface Pass {
  /** Strips to read, each into its own pair. None reads Main. */
  taps: readonly AudioTap[]
  /** Let only this strip reach the returns and Main. */
  only?: Bus
}

/** Let the page draw and take input between two stretches of work. */
function breathe() {
  return new Promise<void>(resolve => {
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = () => {
      port1.close()
      resolve()
    }
    port2.postMessage(null)
  })
}

/** Snapshot the song before awaiting any audio modules. Drive the same mixer
 * at offline render boundaries, not with wall-clock timers. */
async function render(
  project: MusicProject,
  seconds: number,
  passes: readonly Pass[],
  options: RenderOptions | undefined,
  each: (buffer: AudioBuffer, pass: number, pair: number) => void,
) {
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > renderLimit)
    throw RangeError('Export up to ten minutes')
  const { start = 0, wrap = false, signal, progress, faded } = options ?? {}
  if (!Number.isFinite(start) || start < 0) throw RangeError('Start inside the song')
  signal?.throwIfAborted()
  // Bars rarely add up to an exact number of seconds. Do not let the rounding
  // add a frame. Calls without options keep the length they always had.
  const frames = Math.ceil(seconds * rate - (options ? 1e-6 : 0))
  const song = snapshot(project)
  const printed =
    passes.length > 1 ? new Set(passes.flatMap(pass => (pass.only ? [pass.only] : []))) : undefined
  const { sequence } = song
  startGenerators(sequence, start, seconds)
  // Only a render that names its span repeats a recording along with the song.
  const cycle = options ? songLength(song) : 0
  const from = sequence.lapNumber(start)
  const to = Math.ceil((start + seconds) / sequence.seconds - 1e-9) - 1
  const loop = wrap || start + seconds > sequence.seconds
  let endless = false
  // Count the work in seconds of sound, for the passes read and those mixed.
  let done = 0
  let total = 1
  const report = (now = 0) => {
    progress?.(Math.min(1, (done + now) / total))
    signal?.throwIfAborted()
  }

  async function mixPass(parts: ReturnType<typeof renderParts>, { taps, only }: Pass, pass: number) {
    // After what is sure to sound, leave time to hear whether anything goes on.
    const sure = wrap ? tailSeconds(parts.tails) : 0
    const length = frames + (wrap ? Math.ceil(Math.max(longestTail, sure + 15) * rate) : 0)
    const ctx = new OfflineAudioContext(2 * Math.max(1, taps.length), length, rate)
    const alone = only && onlyStrip(song, only, printed)
    // The group must process the track, without adding its own instruments or clips.
    const isolated: Partial<Record<Bus, GainNode>> = {}
    const feeds = { ...song.activeStripFeeds() }
    for (const id of alone?.downstream ?? []) {
      isolated[id] = ctx.createGain()
      delete feeds[id]
    }
    const mix = new SoundMixer(ctx, undefined, undefined, undefined, undefined, undefined, inputs =>
      song.instruments.patch({ ...inputs, ...isolated }),
    )
    const sources = {
      input: (id: Bus) => isolated[id] ?? mix.input(id),
      tap: mix.tap?.bind(mix),
    }
    const returns = returnGraph(alone?.returns ?? song.returnLanes)
    mix.submix(alone?.paths ?? song.submix, song.sendModes, feeds, returns)
    const origin = 0 - start
    const releases: (() => void)[] = []
    // Only the current read needs waking. Closing the mixer then releases its recordings.
    let interrupt: (() => void) | undefined
    const cancel = () => interrupt?.()
    const ready = (recording?: Promise<void>) => {
      signal?.throwIfAborted()
      const pending = recording ? Promise.all([mix.ready, recording]) : mix.ready
      if (!signal || !pending) return pending
      return new Promise<unknown>((resolve, reject) => {
        interrupt = () => reject(signal.reason)
        pending.then(resolve, reject)
      })
    }
    let open = true
    const close = () => {
      if (!open) return
      open = false
      signal?.removeEventListener('abort', cancel)
      for (const release of releases) release()
      mix.close()
    }
    let gates: MidiGates | undefined
    let rack: ReturnType<typeof startRack> | undefined
    let recordings: ReturnType<typeof clips> | undefined
    const update = () => {
      const now = ctx.currentTime
      const at = start + now
      const frame = song.frame(at, true, true)
      mix.updateScene(alone ? { ...frame, ...alone.closed } : frame, at, undefined, undefined, false, origin)
      gates?.schedule()
      mix.schedule(now)
      rack?.pump(now)
      recordings?.schedule()
    }
    try {
      signal?.addEventListener('abort', cancel)
      update()
      const outlets = taps.map(({ bus, stage }) => {
        const tap = mix.tap(bus, stage)
        if (!tap) throw RangeError('Unavailable audio tap')
        releases.push(tap.close)
        return tap.node
      })
      if (outlets.length) {
        // Replace the default destination edge only inside this offline graph.
        mix.output.disconnect(ctx.destination)
        if (outlets.length === 1) outlets[0]!.connect(ctx.destination)
        else {
          const pairs = ctx.createChannelMerger(ctx.destination.channelCount)
          outlets.forEach((node, i) => {
            node.channelCount = 2
            node.channelCountMode = 'explicit'
            const ears = ctx.createChannelSplitter(2)
            node.connect(ears)
            for (const ear of [0, 1]) ears.connect(pairs, ear, 2 * i + ear)
          })
          pairs.connect(ctx.destination)
        }
      }
      const meters = wrap ? (outlets.length ? outlets : [mix.output]).map(node => peakReader(ctx, node)) : []
      for (const meter of meters) releases.push(meter.disconnect)
      gates = new MidiGates(song, sources, ctx, origin, 0, seconds)
      releases.push(() => gates!.close())
      releases.push(startParts(sources, ctx, parts, 0, { origin, start: 0, end: seconds }, undefined, wrap))
      rack = startRack(song, sources, ctx, 0, origin, seconds, wrap ? Infinity : seconds)
      releases.push(rack.close)
      recordings = clips(sources, ctx, song, 0, start, false, cycle, wrap ? seconds : Infinity)
      releases.push(recordings.close)
      await ready(rack.ready)
      const following = followTail(sure)
      let tail: Tail | undefined
      // Install the next boundary while still suspended. Offline rendering can
      // outrun an awaited resume and pass the next boundary in a single callback.
      const drive = async () => {
        let frame = block
        if (frame >= ctx.length) return
        let next = ctx.suspend(frame / ctx.sampleRate)
        while (frame < ctx.length) {
          await next
          try {
            signal?.throwIfAborted()
            if (wrap && frame >= frames) {
              const level = Math.max(...meters.flatMap(meter => [...meter.peaks()]))
              tail = following.read(level, frame + block >= ctx.length)
              if (tail) return close()
            }
            update()
            // SCRIPTURE and APOLLO request their next recording as the song runs.
            await ready()
            report(Math.min(frame, frames) / rate)
            frame += block
            if (frame < ctx.length) next = ctx.suspend(frame / ctx.sampleRate)
          } catch (error) {
            close()
            throw error
          } finally {
            // An offline context cannot end early. Let it finish without sources.
            await ctx.resume()
          }
        }
      }
      const pumping = drive()
      const [raw] = await Promise.all([ctx.startRendering(), pumping])
      signal?.throwIfAborted()
      endless ||= !!tail?.audible
      done += seconds
      report()
      for (let pair = 0; pair < Math.max(1, taps.length); pair++) {
        each(wrap || taps.length > 1 ? takePair(raw, pair, frames, tail) : raw, pass, pair)
        signal?.throwIfAborted()
      }
    } finally {
      close()
    }
  }

  try {
    const laps: RenderedPart[][] = []
    const reader = readLaps(song, loop, from, to, wrap)
    for (const { lap, left } of reader.laps) {
      laps.push(lap)
      done += sequence.seconds
      total = done + left * sequence.seconds + passes.length * seconds
      report()
      await breathe()
      signal?.throwIfAborted()
    }
    const parts = gatherParts(song, laps, reader.plan, from, wrap)
    for (const [i, pass] of passes.entries()) await mixPass(parts, pass, i)
    if (endless) faded?.()
  } finally {
    song.close()
  }
}

/** Render from one point of the song on. Edits made meanwhile are left out. */
export async function renderSong(
  project: MusicProject,
  seconds = project.sequence.seconds,
  source?: AudioTap,
  options?: RenderOptions,
) {
  let result!: AudioBuffer
  await render(project, seconds, [{ taps: source ? [source] : [] }], options, buffer => {
    result = buffer
  })
  return result
}

/** Render several strips over the same span, each after its fader. `mixed`
 * plays each one alone through the returns and the main effects. Every strip
 * goes to `each` once it is ready, so that a host need not hold them all. */
export async function renderStrips(
  project: MusicProject,
  strips: readonly Bus[],
  seconds: number,
  { mixed = false, ...options }: RenderOptions & { mixed?: boolean },
  each: (bus: Bus, buffer: AudioBuffer) => void,
) {
  // A context holds 32 channels. Keep a long render under half a gigabyte.
  const frames = (seconds + (options.wrap ? longestTail : 0)) * rate
  const fit = Math.min(16, Math.max(1, Math.floor(2 ** 29 / (frames * 8))))
  const size = mixed ? 1 : fit
  const groups: Bus[][] = []
  for (let i = 0; i < strips.length; i += size) groups.push(strips.slice(i, i + size))
  const passes = groups.map(
    (group): Pass =>
      mixed ? { taps: [], only: group[0]! } : { taps: group.map(bus => ({ bus, stage: 'mixer' as const })) },
  )
  await render(project, seconds, passes, options, (buffer, pass, pair) => each(groups[pass]![pair]!, buffer))
}

export async function exportSong(project: MusicProject, seconds?: number) {
  return wave(await renderSong(project, seconds), 0)
}
