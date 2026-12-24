import { framingKeys } from './framing'
import { lakeCliffTerrain } from './lake-cliff'
import { foundryTerrain } from './foundry'
import { hallTerrain } from './liminal'
import { resortTerrain } from './resort'
import { machineTerrain } from './machines'
import { maskTerrain } from './mask'
import { palaceTerrain } from './palace'
import { groupGround } from './setting-groups'
import { slideKeys } from './rock-slide'
import { redwoodTerrain } from './redwoods'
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
  ...redwoodTerrain,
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
