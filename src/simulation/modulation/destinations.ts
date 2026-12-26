/**
 * Which settings automation can move, and which stay put because the landscape
 * would have to be built again for every picture.
 */
import { framingKeys } from './framing'
import { foundryTerrain } from './foundry'
import { hallTerrain } from './liminal'
import { resortTerrain } from './resort'
import { machineTerrain } from './machines'
import { maskTerrain } from './mask'
import { palaceTerrain } from './palace'
import { groupGround } from './setting-groups'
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
