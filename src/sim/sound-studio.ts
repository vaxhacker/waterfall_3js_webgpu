import { analogStage } from './analog'
import type { MixTiming } from './audio-timing'
import { scheduleAhead } from './audio-playback'
import type { MonitoredVoice, SceneSound, VoiceReading } from './voice'
import { voiceGuard } from './voice-guard'
import { createVoiceRack } from './voice-rack'
import { createInfinity, infinityEntry } from './infinity'
import type { HammerBlow } from './forge-bell'
import { createBells } from './bells'
import { createBreakKit } from './break-kit'
import { createBubbles } from './bubbles'
import { createMetal } from './metal'
import { createStrata } from './strata'
import { struckTones } from './struck-tone'
import { createTide } from './tide'
import { audioNodes } from './audio-nodes'
import type { EdgeReader } from './scene-sensors'
import { whitewater } from './audio-water'
import { createFieldPlayer } from './field-player'
import { createGrains } from './grain-player'
export { grainPitch, grainShape } from './grain-player'
import { createChant } from './chant'
import { createCarrier } from './carrier'
import { createTail } from './pan-ford-tail'
import { bassHeadroom } from './bass-headroom'
import { createSequencer } from './sequencer'
import { echoPlayer } from './echo'
import { createInsert, sameOrder } from './insert'
import { masterEffects, type RackEffect } from './effect-chains'
import type { TapeId } from './tape-design'
import type {KeyReader} from './bus-glue'
import { tapeRack } from './tape'
import { createMixer, type MeterReader, noSignal } from './mixer'
import { PulseClock } from './pulse-clock'
import { createPercussion } from './percussion'
import { wildlifeVoices } from './wildlife'
import { createFire } from './fire-sound'
import { createSoundscape, createTrails, type SoundScene } from './soundscape'
import type { AreaResponse } from './environmental-acoustics'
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
) {
  const library = shared ?? soundLibrary(ctx)
  const pending = new AbortController()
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
  const timeline = new PulseClock()
  const parts = voiceGuard()
  const instruments = createVoiceRack(nodes, inputs, library.voices, timeline, edge)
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
  const defaultDeck = masterEffects.slice(0, 2)
  let deckOrder: readonly RackEffect[] | undefined
  function setMasterOrder(order: readonly RackEffect[], stagger = false) {
    deckOrder = order
    if (timer !== undefined) master.updateMaster(design, order, stagger)
  }

  const tide = createTide(nodes)
  const falls = tide.shore(inputs.Falls)
  const recording = tide.shore(inputs.Field)
  const water = falls.inlet
  const noise = library.noise
  const percussion = createPercussion(nodes, noise, inputs.Rings)
  const infinity = createInfinity(nodes, inputs.Infinity, timeline)
  const sequencer = createSequencer(nodes, inputs.Synth, edge)
  let chant: ReturnType<typeof createChant> | undefined
  let lastChant = 0
  let carrierPair: ReturnType<typeof createCarrier> | undefined
  function loop(buffer: AudioBuffer, rate: number) {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.playbackRate.value = rate
    return nodes.track(source)
  }
  const deep = loop(noise, 0.78)
  const wind = loop(noise, 1.16)
  deep.loopStart = wind.loopStart = library.start
  // Without an end, Firefox and Safari ignore the start and replay the seam.
  deep.loopEnd = wind.loopEnd = noise.duration
  deep.start(0, deep.loopStart)
  wind.start(0, 1.1)
  const cascade = whitewater(nodes, deep, wind, water)
  const waterPlayer = createFieldPlayer(nodes, library.fields, recording.inlet, cascade.substitute)
  let sample = noise
  const ready = library.recording.then((clip) => {
    if (clip && !pending.signal.aborted) sample = clip.buffer
  })

  const strike = struckTones(nodes)
  const metal = createMetal(nodes, wind, inputs.Metal)
  const strata = createStrata(nodes, inputs.Drone, timeline)
  const drums = createBreakKit(nodes, strike, noise, inputs.Drums)
  const bells = createBells(nodes, strike, inputs.Bells)
  const drops = createBubbles(strike, water)
  const grains = createGrains(nodes, falls.foam, inputs.Grains, () => sample, library)
  let design = audioDefaults
  let wildlife: ReturnType<typeof wildlifeVoices> | undefined
  let fire: ReturnType<typeof createFire> | undefined
  let soundscape: ReturnType<typeof createSoundscape> | undefined
  function pulseDesign(swing: number) {
    return swing === design.audioSwing ? design : { ...design, audioSwing: swing }
  }
  function pulse(step: number, time: number, tick: number, swing: number) {
    const s = pulseDesign(swing)
    parts.run('Drone', () => strata.pulse?.(s, step, time, tick))
    instruments.pulse(s, step, time, tick)
    parts.run('Rings', () => percussion.pulse(s, step, time))
    parts.run('Synth', () => sequencer.pulse(s, step, time, tick))
    parts.run('Choir and birds', () => soundscape?.pulse(s, step, time))
    parts.run('Drums', () => drums.pulse?.(s, step, time, tick))
    parts.run('Bells', () => bells.pulse?.(s, step, time, tick))
  }

  // Schedule on the audio clock, independently of GPU frame rate. Skip
  // missing intervals after a background tab wakes instead of playing a burst.
  let timer: number | undefined
  let silentFrom = 0
  function schedule(clock = ctx.currentTime, origin?: number) {
    const now = clock + 0.008
    const horizon = now + scheduleAhead
    const s = design
    const tick = 15 / s.audioTempo
    parts.run('Field', () => waterPlayer.schedule(s))
    parts.run('Choir and birds', () => soundscape?.schedule(s, now, horizon))
    parts.run('Wildlife', () => wildlife?.schedule(s, now, horizon))
    parts.run('Fire', () => fire?.schedule(s, now, horizon))
    parts.run('Chant', () => chant?.schedule(s, now, horizon))
    instruments.schedule(s, now, horizon)
    if (timer === undefined) {
      // Restore only the voice rack's queued strikes and pending Strata
      // entrance. Other strips keep their scheduled nodes across a pause.
      for (const p of timeline.resume(clock, origin ?? now)) {
        parts.run('Drone', () => strata.pulse?.(s, p.step, p.swung, p.seconds))
        instruments.pulse(pulseDesign(p.swing), p.step, p.swung, p.seconds)
      }
    }
    timeline.schedule(clock, horizon, tick, s.audioSwing, ({ step, time, seconds, swing, swung }) => {
      // The straight pulse can be past while a swung attack is still due.
      if (time >= clock) parts.run('Grains', () => grains.pulse(s, step, time, seconds))
      pulse(step, swung, seconds, swing)
    })
    parts.run('Infinity', infinity.schedule)
    parts.run('Drops', () => drops.schedule?.(s, now, horizon))
    parts.run('Grains', () => grains.schedule(s, now, horizon))
  }

  function silence() {
    // Stop the notes and close the output before anything that can fail.
    const playing = timer !== undefined
    if (playing) silentFrom = ctx.currentTime + nodes.lead + 0.18
    clearInterval(timer)
    timer = undefined
    set(output.gain, 0, 0.018)
    parts.end('Infinity', infinity.silence)
    parts.end('PanFord', tail.clear)
    parts.end('Drone', () => strata.silence?.())
    instruments.silence()
    parts.end('Echo', ping.stop)
    master.scope.monitor()
    if (!playing) return
    parts.end('Chant', () => chant?.silence())
    parts.end('Grains', grains.silence)
    tape.silence(() => {
      master.silence()
      mixer.silence()
    })
  }
  function update(
    flow: number,
    distance: number,
    s: SoundScene,
    sceneTime: number,
    area?: AreaResponse,
    impact?: HammerBlow,
    timing?: MixTiming,
    origin?: number,
  ) {
    design = s
    const intensity = Math.min(1, Math.sqrt(Math.max(0, flow) / 17)) / (1 + 0.033 * distance)
    const scene: SceneSound = { intensity, impact }
    if (timer === undefined && ctx.currentTime >= silentFrom) nodes.begin()
    mixer.update(s, timing, area)
    dryBus.update(s)
    tone.update(s)
    const standalone = s.effectChains?.Master
    const order = deckOrder ?? (standalone && !sameOrder(standalone, masterEffects) ? standalone : defaultDeck)
    master.updateMaster(s, order, false, area)
    parts.run('Rings', () => percussion.update(s))
    parts.run('Synth', () => sequencer.update(s))
    parts.run('Infinity', () => infinity.update(s))
    instruments.update(s, sceneTime, scene)
    if (s.audioCarrier) {
      carrierPair ??= parts.build('Carrier', () => createCarrier(nodes, inputs.Carrier, s))
      parts.run('Carrier', () => carrierPair?.update(s))
    } else if (carrierPair) {
      parts.end('Carrier', carrierPair.close)
      carrierPair = undefined
    }
    if (s.audioChant) {
      chant ??= parts.build('Chant', () => createChant(nodes, noise, inputs.Chant))
      lastChant = ctx.currentTime
    } else if (chant && ctx.currentTime - lastChant > 1) {
      parts.end('Chant', chant.close)
      chant = undefined
    }
    parts.run('Chant', () => chant?.update(s))
    if (s.audioChoir || s.audioCalls || s.audioPulse || s.audioMacaw)
      soundscape ??= parts.build('Choir and birds', () => createSoundscape(nodes, inputs, wind))
    parts.run('Choir and birds', () => soundscape?.update(s, sceneTime))
    if (s.audioCrickets || s.audioBirdsong) wildlife ??= parts.build('Wildlife', () => wildlifeVoices(nodes, inputs))
    parts.run('Wildlife', () => wildlife?.update(s))
    if (s.audioFlame || s.audioTimber || s.audioEmbers)
      fire ??= parts.build('Fire', () => createFire(nodes, noise, wind, inputs.Fire))
    parts.run('Fire', () => fire?.update(s))
    const follow = s.audioResponse / 100
    const response = 1 - follow + follow * intensity
    // Every master volume passes here, whichever scene, mapping, macro or
    // transition supplied it. The listener's own limit has the last word.
    // It drops to that at once: a scene left at full level must not carry over.
    const most = ceiling?.() ?? Infinity
    const loudness = 0.014 * Math.min(s.audioLevel, most) * response
    const drop = (param: AudioParam) => param.value > 0.014 * most * response ? 0.004 : undefined
    set(output.gain, loudness, drop(output.gain))
    // The voice closes itself when sound stops, so this stays at its level.
    if (bassFirst) nodes.initialize(bass.gain, loudness)
    else set(bass.gain, loudness, drop(bass.gain))
    bassFirst = false
    parts.run('PanFord', () => {
      headroom.update(s.audioPanFord > 0, Math.min(s.audioLevel, most))
      tail.update(s, instruments.echo('PanFord'))
    })
    tide.update(s, sceneTime, scene)
    parts.run('Falls', () => cascade.update(s, sceneTime, scene))
    parts.run('Field', () => waterPlayer.update(s))
    parts.run('Grains', () => grains.update(s))
    parts.run('Drone', () => strata.update?.(s, sceneTime, scene))
    parts.run('Metal', () => metal.update?.(s, sceneTime, scene))
    parts.run('Drums', () => drums.update?.(s, sceneTime, scene))
    parts.run('Bells', () => bells.update?.(s, sceneTime, scene))
    if (timer === undefined) {
      schedule(ctx.currentTime, origin)
      timer = 'startRendering' in ctx ? -1 : window.setInterval(schedule, 40)
    }
  }
  function close() {
    parts.end('PanFord', tail.close)
    parts.end('PanFord', headroom.close)
    silence()
    pending.abort()
    parts.end('Chant', () => chant?.close())
    parts.end('Carrier', () => carrierPair?.close())
    parts.end('Field', waterPlayer.close)
    instruments.close()
    parts.end('Drone', () => strata.close?.())
    parts.end('Metal', () => metal.close?.())
    nodes.stop()
    parts.end('Grains', grains.close)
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
    get ready() { return Promise.all([ready, waterPlayer.ready, tape.ready, grains.ready, mixer.ready, master.ready, instruments.ready, tail.ready, headroom.ready]).then(() => undefined) },
    get timing(){return mixer.timing},
    align: mixer.align,
    readVoice(id: MonitoredVoice): VoiceReading | undefined {
      if (id === 'Strata') return timer === undefined ? undefined : strata.read?.()
      if (id === 'Chant') return timer === undefined ? undefined : chant?.read()
      if (id === 'Synth') return timer === undefined ? undefined : sequencer.read()
      return instruments.read(id)
    },
    clearTail: tail.clear,
    /** PAN•FORD plays, or its last echo still rings. */
    get bass() { return design.audioPanFord > 0 || tail.rings },
    playVoice: instruments.play,
    beginVoice: instruments.begin,
    insert:mixer.insert,
    setMasterOrder,
    tapeMeter: (id: TapeId) => id === 'Tape' ? master.tape : tape.read(id),
    tapMeter: tape.a.effect.readTaps,
    grainMeter: grains.meter,
    readField: () => timer === undefined ? undefined : waterPlayer.view(),
    holdGrain: (pitch: number) => timer === undefined ? undefined : grains.hold(design, pitch),
    inputs,
    schedule,
    update,
    output,
    silence,
    close,
    breakEntry: (next: SoundScene) => timer === undefined ? undefined : infinityEntry(timeline, ctx.currentTime, design, next),
    readStep: () => timer === undefined ? -1 : timeline.stepAt(ctx.currentTime),
    readTick: () => timer === undefined ? undefined : timeline.at(ctx.currentTime),
    meterLevels,
    eqScope: master.scope,
    spectrum: mixer.spectrum,
    scopeTap: mixer.scopeTap,
    monitor: mixer.monitor,
    ping: ping.play,
  }
}
