import type { Parameter } from '../../../simulation/settings/settings'
import { waterRecipes, whitewater } from '../../../simulation/water/whitewater/whitewater'
import type { ParameterBankSpec } from '../../settings/parameter-bank'

/** The light through the falls is Beamz’s, so no recipe changes it. */
const { sheetBeam: _beam, beamFog: _fog, beamFocus: _focus, beamRibs: _ribs, ...water } = whitewater.defaults

export const sprayBank: ParameterBankSpec = {
  title: 'whitewater',
  instant: true,
  help: 'Choose a starting point for the fall and plunge pool. Recipes adjust bubble structure and lifetime. The main Foam and Mist levels stay where you set them.',
  recipes: waterRecipes,
  base: { ...water, foamLife: 1 },
  fields: ['airPath', 'airPockets', 'frothSize', 'sideJets', 'sheetTessellation'],
  groups: [
    {
      title: 'Crest & light',
      fields: ['crestRoll', 'crestClarity', 'crestRefract', 'crestGlint', 'fallThickness', 'fallScatter'],
    },
    {
      title: 'Local reflections',
      fields: ['sheetLocal', 'sheetBlur', 'sheetRipple', 'sheetHaze', 'sheetLuster'],
    },
    {
      title: 'Breakup & aeration',
      fields: ['fallChunks', 'fallLace', 'fallGrain', 'fallRoll', 'fallBells', 'fallScale'],
    },
    { title: 'Pooling foam', fields: ['foamDrift', 'foamCurl', 'foamRaft', 'impactSurge', 'foamLife'] },
    {
      title: 'Air & drainage',
      fields: ['foamFilm', 'foamFeed', 'foamDrain', 'foamRenew', 'foamBreak', 'foamBurst'],
    },
    {
      title: 'Bubble structure',
      fields: ['foamCell', 'foamSpread', 'foamGrowth', 'foamStretch', 'foamCluster', 'foamRise'],
    },
    {
      title: 'Film detail',
      fields: ['foamSort', 'foamPores', 'foamThickness', 'foamChop'],
    },
    {
      title: 'Foam boundaries',
      fields: ['foamJoin', 'foamJets', 'foamImpact', 'foamLace', 'foamShear', 'foamCoast'],
    },
    {
      title: 'Light in foam',
      fields: ['foamScatter', 'foamWall', 'foamGlint', 'foamShade', 'foamUnder', 'foamCool'],
    },
    { title: 'Rebound spray', fields: ['toeLift', 'rockSpray', 'toeReach', 'sprayGrain', 'plumeDensity'] },
    { title: 'Moving threads', fields: ['threadScale', 'fallShear', 'threadSoftness', 'rollWater'] },
    { title: 'Impact & plume', fields: ['plumeHeight', 'plumeSpread', 'impactWidth', 'foamVeins'] },
    { title: 'Water color', fields: ['stainTannin', 'stainSilt', 'stainClay', 'stainStreaks'] },
  ],
}

type Page = { title: string; fields: readonly Parameter[] }
/** The two banks of faders in the WHITEWATER window, a page at a time.
 * Impact impulse also drives the solver, so it keeps its home in Hydrodynamics. */
export const sheetPages: readonly Page[] = [
  { title: 'Aeration', fields: ['airPath', 'fallChunks', 'airPockets', 'frothSize'] },
  { title: 'Breakup', fields: ['fallLace', 'fallGrain', 'fallBells', 'fallRoll'] },
  { title: 'Shape', fields: ['fallScale', 'foamJoin', 'sideJets', 'sheetTessellation'] },
  { title: 'Threads', fields: ['threadScale', 'fallShear', 'threadSoftness', 'rollWater'] },
  { title: 'Crest', fields: ['crestRoll', 'crestClarity', 'crestRefract', 'crestGlint'] },
  { title: 'Light', fields: ['fallScatter', 'fallThickness', 'sheetLocal', 'sheetBlur'] },
  { title: 'Reflections', fields: ['sheetRipple', 'sheetHaze', 'sheetLuster'] },
  { title: 'Color', fields: ['stainTannin', 'stainSilt', 'stainClay', 'stainStreaks'] },
]
export const impactPages: readonly Page[] = [
  { title: 'Plume', fields: ['plumeHeight', 'plumeSpread', 'plunge', 'toeLift'] },
  { title: 'Spray', fields: ['toeReach', 'sprayGrain', 'rockSpray', 'plumeDensity'] },
  { title: 'Plunge', fields: ['impactWidth', 'impactSurge'] },
]
/** Fewer faders fit on a phone. Turn the same list through shorter pages. The
 * last page is always full, so it repeats a few from the page before. */
export function foldPages(pages: readonly Page[], size: number): readonly Page[] {
  const flat = pages.flatMap(({ title, fields }) => fields.map((field) => ({ title, field })))
  return Array.from({ length: Math.ceil(flat.length / size) }, (_, i) => {
    const start = Math.min(i * size, flat.length - size), part = flat.slice(start, start + size)
    // Name a page after what is new on it.
    const fresh = part.slice(i * size - start)
    return { title: [...new Set(fresh.map(({ title }) => title))].join(' · '), fields: part.map(({ field }) => field) }
  })
}
