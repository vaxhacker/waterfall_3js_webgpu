import { storedPresets, type SavedPreset } from '@waterfallsim/sdk/presets'
import { readDeck, type Deck } from '@waterfallsim/donut/scene'
import { searchEntry, searchQuery } from '@waterfallsim/sdk/search'
import {
  PRESETS, PRESET_GROUPS, SCENES, SCENE_GROUPS, SHAPE_IDS, SHAPES, presetAvailable, sceneGroup,
  type Preset, type PresetGroup, type SceneGroup,
} from '@waterfallsim/donut/math'

export type PresetKind = 'scenes' | 'lists'
export interface PresetSection {
  kind: PresetKind
  name: SceneGroup | PresetGroup
  items: readonly Preset[]
}

/** The order in the original Presets menu, including the separate brain teasers. */
export const presetSections: readonly PresetSection[] = [
  ...SCENE_GROUPS.map(name => ({ kind:'scenes' as const, name, items:SCENES.filter(p => sceneGroup(p) === name) })),
  ...PRESET_GROUPS.map(name => ({ kind:'lists' as const, name, items:PRESETS.filter(p => !p.scene && p.group === name) })),
]

const index = new Map<Preset,ReturnType<typeof searchEntry>>()
for (const { kind, name, items } of presetSections) {
  for (const p of items) {
    const s = p.scene
    const shapes = s ? [s.shape] : p.only ? SHAPE_IDS.filter(id => presetAvailable(p,id)) : []
    index.set(p,searchEntry(p.name,[p.id,name,kind,...shapes.flatMap(id => [id,SHAPES[id].name]),
      s ? [s.spread ?? 'stripes','paint',s.paint ?? 'direction',s.contours ? 'contours' : ''].join(' ') : 'wave',
      s?.relief || p.relief ? 'relief' : '',s?.relief ?? '',p.relief?.kind ?? ''],p.says))
  }
}

/** Browsing never depends on the current surface. All terms must match, in any order. */
export function browsePresets({ query = '', kind = 'all', group = '' }: {
  query?: string, kind?: PresetKind | 'all', group?: string
} = {}): readonly PresetSection[] {
  const { matches } = searchQuery(query)
  return presetSections.filter(s => (kind === 'all' || kind === s.kind) && (!group || group === s.name))
    .map(s => ({ ...s, items:s.items.filter(p => matches(index.get(p)!)) }))
    .filter(s => s.items.length)
}

export const presetKey = 'waterfallsim.donut.presets.v1'
export const presetNameLimit = 60
export type SavedSurface = SavedPreset<Deck>

/** Store a single surface. A whole scene file can additionally contain a live A/B setup. */
export function surfaceLibrary(storage: () => Pick<Storage,'getItem'|'setItem'> = () => localStorage) {
  return storedPresets({
    key:presetKey, nameLimit:presetNameLimit, decode:readDeck, factory:() => PRESETS, storage,
  })
}
