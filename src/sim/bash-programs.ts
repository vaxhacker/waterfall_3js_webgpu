import { defaults, type Parameter, type Settings } from './settings'
import { followKey, sendKey } from './zone-effects'
import { zones } from './zones'

const dials = [
  'glitch', 'glitchSeed', 'scramble', 'bashJitter', 'tear', 'bashHeight',
  'split', 'bashTrail', 'blockLoss', 'bashWidth', 'bashBits', 'bashFlip',
] as const satisfies readonly Parameter[]

export const bashKeys = [
  ...dials, 'bashBypass', 'filter', 'filterMix', 'pixel',
  ...zones.map(zone => sendKey('glitch', zone)), followKey('glitch'),
] as const satisfies readonly (keyof Settings)[]

// Recall writes only the joystick, T-bar and nine distortion dials. The
// display filter and its controls belong to an independent processing stage.
type Program = Pick<Settings, typeof dials[number]>
const clean = Object.fromEntries(dials.map(key => [key, defaults[key]])) as Program
const isolated = { ...clean, tear: 0, split: 0, blockLoss: 0, scramble: 0 }

export const bashPrograms = {
  'Clean signal': clean,
  'Prism edges': { ...isolated, glitch: 0.64, split: 32 },
  'Ghost print': { ...isolated, glitch: 0.79, split: 8, bashTrail: 0.76 },
  'Loose tracking': {
    ...isolated, glitch: 0.54, glitchSeed: 277, scramble: 9, bashJitter: 0.19,
    tear: 0.22, bashHeight: 3, split: 9, bashTrail: 0.25,
  },
  'Slow splice': {
    ...isolated, glitch: 0.65, glitchSeed: 153, scramble: 1.2, tear: 0.48, bashHeight: 82,
  },
  'Frozen mosaic': {
    ...isolated, glitch: 0.86, glitchSeed: 616, blockLoss: 0.6, bashWidth: 2.8, bashBits: 4,
  },
  'Packet rain': {
    ...isolated, glitch: 0.72, glitchSeed: 38, scramble: 7.5,
    blockLoss: 0.64, bashWidth: 0.34, bashTrail: 0.23,
  },
  'Two-bit poster': { ...isolated, glitch: 1, bashBits: 2 },
  'Negative film': { ...isolated, glitch: 1, bashFlip: 1 },
  'Signal collapse': {
    ...clean, glitch: 0.87, glitchSeed: 84, scramble: 4, bashJitter: 0.34,
    tear: 0.69, bashHeight: 12, split: 64, blockLoss: 0.48, bashWidth: 1.6,
    bashBits: 4, bashFlip: 0.27, bashTrail: 0.35,
  },
} satisfies Record<string, Program>
