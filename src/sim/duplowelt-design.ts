import { defineDials } from './dials'

/** The least significant bit is the first sixteenth. */
const pattern = (row: string) => [...row].reduce((bits, mark, i) => mark === 'x' ? bits | (1 << i) : bits, 0)
const steps = (row: string, lane: string) => [pattern(row), `Duplowelt ${lane} steps`, 0, 65535, 1, '',
  'Tap the sixteen keys to write a bar. Each lit key plays this sound.'] as const
const pitch = (lane: string) => [0, `Duplowelt ${lane} pitch`, -24, 24, 1, ' st',
  'Transpose by changing the tape speed. A lower sound also plays longer.'] as const
const start = (lane: string) => [0, `Duplowelt ${lane} start`, 0, 95, 1, '%',
  'Skip this much of the sample from the playing end. Reverse starts at the tail.'] as const
const gate = (lane: string, ms: number) => [ms, `Duplowelt ${lane} gate`, 20, 6000, 1, ' ms',
  'Set the longest time a hit rings out before its short fade.'] as const
const gain = (lane: string, value: number) => [value, `Duplowelt ${lane} level`, 0, 100, 1, '%',
  'Balance this sound with the other three before the sweep and echo.'] as const

export const duplowelt = defineDials({
  audioDuplowelt: [0, 'Duplowelt volume', 0, 100, 1, '%', 'Bring the four-track sampler into the mix. Zero stops its voice.'],
  audioDuploweltSweep: [1100, 'Duplowelt mid sweep', 120, 5600, 5, ' Hz', 'Move a resonant band through the four sounds together.'],
  audioDuploweltWear: [32, 'Duplowelt wear', 0, 100, 1, '%', 'Lower the sampling clock and resolution and let the pitch wobble.'],
  audioDuploweltEcho: [26, 'Duplowelt echo', 0, 100, 1, '%', 'Send hits into a dark, bouncing dotted-eighth delay.'],
  audioDuploweltMute: [0, 'Duplowelt mutes', 0, 15, 1, '', 'Mute any of the four tracks without losing its steps or level.'],
  audioDuploweltReverse: [0, 'Duplowelt reverse', 0, 15, 1, '', 'Read selected tracks backwards, from their next attack.'],
  audioDuploweltAccent: steps('x.....x...x.....', 'accent'),
  audioDuploweltA: steps('x...x...x..xx...', 'A'),
  audioDuploweltB: steps('..x...x...x...x.', 'B'),
  audioDuploweltC: steps('...x..x......x..', 'C'),
  audioDuploweltD: steps('x...............', 'D'),
  audioDuploweltLevelA: gain('A', 85), audioDuploweltLevelB: gain('B', 50),
  audioDuploweltLevelC: gain('C', 68), audioDuploweltLevelD: gain('D', 58),
  audioDuploweltPitchA: pitch('A'), audioDuploweltPitchB: pitch('B'),
  audioDuploweltPitchC: pitch('C'), audioDuploweltPitchD: pitch('D'),
  audioDuploweltStartA: start('A'), audioDuploweltStartB: start('B'),
  audioDuploweltStartC: start('C'), audioDuploweltStartD: start('D'),
  audioDuploweltGateA: gate('A', 360), audioDuploweltGateB: gate('B', 180),
  audioDuploweltGateC: gate('C', 720), audioDuploweltGateD: gate('D', 2300),
})

export const tracks = ['A', 'B', 'C', 'D'] as const
export type Duplo = typeof duplowelt.defaults
export type DuploScene = Duplo & { audioRoot: number; audioTempo: number; audioSwing: number }
export const trackKeys = tracks.map(id => ({
  steps: `audioDuplowelt${id}`, gain: `audioDuploweltLevel${id}`,
  pitch: `audioDuploweltPitch${id}`, start: `audioDuploweltStart${id}`, gate: `audioDuploweltGate${id}`,
} as const))

/** Patterns touch the clocked gates and effects, leaving the samples, edits
 * to their playback and the shared transport alone. */
function groove(name: string, rows: string[], sweep: number, wear: number, echo: number) {
  const [a, b, c, d, accents] = rows.map(pattern)
  return { name, patch: {
    audioDuploweltA: a!, audioDuploweltB: b!, audioDuploweltC: c!, audioDuploweltD: d!,
    audioDuploweltAccent: accents!, audioDuploweltSweep: sweep, audioDuploweltWear: wear, audioDuploweltEcho: echo,
  } }
}
export const duploGrooves = [
  groove('Night bus', ['x...x...x..xx...', '..x...x...x...x.', '...x..x......x..', 'x...............', 'x.....x...x.....'], 1100, 32, 26),
  groove('Salt flats', ['x.........x.....', '...x....x......x', '.....x......x...', '..x.............', '...x........x...'], 540, 54, 65),
  groove('Switchyard', ['x..x...xx...x...', '.x..x.x..x..x.x.', '..x..x.....x...x', '......x......x..', 'x...x..x.x...x..'], 2470, 71, 15),
]

export const rotate = (row: number, right: boolean) => {
  const bits = Math.round(row)
  return right ? ((bits << 1) & 65535) | (bits >> 15) : (bits >> 1) | ((bits & 1) << 15)
}
