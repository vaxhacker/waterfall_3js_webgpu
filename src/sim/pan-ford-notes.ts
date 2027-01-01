import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import { moodStep } from '@waterfallsim/studio/scene/mood-design'
import { fordFade } from '@waterfallsim/studio/scene/pan-ford-score'
import type { VoiceNodes } from '@waterfallsim/studio/scene/voice'

/** Partials above a fundamental of 1 with Harmonics at 50%. */
const partials = [0.2, 0.06]
/** Notes that may ring at once. A mapped strike can ask for many more. */
export const fordVoices = 8
/** Level of the fundamental at full velocity. The hum is set beside it. */
export const fordLoudness = 0.285
/** How fast a note comes in. In three times this it is there. */
const start = 0.016

interface Ringing {
  at: number
  /** When it has fallen by 20 dB. */
  until: number
  tune(s: AudioDesign): void
  stop(at: number, constant?: number): void
}

/** The notes of PAN•FORD: near-sines, each made of two that lie five cents
 * apart. Both start together, so every note swells alike. `pitch` tunes them
 * all in cents, also while they sound. */
export function createNotes(
  { ctx, lead, gain, filter, slowly, track, set }: VoiceNodes, reference: number, pitch: AudioNode, output: AudioNode,
) {
  const overtones = ctx.createPeriodicWave(
    new Float32Array(partials.length + 2), Float32Array.from([0, 0, ...partials]), { disableNormalization: true })
  const ringing = new Set<Ringing>()
  const levels = (s: AudioDesign) => ({
    deep: 10 ** ((s.audioPanFordDepth - 50) * 0.12 / 20),
    reed: (s.audioPanFordHarmonics / 50) ** 1.5,
    sway: s.audioPanFordPulse / 200,
  })
  return {
    strike(s: AudioDesign, at: number, semitone: number, velocity: number, length: number, duration?: number) {
      if (ringing.size >= fordVoices) ringing.values().next().value?.stop(Math.max(at, ctx.currentTime + lead), 0.03)
      const { deep, reed, sway } = levels(s), { held, fade } = fordFade(s, length)
      // A written note releases on its own note-off. Length still shapes
      // the natural decay that follows, even on very short staccato notes.
      const attack = start * 2 ** ((50 - s.audioPanFordTouch) / 25), end = at + (duration ?? held)
      const low = slowly(filter('lowpass', 230), 'frequency'), envelope = gain(0), tremolo = gain(1 - sway)
      // A harder note opens the filter further.
      low.Q.value = 0.3
      low.frequency.setValueAtTime(320 + 700 * velocity, at)
      low.frequency.setTargetAtTime(230, at + 0.05, 0.9)
      envelope.gain.setValueAtTime(0, at)
      envelope.gain.setTargetAtTime(fordLoudness * velocity, at, attack)
      envelope.gain.setTargetAtTime(0, end, fade)
      low.connect(envelope).connect(tremolo).connect(output)
      const swing = slowly(track(ctx.createOscillator()), 'frequency', 'detune'), swell = gain(sway)
      swing.frequency.value = s.audioPanFordRate
      swing.connect(swell).connect(tremolo.gain)
      const body = gain(deep), edge = gain(reed)
      body.connect(low)
      edge.connect(low)
      // The shared pitch follows the phrase root. Only bend each string
      // by the extra distance its own note must move to fit the scale.
      const bend = (scene: AudioDesign) => {
        // A MIDI part already supplies its own pitches, including accidentals.
        if (duration !== undefined) return 0
        const root = scene.audioPanFordRoot
        return 100 * (moodStep(scene, root + semitone) - moodStep(scene, root) - semitone)
      }
      let shift = bend(s)
      // At 110 Hz the two fundamentals differ by 110·(2^(2.5/1200) −
      // 2^(−2.5/1200)) ≈ .318 Hz. The swell repeats about every 3.15 s. An octave
      // higher it repeats twice as fast.
      const tones = [-2.5, 2.5].flatMap(cents => [body, edge].map(into => {
        const tone = slowly(track(ctx.createOscillator()), 'frequency', 'detune')
        if (into === edge) tone.setPeriodicWave(overtones)
        tone.frequency.value = reference * 2 ** (semitone / 12)
        tone.detune.value = cents + shift
        pitch.connect(tone.detune)
        tone.connect(into)
        return { tone, cents }
      }))
      const sources = [swing, ...tones.map(({ tone }) => tone)]
      for (const source of sources) {
        source.start(at)
        source.stop(end + 10 * fade)
      }
      let stopped = Infinity
      const note: Ringing = {
        // The release multiplier is exp(−t/fade). At 2.3 time constants it's
        // .1003, the −20 dB mark tracked here. The source itself lasts ten
        // constants, about −87 dB.
        at, until: end + 2.3 * fade,
        tune(next) {
          const target = bend(next)
          if (target !== shift) {
            shift = target
            // Match the glide of the shared pitch without restarting the note.
            for (const { tone, cents } of tones) set(tone.detune, cents + shift, 0.03)
          }
          const { deep, reed, sway } = levels(next)
          set(body.gain, deep)
          set(edge.gain, reed)
          set(tremolo.gain, 1 - sway)
          set(swell.gain, sway)
          set(swing.frequency, next.audioPanFordRate)
        },
        stop(when, constant = 0.015) {
          if (when >= stopped) return
          stopped = when
          ringing.delete(note)
          envelope.gain.cancelScheduledValues(when)
          envelope.gain.setTargetAtTime(0, when, constant)
          for (const source of sources) source.stop(when + 12 * constant)
        },
      }
      ringing.add(note)
      tones[0]!.tone.addEventListener('ended', () => {
        ringing.delete(note)
        for (const { tone } of tones) pitch.disconnect(tone.detune)
        tremolo.disconnect()
      }, { once: true })
      return { end: end + 5 * fade, stop: note.stop }
    },
    update(s: AudioDesign) {
      for (const note of ringing) note.tune(s)
    },
    /** Whether a note can be heard now. */
    get sounding() {
      const now = ctx.currentTime
      for (const { at, until } of ringing) if (at <= now + 0.05 && until > now) return true
      return false
    },
    /** Take back every note that has not begun. */
    recall(now: number) {
      for (const note of [...ringing]) if (note.at > now) note.stop(now)
    },
    quiet() {
      const now = ctx.currentTime
      for (const note of [...ringing]) note.stop(note.at > now ? now : now + lead)
    },
  }
}
