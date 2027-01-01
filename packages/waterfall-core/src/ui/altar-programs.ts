import { altarDefaults, type AltarSettings } from '@waterfallsim/studio/scene/altar'
import { slabDefaults, type Slab } from '@waterfallsim/studio/scene/monolith'
import { defaults } from '@waterfallsim/studio/scene/settings'

const cutStone = { altarGilt: 0, altarTrim: 0, altarStroke: 0.63, altarScale: 0.5, altarPulse: 0 }
export const designs = {
  Monolith: { ...altarDefaults, ...slabDefaults, altarForm: 'Monolith', altarStone: 'Obsidian', sigil: 0, altarTrim: 0, altarPulse: 0 },
  'Black sabbath': {
    ...cutStone, altarScale: 0.84, altarForm: 'Black star', altarStone: 'Basalt', altarMark: 'Inverted star', sigil: 0.34, altarHue: -5,
  },
  'Pagan grove': {
    ...cutStone, altarForm: 'Sacred grove', altarStone: 'Basalt', altarMark: 'Solar wheel', sigil: 0.18, altarHue: 32,
  },
  'Wiccan moon': {
    ...cutStone, altarForm: 'Moon chalice', altarStone: 'Alabaster', altarMark: 'Three moons', sigil: 0.12, altarHue: -83,
  },
  Yemayá: {
    ...cutStone, altarForm: 'Sopera', altarStone: 'Basalt', altarMark: 'Tides', sigil: 0.18, altarHue: -133,
  },
  'Chac Mool': {
    ...cutStone, altarForm: 'Chac Mool', altarStone: 'Alabaster', altarMark: 'Mountain', sigil: 0, altarHue: 171,
  },
  'Ember star': { ...altarDefaults, sigil: defaults.sigil },
  'Sun forge': {
    altarForm: 'Sun gate', altarStone: 'Bronze', altarMark: 'Solar wheel', altarGilt: 88,
    sigil: 1.82, altarHue: 35, altarTrim: 1.42, altarStroke: 1.14, altarScale: 1, altarPulse: 16,
  },
  Moonwell: {
    altarForm: 'Moon arch', altarStone: 'Obsidian', altarMark: 'Three moons', altarGilt: 24,
    sigil: 1.52, altarHue: -102, altarTrim: 0.64, altarStroke: 0.91, altarScale: 0.94, altarPulse: 32,
  },
  'Lotus pool': {
    altarForm: 'Stepped', altarStone: 'Malachite', altarMark: 'Lotus', altarGilt: 68,
    sigil: 1.63, altarHue: -31, altarTrim: 0.35, altarStroke: 0.84, altarScale: 1, altarPulse: 22,
  },
  'True north': {
    altarForm: 'Twin spires', altarStone: 'Alabaster', altarMark: 'Compass rose', altarGilt: 52,
    sigil: 1.38, altarHue: -147, altarTrim: 0.78, altarStroke: 0.96, altarScale: 1, altarPulse: 0,
  },
  'High pass': {
    altarForm: 'Sun gate', altarStone: 'Basalt', altarMark: 'Mountain', altarGilt: 12,
    sigil: 1.22, altarHue: 146, altarTrim: 0, altarStroke: 1.28, altarScale: 0.83, altarPulse: 8,
  },
  Undertow: {
    altarForm: 'Moon arch', altarStone: 'Malachite', altarMark: 'Tides', altarGilt: 0,
    sigil: 1.95, altarHue: 178, altarTrim: 1.55, altarStroke: 1.18, altarScale: 0.93, altarPulse: 42,
  },
} satisfies Record<string, Omit<AltarSettings, 'altar'> & Partial<Slab>>
