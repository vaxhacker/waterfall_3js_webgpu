import { retiredSetting } from '@waterfallsim/studio/scene/legacy'
import { chainControls, chainKeys, inputDeviceKeys } from '@waterfallsim/studio/scene/sidechain-design'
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

// Keep input processing and sound detection at their authored values. This is
// deliberately a list of destinations. Their readings can still drive a scene.
const manual = new Set([...inputDeviceKeys, ...chainKeys].filter(key => Object.hasOwn(chainControls, key)))
export const manualInput = (key: string) => manual.has(key)

// Old files may refer to removed controls or to dials that no longer
// accept automation. Only the connection is obsolete for a manual dial.
export const retiredDestination = (key: unknown) => retiredSetting(key) || (typeof key === 'string' && manualInput(key))

// Rebuilding the landscape for every frame would be too expensive.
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
export const fixedSceneControl = (key: Parameter) => key === 'rackVoice' || key === 'rackWire' || terrain.has(key)
export const assignable = (key: Parameter) => !fixedSceneControl(key) && !manualInput(key)
