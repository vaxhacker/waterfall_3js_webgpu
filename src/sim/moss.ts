/**
 * The kinds of moss and lichen, and the settings of how they grow.
 */
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** Carpet and Stain are the flat growth every scene had before these kinds. */
export const mossKinds = ['Carpet', 'Cushion', 'Feather', 'Peat', 'Curtain', 'Star', 'Wild mix'] as const
export type MossKind = (typeof mossKinds)[number]
export const lichenKinds = ['Stain', 'Map', 'Rosettes', 'Beards', 'Red cups', 'Sunburst', 'Wild mix'] as const
export type LichenKind = (typeof lichenKinds)[number]

// Stored as names. The order matches peltSite in growth.wgsl.
export const mossPlacements = ['Natural', 'Tideline', 'Spray zone', 'Ledges', 'Walls'] as const

export const mossDials = defineDials({
  mossDepth: [1, 'Moss depth', 0, 3, .01, '×',
    'Let the moss swell further out from the stone. Zero leaves a thin film.'],
  mossShoots: [1, 'Shoot size', .5, 2.5, .01, '×',
    'Grow finer or coarser shoots, stars and fronds.'],
  mossHang: [.35, 'Hanging length', 0, 1.5, .01, 'm',
    'Let moss and beard lichen hang below ledges and roots. Zero grows none.'],
  mossHabitat: [.7, 'Natural spots only', 0, 1, .01, '',
    'Keep moss to wet, shaded and level stone and lichen to dry, bright, high stone. At zero both grow anywhere outside the falls.'],
  mossStalks: [.25, 'Spore stalks', 0, 1, .01, '',
    'Raise thin stalks with a capsule at the tip above the moss.'],
  mossBlush: [.5, 'Red tips', 0, 1, .01, '',
    'Turn the heads of peat moss and young spore stalks from green to wine red.'],
  mossGlow: [1, 'Backlight', 0, 3, .01, '×',
    'Let a low sun shine through the tips of the moss.'],
  mossDrops: [.3, 'Water drops', 0, 1, .01, '',
    'Bead water on the tips and let drops fall from hanging moss.'],
  mossDry: [0, 'Dryness', 0, 1, .01, '',
    'Dry the moss until it turns pale and crisp, then dies back to the wettest cracks. Lichen turns paler and stays.'],
  mossSpread: [100, 'Spread', 0, 100, 1, '%',
    'Set how far moss and lichen have come, from the first dots through islands to full cover.'],
  mossSpeed: [0, 'Growth speed', -10, 10, .1, '%/s',
    'Add this much cover each second, counted from Spread. Below zero it dies back. A new speed goes on from the cover reached, and zero holds it.'],
  lichenCurl: [1, 'Lichen relief', 0, 3, .01, '×',
    'Raise the crusts and curled edges of lichen from the stone.'],
})
export const mossSettings = settingGroup({
  lock: 'Plants',
  dials: mossDials,
  choices: {
    mossKind: ['Carpet', 'Kind of moss', mossKinds, 'Choose the moss that grows here.'],
    lichenKind: ['Stain', 'Kind of lichen', lichenKinds, 'Choose the lichen that grows here. Raise Lichen cover to see it.'],
  },
  words: 'moss lichen peat feather cushion old man beard crust green damp stone growth',
})
// New choices follow all existing settings. A saved link counts on their order.
export const placementSettings = settingGroup({
  lock: 'Plants',
  choices: {
    mossPlacement: ['Natural', 'Moss and lichen placement', mossPlacements,
      'Natural uses the whole scene. Tideline follows the pool, Spray zone hugs the falls, Ledges keeps to shelves and Walls to steep faces.'],
  },
  words: 'moss lichen tideline spray zone ledges walls',
})
export const mossDefaults = mossSettings.defaults
export const mossChoices = { ...mossSettings.starts, ...placementSettings.starts }

export const mossGrows = (s: Pick<Settings, 'mossKind' | 'mossCover'>) => s.mossKind !== 'Carpet' && s.mossCover > 0
export const lichenGrows = (s: Pick<Settings, 'lichenKind' | 'lichen'>) => s.lichenKind !== 'Stain' && s.lichen > 0
