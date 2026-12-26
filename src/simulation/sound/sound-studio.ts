/**
 * One deck of sound for one scene: the way from the strips to the output, the
 * output level, and the timer that books notes ahead. What plays is in
 * ensemble.ts. SoundMixer blends two decks.
 */
import { moodScore } from '../instruments/moods/mood-score'
import { landedShare } from '../water/boiling/boil-away'
import { analogStage } from '../effects/analog'
import type { MixTiming } from './audio-timing'
import type { MonitoredVoice, SceneSound } from './voice'
import { voiceGuard } from './voice-guard'
import { createEnsemble } from './ensemble'
import { infinityEntry } from '../instruments/infinity/infinity'
import type { HammerBlow } from '../instruments/bells/forge-bell'
import { audioNodes } from './audio-nodes'
import type { EdgeReader } from '../modulation/sensors/scene-sensors'
export { grainPitch, grainShape } from '../instruments/grains/grain-player'
import { createTail } from '../instruments/pan-ford/pan-ford-tail'
import { bassHeadroom } from '../effects/compressors/bass-headroom'
import { echoPlayer } from '../effects/echo/echo'
import { createInsert, sameOrder } from './mixer/insert'
import { deckEffects, masterEffects, type RackEffect } from './mixer/effect-chains'
import type { TapeId } from '../effects/tape/tape-design'
import type {KeyReader} from '../effects/compressors/bus-glue'
import { tapeRack } from '../effects/tape/tape'
import { createMixer, type MeterReader, noSignal } from './mixer/mixer'
import { PulseClock } from './pulse-clock'
import { createTrails, type SoundScene } from './soundscape'
import type { AreaResponse } from './rooms/environmental-acoustics'
import { audioDefaults, type AudioDesign } from './audio-design'
import { soundLibrary, type SoundLibrary } from './sound-library'
export { joinLoop, soundLibrary } from './sound-library'

