import { defaults } from '@waterfallsim/studio/scene/settings'
import { fireSound, fireTakes } from '@waterfallsim/studio/scene/fire-sound'

const fallsMix = (audioRoar: number, audioSpray: number, audioDrops: number) => ({ audioRoar, audioSpray, audioDrops })
export const fallsMixes = {
  'Ravine at dusk': fallsMix(defaults.audioRoar, defaults.audioSpray, defaults.audioDrops),
  'Tumpak Sewu': fallsMix(47, 63, 37),
  'Angel mist': fallsMix(9, 78, 3),
  'Gorge springs': fallsMix(4, 9, 76),
  'Basalt plunge': fallsMix(91, 17, 0),
  'Still pool': fallsMix(0, 0, 16),
}
const bellMix = (audioBells: number, audioHammer: number, audioBellWidth: number) =>
  ({ audioBells, audioHammer, audioBellWidth })
export const bellMixes = {
  Rest: bellMix(defaults.audioBells, defaults.audioHammer, defaults.audioBellWidth),
  'Distant glass': bellMix(19, 0, 13),
  'Wide peal': bellMix(44, 0, 94),
  'Glass & iron': bellMix(36, 45, 68),
  'Foundry duet': bellMix(16, 74, 24),
}

const programs = {
  ...fireTakes,
  'Gas lantern': { audioFlame: 33, audioTimber: 0, audioEmbers: 0, audioFireRate: .55, audioFireWidth: 0 },
  'Split oak': { audioFlame: 8, audioTimber: 78, audioEmbers: 12, audioFireRate: 1.3, audioFireWidth: 16 },
  'Spark shower': { audioFlame: 5, audioTimber: 0, audioEmbers: 75, audioFireRate: 2.35, audioFireWidth: 96 },
} satisfies Record<string, typeof fireSound.defaults>

const fields = Object.keys(fireSound.controls) as (keyof typeof fireSound.controls)[]
export const fireSounds = Object.entries(programs).map(([name, patch]) => ({
  name, patch, description: fields.map(key => {
    const [label, , , , unit] = fireSound.controls[key]
    return `${label} ${patch[key]}${unit}`
  }).join(' · '),
}))
