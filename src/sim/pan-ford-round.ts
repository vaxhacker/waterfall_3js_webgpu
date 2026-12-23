import type { AudioDesign } from './audio-design'
import type { VoiceNodes } from './voice'

/** Partials above the fundamental at Harmonics 40%. */
const partials = [0.42, 0.2, 0.09, 0.045, 0.02]
/** Notes that may ring at once. A mapped strike can ask for many more. */
export const roundVoices = 8
/** A round note sounds for at least this long before it fades. */
const shortest = 0.35
const loudness = 0.3

/** The notes on the soft side of PAN•FORD, without reeds, saturation or a drop
 * in pitch. Nothing outside this file knows how a note is made.
 * Every note brings two oscillators a few cents apart. They must start
 * together, so that each note swells and dips alike, and they stop once it
 * has faded. `pitch` tunes them in cents and `tremolo` moves their level. */
export function createRound(
  { ctx, gain, filter, slowly, track, set, initialize }: VoiceNodes,
  reference: number, pitch: AudioNode, tremolo: AudioNode, output: AudioNode,
) {
  const notes = gain(0), swell = gain(1)
  notes.connect(swell).connect(output)
  tremolo.connect(swell.gain)
  const cutoff = track(ctx.createConstantSource())
  cutoff.start()

  let first = true, mix = 0, shape = ''
  let wave: PeriodicWave | undefined
  const ringing: { stop(at: number, constant: number): void }[] = []
  return {
    /** What the display reads. */
    notes,
    update(s: AudioDesign) {
      mix = s.audioPanFordRound / 100
      const pulse = s.audioPanFordPulse / 100
      const adjust = (param: AudioParam, value: number) => first ? initialize(param, value) : set(param, value)
      adjust(notes.gain, loudness * mix)
      adjust(swell.gain, 1 - pulse / 2)
      adjust(cutoff.offset, s.audioPanFordFilter)
      first = false
      const next = `${s.audioPanFordDepth} ${s.audioPanFordHarmonics}`
      if (next === shape) return
      shape = next
      const imag = Float32Array.from([
        0, s.audioPanFordDepth / 60, ...partials.map(level => level * s.audioPanFordHarmonics / 40)])
      wave = ctx.createPeriodicWave(new Float32Array(imag.length), imag, { disableNormalization: true })
    },
    /** `from` is the pitch to glide away from. Both are semitones. */
    strike(
      s: AudioDesign, at: number, semitone: number, from: number, velocity: number,
      attack: number, hold: number, decay: number, glide: number,
    ) {
      if (!mix || !wave) return
      if (ringing.length >= roundVoices) ringing.shift()!.stop(at, 0.03)
      const hz = reference * 2 ** (semitone / 12)
      const low = slowly(filter('lowpass', 0), 'frequency')
      low.Q.value = 0.3
      // A harder note opens the filter further. Filter itself stays live.
      low.frequency.setValueAtTime(s.audioPanFordFilter * (0.39 + 3.04 * velocity), at)
      low.frequency.setTargetAtTime(0, at + 0.05, 0.9)
      cutoff.connect(low.frequency)
      const envelope = gain(0), { gain: level } = envelope
      const end = at + Math.max(shortest, attack, hold), fade = decay / 5
      level.setValueAtTime(0, at)
      level.setTargetAtTime(velocity, at, attack / 3)
      level.setTargetAtTime(0, end, fade)
      low.connect(envelope).connect(notes)
      const pair = [-2.5, 2.5].map(cents => {
        const source = slowly(track(ctx.createOscillator()), 'frequency', 'detune')
        source.setPeriodicWave(wave!)
        source.detune.value = cents
        pitch.connect(source.detune)
        source.frequency.value = hz
        if (glide > 0.005) {
          source.frequency.setValueAtTime(reference * 2 ** (from / 12), at)
          source.frequency.setTargetAtTime(hz, at, glide / 3)
        }
        source.connect(low)
        source.start(at)
        source.stop(end + 9 * fade)
        return source
      })
      const note = {
        stop(at: number, constant: number) {
          level.cancelScheduledValues(at)
          level.setTargetAtTime(0, at, constant)
          for (const source of pair) source.stop(at + 10 * constant)
        },
      }
      ringing.push(note)
      pair[0]!.addEventListener('ended', () => {
        const place = ringing.indexOf(note)
        if (place >= 0) ringing.splice(place, 1)
        for (const source of pair) pitch.disconnect(source.detune)
        cutoff.disconnect(low.frequency)
        envelope.disconnect()
      }, { once: true })
    },
    quiet() {
      for (const note of ringing.splice(0)) note.stop(ctx.currentTime, 0.012)
    },
    close(at: number) {
      cutoff.stop(at)
    },
  }
}
