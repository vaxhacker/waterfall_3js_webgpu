import { HapticMix } from '@waterfallsim/studio/scene/haptic-mix'
import type { MonitoredVoice, VoiceId } from '@waterfallsim/studio/scene/voice'
import type {ChannelId, TrackId} from '@waterfallsim/studio/scene/insert-design'
import type { TapeId } from '@waterfallsim/studio/scene/tape-design'
import { audioDefaults } from '@waterfallsim/studio/scene/audio-design'
import { choosePlayback, chooseSpeaker, outputFailed, startOutput } from '@waterfallsim/studio/scene/audio-output'
import { playbackContext, playbackStats, watchBlends } from '@waterfallsim/studio/scene/audio-playback'
import type { AudioChoice } from '@waterfallsim/studio/scene/audio-preferences'
import { prepareRooms } from '@waterfallsim/studio/scene/reverb-tail'
import { drainCaptures, watchPlayback } from '@waterfallsim/studio/scene/audio-lifecycle'
import { afterFade } from '@waterfallsim/studio/scene/audio-timing'
import type { KeyReader } from '@waterfallsim/studio/scene/bus-glue'
import type { EdgeReader } from '@waterfallsim/studio/scene/scene-sensors'
import { checkedMixRouting, legacySends, noReturns, type StripFeeds, type Submix, type Bus, type StripTapStage, noSignal, type MeterId, type MeterReader, type SpectrumReader } from '@waterfallsim/studio/scene/mixer'
import type { SoundScene } from '@waterfallsim/studio/scene/soundscape'
import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import { SoundMixer, type Listen } from '@waterfallsim/studio/scene/sound-morph'
import { ownSounds } from '@waterfallsim/studio/scene/held-sound'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { SlideFrame } from '@waterfallsim/studio/scene/slides'
import type { Crossfader, SceneSlot, Side } from '@waterfallsim/studio/scene/crossfader'
export { createStudio, grainPitch, grainShape, joinLoop } from '@waterfallsim/studio/scene/sound-studio'

// A source window can inspect and play its own instrument. Output,
// capture, device startup and master routing stay with the application.
export type RackAudio = Pick<FallsAudio,
  'readTick' | 'readStep' | 'readVoice' | 'playVoice' | 'beginVoice' |
  'holdGrain' | 'grainMeter' | 'readField' | 'meterLevels' | 'clearTail' |
  'insert' | 'tapeMeter' | 'tapMeter' | 'roomValves' | 'hole' | 'glue' | 'eqScope' |
  'sampleRate' | 'readImage' | 'limiter' | 'converter' | 'vent' | 'studioEffect' | 'rotor' | 'flight' | 'warmth' | 'gate' | 'resonator' | 'dub'> & {
    /** A scoped deck can see a different scene and listener from the main view. */
    readonly area?: AreaResponse | undefined
  }

