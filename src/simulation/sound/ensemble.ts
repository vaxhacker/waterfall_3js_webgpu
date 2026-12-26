/**
 * Everything that plays on one deck, and whose turn comes when. A new instrument
 * goes into the voice rack, which has its place here already. The path behind
 * the strips, the output level and the timer are in sound-studio.ts.
 */
import { nightGlass } from '../instruments/night-glass/night-glass'
import { scheduleAhead } from './audio-playback'
import { whitewater } from './audio-water'
import { createBells } from '../instruments/bells/bells'
import { createBreakKit } from '../instruments/drums/break-kit'
import { createBubbles } from '../instruments/falls/bubbles'
import { createCarrier } from '../instruments/carrier/carrier'
import { createChant } from '../instruments/chant/chant'
import { createFieldPlayer } from '../instruments/field/field-player'
import { createFire } from '../instruments/fire/fire-sound'
import { createGrains } from '../instruments/grains/grain-player'
import { createInfinity } from '../instruments/infinity/infinity'
import { createMetal } from '../instruments/metal/metal'
import { createPercussion } from './percussion'
import type { PulseClock } from './pulse-clock'
import type { EdgeReader } from '../modulation/sensors/scene-sensors'
import { createSequencer } from './sequencer'
import type { SoundLibrary } from './sound-library'
import { createSoundscape, type SoundScene } from './soundscape'
import { createStrata } from '../instruments/drone/strata'
import { struckTones } from './struck-tone'
import type { Bus } from './mixer/strip-catalog'
import { createTide } from '../instruments/falls/tide'
import type { MonitoredVoice, SceneSound, SoundPart, VoiceId, VoiceNodes } from './voice'
import { voiceGuard } from './voice-guard'
import { createVoiceRack } from './voice-rack'
import { seating, type Seat } from './voice-seat'
import { wildlifeVoices } from '../instruments/aviary/wildlife'

/** What a deck lends to its instruments. */
interface Stage {
  readonly nodes: VoiceNodes
  /** The way into each strip of the mixer. */
  readonly inputs: Readonly<Record<Bus, AudioNode>>
  readonly library: SoundLibrary
  readonly clock: PulseClock
  readonly edge: EdgeReader | undefined
  /** Sets the output level. It has its turn in the middle of the others. */
  readonly level: Required<Pick<SoundPart, 'update'>>
}

