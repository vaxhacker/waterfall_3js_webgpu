/**
 * Which settings automation can move, and which stay put because the landscape
 * would have to be built again for every picture.
 */
import { framingKeys } from '../camera/framing'
import { foundryTerrain } from '../buildings/foundry/foundry'
import { hallTerrain } from '../buildings/halls/liminal'
import { resortTerrain } from '../buildings/resort/resort'
import { machineTerrain } from '../buildings/machines/machines'
import { maskTerrain } from '../buildings/mask/mask'
import { palaceTerrain } from '../buildings/palace'
import { groupGround } from '../settings/setting-groups'
import { terraceTerrain } from '../buildings/terraces'
import { relicTerrain } from '../buildings/ruins/relics'
import { waterfrontTerrain } from '../buildings/waterfront/waterfront'
import type { Parameter } from '../settings/settings'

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
export const assignable = (key: Parameter) => !terrain.has(key)
