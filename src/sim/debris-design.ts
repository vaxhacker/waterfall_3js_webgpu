import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'

export const debrisForms = ['Crates', 'Logs', 'Branches', 'Leaves', 'Driftwood', 'Trash'] as const
export type DebrisForm = typeof debrisForms[number]
export const debrisLimit = 48

/** Size is relative to the crate. Depth is the half-height in radii. The mesh
 * number selects a profile in solidVS, independent of the Drop tool's list. */
export const debrisMaterials = {
  Crates:    { mesh: 0, density: 345, size: 1, depth: .8, drag: 1 },
  Logs:      { mesh: 1, density: 620, size: 2.4, depth: .29, drag: 1.1 },
  Branches:  { mesh: 2, density: 510, size: 1.9, depth: .12, drag: 1.65 },
  Leaves:    { mesh: 3, density: 210, size: .82, depth: .075, drag: 4 },
  Driftwood: { mesh: 4, density: 760, size: 1.7, depth: .24, drag: 1.5 },
  Trash:     { mesh: 5, density: 145, size: 1.3, depth: .33, drag: 2.3 },
} as const satisfies Record<DebrisForm, Record<'mesh' | 'density' | 'size' | 'depth' | 'drag', number>>

export const debrisDials = defineDials({
  debrisSize: [.09, 'Debris size', .04, .36, .01, 'm',
    'Set the base radius of new pieces. Logs and branches are longer than crates. No radius exceeds 60 cm.'],
  debrisSpread: [39, 'Size variation', 0, 80, 1, '%',
    'Vary the size of each new piece above and below the selected size.'],
  debrisLife: [30, 'Debris lifetime', 1, 300, 1, 's',
    'Remove each piece at this age in simulation time or as it leaves the pool. A basin holds up to 48 pieces.'],
  debrisDensity: [1, 'Material density', .25, 4, .01, '×',
    'Multiply the density of each debris material. Waterlogged wood can sink.'],
  debrisLift: [1, 'Debris buoyancy', 0, 2, .01, '×',
    'Scale the lift from the displaced liquid on debris alone.'],
  debrisDrag: [1, 'Debris drag', 0, 4, .01, '×',
    'Change how strongly the water carries each piece with the local current.'],
  debrisBounce: [1, 'Debris rebound', 0, 1, .01, '×',
    'Scale the rebound of debris on rocks, the bed and other objects. Zero absorbs the impact.'],
  debrisCatch: [0, 'Bank retention', 0, 100, 1, '%',
    'Slow pieces as they rub against rocks, shallow banks and the river margins. A change of current can free them.'],
  debrisAX: [-1.8, 'Release A across', -6, 6, .01, 'm', 'Place outlet A across the pool. Negative values are to the left.'],
  debrisAZ: [-.75, 'Release A along', -2.8, 9, .01, 'm', 'Move outlet A down the pool from the foot of the falls.'],
  debrisBX: [1.8, 'Release B across', -6, 6, .01, 'm', 'Place outlet B across the pool. Select both outlets to use it.'],
  debrisBZ: [-.75, 'Release B along', -2.8, 9, .01, 'm', 'Move outlet B downstream. Releases alternate between A and B.'],
})

export const debrisSettings = settingGroup({
  lock: 'Pool', dials: debrisDials,
  choices: {
    debrisKind: ['Crates', 'Debris material', [...debrisForms, 'Mixed'], 'Select the next pieces to release, or vary the mixture with the season.'],
    debrisOutlet: ['Automatic', 'Debris source', ['Automatic', 'A', 'A + B'], 'Start upstream on the river or below the falls automatically, or place one or two outlets on the current map.'],
    debrisCycle: ['Steady', 'Debris cycle', ['Steady', 'Storm surge', 'Seasonal'], 'Use a steady stream, short bursts every 20 seconds or the runoff year with peaks in spring and autumn.'],
  },
  words: 'debris floating release source driftwood snag accumulation logs branches leaves crates trash litter',
})
