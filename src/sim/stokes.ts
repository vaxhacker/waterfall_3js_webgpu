import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'

export const stokesSettings = settingGroup({
  lock: 'Pool',
  words: 'Mr Stokes Navier Stokes moving eddies current rock wake mist dye whitewater glow',
  dials: defineDials({
    labEddy: [0, 'Eddy motion', 0, 2, 1, '',
      'Move the two return currents beside the falling water. 0 repeats, 1 wanders between seeded targets and 2 follows five interacting modes.'],
    labFloor: [0, 'Shallow dye', 0, 1, 1, '',
      'At 1, landed dye follows the local water depth and discharge over a hard floor. Dry ground holds the pigment until wet.'],
    labWake: [0, 'Rock wake', 0, 1, .01, '×',
      'Part the foam and turn floating debris behind the first placed boulder. The stone must cross the waterline.'],
    labMist: [0, 'Mist roll', 0, 1, .01, '×',
      'Roll fine droplets inside the impact plume without bending heavy spray. Requires a visible plume over an open pool.'],
    labSheet: [0, 'Traveling whitewater', 0, 1, .01, '×',
      'Carry bright patches down the photorealistic sheet with each moving fold. The lip and the landing stay fixed.'],
    stokesLight: [0, 'Wake light', 0, 100, 1, '%',
      'Light the edges of fast moving foam in cyan. The wake darkens as the current slows. Most visible at low exposure.'],
  }),
})
export const stokesKeys = Object.keys(stokesSettings.defaults) as (keyof typeof stokesSettings.defaults)[]
export const stokesPresets = [
  { name: 'Original', patch: { ...stokesSettings.defaults } },
  { name: 'River glass', patch: {
    labEddy: 1, labFloor: 1, labWake: .35, labMist: .28, labSheet: .82, stokesLight: 0,
  } },
  { name: 'Five tides', patch: {
    labEddy: 2, labFloor: 1, labWake: .4, labMist: .85, labSheet: 1, stokesLight: 12,
  } },
  { name: 'Cold fire', patch: {
    labEddy: 1, labFloor: 1, labWake: .48, labMist: .45, labSheet: .76, stokesLight: 15,
  } },
]
