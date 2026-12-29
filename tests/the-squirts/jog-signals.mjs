// These are deterministic test signals. They never enter an app bundle,
// open a device or depend on the waveform of a particular song.
import { random } from './probes.mjs'

export const turn = 2 * Math.PI
export const rate = 48000
export const variants = 10
export const bank = ['bleep', 'bloom', 'blam', 'kapow', 'zipzappaddywack', 'zipper', 'long zipzap',
  'ultralong zoopwoop', 'vuvuzela', 'faceslap', 'mudslap']

// A continuous phase keeps pitch motion separate from discontinuities.
// Shape the two impact trains differently and vary each hit within a train.
export function generator(name, seed) {
  const noise = random(seed)
  let phase = 0, low = 0, hit = -1, pitch = 0, decay = 0
  return (frame, duration) => {
    const t = frame / rate, event = Math.floor(t * 4), age = t - event / 4
    const white = 2 * noise() - 1
    low += .08 * (white - low)
    if (event !== hit) {
      hit = event
      pitch = 1 + (noise() - .5) * .45
      decay = 1 + (noise() - .5) * .55
    }
    const burst = Math.exp(-age * 26 * decay)
    switch (name) {
      case 'bleep': return .48 * Math.sin(turn * 1139 * t) * Math.sin(Math.PI * Math.min(1, age * 11)) ** 2
      case 'bloom': return .5 * Math.sin(turn * 79 * t) * Math.sin(Math.PI * t / duration) ** 2
      case 'blam': return burst * (.41 * white + .37 * Math.sin(turn * 129 * age))
      case 'kapow': return burst * (.34 * white + .43 * Math.sin(48 * (1 - Math.exp(-age * 72))))
      case 'zipper': return .45 * Math.sin(turn * 197 * t)
      case 'zipzappaddywack': return burst * (.27 * white + .43 * Math.sin(turn * (440 + 9700 * age) * age))
      case 'long zipzap':
      case 'ultralong zoopwoop': {
        const period = name === 'long zipzap' ? 1.6 : 17
        phase += turn * (35 * 2 ** (4.5 + 4.5 * Math.sin(turn * t / period))) / rate
        return .47 * Math.sin(phase)
      }
      case 'vuvuzela': {
        phase += turn * (233 + 3 * Math.sin(11 * t) + 4 * low) / rate
        return .34 * Math.tanh(3 * Math.sin(phase)) + .1 * Math.sin(phase * 4) + .04 * white
      }
      case 'faceslap': return Math.exp(-age * 93 * decay) * (.42 * (white - low) + .3 * Math.sin(turn * pitch * 840 * age))
      case 'mudslap': return Math.exp(-age * 29 * decay) * (.43 * low + .4 * Math.sin(turn * pitch * 98 * age))
      default: throw Error(name)
    }
  }
}