export function createStudio(
  ctx: AudioContext | OfflineAudioContext,
  destination: AudioNode = ctx.destination,
  shared?: SoundLibrary,
  edge?: EdgeReader,
  readKey?: KeyReader,
  ceiling?: () => number | undefined,
  sharedLevel?: () => number | undefined,
) {
  const library = shared ?? soundLibrary(ctx)
  const nodes = audioNodes(ctx)
  const { set, gain, filter } = nodes
  function saturate() {
    const limiter = ctx.createWaveShaper()
    limiter.curve = Float32Array.from({ length: 4097 }, (_, i) => Math.tanh((i / 2048 - 1) * 2) * 0.5)
    return limiter
  }

  // The two parallel returns meet this dry path just before Master.
  function processBus() {
    const input = gain(1)
    const drive = gain(1)
    const tone = filter('lowpass', 9800)
    const output = gain(1)
    input.connect(filter('highpass', 27)).connect(drive).connect(saturate()).connect(tone).connect(output)
    const delay = ctx.createDelay(2)
    const echo = gain(0)
    const feedback = gain(0)
    tone.connect(delay).connect(filter('lowpass', 3400)).connect(echo).connect(output)
    echo.connect(feedback).connect(delay)
    let trails: ReturnType<typeof createTrails> | undefined
    function update(s: AudioDesign) {
      set(drive.gain, 1 + 9 * (s.audioDrive / 100) ** 2)
      set(tone.frequency, Math.min(s.audioCutoff, ctx.sampleRate * 0.47))
      set(delay.delayTime, 45 / s.audioTempo)
      set(echo.gain, s.audioEcho * 0.008)
      set(feedback.gain, 0.77)
      if (s.audioOrbit) trails ??= createTrails(nodes, tone, output)
      trails?.(s)
    }
    return { input, output, update }
  }
  const dryBus = processBus()
  const sum = gain(1)
  const output = gain(0)
  const tape = tapeRack(nodes, sum, undefined, readKey, library)
  const mixer = createMixer(nodes, dryBus.input, tape.b.input, output, tape, readKey)
  const { inputs } = mixer
  const panFord = mixer.strip('PanFord')
  const tail = createTail(nodes, panFord.balance, panFord.output)
  // The drive, filters and peak guard that the other strips share would bend
  // its sines and pull a deep note down whenever the water is loud. The strip
  // joins behind them at this deck's Master level. That level is there from
  // the start: fading in with the water softens the first note.
  const bass = gain(0)
  let bassFirst = true
  panFord.output.disconnect()
  panFord.output.connect(bass)
  const headroom = bassHeadroom(nodes, bass, output, destination)
  const clock = new PulseClock()
  const parts = voiceGuard()
  dryBus.output.connect(sum)
  const ping = echoPlayer(nodes, sum, dryBus.input, tape.b.input, id =>
    id === 'Master' ? sum : id === 'TapeA' ? tape.a.input : id === 'TapeB' ? tape.b.input : inputs[id],
  )
  // Keep each cue's peak guard and listener gain at the original handoff.
  // SoundMixer owns the common inserts after the two cues have mixed.
  const guard = saturate()
  guard.connect(output).connect(destination)
  const tone = analogStage(nodes, 'Master', sum)
  const master = createInsert('Master', tone.output, guard, readKey, undefined, library)
  let deckOrder: readonly RackEffect[] | undefined
  function setMasterOrder(order: readonly RackEffect[], stagger = false) {
    deckOrder = order
    if (timer !== undefined) master.updateMaster(design, order, stagger)
  }

  // Everything that plays, up to the way into its strip
  const ensemble = createEnsemble({ nodes, inputs, library, clock, edge, level: { update: setLevel } })

  let design: SoundScene = audioDefaults // the frame that plays now
  const harmony = moodScore()
  let written: SoundScene = audioDefaults
  let currentBar = 0
  function scoreAt(step: number) {
    const bar = Math.floor(step / 16)
    return bar === currentBar ? design : harmony(written, bar)
  }
  let timer: number | undefined // runs while this deck plays
  let silentFrom = 0 // when the last fade is over, in seconds of the audio clock

  /** Book what is due, on the audio clock. Offline rendering calls this itself. */
  function schedule(start = ctx.currentTime, origin?: number) {
    ensemble.schedule(design, start, origin, scoreAt)
  }

  function silence() {
    // Stop the notes and close the output before anything that can fail.
    const playing = timer !== undefined
    if (playing) silentFrom = ctx.currentTime + nodes.lead + 0.18
    clearInterval(timer)
    timer = undefined
    set(output.gain, 0, 0.018)
    parts.end('PanFord', tail.clear)
    if (playing) ensemble.silence()
    parts.end('Echo', ping.stop)
    master.scope.monitor()
    if (playing) tape.silence(() => {
      master.silence()
      mixer.silence()
    })
  }
  function setLevel(s: SoundScene, _: number, { intensity }: SceneSound) {
    const follow = s.audioResponse / 100
    const response = 1 - follow + follow * intensity
    // Every master volume passes here, whichever scene, mapping, macro or
    // transition supplied it. The listener's own limit has the last word.
    // It drops to that at once: a scene left at full level must not carry over.
    const mix = sharedLevel?.()
    const most = mix ?? ceiling?.() ?? Infinity
    const level = mix ?? Math.min(s.audioLevel, most)
    const loudness = 0.014 * level * response
    const drop = (param: AudioParam) => param.value > 0.014 * most * response ? 0.004 : undefined
    set(output.gain, loudness, drop(output.gain))
    // The voice closes itself when sound stops, so this stays at its level.
    if (bassFirst) nodes.initialize(bass.gain, loudness)
    else set(bass.gain, loudness, drop(bass.gain))
    bassFirst = false
    parts.run('PanFord', () => {
      headroom.update(s.audioPanFord > 0, level)
      tail.update(s, ensemble.echo('PanFord'))
    })
  }

  function update(
    flow: number,
    distance: number,
    scene: SoundScene,
    sceneTime: number,
    area?: AreaResponse,
    impact?: HammerBlow,
    timing?: MixTiming,
    origin?: number,
  ) {
    written = scene
    currentBar = Math.max(0, Math.floor(clock.stepAt(ctx.currentTime) / 16))
    const s = harmony(scene, currentBar)
    design = s
    ensemble.glass.update(s.audioNightGlass)
    // Closer and fuller falls are louder.
    const intensity = Math.min(1, Math.sqrt(Math.max(0, flow) / 17)) / (1 + 0.033 * distance)
    if (timer === undefined && ctx.currentTime >= silentFrom) nodes.begin()
    mixer.update(s, timing, area)
    dryBus.update(s)
    tone.update(s)
    const standalone = s.effectChains?.Master
    const order = deckOrder ?? (standalone && !sameOrder(standalone, masterEffects) ? standalone : deckEffects)
    master.updateMaster(s, order, false, area)
    // Only the sound of water fades when the falls boil away above the pool.
    const landing = Math.sqrt(landedShare(s))
    ensemble.update(s, sceneTime, { intensity, landing, impact, area })
    if (timer === undefined) {
      schedule(ctx.currentTime, origin)
      timer = 'startRendering' in ctx ? -1 : window.setInterval(schedule, 40)
    }
  }
  function close() {
    parts.end('PanFord', tail.close)
    parts.end('PanFord', headroom.close)
    silence()
    ensemble.close()
    nodes.stop()
    mixer.close()
    tape.close()
    master.close()
    tone.close()
    output.disconnect()
    bass.disconnect()
    if (!shared) library.close()
  }
  const meterLevels: MeterReader = (id, stage) => {
    if (timer === undefined) return noSignal
    if (id !== 'Master' || !stage) return mixer.meterLevels(id, stage)
    if (stage === 'Limiter') return noSignal
    // Master tone is upstream of the deck's movable insert path.
    return mixer.readTap(stage === 'Source' ? sum : master.tap(stage, mixer.releaseTap))
  }
  return {
    get ready() { return Promise.all([ensemble.ready, tape.ready, mixer.ready, master.ready, tail.ready, headroom.ready]).then(() => undefined) },
    get timing(){return mixer.timing},
    align: mixer.align,
    readVoice: (id: MonitoredVoice) => timer === undefined ? undefined : ensemble.read(id),
    /** Every new scene asks for this, also one that plays on in this deck. */
    clearTail() {
      tail.clear()
      ensemble.restart()
    },
    /** PAN•FORD plays, or its last echo still rings. */
    get bass() { return design.audioPanFord > 0 || tail.rings },
    playVoice: ensemble.play,
    beginVoice: ensemble.begin,
    insert:mixer.insert,
    setMasterOrder,
    tapeMeter: (id: TapeId) => id === 'Tape' ? master.tape : tape.read(id),
    tapMeter: tape.a.effect.readTaps,
    grainMeter: ensemble.grainMeter,
    readField: () => timer === undefined ? undefined : ensemble.readField(),
    holdGrain: (pitch: number) => timer === undefined ? undefined : ensemble.holdGrain(design, pitch),
    inputs,
    schedule,
    update,
    output,
    silence,
    close,
    breakEntry: (next: SoundScene) => timer === undefined ? undefined : infinityEntry(clock, ctx.currentTime, design, next),
    readStep: () => timer === undefined ? -1 : clock.stepAt(ctx.currentTime),
    readTick: () => timer === undefined ? undefined : clock.at(ctx.currentTime),
    meterLevels,
    eqScope: master.scope,
    spectrum: mixer.spectrum,
    scopeTap: mixer.scopeTap,
    monitor: mixer.monitor,
    ping: ping.play,
  }
}
