import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { webBank } from '@waterfallsim/studio/ui/vr-world'

type Vr<T> = T extends `vr${string}` ? T : never
export type WorldKey = Vr<Parameter>
export type ModelId = 'temple' | 'mill' | 'towers' | 'ships' | 'study'

/** The setting that puts each model in the scene, in shelf order. */
export const modelKeys = {
  temple: 'vrTemple', mill: 'vrMill', towers: 'vrTowers', ships: 'vrShips', study: 'vrShapes',
} as const satisfies Record<ModelId, WorldKey>
export const modelIds = Object.keys(modelKeys) as ModelId[]

/** What puts a model in the scene at a normal size. Its outline is drawn the
 * same way, so nothing jumps when it is added. */
const usual: Record<ModelId, number> = { temple: 1, mill: 1, towers: 2, ships: 4, study: 1 }
export const addition = (id: ModelId) => ({ [modelKeys[id]]: usual[id] })
/** How much of a model the scene draws. Saucers and tower pairs are whole, as
 * in props.ts, so a small share of one is none. */
export const drawnAmount = (id: ModelId, s: Settings) => id === 'ships' || id === 'towers' ? Math.round(s[modelKeys[id]]) : s[modelKeys[id]]
export const shownAmount = (id: ModelId, s: Settings) => drawnAmount(id, s) > 0 ? drawnAmount(id, s) : usual[id]
/** Neither set nor modulated into the scene. */
export const absent = (id: ModelId, s: Settings, live: Settings) => !(drawnAmount(id, s) > 0) && !(drawnAmount(id, live) > 0)

/** What the four thumbwheels turn: depth or height on the left, then sideways
 * and heading below, then size on the right. A model without one of these
 * leaves that wheel blank. */
export const wheelKeys = {
  temple: ['vrShrineZ', 'vrShrineX', 'vrMachYaw', 'vrTemple'],
  mill: ['vrMillZ', 'vrMillX', 'vrMachYaw', 'vrMill'],
  towers: ['vrRowZ', 'vrSetback', 'vrMachYaw', 'vrDeck'],
  ships: ['vrAltitude', 'vrOrbit', undefined, 'vrShipSize'],
  study: ['vrShapesZ', undefined, 'vrMachYaw', 'vrShapes'],
} as const satisfies Record<ModelId, readonly (WorldKey | undefined)[]>

export interface WorldTab {
  id: string
  /** The letter underlined in the menu. It opens the tab from the keyboard. */
  letter: string
  keys: readonly WorldKey[]
  models: readonly ModelId[]
}
const extras: Record<string, { letter: string; models: readonly ModelId[]; amounts: readonly WorldKey[] }> = {
  'Temple & windmill': { letter: 'T', models: ['temple', 'mill'], amounts: ['vrTemple', 'vrMill'] },
  'Canvas & masonry': { letter: 'C', models: ['mill'], amounts: [] },
  'Tower row': { letter: 'r', models: ['towers'], amounts: ['vrTowers'] },
  'Flight & primitives': { letter: 'l', models: ['ships', 'study'], amounts: ['vrShips', 'vrShapes'] },
  Materials: { letter: 'M', models: modelIds, amounts: [] },
}
/** The groups of the VRML worlds folder. Each also holds its models' amounts. */
export const worldTabs: readonly WorldTab[] = (webBank.groups ?? []).map(({ title, fields }) => {
  const { letter = '', models = modelIds, amounts = [] } = extras[title] ?? {}
  return { id: title, letter, models, keys: [...amounts, ...fields as readonly WorldKey[]] }
})
export const worldKeys = worldTabs.flatMap(tab => tab.keys)
const known = new Set<string>(worldKeys)
export const isWorldKey = (key: unknown): key is WorldKey => typeof key === 'string' && known.has(key)

/** Most frames change none of these, even while something else is modulated. */
export function worldChanged(a?: Settings, b?: Settings) {
  return a !== b && (!a || !b || worldKeys.some(key => a[key] !== b[key]))
}

/** A value with the decimals of its step, as the sliders print it. */
export function worldText(key: WorldKey, value: number) {
  const [, , , step, unit] = controls[key]
  return value.toFixed(String(step).split('.')[1]?.length ?? 0) + (['', '%', '×', '°'].includes(unit) ? '' : ' ') + unit
}
