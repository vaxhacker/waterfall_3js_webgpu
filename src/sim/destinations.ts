import { framingKeys } from './framing'
import { foundryTerrain } from './foundry'
import { hallTerrain } from './liminal'
import { resortTerrain } from './resort'
import { machineTerrain } from './machines'
import { maskTerrain } from './mask'
import { palaceTerrain } from './palace'
import { terraceTerrain } from './terraces'
import { relicTerrain } from './relics'
import { waterfrontTerrain } from './waterfront'
import { placedDials } from './placed-rock'
import type { Parameter } from './settings'

const terrain = new Set<Parameter>([
  ...framingKeys,
  ...foundryTerrain,
  ...hallTerrain,
  ...resortTerrain,
  ...machineTerrain,
  ...maskTerrain,
  ...palaceTerrain,
  ...terraceTerrain,
  ...relicTerrain,
  ...waterfrontTerrain,
  'terrainSeed',
  'basin',
  'depth',
  'opening',
  'bankStart',
  'rockHeight',
  'rockWidth',
  'rockTilt',
  ...placedDials,
  'monumentHeight',
  'monumentSpacing',
  'tiers',
  'caveHeight',
  'stackHeight',
])
export const assignable = (key: Parameter) => !terrain.has(key)
