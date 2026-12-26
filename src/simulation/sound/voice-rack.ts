/**
 * The voices of one deck: instruments that each have a strip of their own, come
 * with its level and leave after it. To add one, put its builder in voiceBuilders.
 */
import type { PulseClock } from './pulse-clock'
import type { AudioDesign } from './audio-design'
import type { SoundScene } from './soundscape'
import type { EdgeReader } from '../modulation/sensors/scene-sensors'
import { strikeListener } from './strike-input'
import { voiceGuard } from './voice-guard'
import { seating, type Seat } from './voice-seat'
import { mapValues } from '../core/typed'
import { createSankyoku } from '../instruments/sankyoku/sankyoku'
import { apolloRadio } from '../instruments/apollo/apollo'
import { scriptureVoice } from '../instruments/scripture/scripture'
import { brinEnsemble } from '../instruments/brin/brin'
import { createCity } from '../instruments/city/city'
import { createRainmaker } from '../instruments/rainmaker/rainmaker'
import { createTekher } from '../instruments/tekher/tekher'
import { createSpirit } from '../instruments/spirit/spirit'
import { createPanFord } from '../instruments/pan-ford/pan-ford'
import { createWf2080 } from '../instruments/wf2080/wf2080'
import { createWf33 } from '../instruments/wf33/wf33'
import { createDidgeridoo } from '../instruments/didgeridoo/didgeridoo'
import { createSteelPan } from '../instruments/steel-pan/steel-pan'
import type { SceneSound, VoiceBuilder, VoiceId, VoiceNodes } from './voice'

/** Every voice. Some keep material that all decks of a library share, so ask
 * for the builders once per library. */
export function voiceBuilders() {
  return {
    Steel: createSteelPan,
    Didgeridoo: createDidgeridoo,
    Spirit: createSpirit,
    Tekher: createTekher,
    Rainmaker: createRainmaker,
    Sankyoku: createSankyoku,
    Brin: brinEnsemble(),
    City: createCity,
    Apollo: apolloRadio(),
    Scripture: scriptureVoice(),
    PanFord: createPanFord,
    Wf2080: createWf2080,
    Wf33: createWf33,
  } satisfies Record<VoiceId, VoiceBuilder>
}

type Inputs = Readonly<Record<VoiceId, AudioNode>>

/** One collection per deck. All time comes from the same audio clock as
 * drums and grain pulses. Closing, folding or moving a view has no effect.
 * Voices take their turns in the order in which they came. */
export function createVoiceRack(
  nodes: VoiceNodes,
  inputs: Inputs,
  factories: Readonly<Record<VoiceId, VoiceBuilder>> = voiceBuilders(),
  clock?: PulseClock,
  edge?: EdgeReader,
) {
  const guard = voiceGuard()
  const seat = seating(nodes.ctx, guard)
  const seats = mapValues(factories, (build, id) => {
    const strike = strikeListener(id, edge)
    return seat(id, {
      levels: [`audio${id}`],
      build: () => build(nodes, inputs[id], clock),
      leaves: (faded) => faded >= 0.5,
      follow: strike && ((s, voice) => strike(s, voice, nodes.ctx.currentTime, restarted)),
    })
  })
  const everyone: readonly Seat[] = Object.values(seats)
  const live = new Set<Seat>() // those that are here, first come first

  let lastTime = 0 // of the scene
  let restarted = true // this frame comes after a pause, or the scene went back
  let paused = true
  let closed = false

  return {
    update(s: SoundScene, sceneTime: number, scene: SceneSound) {
      if (closed) return
      restarted = paused || sceneTime < lastTime
      lastTime = sceneTime
      paused = false
      for (const voice of everyone) {
        const before = voice.taken
        voice.update(s, sceneTime, scene)
        if (voice.taken === before) continue
        if (before) live.delete(voice)
        else live.add(voice)
      }
    },
    pulse(s: AudioDesign, step: number, when: number, duration: number) {
      if (!paused) for (const voice of live) voice.pulse(s, step, when, duration)
    },
    schedule(s: AudioDesign, now: number, horizon: number) {
      if (!paused) for (const voice of live) voice.schedule(s, now, horizon)
    },
    get ready() {
      return Promise.all(Array.from(live, (voice) => voice.ready))
    },
    play(id: VoiceId, note: number, velocity: number) {
      if (paused || !Number.isFinite(note) || !Number.isFinite(velocity) || velocity <= 0) return
      seats[id].play(note, Math.min(1, velocity))
    },
    begin: (id: VoiceId) => !paused && seats[id].begin(),
    echo: (id: VoiceId) => seats[id].echo,
    read: (id: VoiceId) => (paused ? undefined : seats[id].read()),
    /** The next scene is there. A voice that kept failing may try again. */
    restart: guard.restart,
    silence() {
      if (paused) return
      paused = true
      for (const voice of live) voice.silence()
    },
    close() {
      closed = paused = true
      for (const voice of live) voice.close()
      live.clear()
    },
  }
}
