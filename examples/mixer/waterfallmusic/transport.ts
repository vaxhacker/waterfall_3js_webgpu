import { prepareRack, startRack } from '@waterfallmusic/sdk/constellation/scheduler'
import { renderDevices, type RenderedPart } from '@waterfallmusic/sdk/devices/audio'
import { MidiOutput, type MidiClock } from '@waterfallmusic/sdk/midi-output'
import { MidiGates } from '@waterfallmusic/sdk/gates'
import { SoundMixer } from '@waterfallsim/studio/scene/sound-morph'
import { mixerBuses, mixKey, stripReaches, type Bus, type Submix } from '@waterfallsim/studio/scene/mixer'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { peakReader } from '@waterfallsim/sdk/audio/nodes'
import { createClipDeck } from '@waterfallmusic/sdk/clip-transport'
import { wave } from '@waterfallmusic/sdk/wave'
import { AudioRoutingChange, everyTrack, MusicProject } from '@waterfallmusic/sdk/project'
import { returnGraph, returnOn, withSends } from '@waterfallmusic/sdk/returns'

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
) {
  if (song.instruments.legacy) {
    // These strips also carry sources that no note ever stops.
    if (Number.isFinite(stop))
      for (const { id } of mixerBuses)
        if (song.channel(id) === 0) fadeOut(song.instruments.source(input(mix, id)).gain, stop)
    return song.clips.patchClips(
      ctx,
      [song.instruments.source(input(mix, 'Field')), song.instruments.source(input(mix, 'Grains'))],
      start,
      offset,
      live,
      cycle,
    )
  }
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
  const voices = song.clips.patchClips(ctx, sends, start, offset, live, cycle)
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
    const buffer = song.receiver.render(
      song.clips.clipBuffer(1),
      song.performance,
      true,
      song.soundVersion,
      tail,
    )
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
function renderLap(song: MusicProject, loop: boolean, ring = false) {
  const rendered: RenderedPart[] = []
  if (song.receiver.channel) {
    rendered.push({
      source: 'Wf33',
      channel: song.receiver.channel,
      buffer: renderSynth(song, ring),
    })
  }
  const sampler = song.sampler.render(song.sequence, song.soundVersion)
  if (sampler) rendered.push({ source: 'Grains', channel: song.sampler.routing.channel, buffer: sampler })
  return renderDevices(song, song, rendered, loop)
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
 * device already holds it: its repeating pass is the first one plus this. */
function lapTail({ source, channel, buffer, opening }: RenderedPart, seconds: number) {
  const lead = Math.round((opening ?? seconds) * rate)
  const length = Math.min(opening ? lead : Infinity, buffer.length - lead)
  if (length <= 0) return []
  const tail = new AudioBuffer({ numberOfChannels: 2, length, sampleRate: rate })
  for (const side of [0, 1]) {
    const from = buffer.getChannelData(side)
    const to = tail.getChannelData(side)
    for (let i = 0; i < length; i++) to[i] = from[lead + i]! - (opening ? from[i]! : 0)
  }
  return [{ source, channel, buffer: tail }]
}
function gatherParts(song: MusicProject, laps: RenderedPart[][], from: number, ring = false) {
  const { sequence } = song
  return {
    song,
    score: sequence,
    from,
    last: laps.length - 1,
    voices: joinLaps(laps, sequence.seconds),
    // The last pass read is also the last one to sound.
    tails: ring ? laps.at(-1)!.flatMap(part => lapTail(part, sequence.seconds)) : [],
  }
}
/** Render from one lap on. `to` is the last lap that can sound. */
function renderParts(song: MusicProject, loop: boolean, from = 0, to = Infinity) {
  return gatherParts(
    song,
    song.sequence.laps(() => renderLap(song, loop), from, to),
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
  // Let releases and effects sound past the stop, for a file that repeats.
  ring = false,
) {
  const { song, score, from, last } = parts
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
      if (running && when > start) {
        gate.gain.setValueAtTime(0, when)
        gate.gain.linearRampToValueAtTime(1, when + crossing)
      }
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
      const target = () => {
        const bus = song.destination(channel, id)
        return bus && input(mix, bus)
      }
      const output = routedOutput(gate, target())
      const lap = Math.max(0, score.lapNumber(when - origin) - from)
      const offset = lap > last ? voice.loopStart : lapFrame(lap, score.seconds) / rate
      voice.start(when, offset + score.patternTime(when - origin))
      const sources = [voice]
      if (Number.isFinite(stop)) voice.stop(cut ? stop + declick : stop)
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
          const end = crossed ? Math.min(stop, now + crossing) : now
          for (const source of sources) source.stop(end)
          if (end <= now) return drop()
          fadeOut(gate.gain, now, end - now)
          voice.onended = drop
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
    return renderParts(this.project, this.repeat || this.duration > this.span, lap, to)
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
    return songLength(this.project, this.repeat)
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
      playing?.(true)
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
      const ready = prepareRack(this.project, ctx, this.offset, () => ticket === this.ticket)
      if (ready) {
        // Stay silent meanwhile. The real window opens once the clock is set.
        audio.playbackWindow(ctx.currentTime + 60)
        await ready
      }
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
  // Older songs can hold more strips than a new song may open.
  song.restoreTracks(everyTrack)
  song.instruments.legacy = project.instruments.legacy
  song.soundVersion = project.soundVersion
  for (const slot of [0, 1] as const) song.routeClip(slot, project.clipTo(slot))
  const { sequence, receiver } = song
  const data = project.describe()
  song.constellation = structuredClone(data.constellation)
  song.placements.restore(data.devices)
  song.restoreReturns(project.lentReturns)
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

/** Close every way to Main but that of one strip and the strips mixed into
 * it. The others keep playing, so whatever follows their level still does. */
function onlyStrip(song: MusicProject, bus: Bus) {
  const paths: { [id in Bus]?: Submix[id] } = { ...song.submix }
  const closed: Partial<Settings> = {}
  let returns = song.lentReturns
  for (const { id } of mixerBuses) {
    // C and D stay open for the strip that plays. Only the sends of the others close.
    if (returnOn(song.lentReturns, id)) continue
    if (stripReaches(song.submix, {}, id, bus) || stripReaches(song.submix, {}, bus, id)) continue
    paths[id] = 'sends'
    closed[mixKey(id, 'TapeA')] = -60
    closed[mixKey(id, 'TapeB')] = -60
    returns = withSends(returns, id, { C: -60, D: -60 })
  }
  return { paths, closed, returns }
}

const block = 1024
/** Follow the level after the last note, one block at a time, until it is
 * known how much belongs to the song. */
export function followTail() {
  // The longest echo on the desk waits six seconds. Silence has to outlast it.
  const wait = Math.ceil((7 * rate) / block)
  const peaks: number[] = []
  const at = (blocks: number) => (blocks * block) / rate
  return {
    /** Returns the seconds to keep and the length of the fade at their end. */
    read(peak: number, last = false) {
      peaks.push(peak)
      const recent = Math.max(...peaks.slice(-wait))
      if (peaks.length >= wait && recent < silence)
        return { seconds: at(peaks.findLastIndex(p => p >= silence) + 1), fade: 0, audible: false }
      const earlier = Math.max(...peaks.slice(-2 * wait, -wait))
      // A level that stopped falling is a steady sound, such as hiss or an
      // endless echo. Keep what came before it and fade from there.
      if (peaks.length >= 2 * wait && recent > earlier * 0.9) {
        const steady = peaks.findLastIndex(p => p > recent * 2) + 1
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
  const length = frames + (wrap ? longestTail * rate : 0)
  const song = snapshot(project)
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
  const report = (now = 0) => progress?.(Math.min(1, (done + now) / total))

  async function mixPass(parts: ReturnType<typeof renderParts>, { taps, only }: Pass, pass: number) {
    const ctx = new OfflineAudioContext(2 * Math.max(1, taps.length), length, rate)
    const mix = new SoundMixer(
      ctx,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      song.instruments.patch,
    )
    const alone = only && onlyStrip(song, only)
    const returns = returnGraph(alone?.returns ?? song.lentReturns)
    mix.submix(alone?.paths ?? song.submix, song.sendModes, song.activeStripFeeds(), returns)
    const origin = 0 - start
    const releases: (() => void)[] = []
    let open = true
    const close = () => {
      if (!open) return
      open = false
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
      gates = new MidiGates(song, mix, ctx, origin, 0, seconds)
      releases.push(() => gates!.close())
      releases.push(startParts(mix, ctx, parts, 0, origin, seconds, undefined, wrap))
      rack = startRack(song, mix, ctx, 0, origin, seconds, wrap ? Infinity : seconds)
      releases.push(rack.close)
      recordings = clips(mix, ctx, song, 0, start, false, cycle, wrap ? seconds : Infinity)
      releases.push(recordings.close)
      await mix.ready
      const following = followTail()
      let tail: Tail | undefined
      // Install the next boundary while still suspended. Offline rendering can
      // outrun an awaited resume and pass the next boundary in a single callback.
      const drive = async () => {
        let frame = block
        if (frame >= ctx.length) return
        let next = ctx.suspend(frame / ctx.sampleRate)
        while (frame < ctx.length) {
          await next
          if (wrap && frame >= frames) {
            const level = Math.max(...meters.flatMap(meter => [...meter.peaks()]))
            tail = following.read(level, frame + block >= ctx.length)
          }
          if (signal?.aborted || tail) {
            // An offline context cannot end early. Without sources it takes no time.
            close()
            await ctx.resume()
            signal?.throwIfAborted()
            return
          }
          update()
          report(Math.min(frame, frames) / rate)
          frame += block
          if (frame < ctx.length) next = ctx.suspend(frame / ctx.sampleRate)
          await ctx.resume()
        }
      }
      const pumping = drive()
      const [raw] = await Promise.all([ctx.startRendering(), pumping])
      signal?.throwIfAborted()
      endless ||= !!tail?.audible
      done += seconds
      report()
      for (let pair = 0; pair < Math.max(1, taps.length); pair++)
        each(wrap || taps.length > 1 ? takePair(raw, pair, frames, tail) : raw, pass, pair)
    } finally {
      close()
    }
  }

  try {
    const laps: RenderedPart[][] = []
    for (const { lap, left } of sequence.eachLap(() => renderLap(song, loop, wrap), from, to)) {
      laps.push(lap)
      done += sequence.seconds
      total = done + left * sequence.seconds + passes.length * seconds
      report()
      await breathe()
      signal?.throwIfAborted()
    }
    const parts = gatherParts(song, laps, from, wrap)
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
