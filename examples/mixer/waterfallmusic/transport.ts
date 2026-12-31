import { startRack } from '@waterfallmusic/sdk/constellation/scheduler'
import { renderDevices, renderLaps, type Lap, type RenderedPart } from '@waterfallmusic/sdk/devices/audio'
import { MidiOutput, type MidiClock } from '@waterfallmusic/sdk/midi-output'
import { MidiGates } from '@waterfallmusic/sdk/gates'
import { SoundMixer } from '@waterfallsim/studio/scene/sound-morph'
import type { Bus } from '@waterfallsim/studio/scene/mixer'
import type { ClipDeck } from '@waterfallmusic/sdk/clip-transport'
import { wave } from '@waterfallmusic/sdk/wave'
import { AudioRoutingChange, everyTrack, MusicProject } from '@waterfallmusic/sdk/project'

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
) {
  if (song.instruments.legacy) {
    return deck.patchClips(
      ctx,
      [song.instruments.source(input(mix, 'Field')), song.instruments.source(input(mix, 'Grains'))],
      start,
      offset,
      live,
      cycle,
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
  const voices = deck.patchClips(ctx, sends, start, offset, live, cycle)
  if (live) song.addEventListener('clip-route', route)
  return {
    schedule: voices.schedule,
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
type PlayingParts = { routes: Set<PartRoute>; from: number; last: number }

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
  origin: number,
  stop: number,
  running?: PlayingParts,
) {
  const { song, score, from, last } = parts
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
    const previous = running?.last === last && (!last || running.from === from) ? [...running.routes] : []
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
      const voice = ctx.createBufferSource()
      voice.buffer = buffer
      voice.loop = true
      voice.loopStart = lapFrame(last, score.seconds) / rate + opening
      voice.loopEnd = voice.loopStart + score.seconds
      const when = Math.max(start, ctx.currentTime)
      const gate = ctx.createGain()
      if (opening && Number.isFinite(stop)) {
        // A ringing pass has no quiet end of its own.
        const fade = ctx.createGain()
        fade.gain.setValueAtTime(1, Math.max(when, stop - 0.002))
        fade.gain.linearRampToValueAtTime(0, stop)
        voice.connect(fade).connect(gate)
      } else voice.connect(gate)
      const target = () => {
        const bus = song.destination(channel, id)
        return bus && input(mix, bus)
      }
      const output = routedOutput(gate, target())
      const lap = Math.max(0, score.lapNumber(when - origin) - from)
      const offset = lap > last ? voice.loopStart : lapFrame(lap, score.seconds) / rate
      voice.start(when, offset + score.patternTime(when - origin))
      routes.add({
        gate,
        part,
        update: () => output.move(target()),
        close() {
          output.close()
          voice.stop()
          voice.disconnect()
        },
      })
      if (Number.isFinite(stop)) voice.stop(stop)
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
  private start = 0
  private ticket = 0
  private closed = false
  readonly midi: MidiOutput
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
  private upcoming: { at: number; release: ReturnType<typeof startParts> } | undefined
  private cancelRecall() {
    if (!this.upcoming) return
    this.upcoming.release()
    this.upcoming = undefined
    this.stopVoice?.muteAt()
  }
  private renderFrom(lap: number) {
    const { sequence } = this.project
    const to = this.repeat ? Infinity : Math.ceil(this.duration / sequence.seconds - 1e-9) - 1
    return renderParts(this.project, this.project, this.repeat || this.duration > this.span, lap, to)
  }
  private prepareRecall() {
    const { audio, sequence } = this.project
    const ctx = audio.context
    if (!ctx || !this.clock || !this.stopVoice || this.upcoming || this.pending !== undefined) return
    const { origin, start, end } = this.clock
    const boundary = sequence.nextBar(Math.max(ctx.currentTime, start) - origin)
    const at = origin + boundary
    if (at >= end || at - ctx.currentTime > 0.4) return
    const parts = sequence.nextLap(() => this.renderFrom(sequence.lapNumber(boundary)))
    if (!parts) return
    const release = startParts(audio, ctx, parts, at, origin, end)
    this.stopVoice.muteAt(at)
    this.upcoming = { at, release }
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
  error = ''
  constructor(readonly project: MusicProject) {
    super()
    this.midi = new MidiOutput(project.sequence)
    this.tempo = project.sequence.tempo
    this.span = project.sequence.seconds
    project.clips.events.addEventListener('preview', this.beforePreview)
    project.clips.events.addEventListener('clips-change', this.clipsChanged)
    project.sequence.addEventListener('change', this.invalidateNotes)
    project.sequence.addEventListener('generator-recall', this.recallEdited)
    project.sampler.addEventListener('change', this.invalidateNotes)
    project.addEventListener('change', this.edited)
    project.addEventListener('midi-track-removed', this.trackRemoved)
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
    this.repeat = value
    this.recue(t)
  }
  /** Edits can remove the current lap. Keep the beat when cycling, and
   * finish a single take that now ends before its running cursor. */
  private recue(position: number) {
    if (this.state === 'stopped') return this.notify()
    const duration = this.duration
    if (!this.repeat && position >= duration && (this.playing || this.starting)) return this.stop()
    this.seek(this.repeat ? position % duration : Math.min(position, duration))
  }
  get duration() {
    const { clips, sequence } = this.project
    const length = Math.max(
      sequence.seconds,
      clips.clipBuffer(0)?.duration ?? 0,
      clips.clipBuffer(1)?.duration ?? 0,
    )
    // A full number of patterns keeps the waveform and MIDI downbeat aligned.
    return this.repeat ? Math.ceil(length / sequence.seconds - 1e-9) * sequence.seconds : length
  }
  get position() {
    const ctx = this.project.audio.context
    if (!this.playing || !ctx) return this.offset
    const t = this.offset + Math.max(0, ctx.currentTime - this.start)
    // A tempo or clip edit changes duration before its event is delivered.
    // Capture the cursor against the cycle that is still sounding.
    return this.repeat ? t % this.activeDuration : Math.min(t, this.activeDuration)
  }
  get step() {
    return this.project.sequence.sixteenth(this.position) + 1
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
    const tempo = this.project.sequence.tempo
    if (this.tempo !== tempo || this.span !== this.project.sequence.seconds) {
      this.span = this.project.sequence.seconds
      const cue = (this.position * this.tempo) / tempo
      this.tempo = tempo
      this.recue(cue)
      return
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
      const { origin, start, end } = this.clock!
      const { sequence } = this.project
      const lap = sequence.lapNumber(Math.max(ctx.currentTime, start) - origin)
      // Preserve a ringing tail across a live edit, without inventing a
      // previous pass before a seek or before a delayed attack.
      const from = Math.max(sequence.lapNumber(start - origin), lap - 1)
      const playing = this.stopVoice
      const refresh = startParts(this.project.audio, ctx, this.renderFrom(from), start, origin, end, playing)
      playing?.()
      this.stopVoice = refresh
    }, 32)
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
    }
    this.project.sequence.advanceGenerators(t)
    this.midi.schedule(this.clock!, audio.context.currentTime)
    this.gates?.schedule()
    this.prepareRecall()
    this.rack?.pump(audio.context.currentTime)
    this.voices?.schedule()
    const now = audio.context.currentTime
    this.project.update(t, Math.max(0, now - this.previous))
    this.previous = now
    this.dispatchEvent(new Event('tick'))
  }
  async play() {
    if (this.closed || this.playing || this.starting) return
    this.project.sampler.stopAudition()
    if (this.offset >= this.duration) this.offset = 0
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
      startGenerators(this.project.sequence, this.offset)
      if (ticket !== this.ticket) return
      this.activePatch = this.project.receiver.staticPatch(this.project.performance)
      const parts = this.renderFrom(this.project.sequence.lapNumber(this.offset))
      this.previous = ctx.currentTime
      this.start = this.previous + 0.055
      const origin = this.start - this.offset
      this.activeDuration = this.duration
      const end = this.repeat ? Infinity : origin + this.activeDuration
      this.clock = { start: this.start, origin, end }
      // The device, not the next paint or timer, silences the complete mix.
      audio.playbackWindow(this.start, end)
      this.project.update(this.offset, 0, origin)
      if (ticket !== this.ticket) return
      this.gates = new MidiGates(this.project, audio, ctx, origin, this.start, end)
      this.stopVoice = startParts(audio, ctx, parts, this.start, origin, end)
      this.rack = startRack(this.project, audio, ctx, this.start, origin, end)
      this.voices = clips(
        audio,
        ctx,
        this.project,
        this.project.clips,
        this.start,
        this.offset,
        true,
        this.repeat ? this.duration : 0,
      )
      this.midi.schedule(this.clock, ctx.currentTime)
      this.state = 'playing'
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
  private halt(offset: number, paused: boolean) {
    this.ticket++
    clearInterval(this.timer)
    clearTimeout(this.pending)
    this.pending = undefined
    this.midi.stop()
    delete this.clock
    this.cancelRecall()
    this.stopVoice?.()
    this.stopVoice = undefined
    this.rack?.close()
    this.rack = undefined
    this.gates?.close()
    this.gates = undefined
    this.voices?.close()
    this.voices = undefined
    this.project.audio.close()
    this.state = paused ? 'paused' : 'stopped'
    this.offset = offset
    this.project.update(offset, 0)
    this.notify()
  }
  pause = () => this.halt(this.position, true)
  stop = () => {
    this.project.sampler.stopAudition()
    this.project.clips.events.dispatchEvent(new Event('stop-preview'))
    this.project.clips.stop()
    this.halt(0, false)
  }
  seek = (seconds: number) => {
    if (!Number.isFinite(seconds)) throw RangeError('Invalid position')
    const playing = this.playing || this.starting
    this.halt(Math.max(0, Math.min(this.duration, seconds)), true)
    if (playing) void this.play()
  }
  close() {
    if (this.closed) return
    this.closed = true
    this.stop()
    this.midi.disconnect()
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
  // The clip deck stays on the live project. Freeze its monitor choices
  // once for both the mixer and the rack's feedback checks.
  const feeds = project.activeStripFeeds()
  song.replaceSubmix(data.submix, false, data.sendModes, feeds)
  mix.submix(data.submix, data.sendModes, feeds)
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
      0,
      seconds,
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
