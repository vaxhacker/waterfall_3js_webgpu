import type { NotePattern, Step } from '@waterfallmusic/sdk/sequence'
import families from './pattern-presets.json'

/** The picker needs only names and tags. Expand the notes once, when the
 * device first asks for its factory patches. */
export const patternPresets = Object.freeze(
  Object.entries(families).flatMap(([family, rows]) =>
    rows.map(row => Object.freeze({ ...row, family, name: family + ' · ' + row.name })),
  ),
)

/** Each token is a rest or pitch:velocity:time:gate:delayMs:releaseVelocity.
 * Pitch is relative to the pattern's base note. The editor stores zero at 60.
 * Repeat short phrases into the hidden steps too, without changing the meter. */
export function expandPattern(
  { baseNote, gate, steps, name }: (typeof patternPresets)[number],
  length: number,
): NotePattern {
  const phrase = steps.split(' ')
  if (!steps || phrase.length > length) throw RangeError('Invalid pattern length in ' + name)
  const notes = phrase.map((token): Step => {
    if (token === '.') return { note: 60, velocity: 0, gate: 85 }
    if (!/^-?\d+(?::\d+){0,5}$/.test(token)) throw TypeError('Invalid step in ' + name)
    const [pitch, velocity = 96, time = 1, percent = gate, delayMs = 0, releaseVelocity] = token
      .split(':')
      .map(Number)
    return {
      note: 60 + pitch!,
      velocity,
      gate: percent,
      ...(time !== 1 && { time }),
      ...(delayMs && { delayMs }),
      ...(releaseVelocity !== undefined && { releaseVelocity }),
    }
  })
  return {
    baseNote,
    durationMs: 0,
    steps: Array.from({ length }, (_, i) => ({ ...notes[i % notes.length]! })),
  }
}
