import { defineDials } from './dials'

export const loops = ['Slipstream', 'Night Swim'] as const
export const loopSpeeds = [0.5, 1, 2] as const
export const loopRate = (value: number) => loopSpeeds[Math.round(value)] ?? 1
export const loopIndex = (value: number) => value >= 0.5 ? 1 : 0
export const infinity = defineDials({
  audioInfinity: [0, 'Infinity level', 0, 100, 1, '%',
    'Bring the break in at the current beat. Infinity and Rivet share the Drums channel.'],
  audioInfinityLoop: [0, 'Infinity loop', 0, 1, 1, '',
    'Switch between Slipstream and Night Swim at the current position in the loop.'],
  audioInfinitySpeed: [1, 'Infinity speed', 0, 2, 1, '',
    'Play at half, normal or double the shared tempo. The drums keep their pitch.'],
})

// Convert the straight transport to swung sixteenths. Half speed takes only
// even pulses. At double speed each interval is split in two on the deck.
export function loopPosition(tick: number, swing: number, value: number) {
  const rate = loopRate(value)
  const pair = Math.floor(tick / 2) * 2
  const split = 1 + swing / 100
  const offset = tick - pair
  const step = rate === .5 ? tick
    : pair + (offset < split ? offset / split : 1 + (offset - split) / (2 - split))
  return (step * rate) % 32
}
