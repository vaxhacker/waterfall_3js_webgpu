import { routedOutput } from '@waterfallmusic/sdk/routed-output'
import { playbackBatch } from '@waterfallsim/studio/scene/audio-playback'
import { copyGrab } from '@waterfallmusic/sdk/constellation/glaciermill'
import { copyReels } from '@waterfallmusic/sdk/constellation/threeweirs'
import { prepareRack, prepareRackTake, startRack } from '@waterfallmusic/sdk/constellation/scheduler'
import { tapeWait } from '@waterfallmusic/sdk/constellation/inserts'
import {
  blendOf,
  channelJobs,
  planChannelEdits,
  renderDevices,
  renderLaps,
  sameAudio,
  type Background,
  settleReceiver,
  type Lap,
  type RenderedPart,
} from '@waterfallmusic/sdk/devices/audio'
import { channelPool, channelWidth } from '@waterfallmusic/sdk/devices/background'
import { MusicBuffering } from '@waterfallmusic/sdk/buffering'
import { closeLiveMonitor } from '@waterfallmusic/sdk/live-monitor'
import { musicOutput } from '@waterfallmusic/sdk/output'
import { decodePart, sameFields } from '@waterfallmusic/sdk/receiver'
import {
  editBuffer,
  EditRenderer,
  type EditedSound,
  type ReceiverInput,
} from '@waterfallmusic/sdk/edit-renderer'
import { MidiGates } from '@waterfallmusic/sdk/gates'
import { watchAvenue } from '@waterfallsim/studio/scene/insert'
import { isMovingPlan, isSpectralPlan, readyToMove } from '@waterfallsim/sdk/audio/eq/moving-path'
import { checkAudioRender, finishAudioRender, RenderPage } from '@waterfallsim/sdk/audio/render'
import { movingEQCandidates } from '@waterfallsim/studio/scene/insert-path'
import {
  chooseSpeaker,
  onSpeakerFailure,
  speakerFailure,
  speakerReady,
} from '@waterfallsim/studio/scene/audio-output'
import { copyHeldSounds, finishHeldCopy, ownSounds } from '@waterfallsim/studio/scene/held-sound'
import { SoundMixer } from '@waterfallsim/studio/scene/sound-morph'
import {
  directOutputs,
  mixerBuses,
  groupTiming,
  mixKey,
  sending,
  type Bus,
  type StripFeeds,
  type Submix,
} from '@waterfallsim/studio/scene/mixer'
import { channelSeconds, mixTiming, rackSeconds, roomWait } from '@waterfallsim/studio/scene/audio-timing'
import { avenueSeconds } from '@waterfallsim/studio/scene/avenue'
import {
  effectOrder,
  hostedOrder,
  insertOrder,
  type HostedChains,
} from '@waterfallsim/studio/scene/effect-chains'
import { limiterAhead } from '@waterfallsim/studio/scene/limiter-processor'
import {
  channelIds,
  deviceKeys,
  isReturn,
  trackName,
  type ChannelId,
  type TrackId,
} from '@waterfallsim/studio/scene/insert-design'
import { auxKey } from '@waterfallsim/studio/scene/tape-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { openRenderStops } from '@waterfallsim/sdk/audio/nodes'
import { RenderPace, renderPauses, RenderSlip, waitForRender } from '@waterfallmusic/sdk/render-pauses'
import { waveAsync } from '@waterfallmusic/sdk/wave'
import { AudioRoutingChange, MusicProject } from '@waterfallmusic/sdk/project'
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
import {
  crossLevels,
  likeness,
  loopTakes,
  playTake,
  RoundTrips,
  type LoopTake,
} from '@waterfallmusic/sdk/loop-audio'
import {
  checkedRange,
  fittedRange,
  LoopClock,
  songTime,
  soundingLaps,
  type StepRange,
} from '@waterfallmusic/sdk/loop-clock'

/** Absolute AudioContext times, including after a seek. */
interface PlaybackClock {
  origin: number
  start: number
  end: number
  loop?: LoopClock | undefined
}

type OutgoingLoop = PlaybackClock & { pass: number | undefined }

type PatchBay = { input(bus: Bus): GainNode | undefined }
function input(mix: PatchBay, bus: Bus) {
  const node = mix.input(bus)
  if (!node) throw Error('No input on ' + bus)
  return node
}
// Long enough to avoid a click, too short to hear as a fade.
const declick = 0.002
/** How long a live edit takes to swap one rendered sound for the next, in seconds.
 * Very dense notes can leave less time than this between two of them. */
const crossing = 0.006
function fadeOut(gain: AudioParam, at: number, length = declick) {
  gain.setValueAtTime(1, at)
  gain.linearRampToValueAtTime(0, at + length)
}
/** Two players that change places: when, for how many seconds, and how alike they are there,
 * from 0 for two sounds that have nothing in common to 1 for the same one. */
type Swap = { at: number; seconds: number; alike: number }
/** Raise one of the two, or lower the other. */
function crossFade(gain: AudioParam, { at, seconds, alike }: Swap, out = false) {
  // Ramps and no curve, which a later edit could not cut short. Sixteen are within 0.1 dB.
  const ramps = alike < 1 ? 16 : 1
  gain.setValueAtTime(out ? 1 : 0, at)
  for (let i = 1; i <= ramps; i++) {
    const [comes, goes] = crossLevels(i / ramps, alike)
    gain.linearRampToValueAtTime(out ? goes : comes, at + (i / ramps) * seconds)
  }
}
/** What a chain of takes plays at a time. */
function readTake(takes: readonly LoopTake[], time: number) {
  const take = takes.findLast(({ at }) => at <= time) ?? takes[0]
  if (!take) return
  const { buffer, at, offset, loop, risen = false } = take
  const place = offset + Math.max(0, time - at)
  const past = loop && place >= loop.to
  const now = past ? loop.from + ((place - loop.to) % (loop.to - loop.from)) : place
  return { buffer, frame: Math.round(now * rate), risen }
}
const channelsOf = (buffer: AudioBuffer) => [buffer.getChannelData(0), buffer.getChannelData(1)]
/** A stopped generator can still be armed. Resolve its first tick before
 * planning any later pages on the export copy. */
function startGenerators(sequence: MusicProject['sequence'], offset: number, bounce?: number) {
  sequence.advanceGenerators(offset)
  if (bounce !== undefined) sequence.turnAhead(bounce, offset)
}
// Below −100 dBFS. No file offered here keeps that.
const silence = 1e-5
const longestTail = 60
/** The longest delay on the desk, in seconds, next to the pre-delay of its rooms. */
const longestEcho = 6
/** How long a tail can be silent and still go on. A sound can pass a strip, a
 * group and a return before Master. Their rooms and tape heads add in series.
 * Include the rack and copies via roomWait, exactly once per stage. */
export function longestGap(
  settings: Settings & { hostedChains?: HostedChains },
  hosted = settings.hostedChains,
) {
  const frame = hosted && hosted !== settings.hostedChains ? { ...settings, hostedChains: hosted } : settings
  const wait = (id: TrackId) => roomWait(frame, id) + tapeWait(frame, id)
  const waits = channelIds.map(wait).sort((a, b) => b - a)
  return waits.slice(0, 3).reduce((sum, seconds) => sum + seconds, longestEcho + wait('Master'))
}
/** WF-33 with its release. A loop keeps that for as long as it can be heard. */
function renderSynth(song: MusicProject, ring: boolean) {
  let tail = 1.5
  for (;;) {
    const buffer = song.receiver.render(undefined, song.performance, true, tail)
    if (!ring || tail === longestTail) return buffer
    // Every render fades over its last 10 ms. Listen before that.
    const end = buffer.length - 480
    const quiet = (data: Float32Array) =>
      data.subarray(end - rate / 4, end).every(x => Math.abs(x) <= silence)
    if (quiet(buffer.getChannelData(0)) && quiet(buffer.getChannelData(1))) return buffer
    tail = Math.min(longestTail, tail * 2)
  }
}
// Only the transport supplies previous parts. Store the inputs on those
// parts, never on public renders, and let them go when playback moves on.
type StaticInput = ReceiverInput & { voice: NonNullable<ReceiverInput['voice']> }
const receiverInputs = new WeakMap<RenderedPart, StaticInput>()

/** Inserts, prior laps, selected bars and dynamic patches can all
 * change the sound even when the delivered MIDI stays the same. */
function receiverInput(
  song: MusicProject,
  loop: boolean,
  schedule: ReturnType<MusicProject['sequence']['midiSchedule']>,
): StaticInput | undefined {
  const { sequence, receiver } = song
  const { channel } = receiver
  if (
    !channel ||
    !sequence.channelAudible(channel) ||
    sequence.chainLayout(channel).order.length ||
    sequence.songScore(channel) ||
    sequence.past(channel).length ||
    sequence.songTime(0)
  )
    return
  const voice = song.receiverVoice
  if (!voice) return
  const patch = JSON.stringify(voice)
  const { tempo, seconds } = sequence
  return { patch, voice, tempo, seconds, loop, notes: decodePart(channel, schedule.channel(channel)) }
}
function cachedReceiver(previous: readonly RenderedPart[], channel: number, input: ReceiverInput) {
  const old = previous.find(p => p.source === 'Wf33' && p.channel === channel)
  const prior = old && receiverInputs.get(old)
  return prior && sameFields(prior, input) ? old : undefined
}

/** The release after the pattern is for a file. The repeating player
 * jumps at the pattern boundary, so join the audible samples there. */
function receiverPart(channel: number, buffer: AudioBuffer, seconds: number, loop: boolean) {
  if (loop) {
    const end = Math.round(seconds * buffer.sampleRate)
    if (end < buffer.length) {
      for (const side of [0, 1]) settleReceiver(buffer.getChannelData(side).subarray(0, end))
    }
  }
  return { source: 'Wf33' as const, channel, buffer }
}

function editedReceiver(input: StaticInput, sound: EditedSound) {
  const part = receiverPart(input.voice.channel, editBuffer(sound), input.seconds, input.loop)
  receiverInputs.set(part, input)
  return part
}

/** Only a continuous stick move can audition an intermediate result.
 * Check the complete note list and every other parameter before using it. */
function sameSweep(a: StaticInput, b: StaticInput) {
  const centered = ({ voice, tempo, seconds, loop, notes }: StaticInput) => ({
    tempo,
    seconds,
    loop,
    notes,
    voice: { ...voice, frame: { ...voice.frame, x: 0, y: 0 } },
  })
  return sameFields(centered(a), centered(b))
}

/** Render the instruments before reading the start clock. An expensive
 * patch must not consume the preroll or move a resumed part out of sync. */
