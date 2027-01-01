import type { PulseClock } from '@waterfallsim/studio/scene/pulse-clock'
import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import type { SoundScene } from '@waterfallsim/studio/scene/soundscape'
import type { EdgeReader } from '@waterfallsim/studio/scene/scene-sensors'
import { strikeListener } from '@waterfallsim/studio/scene/strike-input'
import { voiceGuard } from '@waterfallsim/studio/scene/voice-guard'
import { createSankyoku } from '@waterfallsim/studio/scene/sankyoku'
import { apolloRadio } from '@waterfallsim/studio/scene/apollo'
import { scriptureVoice } from '@waterfallsim/studio/scene/scripture'
import { brinEnsemble } from '@waterfallsim/studio/scene/brin'
import { createCity } from '@waterfallsim/studio/scene/city'
import { createRainmaker } from '@waterfallsim/studio/scene/rainmaker'
import { createTekher } from '@waterfallsim/studio/scene/tekher'
import { createSpirit } from '@waterfallsim/studio/scene/spirit'
import { createPanFord } from '@waterfallsim/studio/scene/pan-ford'
import { createWf2080 } from '@waterfallsim/studio/scene/wf2080'
import { createWf33 } from '@waterfallsim/studio/scene/wf33'
import { createLeakyPipe } from '@waterfallsim/studio/scene/leaky-pipe'
import { createDidgeridoo } from '@waterfallsim/studio/scene/didgeridoo'
import { createSteelPan } from '@waterfallsim/studio/scene/steel-pan'
import type { InstrumentVoice, VoiceBuilder, VoiceId, VoiceInput, VoiceNodes } from '@waterfallsim/studio/scene/voice'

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
    LeakyPipe: createLeakyPipe,
  } satisfies Record<VoiceId, VoiceBuilder>
}
type Inputs = Readonly<Record<VoiceId, AudioNode>>

/** One collection per deck. All time comes from the same audio clock as
 * drums and grain pulses. Closing, folding or moving a view has no effect. */
export function createVoiceRack(
  nodes: VoiceNodes,
  inputs: Inputs,
  factories: Readonly<Record<VoiceId, VoiceBuilder>> = voiceBuilders(),
  clock?: PulseClock,
  edge?: EdgeReader,
  host?: VoiceInput,
) {
  const played = (id: VoiceId) => host?.mode(id) === 'notes'
  const live = new Map<VoiceId, InstrumentVoice>()
  const parts = voiceGuard()
  const slots = (Object.keys(factories) as VoiceId[]).map((id) => ({
    id,
    level: `audio${id}` as const,
    quietSince: Infinity,
    played: false,
    strike: strikeListener(id, edge),
  }))
  let lastTime = 0
  let paused = true
  let closed = false

  function update(s: SoundScene, sceneTime: number) {
    if (closed) return
    // The retirement timer uses the audio clock. Its half-second grace period
    // lasts 24,000 frames at 48 kHz, independent of the display frame rate.
    const reset = paused || sceneTime < lastTime
    lastTime = sceneTime
    paused = false
    const now = nodes.ctx.currentTime
    const ratio = host?.tuning?.() ?? 1
    // Keep the scene's native tuning for autonomous voices and share
    // just one lightweight override across the scored instruments.
    const tuned: AudioDesign = ratio === 1 ? s : Object.create(s, { audioRoot: { value: s.audioRoot * ratio } })
    for (const slot of slots) {
      const { id, level } = slot
      let voice = live.get(id)
      const notes = played(id) && s[level] > 0
      if (s[level] > 0) {
        slot.quietSince = Infinity
        if (!voice) {
          voice = parts.build(id, () => factories[id](nodes, inputs[id], clock, () => played(id)))
          if (voice) live.set(id, voice)
        }
      } else if (voice) {
        // An earlier voice can take half a second to build. Start the grace
        // period when this voice actually receives its first fade command.
        if (slot.quietSince === Infinity) slot.quietSince = nodes.ctx.currentTime
        else if (now - slot.quietSince >= 0.5) {
          const retired = voice
          parts.end(id, () => retired.close())
          live.delete(id)
          voice = undefined
        }
      } else if (!slot.strike) continue
      // A dormant strike listener still consumes edges while the voice is off.
      parts.run(id, () => {
        const active = notes && !!voice?.perform
        if (slot.played !== active) voice?.cancelNotes?.(now)
        voice?.update(active ? tuned : s, sceneTime)
        // Publish only after update. A gate refill can run before this
        // tick and must never queue attacks into the previous mode.
        if (slot.played !== active) {
          slot.played = active
          host?.bind(id, active ? voice : undefined)
        }
        slot.strike?.(s, voice, now, reset)
      })
    }
  }
  return {
    update,
    pulse(s: AudioDesign, step: number, when: number, duration: number) {
      if (!paused) for (const [id, voice] of live) if (!played(id)) parts.run(id, () => voice.pulse?.(s, step, when, duration))
    },
    recover(s: AudioDesign, step: number, when: number, duration: number, clock: number) {
      if (!paused) for (const [id, voice] of live) if (!played(id)) parts.run(id, () => voice.recover?.(s, step, when, duration, clock))
    },
    schedule(s: AudioDesign, now: number, horizon: number) {
      if (!paused) for (const [id, voice] of live) if (!played(id)) parts.run(id, () => voice.schedule?.(s, now, horizon))
    },
    get ready() {
      return Promise.all(Array.from(live.values(), (voice) => voice.ready))
    },
    play(id: VoiceId, note: number, velocity: number) {
      if (paused || !Number.isFinite(note) || !Number.isFinite(velocity) || velocity <= 0) return
      parts.run(id, () => live.get(id)?.play?.(note, Math.min(1, velocity)))
    },
    // A continuous voice is already playing once built. Only a voice with
    // an opening attack can ask the mixer to retry it on the next update.
    begin: (id: VoiceId) => !paused && !!parts.run(id, () => {
      const voice = live.get(id)
      return voice && (played(id) || !voice.begin || voice.begin())
    }),
    echo: (id: VoiceId) => live.get(id)?.echo,
    restart: parts.restart,
    get loadedVoices() { return [...live.keys()] },
    get lastTekher() { return live.get('Tekher')?.lastStep },
    read(id: VoiceId) {
      return paused ? undefined : parts.read(id, () => live.get(id)?.read?.())
    },
    silence() {
      if (paused) return
      paused = true
      // Stop can precede the next score by less than one control tick.
      // Rebind only once update has reopened the instrument.
      for (const slot of slots) if (slot.played) {
        slot.played = false
        host?.bind(slot.id, undefined)
      }
      for (const [id, voice] of live) parts.end(id, () => voice.silence())
    },
    close() {
      closed = paused = true
      for (const [id, voice] of live) {
        host?.bind(id, undefined)
        parts.end(id, () => voice.close())
      }
      live.clear()
    },
  }
}
