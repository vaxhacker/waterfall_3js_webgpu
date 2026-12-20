import { framingKeys } from './framing'
import { foundryTerrain } from './foundry'
import { hallTerrain } from './liminal'
import { machineTerrain } from './machines'
import { transitTerrain } from './transit-station'
import { maskTerrain } from './mask'
import { terraceTerrain } from './terraces'
import { meridianTerrain } from './meridian-controls'
import type { Parameter } from './settings'

const terrain = new Set<Parameter>([
  ...framingKeys,
  ...foundryTerrain,
  ...hallTerrain,
  ...machineTerrain,
  ...transitTerrain,
  ...maskTerrain,
  ...terraceTerrain,
  ...meridianTerrain,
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
