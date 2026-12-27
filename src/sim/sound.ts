import type { DiveAudio } from './dive-audio'
import type { MonitoredVoice, VoiceId } from './voice'
import type { EchoTest } from './echo'
import type {ChannelId, TrackId} from './insert-design'
import type { TapeId } from './tape-design'
import type { HammerBlow } from './forge-bell'
import { audioDefaults } from './audio-design'
import { outputFailed, startOutput } from './audio-output'
import { playbackContext, playbackStats, watchBlends } from './audio-playback'
import { prepareRooms } from './reverb-tail'
import { watchPlayback } from './audio-lifecycle'
import { afterFade } from './audio-timing'
import type { KeyReader } from './bus-glue'
import type { EdgeReader } from './scene-sensors'
import { type Bus, noSignal, type MeterId, type MeterReader, type SpectrumReader } from './mixer'
import type { SoundScene } from './soundscape'
import type { AreaResponse } from './environmental-acoustics'
import { SoundMixer, type Listen } from './sound-morph'
import type { Settings } from './settings'
import type { SlideFrame } from './slides'
import type { Crossfader, SceneSlot, Side } from './crossfader'
export { createStudio, grainPitch, grainShape, joinLoop } from './sound-studio'

export class FallsAudio {
  private studio: SoundMixer<AudioContext> | undefined
  constructor(
    private readonly sample?: Listen,
    private readonly key?: KeyReader,
    private readonly edge?: EdgeReader,
    private readonly editing?: () => SceneSlot | undefined,
  ) {}
  private starting: AbortController | undefined
  private stopWatching: (() => void) | undefined
  private cancelRetire: (() => void) | undefined
  enabled = false
  /** The loudest master volume a scene or tour opened from a link, file or gist
   * may reach: the listener's own slider. Everything else has no limit. */
  ceiling: number | undefined
  get state(): AudioContextState | 'interrupted' | 'off' | 'starting' {
    if (this.starting) return 'starting'
    return this.enabled && this.studio ? this.studio.ctx.state : 'off'
  }
  /** Sound is on, but its output has failed. It is asked for again until it returns. */
  get lost() {
    return this.enabled && !!this.studio && outputFailed(this.studio.ctx)
  }
  readonly readVoice = (id: MonitoredVoice) => this.state === 'running' ? this.studio?.readVoice(id) : undefined
  readonly playVoice = (id: VoiceId, note: number, velocity: number) => {
    if (this.state === 'running') this.studio?.playVoice(id, note, velocity)
  }
  /** Start a voice from its first note, now or as soon as sound runs. */
  readonly beginVoice = (id: VoiceId, slot = this.editing?.()) => this.studio?.beginVoice(id, slot)
  readonly holdGrain = (pitch: number) => this.state === 'running' ? this.studio?.holdGrain(pitch) : undefined
  readonly grainMeter = () => this.state === 'running' ? this.studio?.grainMeter() : undefined
  prepareField(s: Settings) {
    if (this.state === 'running') this.studio?.prepareField(s.audioField ? Math.round(s.audioFieldTake) : 0)
  }
  readonly clearTail = (end?: 'from' | 'to') => this.studio?.clearTail(end)
  readonly readField = () => this.state === 'running' ? this.studio?.readField() : undefined
  readonly tapeMeter = (id: TapeId) => this.state === 'running' ? this.studio?.tapeMeter(id) : undefined
  readonly tapMeter = () => this.state === 'running' ? this.studio?.tapMeter() : undefined
  deckLevels(mix: Crossfader, side: Side, contribution: boolean, ...args: Parameters<MeterReader>) {
    return this.state === 'running' && this.studio ? this.studio.deckLevels(mix, side, contribution, ...args) : noSignal
  }
  readonly meterLevels: MeterReader = (id, stage) =>
    this.state === 'running' && this.studio ? this.studio.meterLevels(id, stage) : noSignal
  readonly spectrum: SpectrumReader = (id, bins) =>
    this.state === 'running' && !!this.studio?.spectrum(id, bins)
  readonly scopeTap = (id: MeterId) => this.state === 'running' ? this.studio?.scopeTap(id) : undefined
  readonly ping = (test:EchoTest) => this.state === 'running' && !!this.studio?.ping(test)
  readonly monitor = (id: Bus) =>
    this.state === 'running' && this.studio ? this.studio.monitor(id) : undefined
  hole(id: TrackId) {
    if (this.state !== 'running') return
    return id === 'Master' ? this.studio?.hole : this.studio?.insert(id)?.hole
  }
  resonator(id: TrackId) {
    if (this.state !== 'running') return
    return id === 'Master' ? this.studio?.resonator : this.studio?.insert(id)?.resonator
  }
  dub(id: TrackId) {
    if (this.state !== 'running') return
    return id === 'Master' ? this.studio?.dub : this.studio?.insert(id)?.dub
  }
  vent(id: TrackId) {
    if (this.state !== 'running') return
    return id === 'Master' ? this.studio?.vent : this.studio?.insert(id)?.vent
  }
  warmth(id: TrackId) {
    if (this.state !== 'running') return
    return id === 'Master' ? this.studio?.warmth : this.studio?.insert(id)?.warmth
  }
  gate(id: TrackId) {
    if (this.state !== 'running') return
    return id === 'Master' ? this.studio?.gate : this.studio?.insert(id)?.gate
  }
  insert(id:ChannelId){return this.state==='running'?this.studio?.insert(id):undefined}
  get eqScope() {
    return this.state === 'running' ? this.studio?.eqScope : undefined
  }
  /** Context estimates and graph compensation are different quantities.
   * Querying them must never start a context or imply a hardware round trip. */
  get timing() {
    if (!this.enabled || !this.studio) return undefined
    const { ctx, timing } = this.studio
    const stats = playbackStats(ctx)
    return {
      rate: ctx.sampleRate,
      base: ctx.baseLatency,
      output: ctx.outputLatency,
      underruns: stats?.underrunEvents,
      underrunDuration: stats?.underrunDuration,
      worklets: !!ctx.audioWorklet,
      sources: timing.sources,
      returns: timing.returns,
      master: timing.master,
    }
  }
  get sampleRate() {
    return this.studio?.ctx.sampleRate ?? 48000
  }
  readonly readBeat = () => this.state === 'running' ? this.studio?.readBeat() : undefined
  readonly readTick = () => this.state === 'running' ? this.studio?.readTick() : undefined
  readonly readStep = () => (this.state === 'running' ? (this.studio?.readStep() ?? -1) : -1)
  get output() {
    return this.studio?.output
  }
  get keyTap() {
    return this.studio?.keyTap
  }
  get converter() {
    return this.state === 'running' ? this.studio?.converter : undefined
  }
  get limiter() {
    return this.state === 'running' ? this.studio?.limiter : undefined
  }
  get glue() {
    return this.state === 'running' ? this.studio?.glue : undefined
  }

