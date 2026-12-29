/**
 * Which settings automation can move, and which stay put because the landscape
 * would have to be built again for every picture.
 */
import { framingKeys } from '@waterfallsim/studio/scene/framing'
import { foundryTerrain } from '@waterfallsim/studio/scene/foundry'
import { hallTerrain } from '@waterfallsim/studio/scene/liminal'
import { resortTerrain } from '@waterfallsim/studio/scene/resort'
import { machineTerrain } from '@waterfallsim/studio/scene/machines'
import { maskTerrain } from '@waterfallsim/studio/scene/mask'
import { palaceTerrain } from '@waterfallsim/studio/scene/palace'
import { groupGround } from '@waterfallsim/studio/scene/setting-groups'
import { terraceTerrain } from '@waterfallsim/studio/scene/terraces'
import { relicTerrain } from '@waterfallsim/studio/scene/relics'
import { waterfrontTerrain } from '@waterfallsim/studio/scene/waterfront'
import type { Parameter } from '@waterfallsim/studio/scene/settings'

const terrain = new Set<Parameter>([
  ...framingKeys,
  ...foundryTerrain,
  ...hallTerrain,
  ...resortTerrain,
  ...machineTerrain,
  ...maskTerrain,
  ...palaceTerrain,
  ...groupGround,
  ...terraceTerrain,
  ...relicTerrain,
  ...waterfrontTerrain,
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
// A VideoRack preset recalls several controls at once. Stepping through
// its ID alone would change the name without loading the matching patch.
export const assignable = (key: Parameter) => key !== 'rackVoice' && key !== 'rackWire' && !terrain.has(key)
