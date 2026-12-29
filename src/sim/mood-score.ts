import { atConcertPitch } from '@waterfallsim/studio/scene/concert-pitch'
import { busAudible } from '@waterfallsim/studio/scene/mixer'
import { chordStep, inMood, moodOf, moodStep, overlay } from '@waterfallsim/studio/scene/mood-design'
import { type Hit, synthReader, synthTrigger } from '@waterfallsim/studio/scene/sequencer'
import type { SoundScene } from '@waterfallsim/studio/scene/soundscape'
import { soundOf, wfLayerKeys } from '@waterfallsim/studio/scene/wf2080-design'
import { wfSteps } from '@waterfallsim/studio/scene/wf2080-score'

// Each bit represents a pitch class. JS keeps the sign of a remainder, so −1 needs
// the second wrap to share bit 11 with +11 and +23.
const bit = (step: number) => 1 << ((Math.round(step) % 12 + 12) % 12)

/** Read the existing score, never the sound of the recording. One reader per
 * deck keeps variations independent across crossfades and offline renders. */
export function moodScore() {
  const sequence = synthReader()
  function chord(s: SoundScene, bar: number, scale: readonly number[]) {
    if (s.audioWf2080 && s.audioMixWf2080Dry > -60 && busAudible(s, 'Wf2080')) {
      const sound = soundOf(s)
      const parts = wfSteps(sound, s, bar)
      let mask = 0
      for (const [i, key] of wfLayerKeys.entries()) {
        if (!s[key] || sound.layers[i]?.part !== 'Chord') continue
        for (const step of parts[i]!) mask |= bit(step)
      }
      if (mask) return mask
    }

    // Anchor the bar to its first bass note and first stack, leaving passing
    // notes and event-triggered patterns free to move over the accompaniment.
    let base = 0
    if (s.audioSynth && s.audioMixSynthDry > -60 && busAudible(s, 'Synth') && !synthTrigger(s)) {
      const pattern = sequence(s)
      const here = ([at]: Hit) => Math.floor(at / 16) === bar % 2
      const fit = (step: number) => moodStep(s, step + s.audioSynthTune)
      const bass = pattern.bass.find(here)
      if (bass) base = fit(bass[1])
      const stack = s.audioSynthKeys && pattern.upper.find(hit => here(hit) && hit.length > 4)
      if (stack) {
        let mask = bit(fit(stack[1]))
        for (let i = 4; i < stack.length; i++) mask |= bit(fit(stack[i]!))
        if (bass) mask |= bit(base)
        // Subtracting one flips the lowest set bit and the zeros below it. AND
        // clears exactly that bit. A stack of several octaves of the same note
        // leaves zero.
        if (mask & (mask - 1)) return mask
      }
    }
    // A sparse scene needs a stable home. Choose a third (or suspension)
    // and fifth from this mood, including its pentatonic scales.
    return bit(base) | bit(moodStep(s, base + (scale.includes(3) ? 3 : 4))) | bit(moodStep(s, base + 7))
  }

  function arrange(scene: SoundScene, bar: number) {
    const mood = moodOf(scene)
    if (!mood) return scene
    const s = inMood(scene)
    const patch = { moodChord: chord(s, bar, mood.notes), audioCarrierHz: scene.audioCarrierHz }
    const heard = overlay(s, patch)
    if (!s.audioCarrier) return heard
    // The two oscillators form a single voice. Fit its centre, keeping the
    // original beat offset in Hz and the continuous sweep on either side.
    // Each doubling adds 12 semitones, so 12 log₂(f / root) puts the dial on the
    // same scale as the chord. Halfway between notes is their geometric mean.
    const step = chordStep(heard, Math.round(12 * Math.log2(s.audioCarrierHz / s.audioRoot)))
    let hz = s.audioRoot * 2 ** (step / 12)
    // At either end of the dial the nearest chord tone can be just
    // out of range. Choose the next playable tone before folding a
    // whole octave, which can make a small mood change jump an octave.
    if (hz < 45 || hz > 3600) {
      const direction = hz < 45 ? 1 : -1
      for (let i = 1; i <= 12; i++) {
        const candidate = step + i * direction
        if (!(patch.moodChord & bit(candidate))) continue
        hz = s.audioRoot * 2 ** (candidate / 12)
        if (hz >= 45 && hz <= 3600) break
      }
    }
    heard.audioCarrierHz = hz
    return heard
  }
  return (scene: SoundScene, bar: number) => atConcertPitch(arrange(scene, bar))
}
