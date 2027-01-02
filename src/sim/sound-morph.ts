import { processorRoute } from '@waterfallsim/studio/scene/processor-routing'
import { sameControls } from '@waterfallsim/studio/scene/control-owner'
import { atDrive, OutputLevels } from '@waterfallsim/studio/scene/output-levels'
import { blendDive, createDiveFilter, diveAudio } from '@waterfallsim/studio/scene/dive-audio'
import { nextScene } from '@waterfallsim/sdk/audio/module'
import { afterFade, glideLead, peakReader } from '@waterfallsim/sdk/audio/nodes'
import { atAudioTime, eqSeconds, immediate, mixTiming, rackSeconds, type MixTiming } from '@waterfallsim/studio/scene/audio-timing'
import type { MonitoredVoice, VoiceId } from '@waterfallsim/studio/scene/voice'
import type { EQScope, EQSolo } from '@waterfallsim/sdk/audio/eq/bands'
import { channelIds, deviceKeys, insertKeys, isInsert, type ChannelId, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { createInsert, followEQ, sameOrder } from '@waterfallsim/studio/scene/insert'
import { keepBeat } from '@waterfallsim/studio/scene/score-beat'
import { effectOrder, hostedOrder, masterEffects, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import type { TapeId } from '@waterfallsim/studio/scene/tape-design'
import { audioDefaults } from '@waterfallsim/studio/scene/audio-design'
import { pcmSource } from '@waterfallsim/studio/scene/pcm-source'
import { stereoImage } from '@waterfallsim/studio/audio/stereo-image'
import { outputOwners } from '@waterfallsim/studio/scene/master-output'
import { createOutputGuard, masterLimiter } from '@waterfallsim/studio/scene/limiter'
import type { KeyReader } from '@waterfallsim/studio/scene/bus-glue'
import type { EdgeReader } from '@waterfallsim/studio/scene/scene-sensors'
import type { Crossfader, SceneSlot, Side } from '@waterfallsim/studio/scene/crossfader'
import { needsArea, type AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import type { SpaceLibrary } from '@waterfallsim/studio/scene/reverb-insert'
import { bankMoves } from '@waterfallsim/studio/scene/macro-dials'
import type { HapticSources } from '@waterfallsim/studio/scene/haptic-graph'
import { busGain, checkedMixRouting, legacySends, noReturns, type StripFeeds, type Submix, type Bus, mixerBuses, type StripTapStage, noSignal, meterBank, type MeterId, type MeterReader, type SpectrumReader } from '@waterfallsim/studio/scene/mixer'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { SlideFrame } from '@waterfallsim/studio/scene/slides'
import { isBlend } from '@waterfallsim/studio/scene/transition'
import type { SoundScene } from '@waterfallsim/studio/scene/soundscape'
import { createStudio, soundLibrary, type SourcePatch } from '@waterfallsim/studio/scene/sound-studio'
import { deckLoudness } from '@waterfallsim/studio/scene/deck-level'
import { sameBoards, sameDeckFX } from '@waterfallsim/studio/scene/vintage-effects'

// A deck receives the clock, routed settings and measured acoustics.
export type Listen = (
  base: Settings,
  other: boolean,
  /** It plays beside another scene and is not about to go on by itself. */
  beside: boolean,
) =>
  | {
      settings: Settings
      time: number
      area: AreaResponse | undefined
    }
  | undefined

type Deck = ReturnType<typeof createStudio>
type Passage = {
  from: Settings
  to: Settings
  kind: 'cut' | 'tour' | 'ab'
  progress: number
  complete: boolean
  opened: boolean
  entered: boolean
  /** A fade through black discards the old stage before its notes end. */
  leavingLevel?: number
  arrivingLevel?: number
  /** Two scenes at once are too much here. One plays, then the other. */
  brief: boolean
  /** In a brief one: the second scene has taken over. */
  late: boolean
}
// Master reverb, Glue, Converter, Stereoizer and Limiter share one bus. An edit there never
// requires duplicating the sequencers or restarting a room tail.
const onDeck = (key: string) => !key.startsWith('audioGlue') && !key.startsWith('audioConverter') &&
  !outputOwners.has(key) && !key.startsWith('audioFxMaster')
const dials = (Object.keys(audioDefaults) as (keyof typeof audioDefaults)[]).filter(onDeck)
const deckInserts = insertKeys.filter(onDeck)
const audioDial = (key: Parameter) => onDeck(key) && (Object.hasOwn(audioDefaults, key) || isInsert(key))

// Matching A/B decks are checked every frame. Routes are sparse, so look
// at the assigned destinations instead of probing every possible insert.
function movesDeck(s: Settings) {
  for (const name in s.routes) {
    const key = name as Parameter
    if (s.routes[key] && audioDial(key)) return true
  }
  return bankMoves(s, audioDial)
}

// Both decks can be edited in place. Scan the smaller set of instrument
// dials first, without a callback for each of the thousands of inserts.
function sameDeckDials(a: Settings, b: Settings) {
  for (const key of dials) if (a[key] !== b[key]) return false
  for (const key of deckInserts) if (a[key] !== b[key]) return false
  return true
}

// A camera edit or a new landscape under the same music must not restart
// its sequencer. Identical patches can keep following the live simulation.
function samePatch(a: Settings, b: Settings) {
  return (
    a === b ||
    (!needsArea(a, false) &&
      !needsArea(b, false) &&
      !movesDeck(a) &&
      !movesDeck(b) &&
      (a.effectChains === b.effectChains ||
        channelIds.every(id => sameOrder(effectOrder(a, id), effectOrder(b, id)))) &&
      a.avenue === b.avenue &&
      sameDeckFX(a.vintageFX, b.vintageFX) &&
      sameBoards(a.vintageEQ, b.vintageEQ) &&
      a.audioTekherLoop === b.audioTekherLoop && a.scriptureWords === b.scriptureWords &&
      sameDeckDials(a, b))
  )
}

const masterProcesses = processorRoute('Master')
const deckEffect = (name: RackEffect) => name === 'Tape' || name === 'EQ'

// Keep the original deck gain and guard after Tape/EQ whenever possible.
// Moving a bypassed common device around the rack must not change what
// drives Tape. Once a live common device precedes a deck effect, move the
// entire series to the shared bus so both cues traverse it exactly once.
function crossesFader(order: readonly RackEffect[], s: SoundScene, worklets: boolean) {
  let common = false
  for (const name of order) {
    if (deckEffect(name)) {
      if (common) return true
    } else common ||= masterProcesses(s, name, worklets)
  }
  return false
}

// PAN•FORD joins behind its deck's Tape and EQ. An audition of an otherwise
// flat EQ needs the same shared route as a permanent change to its curve.
function shapesDeck(order: readonly RackEffect[], s: SoundScene, worklets: boolean, solo?: EQSolo) {
  return order.some(name => deckEffect(name) && masterProcesses(s, name, worklets, solo))
}

const masterKeys = deviceKeys('Master')
// Classic has no delay of its own, but a spectral band on it does.
const delayedMaster = (s: SoundScene | undefined, rate: number) => !!s && eqSeconds(s, masterKeys, rate) > 0

function masterRoute(order: readonly RackEffect[], crossed = false) {
  const deck = crossed ? [] : order.filter(deckEffect)
  const shared = crossed ? order : order.filter(name => !deckEffect(name))
  return { order, crossed, deck, shared }
}

/** Send the crossfader from its last target to a new one. */
export function moveFader(position: AudioParam, now: number, last: number, target: number, duration: number) {
  // A blend sends a new target with every drawn frame. Glide toward each one
  // from wherever the fader is now. Holding and restarting a ramp made Chrome
  // jump to the far scene for an instant, which clicked. The closing move is
  // given more time constants, so the old deck is silent on release.
  if (duration < 0.1) {
    // With τ = duration/k the remaining fraction at the deadline is exp(−k). A 50
    // ms move covers 98.17% of the distance and a 60 ms move covers 99.91%. At 100
    // ms the linear branch reaches the endpoint exactly.
    position.setTargetAtTime(target, now, duration / (duration > 0.05 ? 7 : 4))
    return
  }
  // A cut starts from rest and keeps its exact ramp. Without an anchor some
  // engines interpolate across the whole hold before it.
  position.cancelScheduledValues(now)
  position.setValueAtTime(last, now)
  position.linearRampToValueAtTime(target, now + duration)
}

// WaveShaper maps −1…1 to the full table, but the fader travels from 0 to 1.
// Its complementary gains share a quarter sine read in opposite directions.
export function faderCurves() {
  const a = new Float32Array(2049), b = new Float32Array(2049)
  a.fill(1, 0, 1024)
  for (let i = 0; i <= 1024; i++) {
    const weight = Math.sin(i * Math.PI / 2048)
    a[2048 - i] = weight
    b[1024 + i] = weight
  }
  return [a, b] as const
}

function fader(ctx: BaseAudioContext, library: SpaceLibrary, key?: KeyReader) {
  // Shape one sample-accurate position into complementary gains. Even
  // reversals between display frames retain equal power at the crossover.
  const position = ctx.createConstantSource()
  position.offset.value = 0
  const limit = createOutputGuard(ctx)
  const output = ctx.createGain()
  // A shared Mix key must see the music before its own gain reduction.
  const monitor = ctx.createGain()
  const processed = ctx.createGain()
  const master = createInsert('Master', monitor, processed, key, undefined, library, true)
  // Both decks feed one image. Keep the detector ahead of it and the
  // linked limiter and fixed guard after it, including on a capture.
  const image = stereoImage(processed, (at, run) => atAudioTime(ctx, at, run))
  // The export point stays wired across bypass and scene changes. An enabled
  // limiter fault mutes this tap. The monitor and broadcast keep their guard.
  const masterOut = ctx.createGain()
  const limiter = masterLimiter(image.output, masterOut)
  // The compact rack meter and PCM export must share the limiter output.
  // The playback guard changes samples above its knee before the speakers.
  const recording = pcmSource(masterOut)
  masterOut.connect(limit)
  limit.connect(output)
  const dive = createDiveFilter(limit, output)
  const levels = new OutputLevels(ctx, output, () => {
    // A bypass or a rack change can still have its old path fading
    // out, even when the new path has no active processors.
    master.clear()
    image.clear()
    return limiter.tail + dive.tail
  })
  const weights: WaveShaperNode[] = []
  function side(index: 0 | 1, values: Float32Array<ArrayBuffer>) {
    const curve = ctx.createWaveShaper()
    // Halfway across, the mix is (A+B)/√2. Equal-level decks with correlation r
    // give √(1+r) times one deck's RMS. Opposite phases cancel.
    curve.curve = values
    const gain = ctx.createGain()
    // Web Audio adds a connected control signal to the parameter's own value. A
    // unity base here would keep even the closed deck audible.
    gain.gain.value = 0
    weights.push(curve)
    position.connect(curve).connect(gain.gain)
    gain.connect(levels.trims[index]).connect(monitor)
    return gain
  }
  const [a, b] = faderCurves()
  const ports = [side(0, a), side(1, b)] as const
  position.start()
  const lead = glideLead(ctx)
  let last = 0
  function move(target: number, duration: number) {
    if (target === last) return
    moveFader(position.offset, ctx.currentTime + lead, last, target, duration)
    last = target
  }
  function close() {
    dive.close()
    position.stop()
    position.disconnect()
    // At zero input the first curve still emits unity. Let Chrome retire
    // both controls even when the host keeps the audio context alive.
    for (const weight of weights) {
      weight.disconnect()
      weight.curve = null
    }
    recording.close()
    limiter.close()
    image.close()
    master.close()
    masterOut.disconnect()
    monitor.disconnect()
    levels.close()
    output.disconnect()
  }
  return { move, lead, levels, monitor, master, image, limiter, masterOut, recording, limit, ports, weights, dive, close }
}

// Each cue keeps its own voices, note clock, mixer, effects and room tail.
// Only two can run at once. After a handoff the retiring studio is released,
// while capture and the Mix detector stay wired to one stable stereo output.
export class SoundMixer<C extends AudioContext | OfflineAudioContext> {
  private readonly fade: ReturnType<typeof fader>
  private readonly library: ReturnType<typeof soundLibrary>
  private readonly voices: [Deck | undefined, Deck | undefined] = [undefined, undefined]
  private active: 0 | 1 = 0
  private releaseAt = 0
  private cancelRelease: (() => void) | undefined
  private passage: Passage | undefined
  private readonly meters: ReturnType<typeof meterBank>
  private quiet = true
  private updated = 0
  private route = masterRoute(masterEffects)
  private sharedEQ = false
  private idle: (() => void) | undefined
  private eqSolo: EQSolo | undefined
  private readonly view: ReturnType<typeof followEQ>
  private listening: { id: Bus } | undefined
  constructor(
    readonly ctx: C,
    private readonly sample?: Listen,
    private readonly key?: KeyReader,
    private readonly edge?: EdgeReader,
    private readonly ceiling?: () => number | undefined,
    private readonly strained?: (both: boolean) => boolean,
    private readonly patchSources?: SourcePatch,
  ) {
    this.meters = meterBank(ctx)
    this.library = soundLibrary(ctx)
    keepBeat(ctx, () => this.lead?.beat)
    this.fade = fader(ctx, this.library, key)
    // Both sides of a transition hear the same momentary solo request.
    // The editor follows the leading cue, just like the channel meters.
    this.view = followEQ(
      ctx,
      () => this.quiet ? undefined : this.fade.master.hasEQ ? this.fade.master.scope : this.lead?.eqScope,
      (solo) => {
        this.eqSolo = solo
        this.fade.master.scope.monitor(solo)
        for (const voice of this.voices) voice?.eqScope.monitor(solo)
      },
    )
    this.open(0)
  }
  get output() { return this.fade.levels.speakers }
  get levels() { return this.fade.levels }
  // Display meters retire after 750 ms. Keep both ears attached for the
  // lifetime of the capture, even when sender reports are seconds apart.
  streamMeter() {
    const reader = peakReader(this.ctx, this.levels.stream)
    return {
      peak: () => this.quiet || this.ctx.state !== 'running' ? 0 : Math.max(...reader.peaks()),
      disconnect: reader.disconnect,
    }
  }
  get eqScope(): EQScope {
    return this.view
  }
  get hole() { return this.quiet ? undefined : this.fade.master.hole }
  get resonator() { return this.quiet ? undefined : this.fade.master.resonator }
  get dub() { return this.quiet ? undefined : this.fade.master.dub }
  get vent() { return this.quiet ? undefined : this.fade.master.vent }
  studioEffect(name: 'RIPTIDE' | 'MISTBANK' | 'UNDERTOW') { return this.quiet ? undefined : this.fade.master.studioEffect(name) }
  get rotor() { return this.quiet ? undefined : this.fade.master.rotor }
  get flight() { return this.quiet ? undefined : this.fade.master.flight }
  get warmth() { return this.quiet ? undefined : this.fade.master.warmth }
  get avenue() { return this.quiet ? undefined : this.fade.master.avenue }
  get gate() { return this.quiet ? undefined : this.fade.master.gate }
  insert(id:ChannelId){return this.quiet ? undefined : this.lead?.insert(id)}
  /** An effect of the Master that has no processor, by name. Its strips tell of their own. */
  get lost() {
    if (this.quiet) return undefined
    return this.fade.master.lost ?? (this.limiter?.state === 'unavailable' ? 'Limiter' : undefined)
  }
  /** The first effect that is switched on and has no processor, and its strip. A host that
   * must not play on without it asks between blocks. Asking changes nothing in the sound. */
  get missing(): { device: string; id: TrackId } | undefined {
    if (this.quiet) return undefined
    const master = this.fade.master.missing ?? (this.limiter?.state === 'unavailable' ? 'Limiter' : undefined)
    if (master) return { device: master, id: 'Master' }
    const deck = this.lead?.missing
    if (deck) return deck
    for (const id of channelIds) {
      const device = this.insert(id)?.missing
      if (device) return { device, id }
    }
    return undefined
  }
  get timing(){
    const timing = this.lead?.timing ?? immediate
    const deck = this.route.deck.includes('EQ') || (this.patchSources && this.route.deck.includes('Tape')) ? this.lead?.masterSeconds ?? 0 : 0
    return { ...timing, master: deck + this.fade.master.seconds + this.fade.limiter.seconds }
  }
  get keyTap() {
    return this.fade.monitor
  }
  get glue() {
    return this.quiet ? undefined : this.fade.master.glue
  }
  get converter() {
    return this.quiet ? undefined : this.fade.master.converter
  }
  readImage() {
    if (!this.quiet) return this.meters.get(this.fade.image.output).image()
  }
  /** Independent stereo copy after the limiter. Speaker mute and choosing
   * a different monitor cannot silence the recorder or feed it back. */
  masterTap() {
    const source = this.fade.masterOut
    const node = this.ctx.createGain()
    source.connect(node)
    let open = true
    return { node, close: () => {
      if (!open) return
      open = false
      try { source.disconnect(node) } catch { /* The context may already be closed. */ }
      node.disconnect()
    } }
  }
  /** Original float master before monitor protection and listener gain. */
  get exportSource() { return this.fade.recording.port }
  get limiter() {
    return this.quiet ? undefined : this.fade.limiter.meter
  }
  get ready() {
    return Promise.all([this.fade.master.ready, this.fade.limiter.ready, ...this.voices.map((deck) => deck?.ready)])
      .then(() => this.library.recording)
  }
  /** A short record of deck changes, independent of the graphics monitor. */
  private readonly changes: { time: number; action: string; active: number; progress?: number | undefined }[] = []
  private note(action: string) {
    if (this.changes.length >= 64) this.changes.shift()
    this.changes.push({ time: this.ctx.currentTime, action, active: this.active, progress: this.passage?.progress })
  }
  debugState() {
    const { passage, ctx } = this
    return {
      time: ctx.currentTime, updated: this.updated, quiet: this.quiet, active: this.active,
      releaseAt: this.releaseAt, monitor: this.listening?.id,
      transition: passage && {
        kind: passage.kind, progress: passage.progress, complete: passage.complete,
        opened: passage.opened, brief: passage.brief, late: passage.late,
      },
      decks: this.voices.map(voice => voice?.debugState() ?? null),
      changes: [...this.changes],
    }
  }
  get changingScene() {
    return this.releaseAt > 0 || (!!this.passage && this.passage.kind !== 'ab')
  }
  private get other() {
    return this.active === 0 ? 1 : 0
  }
  private routing?: ReturnType<typeof checkedMixRouting>
  submix(value: Submix, sends = legacySends, feeds: StripFeeds = {}, returns = noReturns) {
    const next = checkedMixRouting(!!this.patchSources, value, sends, feeds, returns)
    for (const voice of this.voices) voice?.submix(...next)
    this.routing = next
  }
  private open(index: 0 | 1) {
    if (!this.voices[index]) {
      nextScene(this.ctx)
      this.levels.prepare(index)
      this.voices[index] = createStudio(this.ctx, this.fade.ports[index], this.library, this.edge, this.key, this.ceiling, () => this.levels.drive(index), this.patchSources)
      if (this.routing) this.voices[index].submix(...this.routing)
      this.voices[index].setMasterOrder(this.route.deck)
      this.voices[index].monitor(this.listening?.id)
      this.voices[index].eqScope.monitor(this.eqSolo)
    }
    return this.voices[index]
  }
  private get lead() {
    const p = this.passage
    return this.voices[p?.opened && p.progress > 0.5 ? this.other : this.active]
  }
  /** External players join the active deck before inserts, sends and mute.
   * Acquire after update, and reacquire when the host switches decks. */
  input(bus: Bus): GainNode | undefined {
    return this.lead?.inputs[bus]
  }
  manualMix(key: string, value: number) {
    if (!this.patchSources || this.quiet || this.passage || this.mix || this.releaseAt > 0 ||
        this.ctx.state !== 'running' || 'startRendering' in this.ctx) return false
    if (key === 'audioLevel' && (this.fade.master.processing || !(value >= 0 && value <= 100))) return false
    if (!this.lead?.manualMix(key, value)) return false
    if (key === 'audioLevel') this.levels.listen(Math.min(value, this.ceiling?.() ?? 100))
    return true
  }
  private readonly taps = new Set<{ refresh(): void; close(): void }>()
  private refreshViews() {
    this.view.refresh()
    for (const tap of this.taps) tap.refresh()
  }
  /** Read an independent copy before inserts, after inserts before pan, or
   * after pan and Dry. The first two ignore strip mute and solo. The same
   * outlet follows the leading studio until the subscriber closes it. */
  tap(bus: Bus, stage: StripTapStage): { node: GainNode; close(): void } | undefined {
    if (!this.lead || (stage === 'post' && !this.patchSources) || !mixerBuses.some(strip => strip.id === bus) ||
        (stage !== 'pre' && stage !== 'post' && stage !== 'mixer')) return
    const node = this.ctx.createGain()
    let owner: Deck | undefined
    let release: (() => void) | undefined
    const reader = {
      refresh: () => {
        const next = this.quiet ? undefined : this.lead
        if (next === owner) return
        release?.()
        owner = next
        release = next?.connectTap(bus, stage, node)
      },
      close: () => {
        if (!this.taps.delete(reader)) return
        release?.()
        release = owner = undefined
        node.disconnect()
      },
    }
    reader.refresh()
    this.taps.add(reader)
    return { node, close: reader.close }
  }
  /** Actual delay to a strip tap, before any remaining return or Master stages. */
  tapSeconds(bus: Bus, stage: StripTapStage) {
    return this.lead?.tapSeconds(bus, stage) ?? 0
  }
  readonly readBeat = () => this.lead?.readBeat()
  private mix: Crossfader | undefined
  private first: SceneSlot | undefined
  private second: SceneSlot | undefined

  /** Resolve the slot which actually owns this voice. Swapping A/B labels
   * leaves physical decks in place. A new or still-loading scene must never
   * play a note on its predecessor, even between two audio updates. */
  instrument(slot: SceneSlot) {
    const { mix, passage } = this
    if (this.quiet || !mix || slot.before || (slot !== mix.slot('A') && slot !== mix.slot('B'))) return
    if (slot !== this.first && slot !== this.second) return
    if (!passage) return slot === mix.active ? this.lead : undefined
    if (passage.kind !== 'ab' || !passage.opened) return
    return this.voices[slot === this.second ? this.other : this.active]
  }

  /** Each score follower samples the same pulse clock as the notes it
   * follows. Unscoped transport displays keep following the audible lead. */
  private scoreVoice(surface?: Settings) {
    const p = this.passage
    if (surface && p?.opened && p.kind !== 'cut' && !p.brief) {
      if (sameControls(surface, p.from) || (this.first && sameControls(surface, this.first.settings)))
        return this.voices[this.active]
      if (sameControls(surface, p.to) || (this.second && sameControls(surface, this.second.settings)))
        return this.voices[this.other]
    }
    return this.lead
  }
  readonly readTick = (surface?: Settings) => this.scoreVoice(surface)?.readTick()
  readonly readPulse = (surface?: Settings) => this.scoreVoice(surface)?.readPulse()
  readonly readStep = () => this.lead?.readStep() ?? -1
  readonly readVoice = (id: MonitoredVoice) => !this.quiet ? this.lead?.readVoice(id) : undefined
  readonly playVoice = (id: VoiceId, note: number, velocity: number) => {
    if (!this.quiet) this.lead?.playVoice(id, note, velocity)
  }
  private readonly beginnings = new Map<SceneSlot | undefined, Map<VoiceId, number>>()
  /** A deck can wake several instruments before its next update. Coalesce
   * repeated starts only for the same voice on the same deck. */
  readonly beginVoice = (id: VoiceId, slot?: SceneSlot) => {
    let pending = this.beginnings.get(slot)
    if (!pending) {
      pending = new Map()
      this.beginnings.set(slot, pending)
    }
    pending.set(id, this.ctx.currentTime + 2)
  }
  private begins(mix?: Crossfader) {
    if (!this.beginnings.size) return
    const now = this.ctx.currentTime
    for (const [slot, pending] of this.beginnings) {
      if (slot && slot !== mix?.slot('A') && slot !== mix?.slot('B')) {
        this.beginnings.delete(slot)
        continue
      }
      const target = slot ?? mix?.active
      const deck = target ? this.instrument(target) : this.lead
      for (const [id, until] of pending) {
        if (now > until || deck?.beginVoice(id)) pending.delete(id)
      }
      if (!pending.size) this.beginnings.delete(slot)
    }
  }
  prepareField(index: number) {
    this.library.fields.prefetch(index)
  }
  /** Let PAN•FORD's echo go now, in every deck or in one end of an A/B mix. */
  readonly clearTail = (end?: 'from' | 'to') => {
    const { voices, active, other } = this
    if (!end) this.fade.image.clear()
    if (end !== 'to') voices[active]?.clearTail()
    if (end !== 'from') voices[other]?.clearTail()
  }
  private pad: { pitch: number; deck: Deck; release: () => void } | undefined
  private readonly heldPads = new Map<SceneSlot, { deck: Deck; stop: () => void }>()
  private releaseDetachedPads() {
    if (!this.heldPads.size) return
    for (const [slot, { deck, stop }] of this.heldPads) if (this.instrument(slot) !== deck) stop()
  }
  private releasePads() {
    for (const { stop } of this.heldPads.values()) stop()
    this.releasePad()
  }
  private releasePad() {
    this.pad?.release()
    this.pad = undefined
  }
  readonly holdGrain = (pitch: number, slot?: SceneSlot) => {
    const deck = slot ? this.instrument(slot) : this.lead
    if (this.quiet || !deck || !Number.isFinite(pitch)) return
    if (slot) {
      this.heldPads.get(slot)?.stop()
      const release = deck.holdGrain(pitch)
      if (!release) return
      const stop = () => {
        if (this.heldPads.get(slot)?.stop !== stop) return
        this.heldPads.delete(slot)
        release()
      }
      this.heldPads.set(slot, { deck, stop })
      return stop
    }
    this.releasePad()
    const release = deck.holdGrain(pitch)
    if (!release) return
    const pad = { pitch, deck, release }
    this.pad = pad
    return () => { if (this.pad === pad) this.releasePad() }
  }
  private followPad() {
    const pad = this.pad, deck = this.lead
    if (!pad || !deck || deck === pad.deck) return
    // A global preview follows the louder voice through the crossfade.
    // Slot-bound pads stay with their editor until release or replacement.
    pad.release()
    const release = deck.holdGrain(pad.pitch)
    if (!release) {
      this.pad = undefined
      return
    }
    pad.deck = deck
    pad.release = release
  }
  readonly grainMeter = () => this.quiet ? undefined : this.lead?.grainMeter()
  readonly readField = () => this.quiet ? undefined : this.lead?.readField()
  readonly tapeMeter = (id: TapeId) => {
    if (this.quiet) return
    return (id === 'Tape' ? this.fade.master.tape : undefined) ?? this.lead?.tapeMeter(id)
  }
  readonly roomValves = (id?: TrackId) => {
    if (this.quiet) return
    return (id === 'Master' ? this.fade.master.roomValves : undefined) ?? this.lead?.roomValves(id)
  }
  readonly tapMeter = () => this.quiet ? undefined : this.lead?.tapMeter()
  /** Read one physical deck even when the other owns the picture. A MIX
   * light shows that strip's contribution through the equal-power fader.
   * The regular strip meter remains useful for setting levels at either end. */
  deckLevels(mix: Crossfader, side: Side, contribution: boolean, ...[id, stage]: Parameters<MeterReader>) {
    if (this.quiet) return noSignal
    if (id === 'Master') return this.meterLevels(id, stage)
    // A bank's label changes immediately, even while the previous scene
    // plays on. Never lend its meters to the replacement or another mix.
    if (mix !== this.mix) return noSignal
    const slot = mix.slot(side)
    const deck = this.instrument(slot)
    if (!deck) return noSignal
    // Matching patches share one full-level voice. Its editor may be B.
    // There is no equal-power split until a second voice actually opens.
    if (!contribution || !this.passage) return deck.meterLevels(id, stage)
    const share = slot === this.second ? mix.audioProgress : 1 - mix.audioProgress
    if (share <= 0) return noSignal
    const levels = deck.meterLevels(id, stage)
    if (share === 1) return levels
    const gain = Math.sin(share * Math.PI / 2)
    return [levels[0] * gain, levels[1] * gain] as const
  }
  readonly hapticSources: HapticSources = (sends, connect) => {
    if (this.quiet) return
    for (const [index, voice] of this.voices.entries()) {
      const weight = this.fade.weights[index]
      if (!voice || !weight) continue
      for (const [id, db] of sends) {
        const strip = voice.hapticStrip(id)
        if (strip.sendOpen) connect(strip.balance, weight, busGain(db))
      }
    }
  }
  readonly meterLevels: MeterReader = (id, stage) => {
    if (this.quiet) return noSignal
    if (id === 'Master') {
      if (!stage) return this.meters.get(this.output).peaks()
      if (stage === 'Stereoizer') return this.meters.get(this.fade.image.output).peaks()
      if (stage === 'Limiter') return this.meters.get(this.fade.masterOut).peaks()
      // Tape and EQ can move across the crossfader. Follow their owner
      // just as the EQ scope follows the current master route.
      if (stage !== 'Source' && stage !== 'Channel') {
        const shared = this.fade.master.tap(stage, this.meters.release)
        if (shared) return this.meters.get(shared).peaks()
      }
    }
    return this.lead?.meterLevels(id, stage) ?? noSignal
  }
  readonly spectrum: SpectrumReader = (id, bins) => {
    if (this.quiet) return false
    if (id !== 'Master') return this.lead?.spectrum(id, bins) ?? false
    return this.meters.get(this.output).spectrum(bins)
  }
  // The audible Master includes both cues. Individual taps follow the
  // leading cue in exactly the same way as their channel meters.
  scopeTap(id: MeterId) {
    if (!this.quiet) return id === 'Master' ? this.output : this.lead?.scopeTap(id)
  }
  monitor(id: Bus) {
    const request = { id }
    this.listening = request
    for (const deck of this.voices) deck?.monitor(id)
    return () => {
      // A stale pointer release cannot interrupt a newer audition.
      if (this.listening === request) this.endMonitor()
    }
  }
  private endMonitor() {
    if (!this.listening) return
    this.listening = undefined
    for (const deck of this.voices) deck?.monitor()
  }
  schedule(time: number) {
    if (!this.quiet) for (const voice of this.voices) voice?.schedule(time)
  }
  private release() {
    this.cancelRelease?.()
    this.cancelRelease = undefined
    this.voices[this.other]?.close()
    this.voices[this.other] = undefined
    this.note('released')
    this.levels.hold()
    this.releaseAt = 0
  }
  private settle(incoming: boolean, seconds: number) {
    if (incoming) this.active = this.other
    this.note(incoming ? 'advance' : 'stay')
    this.levels.hold(this.other)
    this.fade.move(this.active, seconds)
    this.releaseAt = this.ctx.currentTime + this.fade.lead + seconds + 0.012
    // A slow or hidden scene may stop drawing after the crossfade.
    // Stop scheduling its silent deck as soon as the audio ramp ends.
    this.cancelRelease?.()
    this.cancelRelease = atAudioTime(this.ctx, this.releaseAt, () => this.release())
    this.passage = undefined
  }
  cancelTransition() {
    const p = this.passage
    if (p?.opened) this.settle(p.progress > 0.5, 0.07)
    else this.passage = undefined
  }
  private begin(from: Settings, to: Settings, kind: Passage['kind'], progress: number, complete: boolean) {
    // The same sound on both sides keeps its deck. A mix asks on every frame.
    const same = samePatch(from, to)
    if (!same) this.endMonitor()
    if (!same && kind !== 'ab') this.releasePads()
    this.cancelTransition()
    if (!same) {
      this.passage = { from, to, kind, progress, complete, opened: false, entered: false, brief: false, late: false }
      this.note(kind)
    }
  }
  jump(from: Settings, to: Settings) {
    // Unaddressed strikes belong to the old scene, even on a same-patch
    // cut. Explicit A/B strikes follow their slot through a swap.
    this.beginnings.delete(undefined)
    this.begin(from, to, 'cut', 1, true)
  }
  transition(from: Settings, frame: SlideFrame) {
    if (frame.mode === 'Cut') {
      if (frame.swap) this.jump(from, frame.target)
      return
    }
    const p = this.passage
    if (p?.kind === 'tour' && p.to === frame.target) {
      // The lead deck changes at the midpoint, before the tour can finish.
      if ((p.progress > 0.5) !== (frame.progress > 0.5) || (frame.complete && p.progress <= 0.5))
        this.beginnings.delete(undefined)
      p.progress = frame.progress
      p.complete = frame.complete
    } else if (frame.complete) this.jump(from, frame.target)
    else {
      this.begin(from, frame.target, 'tour', frame.progress, false)
      if (this.passage && frame.progress > 0.5) this.beginnings.delete(undefined)
    }
    if (this.passage) this.passage.entered = isBlend(frame.mode) ? frame.complete : frame.incoming
  }
  /** Someone changed a setting on the way. The crossfade goes on. */
  retarget(from: Settings, to: Settings) {
    const p = this.passage
    if (p?.kind !== 'tour') return
    if (p.from.audioLevel !== from.audioLevel) p.leavingLevel = from.audioLevel
    if (p.to.audioLevel !== to.audioLevel) p.arrivingLevel = to.audioLevel
    Object.assign(p, { from, to })
  }
  private scrub(mix: Crossfader) {
    // Swapping A/B labels reverses the dial, but leaves the actual voices
    // and their room tails untouched.
    const flipped = (mix.side === 'A') === mix.reverse
    const from = mix.shown(flipped ? 'B' : 'A').settings
    const to = mix.shown(flipped ? 'A' : 'B').settings
    const progress = mix.audioProgress
    const p = this.passage
    if (p?.kind === 'ab') {
      p.from = from
      p.to = to
      p.progress = progress
    } else if (progress > 0) this.begin(from, to, 'ab', progress, false)
    if (this.passage) this.passage.entered = mix.reverse
  }
  /** Compatibility for render tools that still pass flow and distance. */
  update(_flow: number, _distance: number, ...args: Parameters<SoundMixer<C>['updateScene']>) {
    this.updateScene(...args)
  }
  updateScene(
    design: SoundScene,
    time: number,
    area?: AreaResponse,
    mix?: Crossfader,
    waiting?: boolean,
    origin?: number | (() => number),
  ) {
    if (waiting && this.passage?.kind === 'cut') {
      const next = this.passage
      // The old scene plays on until the next one is ready. The cut is for that
      // one, and any mix ended with it.
      this.passage = undefined
      try {
        this.updateScene(design, time, area, undefined, true)
      } finally {
        this.passage = next
      }
      return
    }
    if (this.idle !== undefined) {
      this.idle()
      this.idle = undefined
    }
    const starting = this.quiet || this.ctx.currentTime === 0
    this.quiet = false
    this.updated = this.ctx.currentTime
    if (mix) this.scrub(mix)
    else if (this.passage?.kind === 'ab') this.cancelTransition()
    const p = this.passage
    if (this.releaseAt > 0) {
      if (this.ctx.currentTime >= this.releaseAt) {
        this.release()
      } else if (p && !(p.brief && p.late)) {
        this.refreshViews()
        return // Coalesce rapid skips until the quieter port is free.
      }
    }
    const order = effectOrder(design, 'Master')
    // Tape and EQ go back when the bass and its last echo are over. A scene
    // that a cut replaces no longer counts.
    const going = p?.kind === 'cut' ? undefined : p
    const strained = !!this.strained?.(p?.kind === 'tour' && p.opened)
    if (p?.kind === 'tour' && strained) p.brief = true
    // Only commit a new level once a port can take it. Between skips
    // a second fader gesture still needs to attenuate the old drive.
    if (going?.brief) this.takeOver(going)
    // In A/B both decks keep playing. The labels from and to stay with the
    // original decks even after the incoming stage becomes the active one.
    // The two sample calls therefore use opposite values of entered.
    const live = going && !going.late && (!going.entered || going.kind === 'ab')
    const first = live ? this.sample?.(going.from, going.entered, true) : undefined
    const second = going && (!going.brief || going.late)
      ? this.sample?.(going.to, !going.entered, going.kind === 'ab') : undefined
    // Automation can change Engine, Mix or Bypass independently of
    // either saved scene. Compare exactly the frames render() will use.
    const from = first?.settings ?? p?.from
    const to = second?.settings ?? (p?.kind === 'cut' ? design : p?.to)
    // During a blend either port can still be feeding its last PAN•FORD
    // echo to the shared Master after its source level reaches zero.
    const bass = [design, going && from, going && to].some(s => s && s.audioPanFord > 0) ||
      (p?.kind !== 'cut' && !!this.voices[this.active]?.bass) ||
      (!!going && !!this.voices[this.other]?.bass)
    // New delayed Masters start on the sum. A live deck can keep its
    // own filters when a second deck will use exactly the same delay.
    const rate = this.ctx.sampleRate
    const delayed = order.includes('EQ') &&
      (delayedMaster(design, rate) || delayedMaster(from, rate) || delayedMaster(to, rate))
    // Retain the owner through engine edits and unrelated reorders.
    // Moving a live EQ to a cold rack drops its trim while that rack
    // primes. Only differing deck clocks require a move for a blend.
    const splitClocks = from && to && eqSeconds(from, masterKeys, rate) !== eqSeconds(to, masterKeys, rate)
    if (starting || !this.route.order.includes('EQ') || !order.includes('EQ')) this.sharedEQ = delayed
    else if (delayed && (this.route.crossed || splitClocks)) this.sharedEQ = true
    else if (p && !delayed) this.sharedEQ = false
    const worklets = !!this.ctx.audioWorklet
    // A host supplies one chain for the sum, including positions before Tape and EQ.
    const crossed = hostedOrder(design, 'Master').length > 0 || this.sharedEQ || crossesFader(order, design, worklets) ||
      (bass && shapesDeck(order, design, worklets, this.eqSolo))
    let toShared = false
    if (crossed !== this.route.crossed || !sameOrder(order, this.route.order)) {
      const previous = this.route
      this.route = masterRoute(order, crossed)
      // Finish fading a device out before bringing it in on the other
      // side of the crossfader. Two cascaded boosts can otherwise spike.
      const toDeck = this.route.deck.some(name => previous.shared.includes(name))
      toShared = previous.deck.some(name => this.route.shared.includes(name))
      // If an attenuating EQ really must cross (different deck clocks
      // or a shared effect moved ahead of it), avoid a burst at unity
      // while the serial chain fills. Keep boosts staggered as before.
      const hold = toShared && previous.deck.includes('EQ') && design.audioEqTrim < 0
        ? rackSeconds(design, masterKeys, this.route.shared, rate, !!this.ctx.audioWorklet) : 0
      for (const voice of this.voices) voice?.setMasterOrder(this.route.deck, toDeck, hold)
    }
    const firstEar = first && diveAudio(first.settings)
    const secondEar = second && diveAudio(second.settings)
    this.fade.dive.update(going && first && second ? blendDive(firstEar, secondEar, going.progress)
      : diveAudio((going?.brief && (first ?? second)?.settings) || design))
    const ceiling = this.ceiling?.() ?? 100
    // The picture can stay on A even while the sound crosses to B.
    if (going && !going.brief) {
      // Keep the last mapped value, even if the first frame we can
      // draw is already on the incoming side of the fade.
      if (live) going.leavingLevel = (first?.settings ?? going.from).audioLevel
      else going.leavingLevel ??= this.levels.level
      going.arrivingLevel = (second?.settings ?? going.to).audioLevel
      this.levels.blend(going.progress,
        Math.min(going.leavingLevel, ceiling), Math.min(going.arrivingLevel, ceiling), this.active)
    } else {
      // A parked A/B mix has only one voice until the first fader move.
      // Loading B alone must leave A's gain and ringing effects intact.
      const playing = going ? (first ?? second)?.settings ?? (going.late ? going.to : going.from) : design
      this.levels.listen(Math.min(playing.audioLevel, ceiling))
    }
    // The effects see the level at their input, before listener attenuation.
    const bus = atDrive(design, this.levels.bus)
    const loudness = deckLoudness(bus, this.levels.bus ?? ceiling) / 0.77
    this.fade.master.updateMaster(bus, this.route.shared, toShared, area, loudness)
    if (design.audioImageBypass < .5)
      this.fade.image.update(design.audioImageWidth / 100, design.audioImageCreate / 100, 10 ** (design.audioImageTrim / 20))
    else this.fade.image.update(1, 0, 1)
    this.fade.limiter.update(design)
    if (going?.brief) {
      this.handOver(going, first ?? second, time)
      return
    }
    this.mix = mix
    this.first = mix?.shown(mix.flipped ? 'B' : 'A')
    this.second = mix?.shown(mix.flipped ? 'A' : 'B')
    const active = this.open(this.active)
    if (!p) {
      this.releaseDetachedPads()
      // A cut keeps the old cue audible for the remainder of its fade.
      // Release the common delay floor only once its port is silent.
      const retiring = this.releaseAt > 0 ? this.voices[this.other] : undefined
      const timing = retiring && mixTiming(design, retiring.timing, this.ctx.sampleRate, !!this.ctx.audioWorklet)
      if (timing) retiring?.align(timing)
      active.updateScene(design, time, area, timing, origin)
      // A volume edit can replay the old frame during a load. It must
      // leave a new press for the first frame of the requested scene.
      if (!waiting) this.begins(mix)
      this.refreshViews()
      return
    }
    const incoming = this.open(this.other)
    const entering = !p.opened && p.kind === 'tour' && !p.entered
    p.opened = true
    // Opening the second voice for the first time must leave the first
    // editor playing. Compare the physical deck after both ports exist.
    this.releaseDetachedPads()
    // At 48 kHz, 10 ms of Glue on A's Falls strip costs 480 frames. A 12 kHz
    // Converter on B's return costs 436. Both decks need 480 + 436 = 916 frames
    // before Master even though neither needs that much alone. A retiring deck can
    // still have samples in flight.
    const floor = live ? mixTiming(first?.settings ?? p.from, undefined, this.ctx.sampleRate, !!this.ctx.audioWorklet) : active.timing
    const timing = mixTiming(second?.settings ?? (p.kind === 'cut' ? design : p.to), floor, this.ctx.sampleRate, !!this.ctx.audioWorklet)
    if (!live) active.align(timing)
    // A cut or a fade through black can discard the previous stage early.
    // Keep its last listener position and let the old notes ring out.
    if (p.kind === 'cut') incoming.updateScene(design, time, area, timing)
    else {
      if (live) this.render(active, p.from, first, time, timing)
      this.render(incoming, p.to, second, time, timing, entering ? active : undefined)
    }
    if (p.kind === 'ab') this.followPad()
    if (p.complete) this.settle(true, p.kind === 'cut' ? 0.22 : 0.055)
    else this.fade.move(this.active ? 1 - p.progress : p.progress, 0.045)
    this.begins(mix)
    this.refreshViews()
  }
  private render(
    deck: Deck, base: Settings, stage: ReturnType<Listen> | undefined,
    time: number, timing: MixTiming | undefined, before?: Deck,
  ) {
    const s = stage?.settings ?? base
    deck.updateScene(
      s,
      stage?.time ?? time,
      stage?.area,
      timing,
      before?.breakEntry(s),
    )
  }
  /** Leave one scene of a brief blend playing. True once it is the second. */
  private takeOver(p: Passage) {
    // A fade through black can let go of the first scene before the middle.
    const late = p.complete || p.entered || p.progress > 0.5
    if (p.opened || late !== p.late) {
      if (late) this.open(this.other)
      this.settle(late, p.opened ? 0.09 : 0.22)
      this.passage = p
      p.opened = false
      p.late = late
    }
    return late
  }
  /** Call this again and again while the page is hidden. Its picture stops, and
   * both scenes of a blend would play until someone looks. Keep the louder one,
   * and let the blend go on as a brief one after that. A page that streams still
   * draws. An A/B mix is meant to stand still. */
  settleBlend() {
    const p = this.passage
    if (this.quiet || p?.kind !== 'tour' || !p.opened || this.ctx.currentTime - this.updated < 0.5) return
    p.brief = true
    const selected = this.takeOver(p) ? p.arrivingLevel : p.leavingLevel
    // The next picture may be minutes away. Respect both the selected
    // deck and a quieter fader gesture made since the last picture.
    if (selected !== undefined) this.levels.listen(Math.min(selected, this.levels.level, this.ceiling?.() ?? 100))
  }
  /** A blend for a computer that loses sound when two scenes play at once. The
   * first plays until the picture is half way, then the second, with a short
   * fade between them. A blend that has already begun keeps the louder one. */
  private handOver(p: Passage, stage: ReturnType<Listen>, time: number) {
    const active = this.open(this.active), base = p.late ? p.to : p.from
    const retiring = this.releaseAt > 0 ? this.voices[this.other] : undefined
    const timing = retiring && mixTiming(stage?.settings ?? base, retiring.timing, this.ctx.sampleRate, !!this.ctx.audioWorklet)
    if (timing) retiring.align(timing)
    this.render(active, base, stage, time, timing)
    this.begins()
    if (p.complete) this.passage = undefined
    this.refreshViews()
  }
  silence() {
    this.beginnings.clear()
    this.levels.pause()
    this.releasePads()
    this.eqSolo = undefined
    this.endMonitor()
    if (this.quiet) return
    this.quiet = true
    this.meters.clear()
    this.refreshViews()
    this.fade.master.scope.monitor()
    // Fade the downstream reverb history as the two cue gains close.
    this.fade.master.pause()
    this.fade.dive.update()
    for (const voice of this.voices) voice?.silence()
    if (!('startRendering' in this.ctx)) {
      this.idle = afterFade(this.ctx, 0.18, () => {
        this.fade.image.retire()
        this.fade.master.silence()
        this.fade.limiter.retire()
        this.idle = undefined
      })
    }
  }
  retire() {
    this.releasePads()
    this.quiet = true
    this.meters.clear()
    this.refreshViews()
    this.eqSolo = undefined
    this.endMonitor()
    this.cancelRelease?.()
    this.cancelRelease = undefined
    this.idle?.()
    this.idle = undefined
    this.fade.dive.close()
    this.fade.image.retire()
    this.fade.master.silence()
    this.fade.limiter.retire()
    for (const voice of this.voices) voice?.close()
    this.voices.fill(undefined)
    this.beginnings.clear()
    this.mix = this.first = this.second = undefined
    this.levels.retire()
    this.passage = undefined
    this.releaseAt = 0
  }
  close() {
    for (const tap of this.taps) tap.close()
    this.library.close()
    this.retire()
    this.fade.close()
  }
}
