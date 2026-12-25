import { anySolo, busAudible } from './mixer'
import { moods, moodStep } from './mood-design'
import { synthReader, synthTrigger } from './sequencer'
import type { SoundScene } from './soundscape'

/** A suggestion for the written scene, never an edit or an audio callback.
 * Test the two colour tones present in the actual Drone and Bells patterns.
 * A chromatic phrase using both variants is inconclusive. */
export function moodSuggestion() {
  const read = synthReader()
  return (s: SoundScene) => {
    if (!s.audioSynth || !(s.audioPad || s.audioBells)) return
    const solo = anySolo(s)
    const heard = (id: 'Synth' | 'Drone' | 'Bells') =>
      busAudible(s, id, solo) && s[`audioMix${id}Dry`] > -60
    if (!heard('Synth')) return
    const drone = s.audioPad > 0 && heard('Drone')
    const bells = s.audioBells > 0 && heard('Bells')
    if (!(drone || bells)) return
    const phrase = read(s)
    const pitches = new Set<number>()
    const add = (note: number) => pitches.add(((Math.round(note + s.audioSynthTune) % 12) + 12) % 12)
    for (const [, note, , , ...extra] of phrase.bass) { add(note); extra.forEach(add) }
    if (s.audioSynthKeys && !synthTrigger(s)) {
      for (const [, note, , , ...extra] of phrase.upper) { add(note); extra.forEach(add) }
    }
    const seventh = drone && pitches.has(10) && !pitches.has(11)
    const third = bells && pitches.has(3) && !pitches.has(4)
    if (!seventh && !third) return

    // Prefer preserving the phrase even if the listener broadens the scope.
    // A scale that would move a different backing tone loses to a narrower edit.
    const fits = moods.flatMap((m, i) => {
      const audioMood = i + 1
      const move = (n: number) => moodStep({ audioMood }, n)
      if ((drone && move(11) !== (seventh ? 10 : 11)) ||
        (bells && move(4) !== (third ? 3 : 4)) || move(2) !== 2) return []
      const whole = [...pitches].every(p => m.notes.includes(p))
      return [{ audioMood, name: m.name, key: m.key, whole, seventh, third }]
    })
    return fits.sort((a, b) => Number(b.whole) - Number(a.whole) || Math.abs(a.key) - Math.abs(b.key))[0]
  }
}
