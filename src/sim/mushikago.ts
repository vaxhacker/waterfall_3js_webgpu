import { wildlife } from '@waterfallsim/studio/scene/wildlife'

export const mushikagoKeys = [
  'audioCrickets', 'audioCricketDistance', 'audioCricketSeed', 'audioCricketCount', 'audioCricketWidth', 'audioCricketSwing',
  'audioCricketHz', 'audioCricketRate', 'audioCricketPulses', 'audioCricketSpan',
] as const satisfies readonly (keyof typeof wildlife.defaults)[]

// Factory voices preserve the listener's placement, seed and level.
type Chorus = Pick<typeof wildlife.defaults, Exclude<typeof mushikagoKeys[number],
  'audioCrickets' | 'audioCricketDistance' | 'audioCricketSeed'>>

const {
  audioCricketCount, audioCricketWidth, audioCricketSwing, audioCricketHz,
  audioCricketRate, audioCricketPulses, audioCricketSpan,
} = wildlife.defaults
const reeds: Chorus = {
  audioCricketCount, audioCricketWidth, audioCricketSwing, audioCricketHz,
  audioCricketRate, audioCricketPulses, audioCricketSpan,
}

export const mushikagoPresets = {
  'Silver reeds': reeds,
  'One lantern': {
    audioCricketCount: 1, audioCricketWidth: 0, audioCricketSwing: 18, audioCricketHz: 2590,
    audioCricketRate: 0.72, audioCricketPulses: 3, audioCricketSpan: 62,
  },
  'Bamboo duet': {
    audioCricketCount: 2, audioCricketWidth: 94, audioCricketSwing: 82, audioCricketHz: 3290,
    audioCricketRate: 1.35, audioCricketPulses: 2, audioCricketSpan: 46,
  },
  'Temple bells': {
    audioCricketCount: 3, audioCricketWidth: 49, audioCricketSwing: 12, audioCricketHz: 4730,
    audioCricketRate: 0.48, audioCricketPulses: 9, audioCricketSpan: 21,
  },
  'Evening rain': {
    audioCricketCount: 11, audioCricketWidth: 100, audioCricketSwing: 89, audioCricketHz: 4065,
    audioCricketRate: 3.2, audioCricketPulses: 1, audioCricketSpan: 35,
  },
  'Summer heat': {
    audioCricketCount: 8, audioCricketWidth: 78, audioCricketSwing: 53, audioCricketHz: 3540,
    audioCricketRate: 4.5, audioCricketPulses: 6, audioCricketSpan: 24,
  },
  'Moonlit pond': {
    audioCricketCount: 6, audioCricketWidth: 91, audioCricketSwing: 76, audioCricketHz: 2210,
    audioCricketRate: 0.94, audioCricketPulses: 5, audioCricketSpan: 53,
  },
} satisfies Record<string, Chorus>