function renderLap(
  song: MusicProject,
  schedule: ReturnType<MusicProject['sequence']['midiSchedule']>,
  loop: boolean,
  ring = false,
  lap?: Lap,
  previous?: readonly RenderedPart[],
  background?: Background,
) {
  const rendered: RenderedPart[] = []
  const { channel } = song.receiver
  if (channel) {
    const input = previous && !lap && !ring ? receiverInput(song, loop, schedule) : undefined
    const old = input && previous && cachedReceiver(previous, channel, input)
    if (old) return renderDevices(song, song, [old], loop, lap, previous, background)
    const part = receiverPart(channel, renderSynth(song, ring), song.sequence.seconds, loop && !ring && !lap)
    if (input) receiverInputs.set(part, input)
    rendered.push(part)
  }
  return renderDevices(song, song, rendered, loop, lap, previous, background)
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
        prefix: last,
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
/** A receiver can render a separate release after its last note. A part
 * with an opening already includes that sound in its repeating pass. */
function lapTail({ source, channel, buffer, opening }: RenderedPart, seconds: number) {
  if (opening) return []
  const lead = Math.ceil(seconds * rate)
  const length = buffer.length - lead
  if (length <= 0) return []
  const tail = new AudioBuffer({ numberOfChannels: 2, length, sampleRate: rate })
  for (const side of [0, 1]) tail.getChannelData(side).set(buffer.getChannelData(side).subarray(lead))
  return [{ source, channel, buffer: tail }]
}
/** Read the song pass by pass. Most songs have just one, which repeats. A device
 * that carries its sound from one pass into the next leaves its notes in `plan`
 * and plays them all at the end. */
function readLaps(
  song: MusicProject,
  loop: boolean,
  from: number,
  to: number,
  ring = false,
  previous?: readonly RenderedPart[],
  background?: Background,
) {
  const { sequence } = song
  // First see how many passes there are, and which of them are alike.
  const plan = sequence.laps((): Lap['takes'] => new Map(), from, to)
  const own = [...new Set(plan)]
  const attacks: Attacks['laps'] = []
  let index = 0
  // Only a live transport supplies previous parts. While it renders a delayed
  // song, its next lap can use the same independent, unjoined voices. The
  // matching plan must still include that lap's notes and every processor.
  let prior = previous
  const read = () => {
    const lap = { takes: own[index]!, index, last: ++index === own.length }
    const schedule = sequence.midiSchedule()
    plan.forEach((takes, i) => {
      if (takes === lap.takes) attacks[i] = schedule.attacks
    })
    const parts = renderLap(song, schedule, loop, ring, plan.length > 1 ? lap : undefined, prior, background)
    // A delayed attack can make the opening different from the repeating
    // pass. Keep the saved repeat eligible even after reading the opening.
    if (previous && plan.length > 1 && !lap.last) prior = [...parts, ...previous]
    return parts
  }
  return { plan, attacks, laps: sequence.eachLap(read, from, to) }
}
/** When the notes of a render begin, in seconds of each pass, with the length that
 * the song had. An edit needs them after the score itself has changed. */
type Attacks = {
  silent: boolean
  laps: (readonly number[])[]
  from: number
  score: { tempo: number; length: number; bars: number; seconds: number }
}
function gatherParts(
  song: MusicProject,
  laps: RenderedPart[][],
  plan: Lap['takes'][],
  from: number,
  ring = false,
  previous?: readonly RenderedPart[],
  background?: Background,
) {
  const { sequence } = song
  const { seconds } = sequence
  const last = laps.length - 1
  const carried = last ? renderLaps(song, plan, previous, background) : []
  // A joined buffer includes other laps and cannot serve as a single pass.
  // Retain at most 16 MiB of the last unjoined stereo pass for the next edit.
  // Carrying devices already key their whole performance in renderLaps.
  let budget = 16 * 1024 * 1024
  const singles =
    previous && last
      ? laps[last]!.filter(({ source, buffer }) => {
          const bytes = buffer.length * 2 * Float32Array.BYTES_PER_ELEMENT
          if (source !== 'Synth' || bytes > budget) return false
          budget -= bytes
          return true
        })
      : []
  return {
    song,
    score: sequence,
    // The song can change again between booking a player and hearing it.
    revision: sequence.performanceVersion,
    from,
    last,
    returning: new Map<number, number[]>(),
    /** The channels with a drone that is up where these parts take over. */
    risen: new Set<number>() as ReadonlySet<number>,
    ...(singles.length ? { singles } : {}),
    voices: [...joinLaps(laps, seconds), ...carried],
    tails: ring ? laps[last]!.flatMap(part => lapTail(part, seconds)) : [],
  }
}
/** The samples of a worker move into their buffer on first use, which takes a long loop
 * several milliseconds. Do that before anything is booked. */
const unpack = (voices: readonly RenderedPart[]) => voices.map(part => part.buffer)
/** Render from one lap on. `to` is the last lap that can sound. */
export function renderParts(song: MusicProject, loop: boolean, from = 0, to = Infinity) {
  return prepareParts(song, loop, from, to)
}
function prepareParts(
  song: MusicProject,
  loop: boolean,
  from: number,
  to: number,
  previous?: readonly RenderedPart[],
  background?: Background,
) {
  const { plan, attacks, laps } = readLaps(song, loop, from, to, false, previous, background)
  const parts = gatherParts(
    song,
    Array.from(laps, ({ lap }) => lap),
    plan,
    from,
    false,
    previous,
    background,
  )
  const { tempo, length, bars, seconds } = song.sequence
  const score = { tempo, length, bars, seconds }
  // One lap may be there while another is still with a worker. Play all or none.
  const missing = new Set(background?.jobs.map(job => job.channel))
  const voices = parts.voices.filter(part => !isMissing(part, missing))
  return {
    ...parts,
    voices,
    missing,
    background,
    loop,
    noteVersion: song.sequence.noteVersion,
    tuning: song.receiver.tuning,
    attacks: { silent: !voices.length && !missing.size, laps: attacks, from, score },
  }
}
const none: ReadonlySet<number> = new Set()
/** True for the sound of a channel whose instruments a worker still has to render. */
const isMissing = ({ source, channel }: RenderedPart, missing: ReadonlySet<number>) =>
  source === 'Synth' && missing.has(channel)
/** A player that fades out after its replacement began. It can leave its strip, or end here. */
type Retired = { leave(): void; drop(): void }
type PartRoute = {
  gate: GainNode
  part: RenderedPart
  returning: readonly number[] | undefined
  update(): void
  /** What it plays at this time, and whether a drone is past its rise there. */
  reads(time: number): { buffer: AudioBuffer; frame: number; risen: boolean } | undefined
  /** A fade that is on its way already, to a player that is booked. */
  leaving?: Swap | undefined
  /** After an edit it fades this many seconds, to the sound that takes its place. */
  close(fade?: number, at?: number, retiring?: Set<Retired>, alike?: number): void
}
type PlayingParts = {
  routes: Set<PartRoute>
  from: number
  last: number
  version: number
  /** When these players take over. An edit books that ahead. */
  change: number
}

/** One transport tick in seconds. Prepare an edit on one tick, then book
 * all outputs a tick ahead, after the slow instrument renders have finished. */
const swapLead = 0.016
// Linux Firefox can report zero base latency while its rendered sample
// already leads currentTime. Leave two additional render quanta for the
// shared edit boundary, including when checking a pending page turn.
function editLead(ctx: AudioContext) {
  return ctx.baseLatency === 0 && /\bLinux\b.*\bFirefox\//.test(globalThis.navigator?.userAgent ?? '')
    ? swapLead + 256 / ctx.sampleRate
    : swapLead
}
/** A sixteenth of the straight grid, in seconds. */
const sixteenth = ({ tempo }: { tempo: number }) => 15 / tempo
/** Mixer modulation follows the song cursor. Notes and echoes keep counting
 * past the last bar. */
const songPosition = (elapsed: number, duration: number) => elapsed % duration
/** The start of lap 0 on the audio clock. A loop range that was dropped while
 * the song played has moved it. */
const lapOrigin = ({ origin, loop }: PlaybackClock, score: { tempo: number }) =>
  loop ? origin + loop.lapsFrom * sixteenth(score) : origin

// Only the transport can share a render across edits. Weak keys let a
// discarded sound take its cut with it, even when a loop keeps playing.
const trips = new RoundTrips()
/** See `Device.blend`. Only instruments drone, and a receiver or a recording does not. */
const blendFor = ({ sequence }: MusicProject, { source, channel }: RenderedPart) =>
  source === 'Synth' ? blendOf(sequence.chain(channel)) : 0
function timelineFor(
  { song, score, risen }: ReturnType<typeof gatherParts>,
  part: RenderedPart,
  returning?: readonly number[],
) {
  const { buffer, prefix = 0, opening = 0, channel } = part
  const from = lapFrame(prefix, score.seconds) / rate + opening
  const repeat = { from, to: from + score.seconds }
  return { buffer, returning, repeat, blend: blendFor(song, part), risen: risen.has(channel) }
}
function prepareTrips(parts: ReturnType<typeof gatherParts>, range: StepRange, bounce: boolean) {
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

function startParts(
  mix: PatchBay,
  ctx: BaseAudioContext,
  parts: ReturnType<typeof gatherParts> & { missing?: ReadonlySet<number> },
  start: number,
  clock: PlaybackClock,
  options: {
    running?: PlayingParts | undefined
    /** These play on for each channel that `parts` is missing, on the clock they have. */
    hold?: PlayingParts | undefined
    /** The players that end when these begin. They stop there, but drones fade over. */
    before?: PlayingParts | undefined
    change?: number
    /** Seconds to cross from the running players to these. */
    cross?: number
    fade?: boolean
    /** Let the desk ring past the stop, for a file that repeats. */
    ring?: boolean
    /** Start each voice on the pass that repeats, past its opening. */
    settled?: boolean
  } = {},
) {
  const { running, hold = running, before = hold } = options
  const { ring, settled, change = ctx.currentTime, cross = crossing } = options
  const { song, score, from, last, missing = none, risen } = parts
  const { loop, end: stop } = clock
  const version = loop?.version ?? 0
  const origin = lapOrigin(clock, score)
  const routes = new Set<PartRoute>()
  const route = () => {
    for (const path of routes) path.update()
  }
  const adopt = (players?: PlayingParts) => {
    for (const path of players?.routes ?? [])
      if (isMissing(path.part, missing)) {
        players!.routes.delete(path)
        routes.add(path)
      }
  }
  const release = (
    fade = 0,
    at = ctx.currentTime,
    retiring?: Set<Retired>,
    swaps?: ReadonlyMap<PartRoute, Swap>,
  ) => {
    song.removeEventListener('audio-route', route)
    for (const path of routes) {
      const { seconds, alike } = swaps?.get(path) ?? { seconds: fade, alike: 1 }
      path.close(seconds, at, retiring, alike)
    }
    routes.clear()
  }
  /** For each player that ends here, how it leaves to the one that takes its place. */
  const swaps = new Map<PartRoute, Swap>()
  /** Listen to both. A fader that moved a little needs just the time to hide the join. */
  const swap = (path: PartRoute, at: number, blend: number): Swap => {
    const { source, channel } = path.part
    const quick = { at, seconds: cross, alike: 1 }
    if (!blend) return quick
    let old: PartRoute | undefined
    for (const other of before?.routes ?? [])
      if (other.part.source === source && other.part.channel === channel) old = other
    // A player that begins in silence rises as slowly as one that replaces another.
    if (!old) return { at, seconds: blend, alike: 0 }
    const [a, b] = [old.reads(at), path.reads(at)]
    const frames = Math.round(blend * rate)
    const alike = a && b ? likeness(channelsOf(a.buffer), a.frame, channelsOf(b.buffer), b.frame, frames) : 0
    // Small moves are at 0.99, another root, mode or program is below 0.3. From
    // 0.5 up a straight line loses at most 1.2 dB on the way.
    const result = alike < 0.5 ? { at, seconds: blend, alike: Math.max(0, alike) } : quick
    swaps.set(old, result)
    return result
  }
  try {
    // Notes cut in the middle of a pass have no release of their own.
    const cut = ring && score.patternTime(stop - origin) > 1e-6
    const tails = ring && !cut ? parts.tails : []
    const keep: PartRoute[] = []
    // A fade that lies in the past is a cut, and building the players takes time. So build
    // them all, and then book them for one moment that is still to come.
    const booked = Math.max(start, change)
    const fades = !!options.fade || (!!running && change > start)
    const launch: ((when: number) => void)[] = []
    // An edit changes a few receivers, or only a panel. The others play on.
    const previous =
      running?.last === last && running.version === version && (!last || running.from === from)
        ? [...running.routes]
        : []
    for (const part of parts.voices) {
      const { source: id, channel, buffer, prefix = 0, opening = 0 } = part
      const returning = loop?.bounce ? parts.returning.get(channel) : undefined
      const match = previous.find(
        ({ part: old, returning: prior }) =>
          old.channel === channel &&
          prior?.join() === returning?.join() &&
          old.source === id &&
          old.prefix === part.prefix &&
          old.opening === part.opening &&
          sameAudio(old.buffer, buffer),
      )
      if (match) {
        keep.push(match)
        continue
      }
      const gate = ctx.createGain()
      // A queued recall can be revoked while an edit is still fading in.
      // Its mute must never cancel the ramp or jump the new player to unity.
      const blend = blendFor(song, part)
      const entry = fades || (before && blend) ? ctx.createGain() : gate
      if (entry !== gate) {
        // A fractional start can render one frame before its timed gain.
        entry.gain.value = 0
        entry.connect(gate)
      }
      let reads: PartRoute['reads'] = () => undefined
      // Without a fade a late player need not wait for one.
      const book = (play: (when: number) => void) => launch.push(when => play(entry === gate ? booked : when))
      const sources: { voice: AudioBufferSourceNode; until?: number | undefined }[] = []
      // The last one sounds the longest. Tails only join it in a file.
      let main: AudioBufferSourceNode
      if (loop?.jumps) {
        const timeline = timelineFor(parts, part, returning)
        book(when => {
          const takes = loopTakes(timeline, clock, sixteenth(score), when, trips)
          reads = time => readTake(takes, time)
          for (const take of takes) {
            main = ctx.createBufferSource()
            sources.push({ voice: main, until: take.until })
            main.connect(entry)
            playTake(main, take, ctx)
          }
        })
      } else {
        const voice = ctx.createBufferSource()
        main = voice
        sources.push({ voice })
        voice.buffer = buffer
        voice.loop = true
        const loopStart = lapFrame(prefix, score.seconds) / rate + opening
        voice.loopStart = loopStart
        voice.loopEnd = loopStart + score.seconds
        if (cut) {
          const fade = ctx.createGain()
          fadeOut(fade.gain, stop)
          voice.connect(fade).connect(entry)
        } else if (opening && !ring && Number.isFinite(stop)) {
          // A ringing pass has no quiet end of its own.
          const fade = ctx.createGain()
          fade.gain.setValueAtTime(1, Math.max(booked, stop - declick))
          fade.gain.linearRampToValueAtTime(0, stop)
          voice.connect(fade).connect(entry)
        } else voice.connect(entry)
        book(when => {
          // A device batch can land during node setup. Web Audio clamps a
          // past start time but leaves its offset behind the MIDI clock.
          const at = Math.max(when, ctx.currentTime)
          const lap = Math.max(0, score.lapNumber(at - origin) - from)
          const up = settled || lap > prefix || (blend && risen.has(channel))
          const offset = up ? loopStart : lapFrame(lap, score.seconds) / rate
          const place = offset + score.patternTime(at - origin)
          voice.start(at, place)
          const loop = { from: loopStart, to: voice.loopEnd }
          reads = time => {
            const now = place + time - at
            return readTake([{ buffer, at, offset: place, loop, risen: now >= loopStart }], time)
          }
          if (Number.isFinite(stop)) voice.stop(cut ? stop + declick : stop)
        })
      }
      const target = () => {
        const bus = song.destination(channel)
        return bus && input(mix, bus)
      }
      const output = routedOutput(gate, target())
      for (const tail of tails) {
        if (tail.source !== id || tail.channel !== channel) continue
        const rest = ctx.createBufferSource()
        rest.buffer = tail.buffer
        rest.connect(entry)
        rest.start(stop)
        sources.push({ voice: rest })
      }
      const path: PartRoute = {
        gate,
        part,
        returning,
        reads: time => reads(time),
        update: () => output.move(target()),
        close(fade = 0, at = ctx.currentTime, retiring, alike = 1) {
          // A clock replacement may arrive before the booked fade. Its
          // fade belongs on the output, in series with the original ramp.
          const drop = () => {
            retiring?.delete(retired)
            output.close()
            if (entry !== gate) entry.disconnect()
            for (const { voice } of sources) voice.disconnect()
          }
          const retired = { leave: () => output.move(), drop }
          // What a booked player has begun to replace fades on as it is.
          const { leaving } = path
          const ends = leaving && retiring ? leaving : undefined
          if (ends) [fade, at] = [ends.seconds, ends.at]
          const now = ctx.currentTime
          // An unplayed downbeat must not start under the fade.
          const end = at > start ? Math.min(stop, at + fade) : at
          // A later stop replaces the earlier one. An edit may shorten
          // the lead or seam but must never extend it under the next take.
          for (const { voice, until } of sources) if (until === undefined || end < until) voice.stop(end)
          if (end <= now) return drop()
          if (end > at && !ends) crossFade(gate.gain, { at, seconds: end - at, alike }, true)
          retiring?.add(retired)
          main.onended = drop
        },
      }
      routes.add(path)
      if (entry !== gate) launch.push(when => crossFade(entry.gain, swap(path, when, blend)))
    }
    // Two render quanta are enough for a ramp to arrive before its time.
    const when = Math.max(booked, ctx.currentTime + 256 / rate)
    for (const book of launch) book(when)
    for (const path of keep) {
      running?.routes.delete(path)
      routes.add(path)
    }
    adopt(hold)
    song.addEventListener('audio-route', route)
    // A scheduled mute can be cancelled when a recall is changed before
    // the downbeat. Stopping the source here would make that irreversible.
    return Object.assign(release, {
      routes,
      from,
      last,
      version,
      /** When these players begin. The ones before them have to end there. */
      change: fades ? when : change,
      swaps,
      /** Take over the players that go on for the missing channels. */
      adopt,
      /** End these players where `next` begin, or let them go on after all. */
      muteAt(time?: number, next?: { missing: ReadonlySet<number>; swaps: ReadonlyMap<PartRoute, Swap> }) {
        for (const path of routes) {
          const { gain } = path.gate
          gain.cancelScheduledValues(ctx.currentTime)
          gain.setValueAtTime(1, ctx.currentTime)
          path.leaving = next?.swaps.get(path)
          if (time === undefined || (next && isMissing(path.part, next.missing))) continue
          if (path.leaving) crossFade(gain, path.leaving, true)
          else gain.setValueAtTime(0, time)
        }
      },
    })
  } catch (error) {
    release()
    throw error
  }
}

type EQPlans = Parameters<typeof readyToMove>[1]
/** How many processors the moving bands of these EQs need. Spectral bands have one of
 * their own, beside the one for whole bands. */
const processors = (plans: ReturnType<EQPlans>) =>
  plans.some(isSpectralPlan) ? 2 : plans.some(isMovingPlan) ? 1 : 0
/** Wait for the processors of the moving bands, and say whether that took any time. An EQ
 * or a band can go meanwhile, and then nothing needs its processor any more. What the
 * song still needs has to load, or Play ends with the error. */
async function bandsReady(ctx: BaseAudioContext, read: EQPlans) {
  let needed = 0
  const plans = () => {
    const now = read()
    needed = processors(now)
    return now
  }
  for (let waited = false; ; waited = true) {
    try {
      return (await readyToMove(ctx, plans)) || waited
    } catch (error) {
      // Ask again only for less than before, so this ends after two more rounds at most.
      if (processors(read()) >= needed) throw error
    }
  }
}

/** Keep the device clock authoritative. Painting meters or changing windows
 * never advances the song. A late resume can't revive a cancelled start. */
export class MusicTransport extends EventTarget {
  private readonly planner = new MusicBuffering()
  /** Scheduler coverage on the device clock. Hardware losses, when
   * available, belong to project.audio.timing and are independent. */
  get buffering() {
    return this.planner.status
  }
  private offset = 0
  // How often the whole song has played before that place. An echo or a delayed
  // note from the round before is missing from the first one. It has to be there
  // after a pause.
  private rounds = 0
  // Which score lap Play or a deliberate seek started on.
  private openingLap = 0
  // The same in seconds, for the performance that plays now.
  private earlier = 0
  // Only the output is being replaced, with another buffer or rate. The bars that
  // have played still ring, and the generators go on.
  private reopening = false
  // The song was playing and goes on as soon as the output has started. A pause
  // before that stops it here, also after an edit or a jump in the meantime.
  private resuming = false
  private start = 0
  /** Device clock shared with a recorder waiting for the next Play. */
  get playbackStart() {
    return this.clock?.start
  }
  prepareRecording?: (ctx: AudioContext) => Promise<void>
  private ticket = 0
  // Restarting the same pending Play on another clock or output keeps
  // the caller's right to cancel until playback actually starts.
  private startSignal: AbortSignal | undefined
  private closed = false
  private clock?: PlaybackClock
  private timer: number | undefined
  private pending: number | undefined
  private readonly edits = new EditRenderer()
  private readonly channels = channelPool(channelWidth(globalThis.navigator?.hardwareConcurrency))
  /** Finished sounds of the instruments that only workers render. They stay after Stop, so
   * the next Play need not wait for them. Each one is checked against the song on use. */
  private away: RenderedPart[] = []
  /** What the players are missing. Those of before sound on in its place. */
  private missing: Background | undefined
  /** A worker is busy for `missing` or for the page that is booked, not for an edit. */
  private fetching = false
  /** Sounds came back and are not placed yet. */
  private arrived = false
  // Both renderers share the same edit slot and the same audio-clock handover.
  private get renderingEdit() {
    return this.edits.busy || this.channels.busy
  }
  private closeWorkers() {
    this.fetching = this.arrived = false
    this.edits.close()
    this.channels.close()
  }
  /** A finished edit that waits one turn for the device clock. Until it is placed the
   * song plays the one before. `again` is set by an edit that comes in the meantime. */
  private unplaced: { again: boolean } | undefined
  private cancelEdit() {
    clearTimeout(this.pending)
    this.pending = undefined
    // Its patch is not the one that plays, so nobody may reuse the old audio for it.
    if (this.unplaced) this.activePatch = undefined
    this.unplaced = undefined
    this.closeWorkers()
  }
  // Strip envelopes are scheduled in finite windows. Keep their edits
  // synchronous until a replacement has committed the new routing.
  private gated = false
  private readonly gatesChanged = () => {
    this.gated ||= !!this.project.gateRouting().size
    if (this.gated) this.restartEdit()
  }
  /** True while an instrument still sounds that was muted or taken out. The old sound goes
   * on until a worker is done with the next one, but never for a channel that is to be
   * silent. That needs no render, so it must not wait for one. */
  private playsSilenced() {
    const { sequence } = this.project
    for (const { part } of this.stopVoice?.routes ?? [])
      if (part.source === 'Synth' && !sequence.playsInstrument(part.channel)) return true
    return false
  }
  private restartEdit() {
    // Sounds on their way for the score that plays are no edit.
    if (!this.renderingEdit || this.fetching) return
    this.closeWorkers()
    this.edited(new Event('change'))
  }
  private previous = 0
  private tempo: number
  private gates: MidiGates | undefined
  // The rack reads queued recalls itself. Swapping rendered parts must
  // neither cut its tails nor start a second rack at the downbeat.
  private rack: ReturnType<typeof startRack> | undefined
  private activeDuration = 0
  private activePatch: string | undefined
  private playingVersion = -1
  private readonly invalidateNotes = () => {
    this.activePatch = undefined
  }
  private get editingNotes() {
    return (
      (this.pending !== undefined || this.renderingEdit) &&
      this.playingVersion !== this.project.sequence.performanceVersion
    )
  }
  private refreshRack(ctx: AudioContext) {
    // Block feedback now, even if the new score is still being rendered.
    this.rack?.pump(ctx.currentTime, true, this.editingNotes ? { recallAt: Infinity } : undefined)
  }
  private readonly recallEdited = () => {
    const ctx = this.project.audio.context
    if (!this.playing || !ctx || !this.clock) return
    this.restartEdit()
    this.cancelRecall()
    if (this.editingNotes) return
    const now = ctx.currentTime
    this.rack?.pump(now, true)
    // The gate listener can still be waiting for this same event.
    this.gates?.schedule(now, true)
    this.prepareRecall()
  }
  private stopVoice: ReturnType<typeof startParts> | undefined
  private readonly retiring = new Set<Retired>()
  // The render that is playing, so that moving the loop needs no new one.
  private rendered: ReturnType<typeof renderParts> | undefined
  // The attacks of the same render. They stay when a recall drops the render itself.
  private attacks: Attacks | undefined
  // Parts that take over at a booked moment: a recall on the next bar, or the
  // same song with another loop range in a few milliseconds.
  private upcoming:
    | {
        at: number
        parts: ReturnType<typeof renderParts>
        release: ReturnType<typeof startParts>
        outgoing?: OutgoingLoop | undefined
      }
    | undefined
  /** Booked parts sound from their time on, even when the page is too busy for a
   * tick. From then on they are the ones that play, and can't be taken back. */
  private takeBooked(now: number) {
    const booked = this.upcoming
    if (!booked || booked.at > now) return false
    this.upcoming = undefined
    booked.release.adopt(this.stopVoice)
    this.stopVoice?.(0, now, this.retiring)
    this.stopVoice = booked.release
    this.keepRender(booked.parts)
    return true
  }
  private cancelRecall(loop = false) {
    // A second edit can beat the timer even though audio has already switched.
    const ctx = this.project.audio.context
    if (ctx && this.clock) this.takeBooked(ctx.currentTime)
    const booked = this.upcoming
    if (!booked || (booked.outgoing && !loop)) return
    booked.release()
    this.upcoming = undefined
    this.stopVoice?.muteAt()
    return booked
  }
  /** An unpatched WF-33 cannot hear mixer automation. Other instruments
   * still use its concert pitch, even with its MIDI input disconnected. */
  private receiverPatch() {
    const { receiver } = this.project
    return receiver.channel ? this.project.receiverPatch : `off/${receiver.tuning}`
  }
  /** The channels whose drone is up by now. What replaces it goes on from there. */
  private risen(): ReadonlySet<number> {
    const now = this.project.audio.context?.currentTime ?? 0
    const channels = new Set<number>()
    for (const path of this.stopVoice?.routes ?? [])
      if (path.part.source === 'Synth' && path.reads(now)?.risen) channels.add(path.part.channel)
    return channels
  }
  /** Keep the strips and the rack playing what they have through a render that
   * blocks the page. Both own a snapshot of the outgoing notes and clock. */
  private bookAhead() {
    this.gates?.beforeRender()
    this.reserveRack()
  }
  private get rendersAudio() {
    if (!this.rack) return false
    const { receiver, sequence } = this.project
    // A rack-only edit does not render PCM. Leave its regular queue alone
    // instead of sending future attacks and taking them back.
    return !!this.rendered?.voices.length || !!receiver.channel || sequence.hasChainInstrument()
  }
  private readonly reserveRack = () => {
    if (this.rendersAudio) this.rack?.beforeRender()
  }
  private renderFrom(lap: number, ready: RenderedPart[] = [], cached = false) {
    const { sequence } = this.project
    const end = this.earlier + this.duration
    const to = this.repeat ? Infinity : Math.ceil(end / sequence.seconds - 1e-9) - 1
    // A fully prepared worker handover has no synchronous synthesis to
    // cover. Keep the regular queue and skip launching speculative voices
    // that the handover would immediately withdraw.
    if (!cached) this.bookAhead()
    const previous = this.rendered?.voices ?? []
    const passes = this.rendered?.singles
    // A host without workers, such as a script, has only this thread.
    const background: Background | undefined = this.channels.available ? { kept: [], jobs: [] } : undefined

    const parts = prepareParts(
      this.project,
      this.repeat || end > this.span,
      lap,
      to,
      [...ready, ...this.away, ...(passes ?? []), ...previous],
      background,
    )
    unpack(parts.voices)
    parts.risen = this.risen()
    if (this.repeat) prepareTrips(parts, this.loopRange, this.bounce)
    return parts
  }
  // A live render can also happen outside the edit worker, in the clock
  // or an input event. Retire a failed voice once before another tick can
  // request the same render. Let nextLap restore the real score first.
  private liveRender<T>(render: () => T): T | undefined {
    try {
      return render()
    } catch (cause) {
      this.renderFailed(cause)
      return undefined
    }
  }
  /** The bar line at which a queued page turns, once it is near enough to render for it. */
  private nextTurn() {
    const { audio, sequence } = this.project
    const { currentTime } = audio.context!
    const clock = this.clock!
    const turn = this.nextDownbeat(Math.max(currentTime, clock.start))
    const { at, jumps } = turn
    if (at < (this.stopVoice?.change ?? 0) || at >= clock.end || at - currentTime > 0.4) return
    // Past a jump nothing is left of the pages that this run began with.
    if (!sequence.recallQueued && !(jumps && sequence.hasPlayedBars())) return
    return turn
  }
  /** Render what plays from there on. `ready` has parts that may still be right for it. */
  private renderPage({ at, jumps }: { at: number; jumps: boolean }, ready?: RenderedPart[]) {
    const { sequence } = this.project
    const clock = this.clock!
    const place = songTime(clock, sequence, at)
    // The bars that this cycle has played keep their page. Their echoes and
    // tails still sound after the downbeat.
    const played = jumps ? 0 : sequence.barNumber(place) - 1
    const lap = clock.loop?.jumps ? 0 : played ? this.firstLap(at) : sequence.lapNumber(place)
    return sequence.nextLap(() => this.renderFrom(lap, ready), played)
  }
  private bookPage(ctx: AudioContext, at: number, page: ReturnType<typeof renderParts>) {
    if (at > ctx.currentTime) return this.takeOver(page, at)
    // The render outlasted the bar, and the page before it still sounds. Turn
    // now and cross over like an edit, instead of cutting one into the other.
    this.turnPages(ctx.currentTime)
    this.installEdit(ctx, page)
  }
  /** Ask the workers for what `parts` is missing. The pool has one batch at a time, so a
   * busy one is asked again on a later tick. */
  private fetch({ background }: ReturnType<typeof renderParts>) {
    if (!background?.jobs.length || this.channels.busy) return
    this.fetching = true
    this.channels.render(background.jobs, voices => {
      this.away = [...voices, ...background.kept]
      this.fetching = false
      this.arrived = true
      this.placeFetched()
    })
  }
  /** Put what the workers sent where it is missing, on the page that plays and on the one
   * that is booked. An edit in the meantime can need another sound, and asks for it. */
  private placeFetched() {
    if (!this.playing || this.pending !== undefined || this.renderingEdit) return
    const { upcoming } = this
    // A moved loop takes over within milliseconds.
    if (upcoming?.outgoing) return
    const page = upcoming?.parts.missing.size ? upcoming.parts : undefined
    if (!this.arrived) {
      if (page) this.fetch(page)
      else if (this.missing && this.rendered) this.fetch(this.rendered)
      else if (this.missing) this.renderEdit()
      return
    }
    this.arrived = false
    if (page) {
      this.cancelRecall()
      this.prepareRecall()
    }
    this.renderEdit(undefined, this.away)
  }
  private prepareRecall() {
    const ctx = this.project.audio.context
    if (!ctx || !this.clock || !this.stopVoice || this.upcoming) return
    if (this.pending !== undefined || (this.renderingEdit && !this.fetching)) return
    const turn = this.nextTurn()
    if (!turn) return
    const page = this.liveRender(() => this.renderPage(turn))
    if (page) this.bookPage(ctx, turn.at, page)
  }
  private takeOver(parts: ReturnType<typeof renderParts>, at: number, outgoing?: OutgoingLoop) {
    const { audio } = this.project
    const before = this.stopVoice
    const release = startParts(audio, audio.context!, parts, at, this.clock!, { before })
    const { missing } = parts
    before?.muteAt(at, { missing, swaps: release.swaps })
    this.upcoming = { at, parts, release, outgoing }
    this.fetch(parts)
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
    const elapsed = (now - origin) / tick
    const run = loop.stretch(loop.passAt(elapsed))
    if (!run.returning) {
      const place = songTime(clock, sequence, now)
      const bar = now + sequence.nextBar(place) - place
      // A bar line at the turn belongs to neither a new bar nor a new page.
      if (bar < origin + (run.shift + run.to) * tick - 1e-6) return { at: bar, jumps: false }
    }
    const next = loop.nextForwardRun(elapsed)
    return { at: origin + (next.shift + next.from) * tick, jumps: true }
  }
  /** Rebuild the same opening after an edit. The score stops reading as
   * soon as it repeats, however long the performance has been running. */
  private firstLap(now: number) {
    const { sequence } = this.project
    const clock = this.clock!
    if (clock.loop?.jumps) return 0
    const lap = sequence.lapNumber(now - lapOrigin(clock, sequence))
    // A page recall keeps just the divided cycle and its release.
    if (sequence.hasPlayedBars()) return Math.max(this.openingLap, lap - 1)
    return Math.min(this.openingLap, lap)
  }
  private span: number
  private output = musicOutput.value
  private readonly outputChanged = () => {
    const last = this.output
    const next = musicOutput.value
    this.output = next
    // The buffer and rate of an open output are fixed.
    const renew = next.buffer !== last.buffer || next.rate !== last.rate
    if (renew && (this.playing || this.starting)) this.reopen()
  }
  private readonly speakerChosen = () => {
    const { context } = this.project.audio
    if (context) chooseSpeaker(context, musicOutput.value.speaker?.id)
  }
  /** Close the output and open the next one at the same place in the song. */
  private reopen() {
    const { playing } = this
    const resuming = playing || this.resuming
    // One look at the clock for all of it. It runs on while this does.
    const now = Math.max(this.project.audio.context?.currentTime ?? 0, this.start)
    const run = playing ? this.runAt(now) : undefined
    const { place, rounds } = this.cursorAt(run)
    const returning = this.onReturn(run)
    if (playing && !this.repeat && place >= this.activeDuration) return this.stop()
    // The song can have jumped, or reached a queued page, since the last tick.
    if (playing) this.turnPages(now)
    // A start that is interrupted has played nothing yet, so it starts anew.
    const signal = this.startSignal
    this.halt(place, true, rounds, playing || this.reopening, returning)
    this.resuming = resuming
    void this.play(signal)
  }
  private state: 'stopped' | 'starting' | 'playing' | 'paused' = 'stopped'
  private repeat = true
  private bounce = false
  private returning = false
  private stopReturning = false
  // The loop range somebody asked for, in sixteenths of the song. The song can
  // be shorter at the moment. Undefined is the whole song, however long it is.
  private wish: StepRange | undefined
  private barLength: number
  private chosenBars: number | undefined
  private pass: number | undefined
  /** The sixteenth where playback last stopped. Shift+Space goes on from there. */
  stopPoint: number | undefined
  private stopRounds = 0
  private stopLap = 0
  error = ''
  private readonly renderFailed = (error: unknown) => {
    if (!this.playing && !this.starting) return
    this.error = error instanceof Error ? error.message : String(error)
    this.pause()
  }
  constructor(readonly project: MusicProject) {
    super()
    this.planner.ready()
    this.edits.onFailure = this.renderFailed
    this.channels.onFailure = this.renderFailed
    this.tempo = project.sequence.tempo
    this.span = project.sequence.seconds
    this.barLength = project.sequence.length
    this.chosenBars = project.sequence.chosenBars
    musicOutput.addEventListener('change', this.outputChanged)
    musicOutput.addEventListener('speaker', this.speakerChosen)
    project.sequence.addEventListener('before-clock', this.reserveRack)
    project.sequence.addEventListener('change', this.invalidateNotes)
    project.sequence.addEventListener('generator-recall', this.recallEdited)
    project.addEventListener('gate-change', this.gatesChanged)
    project.addEventListener('change', this.edited)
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
    if (!value) this.returning = false
    this.recue(t, played)
  }
  /** Reverse the order of the interior sixteenths on the return trip.
   * The mode stays selected while Loop is off. */
  get pingPong() {
    return this.bounce
  }
  set pingPong(value: boolean) {
    this.chooseRange(this.wish, value)
  }
  private onReturn(run: number | undefined, tempo = this.tempo) {
    const loop = this.audibleClock(run)?.loop
    if (!loop || run === undefined) return this.returning
    return !!loop.stretch(loop.passAt((run * tempo) / 15)).returning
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
  restorePosition(range?: StepRange, pingPong = false) {
    const next = range && checkedRange(range)
    this.returning = false
    this.stopPoint = undefined
    this.chooseRange(next, pingPong)
  }
  private chooseRange(next?: StepRange, pingPong = this.bounce) {
    const changed = pingPong !== this.bounce
    if (!changed && next?.start === this.wish?.start && next?.length === this.wish?.length) return
    if (changed) this.returning = false
    this.bounce = pingPong
    const before = this.loopRange
    this.wish = next
    const { start, length } = this.loopRange
    if (this.playing && this.repeat && (changed || start !== before.start || length !== before.length))
      this.moveLoop()
    this.notify()
  }
  private get fitted() {
    return fittedRange(this.wish, this.songSteps)
  }
  /** The length of the song in sixteenths, and in whole patterns. */
  get songSteps() {
    const { length, bars } = this.project.sequence
    return length * bars
  }
  /** The clock of a song that has run for these seconds, with its earlier rounds. A
   * range joins it here as it would join a running one, so the rounds still count
   * when it is dropped again. */
  private loopFrom(run: number) {
    if (!this.repeat) return
    const from = run / sixteenth(this.project.sequence)
    const loop = new LoopClock(undefined, this.songSteps, from)
    loop.change(this.fitted, from, this.songSteps, this.bounce, this.returning)
    return loop
  }
  /** Bring the running clock to the present range and song length. The clock and
   * the place in the bar stay, so nothing starts again. */
  private updateClock(at: number) {
    const { sequence, audio } = this.project
    const { clock } = this
    const loop = clock?.loop
    if (!clock || !loop) return
    // Bars count from another place now.
    sequence.forgetPlayedBars()
    const tick = sixteenth(sequence)
    const now = (Math.max(clock.start, audio.context!.currentTime) - clock.origin) / tick
    const handover = (at - clock.origin) / tick
    const range = this.fitted
    const song = this.songSteps
    const place = loop.at(now) % song
    const end = range ? range.start + range.length : song
    // Keep the cursor where it is. Only a jump in the short booking
    // interval needs the place reached by the outgoing player at handover.
    const jump =
      loop.passAt(now) !== loop.passAt(handover) || (place < end ? end : song) - place <= handover - now
    // A resize on the way back renumbers this trip from the current step.
    // Preserve its identity unless a forward jump already came due.
    const sameTrip = loop.bounce && this.pass === loop.forwardPassAt(now)
    loop.change(range, jump ? handover : now, song, this.bounce)
    if (sameTrip) this.pass = loop.forwardPassAt(now)
    this.activeDuration = this.duration
  }
  private revokeLoop() {
    const revoked = this.cancelRecall(true)
    if (!revoked?.outgoing) return
    const { loop } = this.clock!
    if (loop) Object.assign(loop, revoked.outgoing.loop, { version: loop.version + 1 })
    this.pass = revoked.outgoing.pass
    return revoked.at
  }
  private moveLoop() {
    const { audio } = this.project
    const ctx = audio.context
    if (!ctx || !this.clock) return
    this.cancelEdit()
    // Refill any attacks between the canceled handover and its replacement.
    const revoked = this.revokeLoop()
    if (revoked !== undefined) this.refill(ctx, revoked)
    // A pending edit can share the render, but even a matching patch needs
    // a new player when its loop changes.
    const patch = this.receiverPatch()
    const fresh =
      patch !== undefined &&
      patch === this.activePatch &&
      this.rendered?.from === 0 &&
      this.playingVersion === this.project.sequence.performanceVersion
    // The clock forgets which page the bars before this had, and the notes with
    // it. Render without them too, or the loop would repeat the page before.
    this.project.sequence.forgetPlayedBars()
    if (!fresh) {
      const parts = this.liveRender(() => this.renderFrom(0))
      if (!parts) return
      this.rendered = parts
    } else {
      // A straight full-song loop has no PCM to cut. Extending the old rack
      // queue here would replay its last attack across the new loop boundary.
      if (this.bounce || this.fitted) this.bookAhead()
      this.rendered!.risen = this.risen()
      prepareTrips(this.rendered!, this.loopRange, this.bounce)
    }
    this.activePatch = patch
    // The unmuted player of a new loop must not overtake a booked crossfade.
    const at = Math.max(
      this.clock.start,
      ctx.currentTime + swapLead,
      (this.stopVoice?.change ?? 0) + crossing,
    )
    this.openingLap = 0
    // Keep the same clock object shared with MIDI, strip gates and rack.
    const { loop } = this.clock
    const outgoing = { ...this.clock, loop: loop?.copy(), pass: this.pass }
    this.updateClock(at)
    this.takeOver(this.rendered!, at, outgoing)
    this.refill(ctx, at)
    this.pass = this.passAt(at)
  }
  /** The old notes are already on their way. Leave them alone up to
   * the instant at which the replacement audio starts. */
  private refill(ctx: AudioContext, at: number, handover = false) {
    // Both queues must read the same side of a pending page turn.
    const now = ctx.currentTime
    const change = Math.max(at, now)
    const heardAt = handover ? now : change
    this.gates?.schedule(change, false, heardAt)
    this.rack?.pump(change, true, handover ? 'handover' : undefined, heardAt)
  }
  private passAt(now: number, clock = this.clock) {
    if (!clock?.loop?.jumps) return
    return clock.loop.forwardPassAt((now - clock.origin) / sixteenth(this.project.sequence))
  }
  /** Edits can remove the current lap. Keep the beat when cycling, and
   * finish a single take that now ends before its running cursor. */
  private recue(position: number, rounds = this.played, oldTempo = this.tempo) {
    if (this.state === 'stopped') return this.notify()
    const duration = this.duration
    if (!this.repeat && position >= duration && (this.playing || this.starting)) return this.stop()
    const offset = this.repeat ? position % duration : Math.min(position, duration)
    // While the output is replaced a song can get shorter than the place it had
    // reached. It goes on in its next round, as it does while it plays.
    if (this.repeat && this.reopening && !this.playing) rounds += Math.floor(position / duration)
    const ctx = this.project.audio.context
    if (!this.playing || !ctx)
      return this.moveTo(offset, rounds, this.openingLap, this.reopening, this.returning)
    this.retime(ctx, offset, rounds, oldTempo)
    this.notify()
  }
  /** A clock edit replaces the score players on the running desk. Keep
   * the mixer, its effects and the timer alive while preparing the change. */
  private retime(ctx: AudioContext, offset: number, rounds: number, oldTempo: number) {
    const { project } = this
    const { sequence } = project
    const clock = this.clock!
    const before = Math.max(this.start, ctx.currentTime)
    this.cancelEdit()
    this.revokeLoop()
    const jumping = this.repeat && (this.fitted || this.bounce)
    this.rounds = jumping ? 0 : rounds
    this.earlier = this.rounds * sequence.seconds
    this.openingLap = jumping ? 0 : Math.min(this.openingLap, sequence.lapNumber(this.earlier + offset))
    this.activePatch = this.receiverPatch()
    const parts = this.liveRender(() => this.renderFrom(this.openingLap))
    if (!parts) {
      // The rounds above already belong to the new clock, so the pause read its place from
      // a mix of both. Stay on the beat that was playing, for Play and for Shift+Space.
      this.moveTo(offset, rounds)
      this.stopPoint = offset / sixteenth(sequence)
      this.stopRounds = rounds
      return
    }
    this.keepRender(parts)
    // The old performance played throughout the render. Count those beats,
    // including a possible jump, on its clock before converting to seconds.
    this.start = Math.max(before, ctx.currentTime)
    this.returning = this.repeat && this.bounce && this.onReturn(this.start - clock.origin, oldTempo)
    const place = (at: number) => songTime(clock, { tempo: oldTempo }, at)
    const next = offset + ((place(this.start) - place(before)) * oldTempo) / this.tempo
    const duration = this.duration
    if (!this.repeat && next >= duration) return this.stop()
    if (this.repeat && !jumping && next >= duration) {
      this.rounds += Math.floor(next / duration)
      this.earlier = this.rounds * duration
    }
    this.offset = Math.max(0, next % duration)
    this.gates?.close()
    this.rack?.close()
    const playing = this.stopVoice
    const fade = this.start > clock.start
    for (const { leave } of this.retiring) leave()
    this.retiring.clear()
    this.scheduleParts(ctx, parts, this.loopFrom(this.earlier + this.offset), fade)
    const { change, swaps } = this.stopVoice!
    playing?.(fade ? crossing : 0, fade ? change : this.start, undefined, swaps)
    this.fetch(parts)
  }
  get duration() {
    return this.project.sequence.seconds
  }
  get position() {
    return this.cursor.place
  }
  private display: { start: number; frame: number; time: number } | undefined
  /** For moving playheads only. Some devices publish currentTime in blocks
   * several display frames apart. Advance through the last block at screen
   * speed, never ahead of audio or more than 50 ms behind it. Apply loops
   * and direction changes after interpolation, just as on the audio clock. */
  get displayPosition() {
    const ctx = this.project.audio.context
    if (!this.playing || !ctx) return this.position
    const frame = performance.now() / 1000
    const now = Math.max(this.start, ctx.currentTime)
    const last = this.display
    const elapsed = last ? frame - last.frame : 0
    const time =
      last && last.start === this.start && elapsed < 0.1
        ? Math.min(now, Math.max(now - 0.05, last.time + elapsed))
        : now
    this.display = { start: this.start, frame, time }
    return this.cursorAt(this.runAt(time)).place
  }
  /** The place in the song and the rounds of all of it before that, from one look at
   * the clock. A loop range has no rounds, because it starts over each time. */
  private get cursor() {
    return this.cursorAt(this.run)
  }
  private cursorAt(run: number | undefined) {
    const now = this.songAt(run)
    if (now === undefined) return { place: this.offset, rounds: this.rounds }
    if (this.audibleClock(run)?.loop?.jumps) return { place: now, rounds: 0 }
    // An edit changes the duration before its event is delivered.
    // Capture the cursor against the cycle that is still sounding.
    const { activeDuration } = this
    if (!this.repeat) return { place: Math.min(now - this.earlier, activeDuration), rounds: this.rounds }
    return { place: songPosition(now, activeDuration), rounds: Math.floor(now / activeDuration) }
  }
  /** The place in the song with all rounds of it that have played, in seconds.
   * Undefined while nothing plays. A view of the notes needs it, because the first
   * round can lack some of them. */
  get elapsed() {
    return this.songAt(this.run)
  }
  /** The seconds that this performance has run, without the jumps taken off. */
  private get run() {
    const ctx = this.project.audio.context
    if (!this.playing || !ctx) return undefined
    return this.runAt(Math.max(ctx.currentTime, this.start))
  }
  private runAt(now: number) {
    return this.earlier + this.offset + now - this.start
  }
  // Scheduling already follows the new range. Bookmarks, direction and
  // the ruler still follow the old player until the instant it hands over.
  private audibleClock(run: number | undefined) {
    const { clock, upcoming } = this
    if (clock && upcoming?.outgoing && run !== undefined && run < upcoming.at - clock.origin)
      return upcoming.outgoing
    return clock
  }
  private songAt(run: number | undefined) {
    const clock = this.audibleClock(run)
    // The tempo of the sound, not of an edit that is about to arrive.
    return clock && run !== undefined ? songTime(clock, { tempo: this.tempo }, clock.origin + run) : run
  }
  private get played() {
    return this.cursor.rounds
  }
  get step() {
    return this.project.sequence.sixteenth(this.position) + 1
  }
  /** The sixteenth of the song at the cursor, counted from 0. */
  get place() {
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
  /** A checked edit may replace the clock and score together. Keep the
   * device, meters and running timer. A normal seek would close all three.
   * `opened` says that another song takes the place of this one. It has recordings
   * of its own, so it plays on from the same beat with devices of its own. */
  revise(
    loop: boolean,
    range: StepRange | undefined,
    opened: boolean,
    apply: () => boolean,
    pingPong = false,
  ) {
    const { project } = this
    const duration = this.duration
    const previous = this.wish
    const { scene } = project
    const going = opened && (this.playing || this.starting)
    const signal = this.startSignal
    if (opened) this.halt(this.position, this.state !== 'stopped')
    this.revising = true
    try {
      if (!apply()) return false
    } finally {
      this.revising = false
    }
    project.clips.events.dispatchEvent(new Event('stop-preview'))
    const { sequence, audio } = project
    const changed =
      this.repeat !== loop ||
      (loop && this.bounce !== pingPong) ||
      this.tempo !== sequence.tempo ||
      this.barLength !== sequence.length ||
      duration !== this.duration
    // Read the running position on the old clock. An edit to tempo preserves
    // the beat, even when validating the score took more than one frame.
    const oldTempo = this.tempo
    const cue = (this.position * oldTempo) / sequence.tempo
    const { played } = this
    this.tempo = sequence.tempo
    this.span = sequence.seconds
    this.barLength = sequence.length
    this.chosenBars = sequence.chosenBars
    this.repeat = loop
    this.bounce = pingPong
    if (opened || !loop || !pingPong) this.returning = false
    this.wish = range
    // Shift+Space goes back to where this song stopped, never to a place in another one.
    // Undo past Open and Swap back together stays in the same song, which keeps its place.
    if (project.scene !== scene) this.stopPoint = undefined
    // A single take that now ends before its cursor is over, as it is after a direct edit.
    if (!loop && cue >= this.duration && (going || this.playing || this.starting)) {
      this.stop()
      return true
    }
    const ctx = audio.context
    // A shorter song wraps the cue even on a fresh Play or seek. Only a
    // running performance or a replacement output has played the skipped bars.
    const rest = cue % this.duration
    const rounds = played + (this.playing || this.reopening ? Math.floor(cue / this.duration) : 0)
    if (!this.playing || !ctx) {
      // A song that is about to sound starts over on its new clock.
      if (changed && this.starting) this.moveTo(rest, rounds, this.openingLap, this.reopening, this.returning)
      else if (changed) this.offset = loop ? rest : Math.min(cue, this.duration)
    } else if (changed) this.retime(ctx, rest, rounds, oldTempo)
    else {
      this.edited(new Event('change'))
      if (loop && (previous?.start !== range?.start || previous?.length !== range?.length)) this.moveLoop()
    }
    // Another song begins with its first round.
    if (opened) this.openingLap = sequence.lapNumber(this.offset)
    this.notify()
    if (going) void this.play(signal)
    return true
  }
  private edited = (event: Event) => {
    if (this.revising) return
    if (event instanceof AudioRoutingChange) {
      // A mixer edge can make an armed capture feed its own input.
      const ctx = this.project.audio.context
      if (ctx) this.refreshRack(ctx)
      return
    }
    const { sequence } = this.project
    const { tempo, length, chosenBars } = sequence
    const changedBars = this.chosenBars !== chosenBars
    this.chosenBars = chosenBars
    if (this.tempo !== tempo || this.barLength !== length) {
      this.span = sequence.seconds
      const oldTempo = this.tempo
      const cue = (this.position * oldTempo) / tempo
      // Count the rounds while the clock still has the tempo they were played in.
      const { played } = this
      this.tempo = tempo
      this.rebar(length)
      this.recue(cue, played, oldTempo)
      return
    }
    if (this.span !== sequence.seconds) {
      // The song became longer or shorter by whole bars.
      this.closeWorkers()
      const { place: cue, rounds } = this.cursor
      this.span = sequence.seconds
      if (!this.playing || !this.repeat) return this.recue(cue, rounds)
      // A Bars choice keeps the playhead. A pattern growing in Auto keeps
      // the clock so sounding notes and scheduled releases stay continuous.
      if (changedBars && rounds && !this.clock?.loop?.jumps)
        return this.recue(cue, rounds + Math.floor(cue / this.span))
      // A selected range changes the loop version. Extend both queues while
      // the outgoing clock still knows its jumps.
      if (this.clock?.loop && (!this.clock.loop.straight || this.fitted || this.bounce)) this.bookAhead()
      this.updateClock(Math.max(this.start, this.project.audio.context!.currentTime))
      this.notify()
    }
    if (!this.playing) return
    // A rack control can still change a pending attack right up to its
    // onset. Only a new score has to wait for the replacement players.
    const context = this.project.audio.context
    const notes = this.playingVersion !== sequence.performanceVersion
    if (context && !notes) this.rack?.pump(context.currentTime, true)
    // A generator placed in the chain reports a score edit instead of
    // generator-recall. Its deadline still rules out a background render.
    if (this.renderingEdit && (sequence.recallQueued || this.playsSilenced())) this.closeWorkers()
    if (this.pending !== undefined || this.renderingEdit) {
      if (this.unplaced) this.unplaced.again = true
      return
    }
    // The gesture and worker setup can stall the page before renderFrom
    // gets to warn the rack. Cover this gap once per batch of score edits.
    if (notes && context && this.rendersAudio) this.rack?.beforeEdit()
    // Keep the booked page until its replacement is ready. The planner
    // can collect notes earlier on a responsive output. A fader sweep
    // still gets two ticks and the handover keeps its full audio lead.
    this.pending = window.setTimeout(
      this.applyEdit,
      (notes && context ? this.planner.editDelay(playbackBatch(context)) : 2 * swapLead) * 1000,
    )
  }
  private readonly applyEdit = () => {
    const ctx = this.project.audio.context
    if (this.playing && ctx) {
      const now = ctx.currentTime
      this.takeBooked(now)
      // Too late to take over before that bar. Let the page turn first.
      const wait = this.upcoming ? this.upcoming.at - now : Infinity
      if (wait < editLead(ctx) + crossing) {
        this.pending = window.setTimeout(this.applyEdit, Math.ceil(wait * 1000))
        return
      }
      // No tick turns a page while a note edit waits. Read the one that is due.
      if (!this.upcoming?.outgoing) this.turnPages(Math.max(now, this.start))
    }
    this.pending = undefined
    this.renderEdit()
  }
  private renderEdit(ready?: { input: StaticInput; sound: EditedSound }, channels: RenderedPart[] = []) {
    // A worker handover can still render other instruments locally.
    // A failed voice must retire the old score on either path.
    this.liveRender(() => this.renderLatest(ready, channels))
  }
  private renderLatest(
    ready: { input: StaticInput; sound: EditedSound } | undefined,
    channels: RenderedPart[],
  ) {
    const { sequence, audio, receiver } = this.project
    const ctx = audio.context
    if (!this.playing || !ctx || !this.clock) return
    // Mixer moves stay on the running graph without restarting the synth.
    const patch = this.receiverPatch()
    if (
      patch !== undefined &&
      this.activePatch === patch &&
      this.playingVersion === sequence.performanceVersion &&
      !this.missing
    )
      return
    const clock = this.clock
    const current = this.rendered
    const loop = this.repeat || this.earlier + this.duration > this.span
    // The independent channel renderer has no clock, selected-bar history,
    // receiver signal or gate state. Keep those paths with the transport.
    const independent =
      current &&
      !this.gated &&
      !this.upcoming &&
      !sequence.recallQueued &&
      !sequence.hasPlayedBars() &&
      current.attacks.score.seconds === sequence.seconds
    let prepared = false
    if (independent && this.channels.available) {
      let revision = sequence.performanceVersion
      // Only level and pan may have changed since the last installed pass.
      // The original instrument clocks and traces on this desk remain valid.
      const mixOnly =
        current.score === sequence &&
        current.noteVersion === sequence.noteVersion &&
        current.tuning === receiver.tuning &&
        current.loop === loop &&
        !receiver.channel &&
        !this.bounce &&
        !this.fitted
      const plan = () =>
        planChannelEdits(
          this.project,
          loop,
          [...channels, ...this.away, ...current.voices],
          mixOnly ? current.voices : undefined,
          // The first delay can split a previously uniform loop. Let workers
          // prepare its steady pass even before we have a saved one. The
          // transport still renders the opening and checks each pass's key.
          loop ? (current.singles ?? []) : undefined,
        )
      const { jobs, cached } = plan()
      prepared = cached && channels.length > 0 && !this.bounce && !this.fitted
      const finish = (parts: RenderedPart[]) => {
        // Replace only completed channels. Recalculate signatures on return
        // before accepting any of them, even after an undo or a second edit.
        const rest = channels.filter(old => !parts.some(part => part.channel === old.channel))
        this.renderEdit(ready, [...parts, ...rest])
      }
      const tuning = receiver.tuning
      const stale = () => sequence.performanceVersion !== revision || receiver.tuning !== tuning
      // A long instrument can outlast several gestures. Keep other lanes
      // working on the latest mix without publishing a partial revision.
      const refresh = () => {
        if (
          !mixOnly ||
          current !== this.rendered ||
          this.clock !== clock ||
          this.upcoming ||
          this.gated ||
          this.bounce ||
          this.fitted ||
          receiver.channel ||
          receiver.tuning !== tuning ||
          sequence.noteVersion !== current.noteVersion ||
          sequence.recallQueued ||
          sequence.hasPlayedBars()
        )
          return
        revision = sequence.performanceVersion
        return plan().jobs
      }
      if (
        this.channels.render(jobs, finish, undefined, stale, {
          refresh,
          matches: (before, after) => before.signature === after.signature,
        })
      ) {
        // A refused clone can pause synchronously and retire this clock.
        if (!this.playing || this.clock !== clock) return
        // Let the musician hear a continuous dial sweep while its last
        // turn is rendering. Never preview across a note or routing edit.
        const turn = channels[0]
        if (
          turn &&
          !current.last &&
          channels.length === 1 &&
          jobs.length === 1 &&
          jobs[0]!.channel === turn.channel &&
          !ready &&
          !this.bounce &&
          sequence.turningSince(turn.channel, current.revision)
        ) {
          // Its first sound can still be missing when the dial already moves.
          const others = current.voices.filter(p => p.source !== 'Synth' || p.channel !== turn.channel)
          unpack([turn])
          const missing = new Set([...current.missing].filter(channel => channel !== turn.channel))
          const preview = { ...current, voices: [...others, turn], missing, risen: this.risen() }
          if (this.repeat && this.fitted) prepareTrips(preview, this.loopRange, false)
          this.installEdit(ctx, preview)
        }
        return
      }
    }
    let voice: RenderedPart | undefined
    if (
      independent &&
      this.edits.available &&
      receiver.channel &&
      patch !== undefined &&
      sequence.laps(() => null, 0, 1).length === 1
    ) {
      const input = receiverInput(this.project, loop, sequence.midiSchedule())
      if (input && !cachedReceiver(current.voices, receiver.channel, input)) {
        // Re-read the live score on completion. While the worker was busy
        // only the latest gesture matters, and an undo can reuse the old voice.
        if (ready && sameFields(ready.input, input)) {
          voice = editedReceiver(input, ready.sound)
        } else {
          const finish = (sound?: EditedSound) => this.renderEdit(sound && { input, sound }, channels)
          if (this.edits.render(this.project, input, finish)) {
            const old = current.voices.find(
              part => part.source === 'Wf33' && part.channel === receiver.channel,
            )
            const before = old && receiverInputs.get(old)
            if (
              ready &&
              before &&
              this.playing &&
              this.clock === clock &&
              !this.bounce &&
              !this.fitted &&
              !channels.length &&
              current.revision === sequence.performanceVersion &&
              sameSweep(before, ready.input) &&
              sameSweep(ready.input, input)
            ) {
              const turn = editedReceiver(ready.input, ready.sound)
              const voices = current.voices.map(part => (part === old ? turn : part))
              this.activePatch = ready.input.patch
              this.installEdit(ctx, { ...current, voices })
            }
            return
          }
        }
      }
    }
    this.activePatch = patch
    // Workers supply audio only. One handover books the matching
    // voices, gates and rack on the transport's audio clock.
    const before = ctx.currentTime
    const lap = this.firstLap(Math.max(before, clock.start))
    const started = performance.now()
    const parts = this.renderFrom(lap, voice ? [voice, ...channels] : channels, prepared)
    // Firefox can expose one audio time for the whole task, even when
    // rendering the edit took seconds. Give the device a turn to publish
    // its new time. Wall time only detects a stall, it never dates a note.
    if (independent && ctx.currentTime === before && performance.now() - started >= swapLead * 1000) {
      const timer = window.setTimeout(() => {
        if (this.pending !== timer) return
        this.pending = undefined
        const again = this.unplaced?.again
        this.unplaced = undefined
        if (!this.playing || this.clock !== clock || audio.context !== ctx) return
        if (
          parts.revision !== sequence.performanceVersion ||
          this.activePatch !== patch ||
          this.receiverPatch() !== patch ||
          this.upcoming ||
          sequence.recallQueued ||
          this.gated
        ) {
          this.activePatch = undefined
          return this.applyEdit()
        }
        this.liveRender(() => this.placeEdit(ctx, parts))
        // A modulated patch has no identity to compare, and a new tuning leaves the
        // score as it was. Place this edit first, so that a long gesture stays audible.
        if (again) this.edited(new Event('change'))
      }, 0)
      this.pending = timer
      this.unplaced = { again: false }
      return
    }
    if (!this.takeBooked(ctx.currentTime)) return this.placeEdit(ctx, parts)
    // The page turned during a slow render, and these parts still have the
    // one before. Put the edit on the page that plays now.
    this.activePatch = undefined
    this.edited(new Event('change'))
  }
  /** An edit close to a page turn changes the next page too. Render that one before its
   * booking goes. If it were to miss the bar line after that, the page that plays now
   * would come back for the downbeat. */
  private placeEdit(ctx: AudioContext, parts: ReturnType<typeof renderParts>) {
    const booked = this.upcoming
    const turn = booked?.outgoing ? undefined : this.nextTurn()
    // A page that was queued in the last moment has no booking to keep, and no time.
    if (!turn || (!booked && turn.at - ctx.currentTime < editLead(ctx) + crossing))
      return this.installEdit(ctx, parts)
    // The rack sends most notes just 80 ms ahead, and two renders in a row can take longer.
    // Let it go on with the ones from before the edit. They fit only a song of that length.
    if (this.attacks?.score.seconds === this.project.sequence.seconds)
      this.rack?.pump(ctx.currentTime, false, { recallAt: Infinity })
    const page = this.renderPage(turn, [...parts.voices, ...(booked?.parts.voices ?? [])])
    const now = ctx.currentTime
    const swap = this.handover(now + editLead(ctx), parts.attacks)
    if (!page || swap.at < turn.at) this.installEdit(ctx, parts, swap)
    else if (now < turn.at) {
      // Too late to cross over before the bar. The edit arrives with the page.
      this.cancelRecall()
      this.refill(ctx, turn.at, true)
    } else this.takeBooked(now)
    if (page) this.bookPage(ctx, turn.at, page)
  }
  private installEdit(
    ctx: AudioContext,
    parts: ReturnType<typeof renderParts>,
    { at, cross } = this.handover(ctx.currentTime + editLead(ctx), parts.attacks),
  ) {
    const { audio } = this.project
    const clock = this.clock!
    this.cancelRecall(true)
    const playing = this.stopVoice
    const refresh = startParts(audio, ctx, parts, clock.start, clock, { running: playing, change: at, cross })
    playing?.(cross, refresh.change, this.retiring, refresh.swaps)
    this.stopVoice = refresh
    this.keepRender(parts)
    this.refill(ctx, at, true)
    this.fetch(parts)
  }
  /** The first moment from `now` on at which the players of an edit can take over, and
   * how long they may take. An attack inside the fade would sound in part from both,
   * while the gates and the rack play one of them. So the fade has to fall between
   * two attacks of the notes that go and of the ones that come. */
  private handover(now: number, next: Attacks): { at: number; cross: number } {
    const { sequence } = this.project
    const clock = this.clock!
    if (now <= clock.start) return { at: clock.start, cross: crossing }
    // The players of the last edit may still be waiting for their own turn.
    const first = Math.max(now, (this.stopVoice?.change ?? 0) + crossing)
    // With no rendered audio on either side there is nothing to fade.
    // Keep the full lead and the previous booking, and take the page on time.
    if (
      next.silent &&
      !this.stopVoice?.routes.size &&
      sequence.recallQueued &&
      this.nextDownbeat(first).at <= first + crossing
    )
      return { at: first, cross: crossing }
    // Notes can follow each other without a gap, so do not look further than four more
    // tries, 32 ms, in any case. The rack has booked its pulses 80 ms ahead, at most two
    // ticks ago, and must not run dry.
    const stride = crossing + declick
    const last = first + 4 * stride
    // Include the first sample of an attack.
    const sample = 1 / rate
    const from = first - sample
    const to = last + crossing
    // Devices with a rhythm of their own can start a sound on any sixteenth.
    const steps = Array.from({ length: sequence.length * sequence.bars }, (_, i) => sequence.stepTime(i))
    const attacks: number[] = []
    for (const read of [this.attacks, next, { laps: [steps], from: 0, score: sequence }]) {
      if (!read) continue
      for (const { lap, base, from: opens, to: ends } of soundingLaps(clock, read.score, from, to))
        for (const at of read.laps[Math.max(0, Math.min(lap - read.from, read.laps.length - 1))]!)
          if (at >= opens && at < ends && base + at >= from && base + at <= to) attacks.push(base + at)
    }
    return this.planner.handover(attacks, first, stride, crossing, sample)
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
    this.gated = !!this.project.gateRouting().size
    this.playingVersion = parts.revision
    this.attacks = parts.attacks
    const { background, missing } = parts
    this.missing = missing.size ? background : undefined
    if (background && !missing.size) this.away = background.kept
    this.rendered = this.project.sequence.hasPlayedBars() ? undefined : parts
  }
  private disconnected() {
    const { context } = this.project.audio
    const reason = context && speakerFailure(context)
    this.pause()
    this.error = reason ?? 'Playback device disconnected'
    this.notify()
  }
  private tick = () => {
    const { audio } = this.project
    if (!this.playing) return
    if (!audio.context || audio.context.state === 'closed' || audio.lost) return this.disconnected()
    // Without its processor a Gate passes what it held back and a room is silent. Pause
    // instead. The pause closes the output, so the next Play builds the processor anew.
    const { missing } = audio
    if (missing) return this.renderFailed(unavailableInsert(this.project, missing.device, missing.id))
    const t = this.position
    if (!this.repeat && t >= this.duration) {
      this.stop()
      return
    }
    this.takeBooked(audio.context.currentTime)
    // Do not publish edited notes to any one queue ahead of the others.
    // A continuous fader move must still let every queue refill.
    if (this.renderingEdit && this.editingNotes) {
      // Refill from the committed rack plan even if synthesis takes many ticks.
      this.rack?.pump(audio.context.currentTime, false, { recallAt: Infinity })
      this.channels.wake()
      // Worker setup or a failed post can pause the transport synchronously.
      if (!this.playing) return
    } else if (!this.editingNotes && !this.upcoming?.outgoing) {
      this.turnPages(Math.max(audio.context.currentTime, this.start))
      this.gates?.schedule()
      this.prepareRecall()
      this.placeFetched()
      if (!this.playing) return
      this.rack?.pump(audio.context.currentTime)
    }
    const now = audio.context.currentTime
    this.project.update(t, Math.max(0, now - this.previous))
    this.previous = now
    this.dispatchEvent(new Event('tick'))
  }
  /** Apply the recalls that are due on this bar. */
  private turnPages(now: number) {
    const { sequence } = this.project
    const outgoing = this.upcoming && now < this.upcoming.at ? this.upcoming.outgoing : undefined
    const clock = outgoing ?? this.clock!
    const { loop } = clock
    const returning = loop?.bounce && this.onReturn(now - clock.origin)
    const pass = this.passAt(now, clock)
    const previous = outgoing ? outgoing.pass : this.pass
    const jumped = pass !== undefined && previous !== undefined && pass !== previous
    if (outgoing) outgoing.pass = pass
    else this.pass = pass
    if (jumped) {
      sequence.forgetPlayedBars(true)
      sequence.advanceGenerators(0)
    }
    // A backward step can look like a wrap to a generator waiting for zero.
    if (returning) return
    const place = songTime(clock, sequence, now)
    sequence.advanceGenerators(place, true)
    if (!loop?.jumps && !sequence.hasPlayedBars(sequence.lapNumber(place))) sequence.forgetPlayedBars()
  }
  async play(signal?: AbortSignal) {
    if (signal?.aborted || this.closed || this.playing || this.starting) return
    if (this.offset >= this.duration) this.offset = this.rounds = 0
    if (this.project.clips.playbackContext())
      this.project.clips.events.dispatchEvent(new Event('stop-preview'))
    this.state = 'starting'
    this.startSignal = signal
    this.error = ''
    const ticket = ++this.ticket
    const { audio } = this.project
    // A cancelled remote start must never pause a newer local Play.
    const cancel = () => {
      if (ticket === this.ticket && this.starting) this.pause()
    }
    signal?.addEventListener('abort', cancel, { once: true })
    try {
      this.notify()
      if (ticket !== this.ticket) return
      // A stopped controller session uses this same mixer. Drain any live
      // take on that context before building the scheduled song graph.
      closeLiveMonitor(this.project)
      await audio.resume()
      if (ticket !== this.ticket) return
      const ctx = audio.context
      if (!ctx || ctx.state === 'closed' || audio.lost) return this.disconnected()
      // A recorder, processor or speaker change may never settle after
      // device loss. The playback timer only takes over after the cue.
      let finish!: () => void
      const lost = new Promise<void>(done => {
        finish = done
      })
      const failed = () => {
        if (ticket === this.ticket && this.starting) this.disconnected()
        finish()
      }
      const changed = () => {
        if (ctx.state === 'closed') failed()
      }
      const release = onSpeakerFailure(ctx, failed)
      ctx.addEventListener?.('error', failed)
      ctx.addEventListener?.('statechange', changed)
      try {
        await Promise.race([this.prepareStart(ctx, ticket), lost])
      } finally {
        release()
        ctx.removeEventListener?.('error', failed)
        ctx.removeEventListener?.('statechange', changed)
      }
    } catch (error) {
      if (ticket !== this.ticket) return
      // A refused speaker has played nothing. Keep the place and the rounds of a paused
      // song for the Play after it is back.
      const { context } = audio
      if (context && speakerFailure(context)) this.pause()
      else this.stop()
      this.error = (error as Error).message
      this.notify()
    } finally {
      signal?.removeEventListener('abort', cancel)
    }
  }
  private async prepareStart(ctx: AudioContext, ticket: number) {
    const { audio } = this.project
    // On the very first Play the processors still have to load, for the
    // settings that a route or lane has at this place in the song.
    const plans = () => movingEQCandidates(this.project.frame(this.offset, false, true))
    const eqs = () => processors(plans()) > 0 && bandsReady(ctx, plans)
    // Only a pending recording needs a processor ready before the cue.
    // The recorder owns its errors. Ordinary playback does no extra work.
    let prepared = this.prepareRecording
    const loadedEQ = prepared ? (await Promise.all([eqs(), prepared(ctx)]))[0] : await eqs()
    if (ticket !== this.ticket) return
    const { sequence } = this.project
    const { reopening } = this
    this.earlier = this.rounds * sequence.seconds
    const run = this.earlier + this.offset
    if (!reopening) sequence.forgetPlayedBars()
    let loop: LoopClock | undefined
    let place = run
    let wish: StepRange | undefined
    let bounce: boolean
    let opening: number
    let parts: ReturnType<typeof renderParts>
    let initial = this.away
    // The loop can move while the notes are made ready. Then others are next.
    do {
      wish = this.wish
      bounce = this.bounce
      loop = this.loopFrom(run)
      place = songTime({ origin: 0, loop }, sequence, run)
      if (!loop?.bounce || !loop.stretch(loop.passAt(run / sixteenth(sequence))).returning)
        sequence.advanceGenerators(place, reopening)
      if (ticket !== this.ticket) return
      const ready = prepareRack(this.project, ctx, run, () => ticket === this.ticket, loop)
      if (ready) {
        // Stay silent meanwhile. The real window opens once the clock is set.
        audio.playbackWindow(undefined)
        await ready
        if (ticket !== this.ticket) return
      }
      // These renderers own separate workers. Start both before waiting
      // for either and publish only after checking the shared Play ticket.
      const repeats = this.repeat || this.earlier + this.duration > this.span
      const retained: RenderedPart[] = []
      let channels: Promise<RenderedPart[]> | undefined
      let receiver: Promise<EditedSound | undefined> | undefined
      let input: StaticInput | undefined
      if (this.channels.available && !sequence.hasPlayedBars()) {
        const jobs = channelJobs(this.project, repeats, initial, retained)
        if (jobs.length) {
          audio.playbackWindow(undefined)
          channels = new Promise(resolve => {
            if (!this.channels.render(jobs, resolve, () => resolve([]))) resolve([])
          })
          if (ticket !== this.ticket) return
        }
      }
      if (
        this.edits.available &&
        this.project.receiver.channel &&
        !sequence.hasPlayedBars() &&
        sequence.laps(() => null, 0, 1).length === 1
      ) {
        const request = receiverInput(this.project, repeats, sequence.midiSchedule())
        if (request) {
          const prior = cachedReceiver(initial, request.voice.channel, request)
          if (prior) retained.push(prior)
          else {
            input = request
            receiver = new Promise(resolve => {
              const cancelled = () => resolve(undefined)
              if (!this.edits.render(this.project, request, resolve, cancelled)) cancelled()
            })
          }
        }
      }
      initial = retained
      if (channels || receiver) {
        const [voices, sound] = await Promise.all([channels, receiver])
        if (ticket !== this.ticket) return
        if (voices) initial.push(...voices)
        if (input && sound) initial.push(editedReceiver(input, sound))
      }
      if (loadedEQ || ready || channels || receiver || prepared || this.prepareRecording) {
        // The recorder alone can delay Play. While any load finishes the
        // speaker, selected take or moving bands may change again.
        while (ticket === this.ticket) {
          // Record may have been pressed (or cancelled and pressed again)
          // while Play was loading. Let that input join the same cue.
          if (prepared !== this.prepareRecording) {
            prepared = this.prepareRecording
            if (prepared) await prepared(ctx)
            if (ticket !== this.ticket) return
          }
          await speakerReady(ctx)
          if (ticket !== this.ticket) return
          const take = prepareRackTake(this.project)
          if (take) await take
          else if (!(await eqs()) && prepared === this.prepareRecording) break
        }
      }
      if (ticket !== this.ticket) return
      const lap = sequence.lapNumber(place)
      opening = loop?.jumps ? 0 : Math.min(this.openingLap, lap)
      // Past a page turn only the last cycle before a new output still rings.
      const paged = reopening && !loop?.jumps && sequence.hasPlayedBars()
      parts = this.renderFrom(paged ? Math.max(opening, lap - 1) : opening, initial)
      // Laps with notes of their own are known only now. The song can change while a
      // worker plays them, so go round once more. What is there already is used again.
      const { background, missing } = parts
      if (background && missing.size) {
        audio.playbackWindow(undefined)
        const voices = await new Promise<RenderedPart[]>((resolve, reject) => {
          // Another length of the song closes the workers. The next round asks for that.
          const closed = () => resolve([])
          if (!this.channels.render(background.jobs, resolve, closed))
            reject(Error('The instruments could not be rendered'))
        })
        if (ticket !== this.ticket) return
        this.away = [...voices, ...background.kept]
      }
    } while (wish !== this.wish || bounce !== this.bounce || parts.missing.size)
    this.activePatch = this.receiverPatch()
    this.openingLap = opening
    // Device loss during recorder or processor preparation can leave
    // a resolved start on a dead clock. Keep the cue for the next Play.
    if (ticket !== this.ticket) return
    if (ctx !== audio.context || ctx.state === 'closed' || audio.lost) return this.disconnected()
    this.keepRender(parts)
    this.scheduleParts(ctx, parts, loop)
    if (ticket !== this.ticket) return
    this.startSignal = undefined
    this.state = 'playing'
    this.timer = window.setInterval(this.tick, 16)
    this.notify()
  }
  /** Schedule from the current offset on the existing audio clock. */
  private scheduleParts(
    ctx: AudioContext,
    parts: ReturnType<typeof renderParts>,
    loop: LoopClock | undefined,
    fade = false,
  ) {
    const { audio } = this.project
    const { ticket } = this
    const opening = this.starting
    // Build the cold graph behind a closed output. Its first pulse, the
    // gates and every player share one cue. Edits retain their old timeline.
    if (opening) audio.playbackWindow(undefined)
    let scheduled: PlaybackClock | undefined
    const cue = () => {
      if (scheduled) return scheduled
      if (ticket !== this.ticket) throw new DOMException('Play cancelled', 'AbortError')
      if (opening) {
        // Allow a full device clock advance during dispatch and one tick
        // to refill. Small outputs keep the familiar 55 ms lead.
        this.previous = ctx.currentTime
        this.start = this.previous + Math.max(0.055, playbackBatch(ctx) + 0.016)
      }
      const origin = this.start - this.earlier - this.offset
      this.activeDuration = this.duration
      const end = this.repeat ? Infinity : this.start - this.offset + this.activeDuration
      scheduled = { start: this.start, origin, end, loop }
      this.clock = scheduled
      this.pass = this.passAt(this.start)
      audio.playbackWindow(this.start, end)
      return scheduled
    }
    // Worked out only for an effect that asks for it.
    const from = this.offset
    this.project.inserts.clock(ctx).wait = (strip, index, waits) =>
      mixWait(
        this.project.frame(from, false, true),
        songRouting(this.project),
        strip,
        index,
        ctx.sampleRate,
        !!ctx.audioWorklet,
        waits,
      )
    this.project.update(this.offset, 0, opening ? () => cue().origin : cue().origin)
    if (ticket !== this.ticket) return
    // A host without a studio pulse clock reaches its first cue here.
    const clock = cue()
    const { origin, end } = clock
    this.planner.reset()
    this.gates = new MidiGates(this.project, audio, ctx, origin, this.start, end, loop, this.planner)
    this.stopVoice = startParts(audio, ctx, parts, this.start, clock, { fade, hold: this.stopVoice })
    this.rack = startRack(
      this.project,
      audio,
      ctx,
      this.start,
      origin,
      end,
      end,
      loop,
      undefined,
      this.planner,
      opening,
    )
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
      this.moveTo(
        this.stopPoint * sixteenth(this.project.sequence),
        this.stopRounds,
        this.stopLap,
        false,
        this.stopReturning,
      )
    void this.play()
  }
  private markStop() {
    // A turn can happen between two reads of currentTime. Capture the cue and
    // its direction together for both Pause and the Shift+Space bookmark.
    const run = this.run
    const { place, rounds } = this.cursorAt(run)
    const returning = this.onReturn(run)
    if (this.playing || this.resuming) {
      this.stopPoint = place / sixteenth(this.project.sequence)
      this.stopRounds = rounds
      this.stopLap = this.openingLap
      this.stopReturning = returning
    }
    return { place, rounds, returning }
  }
  /** `reopening` says that only the output is replaced and the song goes on. */
  private halt(offset: number, paused: boolean, rounds = 0, reopening = false, returning = false) {
    this.returning = paused && this.repeat && this.bounce && returning
    this.ticket++
    this.startSignal = undefined
    clearInterval(this.timer)
    this.cancelEdit()
    delete this.clock
    this.cancelRecall(true)
    this.stopVoice?.()
    this.stopVoice = undefined
    // A live key can keep the mixer open, so what still fades has to end here.
    for (const { drop } of this.retiring) drop()
    this.retiring.clear()
    this.rendered = undefined
    this.missing = undefined
    this.pass = undefined
    // The bars before a new output can still ring.
    if (!reopening) this.project.sequence.forgetPlayedBars()
    this.rack?.close()
    this.rack = undefined
    this.planner.reset()
    this.gates?.close()
    this.gates = undefined
    closeLiveMonitor(this.project)
    this.project.audio.close()
    this.state = paused ? 'paused' : 'stopped'
    this.offset = offset
    this.rounds = rounds
    if (!paused) this.openingLap = 0
    this.earlier = 0
    this.reopening = reopening
    this.resuming = false
    this.project.update(offset, 0)
    this.notify()
  }
  pause = () => {
    const { place, rounds, returning } = this.markStop()
    this.halt(place, true, rounds, false, returning)
  }
  stop = () => {
    this.markStop()
    this.project.clips.events.dispatchEvent(new Event('stop-preview'))
    this.project.clips.stop()
    this.halt(0, false)
  }
  /** Go to a place in the song. It plays from there like a song that starts there. */
  seek = (seconds: number) => this.moveTo(seconds, 0, this.project.sequence.lapNumber(seconds))
  // A clock edit during an output change continues the same performance.
  // A seek or a new Play forgets the generator pages that played earlier.
  private moveTo(
    seconds: number,
    rounds = 0,
    opening = this.openingLap,
    reopening = false,
    returning = false,
  ) {
    if (!Number.isFinite(seconds)) throw RangeError('Invalid position')
    const playing = this.playing || this.starting
    const resuming = this.playing || this.resuming
    const signal = this.startSignal
    this.openingLap = opening
    this.halt(Math.max(0, Math.min(this.duration, seconds)), true, rounds, reopening, returning)
    this.resuming = resuming
    if (playing) void this.play(signal)
  }
  close() {
    if (this.closed) return
    this.closed = true
    this.stop()
    musicOutput.removeEventListener('change', this.outputChanged)
    musicOutput.removeEventListener('speaker', this.speakerChosen)
    this.project.sequence.removeEventListener('before-clock', this.reserveRack)
    this.project.sequence.removeEventListener('change', this.invalidateNotes)
    this.project.sequence.removeEventListener('generator-recall', this.recallEdited)
    this.project.removeEventListener('gate-change', this.gatesChanged)
    this.project.removeEventListener('change', this.edited)
  }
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
  const song = new MusicProject()
  // Every part below can then be copied whatever the tracks are.
  song.prepareTracks()
  const { sequence, receiver } = song
  const data = project.describe()
  song.copies = data.copies
  song.constellation = structuredClone(data.constellation)
  if (song.constellation.glaciermill?.patch.take) copyGrab(project.scene, song.scene)
  copyReels(project.scene, song.scene)
  copyHeldSounds(project.scene, song.scene)
  song.placements.restore(data.devices)
  song.restoreReturns(project.returnLanes)
  song.replaceSubmix(data.submix, data.sendModes, project.stripFeeds)
  // Freeze held generator buttons and channel controllers at the same instant.
  sequence.replaceFrom(project.sequence, [], true)
  for (const [i, bus] of data.audioTo.entries()) song.routeAudio(i + 1, bus)
  for (const port of data.inputs) song.receive(port.id, port.channel)
  receiver.tuneA(project.receiver.tuning)
  receiver.setScene(project.performance)
  return song
}

/** All channels that sound gets to from these, themselves included. */
function spread(starts: Iterable<ChannelId>, next: (id: ChannelId) => readonly ChannelId[]) {
  const found = new Set(starts)
  for (const id of found) for (const to of next(id)) found.add(to)
  return found
}

/** Close every way to Main but that of one strip and of what is mixed into
 * it. The others keep playing, so whatever follows their level still does.
 *
 * `printed` names all strips of a set that get a file, which add up to the mix.
 * Every way of a sound to Main is then in one file only. It belongs to the last
 * strip on it that listens to another one, or else to the strip where the sound
 * starts. A track without a file belongs to the first group with one.
 *
 * Some effects also make sound by themselves, such as a recorded take. `passing` names
 * the places whose effects leave that out here, as it is in another file. */
export function onlyStrip(song: MusicProject, bus: Bus, printed?: ReadonlySet<Bus>) {
  const paths: { [id in Bus]?: Submix[id] } = { ...song.submix }
  const closed: Partial<Settings> = {}
  let returns = song.returnLanes
  // The cycle check omits delayed sends between returns. A stem needs those paths too.
  const graph = returnGraph(returns)
  const lanes = song.returns
  // A send at the bottom stop can still open later in this file. Keep its
  // receiving strip ready for those notes, with its own sources isolated.
  const { routes, macroMap, octopus } = song.settings
  const moving = new Set<string>(Object.keys(routes))
  for (const { targets } of [...macroMap, octopus]) for (const { key } of targets) moving.add(key)
  if (song.sequence.hasAutomation)
    for (const n of song.tracks.midi) {
      const pattern = song.sequence.pattern(n)
      if (pattern.on && song.sequence.pxEnabled(n) && song.sequence.enabled(n))
        for (const lane of pattern.lanes) if (!lane.muted) moving.add(lane.key)
    }
  const sends = (from: Bus | ReturnId) =>
    lanes
      .filter(
        to =>
          song.sendLevel(from, to) > -60 ||
          (isStudioReturn(to) && !isReturnId(from) && moving.has(mixKey(from, studioReturns[to]))),
      )
      .map(to => song.returnChannel(to))
  const strips = mixerBuses.map(({ id }) => id).filter(id => !returnOn(returns, id))
  const ways = new Map<ChannelId, readonly ChannelId[]>()
  for (const id of strips) ways.set(id, directOutputs(id, song.submix, {}, graph, sends))
  for (const lane of lanes) {
    const id = song.returnChannel(lane)
    ways.set(id, [...directOutputs(id, song.submix, {}, graph, sends), ...sends(lane)])
  }
  const channels = [...ways.keys()]
  const next = (id: ChannelId) => ways.get(id) ?? []
  const feeds: { [id in Bus]?: StripFeeds[id] } = { ...song.stripFeeds }
  const back = (to: ChannelId) =>
    channels.filter(id => next(id).includes(to) || song.stripFeeds[to as Bus]?.bus === id)
  /** The strips that are in this file with all that they play. */
  const tracksOf = (file: Bus) =>
    strips.filter(id => {
      let at: Submix[Bus] = id
      while (at && at !== 'sends' && at !== file && !printed?.has(at)) at = song.submix[at]
      return at === file
    })
  /** All that plays into the taps of these strips. */
  const heardBy = (own: readonly Bus[]) =>
    spread(
      own.flatMap(id => song.stripFeeds[id]?.bus ?? []),
      back,
    )
  // A return has no file. What an effect plays by itself there is in the file of the track
  // that the return plays into, or else in the first. The return only runs while something
  // sends to it. That file needs these sends too, and cannot listen to a strip that has one.
  const files = [...(printed ?? [])]
  const lent = lanes.map(id => song.returnChannel(id))
  const homes = new Map<ChannelId, { file: Bus; open: Set<ChannelId> }>()
  for (const lane of files.length ? lanes : []) {
    const id = song.returnChannel(lane)
    if (!song.playsAlone(id)) continue
    const open = spread([id], to =>
      lent.includes(to) ? channels.filter(from => next(from).includes(to)) : [],
    )
    const first = files.find(file => tracksOf(file).includes(song.returnOutput(lane) as Bus)) ?? files[0]!
    const deaf = (file: Bus) => {
      const heard = heardBy(tracksOf(file))
      return ![...open].some(id => heard.has(id))
    }
    homes.set(id, { file: [first, ...files].find(deaf) ?? first, open })
  }
  /** The strips whose own sound is in this file, all that they play into, and all
   * that plays into the tap of a listener. The whole mix has to reach that tap. */
  const waysOf = (file: Bus) => {
    const own = tracksOf(file)
    // One strip alone also includes what returns and tracks outside its group play into it.
    if (!printed) return { own, outputs: spread([file], next), inputs: spread([file], back) }
    const open = [...homes.values()].flatMap(home => (home.file === file ? [...home.open] : []))
    return { own, outputs: spread([...own, ...open], next), inputs: heardBy(own) }
  }
  // Closing a way can change what a Solo leaves open. Behind a feedback loop one
  // strip can need the whole mix for a tap and the sound of one file for Main.
  // Then all files of the set keep every way and leave out the sources of the others.
  // What a listener hears is in the file of the track that it hears.
  const crossed = ({ outputs, inputs }: ReturnType<typeof waysOf>) => [...inputs].some(id => outputs.has(id))
  const soloed = () =>
    channels.some(id => {
      const key = isReturn(id) ? auxKey(id, 'Solo') : mixKey(id, 'Solo')
      return song.hasStrip(id) && (song.settings[key] >= 0.5 || moving.has(key))
    })
  const { own, outputs, inputs } = waysOf(bus)
  const includes = (id: ChannelId) => outputs.has(id) || inputs.has(id)
  // Main has no file either. The first one has what its effects play by themselves.
  const passing: TrackId[] = files.length && bus !== files[0] ? ['Master'] : []
  const others = strips.filter(id => !own.includes(id))
  const elsewhere = [...others, ...lent.filter(id => homes.get(id)?.file !== bus)]
  if (printed && (soloed() || files.some(id => crossed(waysOf(id)))))
    return {
      paths,
      closed,
      returns,
      feeds,
      downstream: others,
      passing: [...passing, ...elsewhere],
      includes,
    }
  // What only a listener hears has to sound there as in the mix.
  if (printed) passing.push(...elsewhere.filter(id => outputs.has(id) || !inputs.has(id)))

  for (const id of lanes) {
    // Nothing plays into the returns outside both, as the sends to them close below.
    const from = song.returnChannel(id)
    if (outputs.has(from) || !inputs.has(from)) continue
    // This return is an input. Keep only its branches that go through the strip.
    const target = song.returnOutput(id)
    if (target === 'main' || (target !== 'sends' && !inputs.has(target)))
      returns = readReturns({ ...returns, [id]: { ...returns[id], to: 'sends' } })
    for (const to of lanes)
      if (song.sendEnabled(id, to) && !inputs.has(song.returnChannel(to)))
        returns = withSends(returns, id, { [to]: undefined })
  }
  const downstream: Bus[] = []
  for (const id of strips) {
    if (own.includes(id)) continue
    if (outputs.has(id)) {
      // The strip only passes this file on. What it listens to is in its own file.
      downstream.push(id)
      delete feeds[id]
      continue
    }
    const group = paths[id]
    if (!group || group === 'sends' || !inputs.has(group)) paths[id] = 'sends'
    for (const to of lanes) {
      if (inputs.has(song.returnChannel(to))) continue
      if (isStudioReturn(to)) closed[mixKey(id, studioReturns[to])] = -60
      else returns = withSends(returns, id, { [to]: -60 })
    }
  }
  if (!printed) passing.push(...downstream)
  return { paths, closed, returns, feeds, downstream, passing, includes }
}

/** What the mixer plugs together, as its submix takes it. */
const songRouting = (song: MusicProject) =>
  [song.submix, song.sendModes, song.stripFeeds, returnGraph(song.returnLanes)] as const

/** Patch a render from its frozen song, including the active monitor taps. */
function exportRouting(song: MusicProject, only?: Bus, printed?: ReadonlySet<Bus>) {
  const alone = only && onlyStrip(song, only, printed)
  const returns = returnGraph(alone?.returns ?? song.returnLanes)
  const paths = alone?.paths ?? song.submix
  const routing = [paths, song.sendModes, alone?.feeds ?? song.stripFeeds, returns] as const
  return { alone, routing }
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
      end = Math.max(end, i)
    }
  return end / rate
}
/** Follow the level after the last note, one block at a time, until it is
 * known how much belongs to the song. `sure` is how many seconds belong to it in
 * any case. A device that runs on can need its whole pass, and an even pass
 * would look like a sound that never ends. `gap` is the longest silence, in
 * seconds, that can still have an echo behind it. */
export function followTail(sure = 0, before = 0, gap = longestEcho) {
  // Silence has to outlast that echo by a second.
  const wait = Math.ceil(((gap + 1) * rate) / block)
  // The first meter block can straddle the end of the file. The frames
  // before that cut count neither as a release nor as time spent waiting.
  const due = Math.ceil((sure * rate + before) / block)
  const peaks: number[] = []
  /** The loudest of `wait` blocks, `skip` blocks before the newest one. A long gap has more
   * of them than a call can take as arguments. */
  const loudest = (skip: number) => {
    const end = peaks.length - skip
    let top = 0
    for (let i = Math.max(0, end - wait); i < end; i++) top = Math.max(top, peaks[i]!)
    return top
  }
  const at = (blocks: number) => Math.max(0, blocks * block - before) / rate
  return {
    /** Returns the seconds to keep and the length of the fade at their end. */
    read(peak: number, last = false) {
      peaks.push(peak)
      // Even the very last guaranteed sample can feed the longest echo.
      if (peaks.length < due + wait && !last) return
      const recent = loudest(0)
      if (peaks.length >= wait && recent < silence)
        return { seconds: at(peaks.findLastIndex(p => p >= silence) + 1), fade: 0, audible: false }
      const earlier = loudest(wait)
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

// Check the entire pass before publishing even the first stem. A short
// subarray copied into a fresh AudioBuffer would silently pad it with zeros.
async function checkRenderBuffer(raw: AudioBuffer, length: number, pairs: number, signal?: AbortSignal) {
  if (
    !raw ||
    raw.length !== length ||
    raw.sampleRate !== rate ||
    raw.numberOfChannels !== 2 * pairs ||
    typeof raw.getChannelData !== 'function'
  )
    throw Error('Offline render returned an incomplete or incompatible buffer. No file was saved.')
  // A full song can contain millions of samples. Scan in place and let
  // cancellation through without copying a second set of channel buffers.
  let until = performance.now() + 8
  for (let side = 0; side < raw.numberOfChannels; side++) {
    const data = raw.getChannelData(side)
    // The channels come from the frame of the render, where instanceof fails.
    if (Object.prototype.toString.call(data) !== '[object Float32Array]' || data.length !== length)
      throw Error(`Offline render returned an incomplete channel ${side + 1}. No file was saved.`)
    for (let start = 0; start < length; start += 65536) {
      const end = Math.min(length, start + 65536)
      for (let i = start; i < end; i++) {
        if (!Number.isFinite(data[i]))
          throw Error(`Offline render returned an invalid sample on channel ${side + 1}. No file was saved.`)
      }
      if (performance.now() >= until) {
        await breathe()
        signal?.throwIfAborted()
        until = performance.now() + 8
      }
    }
  }
}

/** Take one stereo pair, with the sound after its end added to its start. */
function takePair(raw: AudioBuffer, pair: number, frames: number, skip: number, tail: Tail | undefined) {
  const buffer = new AudioBuffer({ numberOfChannels: 2, length: frames, sampleRate: rate })
  const end = tail ? Math.min(raw.length - skip, frames + Math.round(tail.seconds * rate)) : frames
  const fade = Math.max(1, (tail?.fade ?? 0) * rate)
  for (const side of [0, 1]) {
    const from = raw.getChannelData(pair * 2 + side).subarray(skip)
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

type Frame = ReturnType<MusicProject['frame']>
type Routing = ReturnType<typeof songRouting>

type OfflineMixer = SoundMixer<OfflineAudioContext>

/** What playback and an export say when an effect has no processor. */
function unavailableInsert(project: MusicProject, device: string, id: TrackId) {
  const label =
    id === 'Master'
      ? trackName(id)
      : isReturn(id)
        ? project.returnLabel(id === 'TapeA' ? 'A' : 'B')
        : project.audioLabel(id)
  return Error(`${device} is unavailable on ${label}.`)
}

// Some older inserts latch their failure on the channel instead of rejecting
// ready. Check them before a scene update can remove the affected insert.
function failedInsert(unit: OfflineMixer | NonNullable<ReturnType<OfflineMixer['insert']>>) {
  // The owning path also checks hosted copies and boards without a public
  // meter. Preserve the individual checks for SDK mixers with separate meters.
  const lost = unit.lost
  if (lost) return lost
  if (unit.converter?.state === 'unavailable') return 'Converter'
  if (unit.gate?.unavailable) return 'Gate'
  if (unit.warmth?.unavailable) return 'AUDIOWARMER'
  if (unit.dub?.unavailable) return 'SPACEDUB'
  if (unit.resonator?.unavailable) return 'Comb'
  if (unit.rotor?.unavailable) return 'ROT0R'
  if (unit.flight?.unavailable) return 'TURBULENCE'
  if (unit.hole?.read().state === 'unavailable') return 'BLKH0LE'
  if (unit.vent?.read().state === 'unavailable') return 'FUMAR0LE'
  if (unit.studioEffect?.('RIPTIDE')?.unavailable) return 'RIPTIDE'
  if (unit.studioEffect?.('MISTBANK')?.unavailable) return 'MISTBANK'
  if (unit.studioEffect?.('UNDERTOW')?.unavailable) return 'UNDERTOW'
}

// Only walk the graph on failure. A tap leaves before Main and can hear a
// muted strip after its inserts. A Pre FX tap skips only its own insert.
function printsInsert(
  id: ChannelId,
  taps: readonly AudioTap[],
  frame: Frame,
  [paths, modes, feeds, returns]: Routing,
) {
  const lanes = channelIds.filter(strip => (isReturn(strip) || returns[strip]) && !returns[strip]?.removed)
  const destination = (from: ChannelId) => (isReturn(from) || returns[from] ? returns[from]?.to : paths[from])
  const solo = (strip: ChannelId) =>
    frame[isReturn(strip) ? auxKey(strip, 'Solo') : mixKey(strip, 'Solo')] >= 0.5
  // When a return is soloed, its groups still carry it to Main.
  const carrying = new Set(lanes.filter(solo))
  for (const from of carrying) {
    const to = destination(from)
    if (to && to !== 'sends') carrying.add(to)
  }
  const heard = new Set<ChannelId>([id])
  for (const from of heard) {
    const returning = isReturn(from) || !!returns[from]
    const open =
      frame[isReturn(from) ? auxKey(from, 'Mute') : mixKey(from, 'Mute')] < 0.5 &&
      frame[isReturn(from) ? auxKey(from, 'Level') : mixKey(from, 'Dry')] > -60 &&
      (!returning || !carrying.size || solo(from))
    const takes = (stage: AudioTap['stage']) => (stage === 'pre' ? from !== id : stage === 'post' || open)
    if (taps.some(tap => tap.bus === from && takes(tap.stage))) return true
    if (open) {
      const to = destination(from)
      if (!to && !taps.length && (!carrying.size || carrying.has(from))) return true
      if (to && to !== 'sends' && (!carrying.has(to) || carrying.has(from))) heard.add(to)
    }
    for (const to of Object.keys(feeds) as Bus[]) {
      const feed = feeds[to]!
      if (feed.bus === from && takes(feed.stage)) heard.add(to)
    }
    for (const to of lanes) if (sending(frame, modes, returns, from, to)) heard.add(to)
  }
  return false
}

/** The waits of the two stages in front of the main strip, in seconds. The strips of
 * a group have waits of their own. */
function stageTiming(frame: Frame, [paths, , feeds, returns]: Routing, hz: number, worklets: boolean) {
  const base = mixTiming(frame, undefined, hz, worklets, returns)
  const group = groupTiming(frame, base, hz, worklets, paths, feeds, returns)
  return { group, stage: group?.timing ?? base }
}

/** Seconds that the mixer adds to the song ahead of a place in the chain of a strip.
 * These are the stages in front of the strip and the Studio effects before that place.
 * The Constellation effects before it are not in here. */
export function mixWait(
  frame: Frame,
  routing: Routing,
  id: TrackId,
  index: number,
  hz: number,
  worklets: boolean,
  /** Whether the strip waits for its neighbours in there. The mixer lets a return that feeds
   * itself wait behind its sends. Glue then has only its own lookahead. */
  waits = true,
) {
  const { group, stage } = stageTiming(frame, routing, hz, worklets)
  const chain = insertOrder(effectOrder(frame, id), hostedOrder(frame, id))
  const ahead = chain.slice(0, index).filter(effect => typeof effect === 'string')
  const devices = rackSeconds(frame, deviceKeys(id), ahead, hz, worklets)
  if (id === 'Master') return stage.sources + stage.returns + devices
  const returning = isReturn(id) || !!routing[3][id]
  const before = group ? group.pre(id) : returning ? stage.sources : 0
  if (!waits || !ahead.includes('Glue')) return before + devices
  // Strips wait for the slowest one beside them. Glue holds what is left of that wait.
  const whole = returning
    ? (group?.wait(id) ?? stage.returns)
    : group
      ? group.post(id) - group.pre(id)
      : stage.sources
  return before + devices + Math.max(0, whole - channelSeconds(frame, id, hz, worklets))
}

/** OfflineAudioContext needs its size before we can build the graph. Reserve
 * the serial stage delays, then read the actual taps once the worklets open. */
function renderDelay(frame: Frame, routing: Routing) {
  const worklets = typeof AudioWorkletNode !== 'undefined'
  const { stage } = stageTiming(frame, routing, rate, worklets)
  const master = rackSeconds(frame, deviceKeys('Master'), effectOrder(frame, 'Master'), rate, worklets)
  const limiter = worklets && frame.audioLimiterBypass < 0.5 ? limiterAhead : 0
  const last = worklets ? avenueSeconds(frame.avenue?.Master?.patch, rate) : 0
  const extra = hostedOrder(frame, 'Master').reduce((n, effect) => n + effect.frames(rate, worklets), 0)
  return extra + Math.round((stage.sources + stage.returns + master + limiter + last) * rate)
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

// An offline context cannot stop early. Hold its place until the browser
// finishes with the output buffer, even if the caller has already cancelled.
const activeRenders = new WeakMap<MusicProject, Promise<void>>()
function holdRender(project: MusicProject) {
  let done!: () => void
  const pending = new Promise<void>(resolve => {
    done = resolve
  })
  activeRenders.set(project, pending)
  return () => {
    activeRenders.delete(project)
    done()
  }
}

/** Snapshot the song before awaiting any audio modules. Drive the same mixer
 * at offline render boundaries, not with wall-clock timers. */
async function render(
  project: MusicProject,
  seconds: number,
  plan: (frames: number) => readonly Pass[],
  options: RenderOptions,
  each: (buffer: AudioBuffer, pass: Pass, pair: number) => void,
) {
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > renderLimit)
    throw RangeError('Export up to ten minutes')
  const { start = 0, wrap = false, signal, progress, faded } = options
  if (!Number.isFinite(start) || start < 0) throw RangeError('Start inside the song')
  signal?.throwIfAborted()
  // Bars rarely add up to an exact number of seconds. Do not let the rounding
  // add a frame. A millionth of one is far above it and far below a sample.
  const frames = Math.ceil(seconds * rate - 1e-6)
  const song = snapshot(project)
  const { sequence } = song
  startGenerators(sequence, start, seconds)
  // For a loop, let all pending attacks arrive and all running devices settle.
  // The file begins on the next pass of the chosen bars. A finite file starts
  // where Play would start and reads only the laps inside the file.
  const opening = wrap ? sequence.loopBars(start, seconds) : undefined
  const repeat = opening !== undefined
  const from = repeat ? 0 : sequence.lapNumber(start)
  const to = repeat ? Infinity : Math.ceil((start + seconds) / sequence.seconds - 1e-9) - 1
  const loop = wrap || start + seconds > sequence.seconds
  let endless = false
  // Count the work in seconds of sound, for the passes read and those mixed.
  let done = 0
  let total = 1
  let reported = 0
  const report = (now = 0) => {
    reported = Math.max(reported, Math.min(1, (done + now) / total))
    progress?.(reported)
    signal?.throwIfAborted()
  }

  let releaseRender: (() => void) | undefined
  // Reserve two listening windows, each a second longer than the longest gap,
  // and the fade after the longest known release. Use that same allocation to
  // size the stem batches.
  // Many slow echoes in a row could ask for hours. One pass, at eight bytes per stereo
  // frame, stays under half a gigabyte, with a second to spare for the delay of the mixer.
  // An echo behind a longer silence than fits is not in the file.
  const longest = longestGap(song.settings, song.inserts.order)
  const most = 2 ** 29 / (8 * rate) - seconds - 4
  const gap = (sure: number) => Math.min(longest, (most - sure) / 2)
  const allocation = (sure: number) =>
    frames + (wrap ? Math.ceil(Math.max(longestTail, sure + 2 * gap(sure) + 3) * rate) : 0)
  async function mixPass(
    parts: ReturnType<typeof gatherParts>,
    pass: Pass,
    printed: ReadonlySet<Bus> | undefined,
    sure: number,
    length: number,
    pace: RenderPace,
    page: RenderPage,
  ) {
    const { taps, only } = pass
    const { alone, routing } = exportRouting(song, only, printed)
    const whole = song.frame(start, true, true)
    const first = alone ? { ...whole, ...alone.closed } : whole
    const reserve = renderDelay(first, routing)
    const ctx = await page.open(2 * Math.max(1, taps.length), length + reserve, rate)
    signal?.throwIfAborted()
    const avenues = watchAvenue(ctx)
    const stops = openRenderStops(ctx)
    ownSounds(
      ctx,
      () => song.scene,
      strip => !!alone?.passing.includes(strip as TrackId),
    )
    const pauses = await renderPauses(ctx, wrap ? Math.max(1, taps.length) : 0, pace, signal)
    const clock = song.inserts.clock(ctx)
    clock.wait = (strip, index, waits) =>
      mixWait(first, routing, strip, index, rate, !!ctx.audioWorklet, waits)
    clock.foldTail = wrap
    clock.passes = strip => !!alone?.passing.includes(strip)
    // The group must process the track, without adding its own instruments.
    const isolated: Partial<Record<Bus, GainNode>> = {}
    for (const id of alone?.downstream ?? []) isolated[id] = ctx.createGain()
    const mix = new SoundMixer(ctx, undefined, undefined, undefined, undefined, undefined, inputs =>
      song.instruments.patch({ ...inputs, ...isolated }),
    )
    const sources = {
      offlineRoot: whole.audioRoot,
      input: (id: Bus) => isolated[id] ?? mix.input(id),
      tap: mix.tap?.bind(mix),
    }
    mix.submix(...routing)
    // Notes, gates and the rack all enter the same pass. The mixer keeps
    // its position in the original song.
    const origin = opening === undefined ? 0 - start : -Math.max(opening, parts.last * sequence.seconds)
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
    // A song that nothing moves has one frame for the whole export.
    let last: ReturnType<typeof song.frame> | undefined
    let heard = first
    const requireInsert = (device: string, id: TrackId) => {
      if (id === 'Master') {
        if (taps.length) return
      } else if ((alone && !alone.includes(id)) || !printsInsert(id, taps, heard, routing)) return
      throw unavailableInsert(song, device, id)
    }
    const checkProcessors = () => {
      checkAudioRender(ctx)
      for (const [unit, id] of avenues) {
        if (unit.unavailable) requireInsert('Waterfall Avenue', id)
      }
      if (!taps.length) {
        if (mix.limiter?.state === 'unavailable') requireInsert('Limiter', 'Master')
        const failed = failedInsert(mix)
        if (failed) requireInsert(failed, 'Master')
      }
      for (const id of channelIds) {
        const unit = mix.insert?.(id)
        const failed = unit && failedInsert(unit)
        if (failed) requireInsert(failed, id)
      }
    }
    const update = () => {
      const now = ctx.currentTime
      const at = songPosition(start + now, sequence.seconds)
      const frame = song.playbackFrame(at, true)
      sources.offlineRoot = frame.audioRoot
      if (frame !== last) heard = alone ? { ...frame, ...alone.closed } : frame
      last = frame
      mix.updateScene(heard, at, undefined, undefined, false, -start)
      gates?.schedule()
      mix.schedule(now)
      rack?.pump(now)
      return frame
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
      const meters = wrap ? (outlets.length ? outlets : [mix.output]).map(pauses.meter) : []
      for (const meter of meters) releases.push(meter.disconnect)
      const offline = new MusicBuffering()
      gates = new MidiGates(song, sources, ctx, origin, 0, seconds, undefined, offline)
      releases.push(() => gates!.close())
      releases.push(
        startParts(
          sources,
          ctx,
          parts,
          0,
          { origin, start: 0, end: seconds },
          { ring: wrap, settled: repeat },
        ),
      )
      rack = startRack(
        song,
        sources,
        ctx,
        0,
        origin,
        seconds,
        wrap ? Infinity : seconds,
        undefined,
        undefined,
        offline,
      )
      releases.push(rack.close)
      await ready(rack.ready)
      checkProcessors()
      // An EQ plays at rest until its processor is there. When that fails, a
      // file that sounds different from the song is worse than none.
      await readyToMove(ctx, () => movingEQCandidates(first))
      // The taps leave before Main. Read each pair independently since a
      // group downstream of a return has already paid the return latency.
      const timing = mix.timing
      const skips = taps.length
        ? taps.map(({ bus, stage }) => Math.round(mix.tapSeconds(bus, stage) * rate))
        : [timing ? Math.round((timing.sources + timing.returns + timing.master) * rate) : 0]
      if (skips.some(skip => !Number.isSafeInteger(skip) || skip < 0 || skip + frames > length + reserve))
        throw Error('Offline render cannot compensate the processor delay. No file was saved.')
      // A short echo on an early outlet can already be over by the time
      // the last outlet reaches its downbeat. Follow each stereo pair.
      const following = meters.map((_, pair) => followTail(sure, (frames + skips[pair]!) % block, gap(sure)))
      const tails: (Tail | undefined)[] = meters.map(() => undefined)
      // Install the next boundary while still suspended. Offline rendering can
      // outrun an awaited resume and pass the next boundary in a single callback.
      // It also stops in between where a device has a change to make. The song itself moves
      // on only at the boundaries, or its lanes would sound different.
      const drive = async () => {
        let frame = block
        // A device waits for the next place where the render can stand.
        const before = () => Math.min(frame, Math.ceil(stops.before(frame) / pauses.step) * pauses.step)
        let stop = before()
        if (stop >= ctx.length) return
        let next = pauses.at(stop)
        while (stop < ctx.length) {
          await next
          try {
            signal?.throwIfAborted()
            // Check the last block before an edit can mute or retire its insert.
            checkProcessors()
            if (stop < frame) {
              stops.run()
              await ready()
              checkProcessors()
              stop = before()
              if (stop < ctx.length) next = pauses.at(stop)
              continue
            }
            if (wrap && frame > frames) {
              for (const [pair, meter] of meters.entries()) {
                if (tails[pair] || frame <= frames + skips[pair]!) continue
                tails[pair] = following[pair]!.read(Math.max(...meter.peaks()), frame + block >= ctx.length)
              }
              if (tails.every(Boolean)) return close()
            }
            const now = update()
            // The new settings came first, so that nothing old is made here.
            stops.run()
            // SCRIPTURE and APOLLO request their next recording as the song runs. An LFO
            // moves settings that the processors of the rack must have before it goes on.
            await ready(rack?.ready)
            checkProcessors()
            // A lane can open its first moving band here.
            await readyToMove(ctx, () => movingEQCandidates(now))
            report(Math.min(frame, frames) / rate)
            frame += block
            stop = before()
            if (stop < ctx.length) next = pauses.at(stop)
          } catch (error) {
            close()
            throw error
          } finally {
            // An offline context cannot end early. Let it finish without sources.
            await pauses.resume()
          }
        }
      }
      signal?.throwIfAborted()
      const pumping = drive()
      const rendering = page.during(pauses.start(signal))
      const [raw] = await Promise.all([rendering, pumping]).catch(async error => {
        close()
        if (error instanceof RenderSlip) await rendering
        else if (releaseRender) {
          // Return the error now. Only the next export has to wait.
          void rendering.then(releaseRender, releaseRender)
          releaseRender = undefined
        }
        throw error
      })
      await pauses.settled?.()
      await finishAudioRender(ctx, signal)
      signal?.throwIfAborted()
      checkProcessors()
      await checkRenderBuffer(raw, length + reserve, skips.length, signal)
      signal?.throwIfAborted()
      // Long passes can deliver a queued processor error while scanning.
      checkProcessors()
      endless ||= tails.some(tail => tail?.audible)
      done += seconds
      report()
      // Hosts get a buffer of this page, never one of the frame.
      const ours = raw.getChannelData(0) instanceof Float32Array
      for (let pair = 0; pair < Math.max(1, taps.length); pair++) {
        const skip = skips[pair]!
        each(
          !ours || wrap || reserve || skip || taps.length > 1
            ? takePair(raw, pair, frames, skip, tails[pair])
            : raw,
          pass,
          pair,
        )
        signal?.throwIfAborted()
      }
    } finally {
      close()
    }
  }

  try {
    // Bind the pending Freeze now, before another edit can replace it.
    // The rest of the song already belongs to the snapshot above.
    const freeze = finishHeldCopy(project.scene, song.scene, signal)
    if (freeze) await freeze
    while (activeRenders.has(project)) await waitForRender(activeRenders.get(project)!, signal)
    signal?.throwIfAborted()
    releaseRender = holdRender(project)
    const laps: RenderedPart[][] = []
    const reader = readLaps(song, loop, from, to, wrap)
    let passes = plan(allocation(0))
    for (const { lap, left } of reader.laps) {
      laps.push(lap)
      done += sequence.seconds
      total = done + left * sequence.seconds + passes.length * seconds
      report()
      await breathe()
      signal?.throwIfAborted()
    }
    const parts = gatherParts(song, laps, reader.plan, from, wrap)
    const sure = wrap ? tailSeconds(parts.tails) : 0
    const length = allocation(sure)
    if (length > allocation(0)) {
      passes = plan(length)
      total = done + passes.length * seconds
    }
    // Strips with a file of their own in this set of stems.
    const alone = passes.flatMap(({ only }) => only ?? [])
    const printed = passes.length > 1 ? new Set(alone) : undefined
    for (const pass of passes) {
      const page = new RenderPage()
      try {
        await mixPass(parts, pass, printed, sure, length, new RenderPace(), page)
      } finally {
        page.close()
      }
    }
    if (endless) faded?.()
  } finally {
    releaseRender?.()
    song.close()
  }
}

/** Render from one point of the song on. Edits made meanwhile are left out. */
export async function renderSong(
  project: MusicProject,
  seconds = project.sequence.seconds,
  source?: AudioTap,
  options: RenderOptions = {},
) {
  let result!: AudioBuffer
  await render(
    project,
    seconds,
    () => [{ taps: source ? [source] : [] }],
    options,
    buffer => {
      result = buffer
    },
  )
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
  const channels = [...strips]
  const plan = (frames: number) => {
    // A context holds 32 channels. Keep the eight bytes per stereo frame
    // of each track, including its tail, under half a gigabyte together.
    if (mixed) return channels.map(only => ({ taps: [], only }))
    const size = Math.min(16, Math.max(1, Math.floor(2 ** 29 / (frames * 8))))
    const passes: Pass[] = []
    for (let i = 0; i < channels.length; i += size)
      passes.push({ taps: channels.slice(i, i + size).map(bus => ({ bus, stage: 'mixer' })) })
    return passes
  }
  await render(project, seconds, plan, options, (buffer, pass, pair) =>
    each(pass.only ?? pass.taps[pair]!.bus, buffer),
  )
}

export async function exportSong(project: MusicProject, seconds?: number, signal?: AbortSignal) {
  const buffer = await renderSong(project, seconds, undefined, signal ? { signal } : {})
  return waveAsync(buffer, 16, undefined, signal, undefined, 'auto')
}