export function createEnsemble({ nodes, inputs, library, clock, edge, level }: Stage) {
  const { ctx } = nodes
  const { noise } = library
  const glass = nightGlass(nodes, library.glass)
  let sampleGlass = false
  const guard = voiceGuard()
  const seat = seating(ctx, guard)
  const strike = struckTones(nodes)
  const rack = createVoiceRack(nodes, inputs, library.voices, clock, edge)

  /** Noise without a seam, for all that hisses and roars. */
  function noiseLoop(rate: number, offset: number) {
    const source = nodes.track(ctx.createBufferSource())
    source.buffer = noise
    source.loop = true
    source.playbackRate.value = rate
    source.loopStart = library.start
    // Without an end, Firefox and Safari ignore the start and replay the seam.
    source.loopEnd = noise.duration
    source.start(0, offset)
    return source
  }

  // There from the start, until the deck closes

  const tide = createTide(nodes)
  const pool = tide.shore(inputs.Falls)
  const bank = tide.shore(inputs.Field)

  const rings = seat('Rings', createPercussion(nodes, noise, inputs.Rings, glass))
  const infinity = seat('Infinity', createInfinity(nodes, inputs.Infinity, clock))
  const synth = seat('Synth', createSequencer(nodes, inputs.Synth, edge, glass))

  const deep = noiseLoop(0.78, library.start)
  const wind = noiseLoop(1.16, 1.1)
  const water = whitewater(nodes, deep, wind, pool.inlet)
  const falls = seat('Falls', water)
  const drops = seat('Drops', createBubbles(strike, pool.inlet))
  const recorder = createFieldPlayer(nodes, library.fields, bank.inlet, water.substitute)
  const field = seat('Field', recorder)

  // Grains cut up noise until the recording has loaded.
  let closed = false
  let sample = noise
  const recording = library.recording.then((clip) => {
    if (clip && !closed) sample = clip.buffer
  })

  const metal = seat('Metal', createMetal(nodes, wind, inputs.Metal))
  const pad = createStrata(nodes, inputs.Drone, clock, glass)
  const strata = seat('Drone', pad)
  const drums = seat('Drums', createBreakKit(nodes, strike, noise, inputs.Drums, glass))
  const bells = seat('Bells', createBells(nodes, strike, inputs.Bells, glass))
  const cutter = createGrains(
    nodes,
    pool.foam,
    inputs.Grains,
    () => (sampleGlass ? glass.grain() : undefined) ?? sample,
    library,
  )
  const grains = seat('Grains', cutter)

  // Built when they are first heard

  const carrier = seat('Carrier', {
    levels: ['audioCarrier'],
    build: (s) => createCarrier(nodes, inputs.Carrier, s),
    leaves: () => true,
  })
  const chant = seat('Chant', {
    levels: ['audioChant'],
    build: () => createChant(nodes, noise, inputs.Chant),
    leaves: (_, unheard) => unheard > 1,
  })
  const calls = seat('Choir and birds', {
    levels: ['audioChoir', 'audioCalls', 'audioPulse', 'audioMacaw'],
    build: () => createSoundscape(nodes, inputs, wind, glass),
  })
  const wildlife = seat('Wildlife', {
    levels: ['audioCrickets', 'audioBirdsong'],
    build: () => wildlifeVoices(nodes, inputs),
  })
  const fire = seat('Fire', {
    levels: ['audioFlame', 'audioTimber', 'audioEmbers'],
    build: () => createFire(nodes, noise, wind, inputs.Fire),
  })

  // Whose turn comes when. The order is part of the sound: the parts draw from
  // one row of random numbers, and Infinity reads the pulses just booked.
  // The output level is set between the early and the late.
  const early = [rings, synth, infinity, rack, carrier, chant, calls, wildlife, fire]
  const late = [falls, field, grains, strata, metal, drums, bells]
  const everyone = [...early, ...late]
  const turns = {
    frame: [...early, level, tide, ...late],
    beforePulses: [field, calls, wildlife, fire, chant, rack],
    pulse: [strata, rack, rings, synth, calls, drums, bells],
    afterPulses: [infinity, drops, grains],
  }

  let resumed = false // false until the first schedule after a pause

  /** The settings with the swing that this pulse was booked with. It reads
   * through to the scene, since a spread copies only what this frame changed. */
  const swung = (s: SoundScene, swing: number): SoundScene =>
    swing === s.audioSwing
      ? s
      : Object.create(s, { audioSwing: { value: swing, enumerable: true } })

  // These answer to a name that is not in the rack.
  const monitors = { Strata: strata, Chant: chant, Synth: synth } satisfies Record<
    Exclude<MonitoredVoice, VoiceId>,
    Seat
  >
  const isMonitor = (id: MonitoredVoice): id is keyof typeof monitors => Object.hasOwn(monitors, id)

  return {
    glass,
    update(s: SoundScene, sceneTime: number, scene: SceneSound) {
      sampleGlass = s.audioGrainLive < 100
      for (const part of turns.frame) part.update(s, sceneTime, scene)
    },

    /** Book all that is due before the horizon. This runs on the audio clock,
     * whatever the frame rate. After a background tab wakes up, what it missed
     * is left out instead of played in a burst. */
    schedule(s: SoundScene, start: number, origin?: number, scoreAt = (_step: number) => s) {
      const now = start + 0.008
      const horizon = now + scheduleAhead
      for (const part of turns.beforePulses) part.schedule(s, now, horizon)
      if (!resumed) {
        // The pad's Night Glass notes stay booked. Only restore its pending bar entrance.
        for (const p of clock.resume(start, origin ?? now)) {
          pad.resume(p.step, p.time)
          rack.pulse(swung(scoreAt(p.step), p.swing), p.step, p.swung, p.seconds)
        }
        resumed = true
      }
      clock.schedule(start, horizon, 15 / s.audioTempo, s.audioSwing, (p) => {
        // The straight pulse can be past while a swung attack is still due.
        if (p.time >= start) grains.pulse(s, p.step, p.time, p.seconds)
        const settings = swung(scoreAt(p.step), p.swing)
        for (const part of turns.pulse) part.pulse(settings, p.step, p.swung, p.seconds)
      })
      for (const part of turns.afterPulses) part.schedule(s, now, horizon)
    },

    /** The next scene is there. What kept failing may try again. */
    restart() {
      guard.restart()
      rack.restart()
    },
    silence() {
      resumed = false
      for (const part of everyone) part.silence()
    },
    close() {
      closed = true
      for (const part of everyone) part.close()
    },

    get ready() {
      return Promise.all([recording, glass.ready, ...everyone.map((part) => part.ready)])
    },
    read: (id: MonitoredVoice) => (isMonitor(id) ? monitors[id].read() : rack.read(id)),
    play: rack.play,
    begin: rack.begin,
    /** Opens the way into a voice's own echo. */
    echo: rack.echo,
    readField: recorder.view,
    grainMeter: cutter.meter,
    holdGrain: cutter.hold,
  }
}