  private stopPlaybackWatch() {
    this.stopWatching?.()
    this.stopWatching = undefined
  }

  holdFrame() {
    this.stopPlaybackWatch()
    if (this.enabled) this.studio?.silence()
  }

  async toggle() {
    if (this.enabled || this.starting) return this.mute()
    await this.resume()
  }

  async resume() {
    this.cancelStart()
    this.cancelRetire?.()
    this.cancelRetire = undefined
    if (this.studio?.ctx.state === 'closed') {
      this.stopPlaybackWatch()
      this.studio.close()
      this.studio = undefined
    }
    if (!this.studio) {
      const ctx = playbackContext()
      prepareRooms(ctx)
      try {
        this.studio = new SoundMixer(ctx, this.sample, this.key, this.edge, () => this.ceiling, watchBlends(ctx))
      } catch (error) {
        void ctx.close()
        throw error
      }
    }
    const studio = this.studio
    if (!this.enabled) studio.levels.route(undefined, false)
    const start = new AbortController()
    this.starting = start
    try {
      await startOutput(studio.ctx, start.signal)
      if (!start.signal.aborted) this.enabled = true
    } finally {
      if (this.starting === start) this.starting = undefined
    }
  }

  private cancelStart() {
    this.starting?.abort()
    this.starting = undefined
  }

  mute() {
    this.cancelStart()
    this.stopPlaybackWatch()
    this.enabled = false
    this.studio?.cancelTransition()
    this.studio?.silence()
    this.cancelRetire?.()
    // Let the mute ramp finish even if the device clock stalls. Keep
    // capture attached. A quick unmute cancels this retirement.
    const studio = this.studio
    if (studio && studio.ctx.state !== 'closed') this.cancelRetire = afterFade(studio.ctx, 0.2, () => {
      this.cancelRetire = undefined
      studio.retire()
    })
  }

  transition(from: Settings, frame: SlideFrame) {
    if (this.enabled) this.studio?.transition(from, frame)
  }

  retarget(from: Settings, to: Settings) {
    this.studio?.retarget(from, to)
  }

  jump(from: Settings, to: Settings) {
    if (this.enabled) this.studio?.jump(from, to)
  }

  cancelTransition() {
    this.studio?.cancelTransition()
  }

  update(
    flow: number,
    distance: number,
    paused: boolean,
    design: SoundScene = audioDefaults,
    sceneTime = 0,
    area?: AreaResponse,
    mix?: Crossfader,
    impact?: HammerBlow,
    listener?: DiveAudio,
    waiting?: boolean,
  ) {
    if (!this.studio || !this.enabled) return
    if (paused) return this.holdFrame()
    if (this.studio.ctx.state === 'closed') return
    this.stopWatching ??= watchPlayback(this.studio)
    if (this.studio.ctx.state === 'running')
      this.studio.update(flow, distance, design, sceneTime, area, mix, impact, listener, waiting)
  }

  /** Until the next mixer update both decks are still at the old drive.
   * On Undo use the quieter restored level until they can be rebalanced.
   * Releasing the fader here could open a silent deck at full volume. */
  setMaster(level: number, other = level) {
    if (!this.enabled || !this.studio) return
    this.studio.levels.adjust(Math.min(level, other, this.ceiling ?? 100))
  }

  routeStream(level: number | undefined, muted: boolean) {
    this.studio?.levels.route(level, muted, !this.enabled)
  }
  capture(stream = false) {
    if (!this.studio || !this.enabled) return
    const { ctx } = this.studio
    const output = stream ? this.studio.levels.stream : this.studio.output
    if (!ctx.createMediaStreamDestination) return
    const bus = ctx.createMediaStreamDestination()
    const [track] = bus.stream.getAudioTracks()
    if (!track) return
    try {
      output.connect(bus)
    } catch (error) {
      track.stop()
      throw error
    }
    let reader: ReturnType<typeof this.studio.streamMeter> | undefined
    if (stream) {
      // Failure to measure should never discard a working audio track.
      try { reader = this.studio.streamMeter() } catch { /* No analysers available. */ }
    }
    let attached = true
    return {
      track,
      peak: reader?.peak,
      detach: () => {
        if (!attached) return
        attached = false
        reader?.disconnect()
        if (this.studio?.ctx === ctx) output.disconnect(bus)
      },
    }
  }

  close() {
    this.cancelStart()
    this.stopPlaybackWatch()
    this.cancelRetire?.()
    this.cancelRetire = undefined
    this.studio?.close()
    if (this.studio && this.studio.ctx.state !== 'closed') void this.studio.ctx.close()
    this.studio = undefined
    this.enabled = false
  }
}
