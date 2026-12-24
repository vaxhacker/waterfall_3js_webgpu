import { framingKeys } from './framing'
import { hasLakeCliff, lakeCliffTerrain } from './lake-cliff'
import { foundryTerrain } from './foundry'
import { hallTerrain } from './liminal'
import { resortTerrain } from './resort'
import { machineTerrain } from './machines'
import { maskTerrain } from './mask'
import { palaceTerrain } from './palace'
import { palmTerrain } from './palms'
import { slideHolds, slideKeys, type SlideWorld } from './rock-slide'
import { terraceTerrain } from './terraces'
import { relicTerrain } from './relics'
import { waterfrontTerrain } from './waterfront'
import type { Parameter } from './settings'

const terrain = new Set<Parameter>([
  ...framingKeys,
  ...foundryTerrain,
  ...hallTerrain,
  ...resortTerrain,
  ...machineTerrain,
  ...maskTerrain,
  ...palaceTerrain,
  ...palmTerrain,
  ...terraceTerrain,
  ...relicTerrain,
  ...waterfrontTerrain,
  ...slideKeys,
  ...lakeCliffTerrain,
  'cliffTrees',
  'terrainSeed',
  'basin',
  'depth',
  'opening',
  'bankStart',
  'rockHeight',
  'rockWidth',
  'rockTilt',
  'monumentHeight',
  'monumentSpacing',
  'tiers',
  'caveHeight',
  'stackHeight',
])
export const assignable = (key: Parameter) => !terrain.has(key)
/** The rock of a slide and the notch and hollow of a lake cliff are built for
 * the width and the throw of their falls. While such rock stands, no morph and
 * no modulator moves these, or it would be built again in every frame. */
export const builtFor = ['lip', 'reach'] as const satisfies readonly Parameter[]
export const landHolds = (key: string, s: SlideWorld) =>
  slideHolds(key, s) || (hasLakeCliff(s) && (key === 'lip' || key === 'reach'))
