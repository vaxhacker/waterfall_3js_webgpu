import { paletteFrom } from '@waterfallsim/studio/scene/color-recipes'
import { inkDefaults } from '@waterfallsim/studio/scene/paint-cycle'
import type { GradeSettings } from '@waterfallsim/studio/scene/zones'

function sheet(colors: readonly string[], ink: Partial<GradeSettings>): Partial<GradeSettings> {
  return {
    ...inkDefaults,
    ...paletteFrom(colors),
    paletteIndexed: 100,
    paletteAmount: 88,
    paletteDetail: 54,
    paletteNeutral: 100,
    paletteAxis: 'Luminance',
    paletteContrast: 1,
    palettePivot: 50,
    ...ink,
  }
}

/** Small patches. Keep the scene's zone sends, masks and EQ. */
export const paintStudies = [
  {
    name: 'Delta',
    description:
      'Shuttle twelve blue inks through the midtones. Leave the darkest rocks and bright spray in place.',
    patch: sheet(['#07092d', '#16438a', '#0ba996', '#94ebf2', '#fffcdc'], {
      paletteSteps: 24,
      paletteStartA: 18,
      paletteEndA: 65,
      paletteSpeedA: 0.052,
      paletteFoldA: true,
      palettePitch: 2,
      paletteDither: 62,
    }),
  },
  {
    name: 'Copper sky',
    description: 'Turn warm highlights against a cool lower register, with a diagonal screen over the seams.',
    patch: sheet(['#10082c', '#343093', '#cb6586', '#ff953c', '#fff5a8'], {
      paletteSteps: 32,
      paletteStartA: 13,
      paletteEndA: 44,
      paletteSpeedA: -0.038,
      paletteStartB: 54,
      paletteEndB: 88,
      paletteSpeedB: 0.061,
      paletteWeave: 'Hatch',
      paletteDither: 74,
      paletteSlew: 100,
    }),
  },
  {
    name: 'Three speeds',
    description:
      'Three bands advance in opposite directions at one, two and four steps per beat. A fine checker breaks up each edge.',
    patch: sheet(['#130f23', '#6565dd', '#30efc5', '#ed57cb', '#fffded'], {
      paletteSteps: 28,
      paletteStartA: 7,
      paletteEndA: 33,
      paletteSpeedA: 0.125,
      paletteStartB: 37,
      paletteEndB: 63,
      paletteSpeedB: -0.25,
      paletteStartC: 67,
      paletteEndC: 93,
      paletteSpeedC: 0.5,
      paletteSync: true,
      paletteWeave: 'Checker',
      paletteSlew: 30,
      paletteDither: 80,
    }),
  },
  {
    name: 'Newsprint',
    description:
      'Hold six inks still on a stippled screen. Change the position of the paper white with Midpoint.',
    patch: sheet(['#151428', '#553f57', '#865c58', '#cca785', '#fcf0c9'], {
      paletteSteps: 6,
      paletteSpeedA: 0,
      paletteDither: 100,
      palettePitch: 2,
      paletteSlew: 0,
      paletteWeave: 'Stipple',
      paletteDetail: 14,
    }),
  },
  {
    name: 'Smooth',
    description: 'Remove indexing and cycling. Keep the current colors, Palette mix and material edits.',
    patch: inkDefaults,
  },
] as const
