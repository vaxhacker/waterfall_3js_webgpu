// One beat is a quarter note. An odd delay can land between the more
// familiar pulses. Keep all eight ticks of each beat directly reachable.
export function beatName(beats: number) {
  if (beats === .75) return '4 in 3 beats'
  if (beats === 1.5) return '2 in 3 beats'
  if (beats < 1 && Number.isInteger(1 / beats)) return `${1 / beats} per beat`
  if (!Number.isInteger(beats)) return `${Math.round(8 * beats)} ticks`
  if (beats === 1) return '1 beat'
  if (beats % 4 === 0) return beats === 4 ? '1 bar' : `${beats / 4} bars`
  return `${beats} beats`
}

/** The entries stay in save order. Moving right always means a longer
 * interval, including when the device stores the longest duration first. */
export function beatScale(beats: readonly number[], free = 'Free') {
  const names = beats.map(n => n ? beatName(n) : free)
  const reversed = (beats[0] ?? 0) > (beats.at(-1) ?? 0)
  const position = (i: number) => reversed ? beats.length - 1 - i : i
  return { beats, names, position }
}
export type BeatScale = ReturnType<typeof beatScale> & { stepsPerBeat?: number }

/** Long clocks store the length itself, in steps of one quarter of a beat.
 * Give the scrubber one stop per step. Keep the saved value in beats. */
export function beatLengths(maxBeats: number): BeatScale {
  const stepsPerBeat = 4
  const beats = Array.from({ length: maxBeats * stepsPerBeat }, (_, i) => (i + 1) / stepsPerBeat)
  const scale = beatScale(beats)
  const names = beats.map(n => {
    if (n < 1 || Number.isInteger(n)) return beatName(n)
    const whole = Math.floor(n)
    const steps = Math.round((n - whole) * stepsPerBeat)
    return `${whole} beat${whole === 1 ? '' : 's'} + ${steps} step${steps === 1 ? '' : 's'}`
  })
  return { ...scale, names, stepsPerBeat }
}
