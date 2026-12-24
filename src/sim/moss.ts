import { defineDials } from './dials'
import type { Settings } from './settings'

/** Carpet and Stain are the flat growth every scene had before these kinds. */
export const mossKinds = ['Carpet', 'Cushion', 'Feather', 'Peat', 'Curtain', 'Star', 'Wild mix'] as const
export type MossKind = (typeof mossKinds)[number]
export const lichenKinds = ['Stain', 'Map', 'Rosettes', 'Beards', 'Red cups', 'Sunburst', 'Wild mix'] as const
export type LichenKind = (typeof lichenKinds)[number]
export const mossChoices = { mossKind: 'Carpet' as MossKind, lichenKind: 'Stain' as LichenKind }

export const mossDials = defineDials({
  mossDepth: [1, 'Moss depth', 0, 3, .01, '×',
    'Let the moss swell further out from the stone. Zero leaves a thin film.'],
  mossShoots: [1, 'Shoot size', .5, 2.5, .01, '×',
    'Grow finer or coarser shoots, stars and fronds.'],
  mossHang: [.35, 'Hanging length', 0, 1.5, .01, 'm',
    'Let moss and beard lichen hang below ledges and roots. Zero grows none.'],
  mossHabitat: [.7, 'Water and shade', 0, 1, .01, '',
    'Keep moss to wet, shaded and level stone and lichen to dry, bright, high stone. At zero both grow anywhere outside the falls.'],
  mossStalks: [.25, 'Spore stalks', 0, 1, .01, '',
    'Raise thin stalks with a capsule at the tip above the moss.'],
  mossBlush: [.5, 'Red tips', 0, 1, .01, '',
    'Turn the heads of peat moss and young spore stalks from green to wine red.'],
  mossGlow: [1, 'Glow against the light', 0, 3, .01, '×',
    'Let a low sun shine through the tips of the moss.'],
  mossDrops: [.3, 'Water drops', 0, 1, .01, '',
    'Bead water on the tips and let drops fall from hanging moss.'],
  mossDry: [0, 'Dryness', 0, 1, .01, '',
    'Dry the moss until it turns pale and crisp, then dies back to the wettest cracks. Lichen turns paler and stays.'],
  mossSpread: [100, 'Spread', 0, 100, 1, '%',
    'Set how far moss and lichen have come, from the first dots through islands to full cover.'],
  mossSpeed: [0, 'Growth speed', -10, 10, .1, '%/s',
    'Add this much cover each second, counted from Spread when the scene starts. Below zero it dies back. Zero stands still.'],
  lichenCurl: [1, 'Lichen relief', 0, 3, .01, '×',
    'Raise the crusts and curled edges of lichen from the stone.'],
})
export const mossDefaults = { ...mossDials.defaults, ...mossChoices }

export const mossGrows = (s: Settings) => s.mossKind !== 'Carpet' && s.mossCover > 0
export const lichenGrows = (s: Settings) => s.lichenKind !== 'Stain' && s.lichen > 0

/** How far moss and lichen have spread at a moment, 0 to 1. */
export function mossSpreadAt(s: Pick<Settings, 'mossSpread' | 'mossSpeed'>, time: number) {
  return Math.min(1, Math.max(0, (s.mossSpread + s.mossSpeed * time) / 100))
}