// FallsAudio owns the device and pending start. The capture stream stays connected
// to SoundMixer while individual scene decks come and go.
export class FallsAudio {
  patchSources?: import('@waterfallsim/studio/scene/sound-studio').SourcePatch
  readonly haptics: HapticMix | undefined
  private studio: SoundMixer<AudioContext> | undefined
  private openedWith: Pick<AudioChoice, 'rate' | 'buffer'> = {}
  constructor(
    private readonly sample?: Listen,
    private readonly key?: KeyReader,
    private readonly edge?: EdgeReader,
    private readonly editing?: () => SceneSlot | undefined,
    /** Read on resume, including when a host already has an output. Default is Auto. */
    private readonly options?: {
      haptics?: boolean
      output?: () => AudioChoice
      /** The song that plays. Sounds that its devices hold are kept under it. */
      song?: () => object
    },
  ) {
    // Only a host with a haptic output may read the listener's stored sends.
    if (options?.haptics !== false) this.haptics = new HapticMix()
  }
  private starting: AbortController | undefined
  private stopWatching: (() => void) | undefined
  private held = false
  private cancelRetire: (() => void) | undefined
  enabled = false
  chooseSpeaker(useDefault: boolean) {
    return choosePlayback(this.enabled ? this.studio?.ctx : undefined, useDefault)
  }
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
  private readonly instruments = new WeakMap<SceneSlot, RackAudio>()
  /** The same stable callbacks serve the window and the strip. Resolve the
   * voice on use so a swap, pause or audio restart never retains a deck. */
  forSlot(slot?: SceneSlot): RackAudio {
    if (!slot) return this
    const saved = this.instruments.get(slot)
    if (saved) return saved
    const deck = () => this.state === 'running' ? this.studio?.instrument(slot) : undefined
    const output = this
    const audio: RackAudio = {
      get sampleRate() { return output.sampleRate },
      get area() { return deck()?.area },
      readImage: output.readImage,
      get limiter() { return output.limiter },
      get converter() { return output.converter },
      get glue() { return output.glue },
      get eqScope() { return output.eqScope },
      insert: id => deck()?.insert(id),
      dub: id => id === 'Master' ? this.dub(id) : deck()?.insert(id)?.dub,
      resonator: id => id === 'Master' ? this.resonator(id) : deck()?.insert(id)?.resonator,
      hole: id => id === 'Master' ? this.hole(id) : deck()?.insert(id)?.hole,
      vent: id => id === 'Master' ? this.vent(id) : deck()?.insert(id)?.vent,
      studioEffect: (id, name) => id === 'Master' ? this.studioEffect(id, name) : deck()?.insert(id)?.studioEffect(name),
      rotor: id => id === 'Master' ? this.rotor(id) : deck()?.insert(id)?.rotor,
      flight: id => id === 'Master' ? this.flight(id) : deck()?.insert(id)?.flight,
      warmth: id => id === 'Master' ? this.warmth(id) : deck()?.insert(id)?.warmth,
      gate: id => id === 'Master' ? this.gate(id) : deck()?.insert(id)?.gate,
      tapeMeter: id => id === 'Tape' ? this.tapeMeter(id) : deck()?.tapeMeter(id),
      tapMeter: () => deck()?.tapMeter(),
      roomValves: id => id === 'Master' ? this.roomValves(id) : deck()?.roomValves(id),
      readTick: () => deck()?.readTick(),
      readStep: () => deck()?.readStep() ?? -1,
      readVoice: id => deck()?.readVoice(id),
      playVoice: (id, note, velocity) => deck()?.playVoice(id, note, velocity),
      beginVoice: id => this.beginVoice(id, slot),
      holdGrain: pitch => this.state === 'running' ? this.studio?.holdGrain(pitch, slot) : undefined,
      grainMeter: () => deck()?.grainMeter(),
      readField: () => deck()?.readField(),
      meterLevels: (id, stage) => id === 'Master' ? this.meterLevels(id, stage) : deck()?.meterLevels(id, stage) ?? noSignal,
      clearTail: () => this.studio?.instrument(slot)?.clearTail(),
    }
    this.instruments.set(slot, audio)
    return audio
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
  readonly roomValves = (id?: TrackId) => this.state === 'running' ? this.studio?.roomValves(id) : undefined
  readonly tapMeter = () => this.state === 'running' ? this.studio?.tapMeter() : undefined
  deckLevels(mix: Crossfader, side: Side, contribution: boolean, ...args: Parameters<MeterReader>) {
    return this.state === 'running' && this.studio ? this.studio.deckLevels(mix, side, contribution, ...args) : noSignal
  }
  readonly meterLevels: MeterReader = (id, stage) =>
    this.state === 'running' && this.studio ? this.studio.meterLevels(id, stage) : noSignal
  readonly readImage = () => this.state === 'running' ? this.studio?.readImage() : undefined
  readonly spectrum: SpectrumReader = (id, bins) =>
    this.state === 'running' && !!this.studio?.spectrum(id, bins)
  readonly scopeTap = (id: MeterId) => this.state === 'running' ? this.studio?.scopeTap(id) : undefined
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
  studioEffect(id: TrackId, name: 'RIPTIDE' | 'MISTBANK' | 'UNDERTOW') {
    if (this.state !== 'running') return
    return id === 'Master' ? this.studio?.studioEffect(name) : this.studio?.insert(id)?.studioEffect(name)
  }

  rotor(id: TrackId) {
    if (this.state !== 'running') return
    return id === 'Master' ? this.studio?.rotor : this.studio?.insert(id)?.rotor
  }
  flight(id: TrackId) {
    if (this.state !== 'running') return
    return id === 'Master' ? this.studio?.flight : this.studio?.insert(id)?.flight
  }
  warmth(id: TrackId) {
    if (this.state !== 'running') return
    return id === 'Master' ? this.studio?.warmth : this.studio?.insert(id)?.warmth
  }
  readonly avenueMeter = (id: TrackId) => {
    if (this.state !== 'running') return
    return (id === 'Master' ? this.studio?.avenue : this.studio?.insert(id)?.avenue)?.read()
  }
  gate(id: TrackId) {
    if (this.state !== 'running') return
    return id === 'Master' ? this.studio?.gate : this.studio?.insert(id)?.gate
  }
  insert(id:ChannelId){return this.state==='running'?this.studio?.insert(id):undefined}
  /** An effect in use whose processor is gone, and its strip. */
  get missing() { return this.state === 'running' ? this.studio?.missing : undefined }
  get eqScope() {
    return this.state === 'running' ? this.studio?.eqScope : undefined
  }
  /** Context estimates and graph compensation are different quantities.
   * Querying them must never start a context or imply a hardware round trip. */
  get timing() {
    if (!this.enabled || !this.studio) return undefined
    const { ctx, timing } = this.studio
    const stats = playbackStats(ctx)
    // On Linux Firefox, reading outputLatency during playback can block
    // the main thread indefinitely. Even a probe would make that same call.
    const linuxFirefox = /\bLinux\b.*\bFirefox\//.test(globalThis.navigator?.userAgent ?? '')
    return {
      rate: ctx.sampleRate,
      base: ctx.baseLatency,
      output: linuxFirefox ? undefined : ctx.outputLatency,
      underruns: stats?.underrunEvents,
      underrunDuration: stats?.underrunDuration,
      worklets: !!ctx.audioWorklet,
      sources: timing.sources,
      returns: timing.returns,
      master: timing.master,
    }
  }
  /** Schedule external players against this mixer's clock. The mixer owns the context. */
  get context() { return this.studio?.ctx }
  /** Set the audible interval on the output clock after resume, before the first frame. */
  playbackWindow(start: number | undefined, end?: number) {
    if (!this.enabled || !this.studio) throw Error('Resume audio before scheduling playback')
    this.studio.levels.playbackWindow(start, end)
  }
  private routing?: ReturnType<typeof checkedMixRouting>
  submix(value: Submix, sends = legacySends, feeds: StripFeeds = {}, returns = noReturns) {
    const next = checkedMixRouting(!!this.patchSources, value, sends, feeds, returns)
    this.studio?.submix(...next)
    this.routing = next
  }
  input(bus: Bus) { return this.enabled ? this.studio?.input(bus) : undefined }
  /** A validated host edit on the current graph. Never wakes a silent desk. */
  manualMix(key: string, value: number) {
    return this.enabled && this.studio?.manualMix(key, value) === true
  }
  masterTap() {
    return this.enabled ? this.studio?.masterTap() : undefined
  }
  tap(bus: Bus, stage: StripTapStage) {
    return this.enabled ? this.studio?.tap(bus, stage) : undefined
  }
  debugState() {
    return {
      state: this.state, enabled: this.enabled, timing: this.timing,
      secondsBehind: this.jog?.secondsBehind, ...this.studio?.debugState(),
    }
  }
  get sampleRate() {
    return this.studio?.ctx.sampleRate ?? 48000
  }
  readonly readBeat = () => this.state === 'running' ? this.studio?.readBeat() : undefined
  readonly readTick = (surface?: Settings) => this.state === 'running' ? this.studio?.readTick(surface) : undefined
  readonly readPulse = (surface?: Settings) => this.state === 'running' ? this.studio?.readPulse(surface) : undefined
  readonly readStep = () => (this.state === 'running' ? (this.studio?.readStep() ?? -1) : -1)
  get jog() { return this.studio?.levels.jog }
  get output() {
    return this.studio?.output
  }
  get keyTap() {
    return this.studio?.keyTap
  }
  get converter() {
    return this.state === 'running' ? this.studio?.converter : undefined
  }
  get exportSource() {
    return this.state === 'running' ? this.studio?.exportSource : undefined
  }
  get limiter() {
    return this.state === 'running' ? this.studio?.limiter : undefined
  }
  get glue() {
    return this.state === 'running' ? this.studio?.glue : undefined
  }

  private stopPlaybackWatch() {
    this.haptics?.stop()
    this.stopWatching?.()
    this.stopWatching = undefined
  }

  holdFrame() {
    this.held = true
    this.stopPlaybackWatch()
    if (this.enabled) this.studio?.silence()
  }

  async toggle() {
    if (this.enabled || this.starting) return this.mute()
    await this.resume()
  }

  async resume() {
    this.held = false
    this.cancelStart()
    this.cancelRetire?.()
    this.cancelRetire = undefined
    // A host can have sound open before the song starts. Compare the requests,
    // since the browser can round a buffer size or fall back to its own rate.
    const choice = this.options?.output?.()
    if (this.studio && (this.studio.ctx.state === 'closed' ||
        choice?.rate !== this.openedWith.rate || choice?.buffer !== this.openedWith.buffer)) this.close()
    // A second click can mute or start another attempt while the device opens.
    // Only the current attempt may enable playback or clear its own cancellation
    // handle.
    const start = new AbortController()
    this.starting = start
    try {
      await this.startPlayback(start, choice)
      if (!start.signal.aborted) this.enabled = true
    } finally {
      if (this.starting === start) this.starting = undefined
    }
  }

  private startPlayback(start: AbortController, choice?: AudioChoice) {
    if (this.studio) {
      // A reused mixer may still have a separate stream route.
      if (!this.enabled) this.studio.levels.route(undefined, this.monitorMuted)
      // The speaker can have been chosen, or plugged in again, since it opened.
      if (choice) chooseSpeaker(this.studio.ctx, choice.speaker?.id)
      return startOutput(this.studio.ctx, start.signal)
    }
    const ctx = playbackContext(choice)
    this.openedWith = { rate: choice?.rate, buffer: choice?.buffer }
    if (this.options?.song) ownSounds(ctx, this.options.song)
    let opening: Promise<void> | undefined
    try {
      prepareRooms(ctx)
      // Open the device while the silent mixer builds its buffers. Keep the
      // mixer available in this gesture so it can accept the first note.
      opening = startOutput(ctx, start.signal)
      this.studio = new SoundMixer(ctx, this.sample, this.key, this.edge, () => this.ceiling, watchBlends(ctx), this.patchSources)
      if (this.monitorMuted) this.studio.levels.route(undefined, true, true)
      if (this.routing) this.studio.submix(...this.routing)
      return opening
    } catch (error) {
      start.abort()
      void opening?.catch(() => {}) // Preserve the graph construction error.
      void ctx.close()
      throw error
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

  /** The offline render API still accepts the old two positional arguments. */
  update(_flow: number, _distance: number, ...args: Parameters<FallsAudio['updateScene']>) {
    this.updateScene(...args)
  }
  updateScene(
    paused: boolean,
    design: SoundScene = audioDefaults,
    sceneTime = 0,
    area?: AreaResponse,
    mix?: Crossfader,
    waiting?: boolean,
    /** Device time of step zero, optionally chosen when the graph is ready. */
    origin?: number | (() => number),
  ) {
    if (!this.studio || !this.enabled) return
    if (paused) return this.holdFrame()
    if (this.studio.ctx.state === 'closed') return
    if (!this.stopWatching) {
      this.stopWatching = watchPlayback(this.studio, this.held)
      this.held = false
    }
    if (this.studio.ctx.state === 'running') {
      this.studio.updateScene(design, sceneTime, area, mix, waiting, origin)
      if (!waiting && !this.studio.changingScene) this.studio.levels.jog.recordScene()
      this.haptics?.update(this.studio.ctx, this.studio.hapticSources)
    }
  }

  /** Until the next mixer update both decks are still at the old drive.
   * On Undo use the quieter restored level until they can be rebalanced.
   * Releasing the fader here could open a silent deck at full volume. */
  setMaster(level: number, other = level) {
    if (!this.enabled || !this.studio) return
    this.studio.levels.adjust(Math.min(level, other, this.ceiling ?? 100))
  }

  // A recorder can replace the local monitor without changing a mix or an
  // offline render. Reopening the output must preserve the listener's choice.
  private monitorMuted = false
  muteMonitor(muted: boolean) {
    this.monitorMuted = muted
    this.studio?.levels.route(undefined, muted, !this.enabled)
  }

  routeStream(level: number | undefined, muted: boolean) {
    this.studio?.levels.route(level, muted, !this.enabled)
  }
  capture(stream = false) {
    if (!this.studio || !this.enabled) return
    const { ctx } = this.studio
    // Recording and instant replay follow the main output. Broadcast can tap an
    // independent stream level. Each caller owns a separate destination so ending
    // one capture can leave the other tracks live.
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
    const ctx = this.studio?.ctx
    const pending = ctx && drainCaptures(ctx)
    // Stop sound and detach synchronously. Only the old context's final
    // close waits for pending recording messages, never the next Play.
    this.studio?.close()
    this.studio = undefined
    this.enabled = false
    if (ctx) {
      const close = () => { if (ctx.state !== 'closed') void ctx.close() }
      if (pending) void pending.then(close)
      else close()
    }
  }
}
