import { colorDefaults } from '../sim/color'
import { readAppPatch } from '../sim/config'
import { materialEdit } from '../sim/material-studio'
import { mixerKeys } from '../sim/mixer'
import { pourDefaults } from '../sim/pour'
import { defaults, type Settings } from '../sim/settings'
import { chainDefaults } from '../sim/sidechain-design'
import { skipDefaults } from '../sim/skipping'
import { splashDefaults } from '../sim/splash'
import { gradeKeys } from '../sim/zones'
import { changeLinks } from './app-collections'
import { appBanks, banksFor } from './app-banks'
import { appCatalog, appDirectory, type AppId } from './app-directory'
import { storageKey as shroomStorageKey, nameLimit as shroomLimit } from './shroomz-play'
import { shroomzKeys } from './shroomz-settings'
import type { LoupeSettings } from './loupe'
import { asList, prepareRecipe, recallRecipe, type Recipe, type RecipeBank } from './recipes'

export type Position = { x: number; y: number }
export type Snapshot = { patch: Partial<Settings> } | { position: Position } | { loupe: LoupeSettings }

export interface AppPreset extends Recipe {
  app: AppId
  saved?: string
  position?: Position
  loupe?: LoupeSettings
  recall: (settings: Settings) => Partial<Settings>
}

const tools: Partial<Record<AppId, readonly string[]>> = {
  shroomz: shroomzKeys,
  orbit: ['frameRadius', 'frameYaw', 'framePitch', 'frameX', 'frameY', 'frameZ', 'smoothing'],
  speed: ['timeScale'],
  drop: ['ball', 'radius', 'dropHeight', 'force', 'bounce', 'wake', 'buoyancy', 'gravity', 'steam', 'steamFade', 'fireDrying'],
  skip: [...Object.keys(skipDefaults), 'spin', 'wake', 'skipMist'],
  splash: Object.keys(splashDefaults),
  pour: Object.keys(pourDefaults),
  input: Object.keys(chainDefaults),
  mixer: [...mixerKeys, 'audioLevel'],
  color: [...gradeKeys, ...Object.keys(colorDefaults)],
}

/** Never infer ownership from a factory patch. Some factory programs also
 * start another instrument or set a shared tempo. */
function ownedKeys(app: AppId) {
  const spec = appDirectory[app]
  const keys = tools[app] ?? ('keys' in spec ? spec.keys : [])
  return new Set<string>(keys.filter(key => Object.hasOwn(defaults, key)))
}

function values(settings: Settings, keys: Set<string>) {
  return Object.fromEntries([...keys].map(key => [key, settings[key as keyof Settings]]))
}

function program(app: AppId, bank: RecipeBank, source: Recipe): AppPreset {
  const item = prepareRecipe(source, bank.base, bank.preserve)
  const name = bank.label ? bank.label + ' · ' + item.name : item.name
  return {
    ...item, name, app,
    recall(settings) {
      const level = app === 'drone' ? (settings.audioChoir ? undefined : 'audioPad')
        : app === 'birds' ? (settings.audioCalls > 0 ? undefined : 'audioBirdsong') : bank.level
      const patch = recallRecipe(item, settings, bank.preserve, level)
      if (app === 'skybox' && settings.orreryEnabled && bank.label === 'Sky') delete patch.eclipse
      return app === 'gallium' || app === 'caldera' ? materialEdit(app, settings, patch) : patch
    },
  }
}

interface Saved { name: string; data: Snapshot }
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>
const prefix = 'waterfallsim.app-presets.v1.'
const clean = (name: string) => name.trim().toLowerCase()


function readPosition({ x, y }: Position) {
  if (![x, y].every(value => Number.isFinite(value) && value >= 0 && value <= 1)) throw Error('Invalid window position')
  return { x, y }
}
function readLoupe({ zoom, size, mode, pinned, square, pixels, crosshair }: LoupeSettings) {
  if (!Number.isFinite(zoom) || zoom < 1 || zoom > 24 || !Number.isFinite(size) || size < 128 || size > 480 ||
    !['Live', 'Freeze', 'Split'].includes(mode) || [pinned, square, pixels, crosshair].some(v => typeof v !== 'boolean'))
    throw Error('Invalid loupe options')
  return { zoom, size, mode, pinned, square, pixels, crosshair }
}

function snapshot(app: AppId, { name, data }: Saved, saved?: string): AppPreset {
  const patch = 'patch' in data ? data.patch : {}
  return { app, name, ...data, patch, ...(saved && { saved }), recall: () => structuredClone(patch) }
}

/** One store per app. Read before each mutation so a second window cannot
 * overwrite a newer list. A malformed file is never silently replaced. */
export class AppPresetLibrary {
  readonly keys: Set<string>
  readonly kind: 'settings' | 'window' | 'loupe'
  readonly factory: readonly AppPreset[]
  readonly storageKey: string
  readonly nameLimit: number

  constructor(readonly app: AppId, private storage: () => StoragePort = () => localStorage) {
    this.keys = ownedKeys(app)
    this.kind = app === 'loupe' ? 'loupe' : this.keys.size ? 'settings' : 'window'
    this.storageKey = app === 'shroomz' ? shroomStorageKey : prefix + app
    this.nameLimit = app === 'shroomz' ? shroomLimit : 60
    const factory = banksFor(app).flatMap(bank => asList(bank.recipes).map(entry => program(app, bank, entry)))
    if (this.kind === 'window') {
      for (const [name, x] of [['Left', 0], ['Center', .5], ['Right', 1]] as const)
        factory.push(snapshot(app, { name: name + ' window', data: { position: { x, y: .5 } } }))
    } else if (this.kind === 'loupe') {
      for (const zoom of [2, 4, 8]) factory.push(snapshot(app, { name: zoom + '×', data: {
        loupe: { zoom, size: 248, mode: 'Live', pinned: false, square: false, pixels: false, crosshair: true },
      } }))
    } else if (!factory.length) {
      factory.push(snapshot(app, { name: 'Default settings', data: this.capture(defaults) }))
    }
    this.factory = factory
  }

  capture(settings: Settings): Snapshot {
    if (this.kind !== 'settings') throw Error('Open this app to save its view.')
    return { patch: readAppPatch(values(settings, this.keys), this.keys) }
  }

  private check({ name, data }: Saved): Saved {
    if (typeof name !== 'string' || !name.trim() || name.length > this.nameLimit) throw Error('Choose a short preset name.')
    if (this.kind === 'settings' && 'patch' in data) {
      const patch = readAppPatch(data.patch, this.keys)
      // A saved Tiny Acid sound from before SPICE has its original groove.
      if (this.app === 'synth') patch.audioSynthSpice ??= defaults.audioSynthSpice
      return { name, data: { patch } }
    }
    if (this.kind === 'window' && 'position' in data) return { name, data: { position: readPosition(data.position) } }
    if (this.kind === 'loupe' && 'loupe' in data) return { name, data: { loupe: readLoupe(data.loupe) } }
    throw Error('Wrong preset type.')
  }

  private read() {
    const raw = this.storage().getItem(this.storageKey)
    if (raw === null) return []
    const rows: unknown = JSON.parse(raw)
    if (!Array.isArray(rows)) throw Error('Unreadable preset list.')
    // Keep the existing Shroomz file readable by both its My looks picker
    // and the shared manager, without copying or migrating user data.
    if (this.app === 'shroomz') return rows.map(({ name, look }) => {
      if (!shroomzKeys.every(key => Object.hasOwn(look, key))) throw Error('Incomplete Shroomz look.')
      return this.check({ name, data: { patch: look } })
    })
    return rows.map(row => this.check(row))
  }

  saved(): AppPreset[] {
    try {
      return this.read().map(row => snapshot(this.app, row, row.name))
    } catch { return [] }
  }

  list(): readonly AppPreset[] {
    return [...this.saved(), ...this.factory]
  }

  private write(rows: Saved[], from?: string, to?: string) {
    const file = this.app === 'shroomz' ? rows.map(({ name, data }) => {
      if (!('patch' in data) || !shroomzKeys.every(key => Object.hasOwn(data.patch, key))) throw Error('Incomplete Shroomz look.')
      return { name, look: data.patch }
    }) : rows
    const storage = this.storage()
    storage.setItem(this.storageKey, JSON.stringify(file))
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('app-presets-changed', { detail: this.app }))
      if (this.app === 'shroomz') window.dispatchEvent(new Event('shroomz-looks-changed'))
    }
    if (from && from !== to) {
      try { changeLinks(storage, this.app, from, to) }
      catch { /* A broken folder file must not replace or disable the preset library. */ }
    }
  }

  save(name: string, data: Snapshot, replace?: string) {
    const rows = this.read()
    const next = this.check({ name: name.trim(), data })
    if ([...rows.filter(row => row.name !== replace), ...this.factory].some(row => clean(row.name) === clean(next.name)))
      throw Error('That name is already taken.')
    if (replace === undefined) rows.unshift(next)
    else {
      const index = rows.findIndex(row => row.name === replace)
      if (index < 0) throw Error('Preset no longer exists.')
      rows[index] = next
    }
    this.write(rows, replace, next.name)
  }

  rename(from: string, to: string) {
    const row = this.read().find(row => row.name === from)
    if (!row) throw Error('Preset no longer exists.')
    this.save(to, row.data, from)
  }

  remove(name: string) {
    const rows = this.read()
    const kept = rows.filter(row => row.name !== name)
    if (kept.length === rows.length) throw Error('Preset no longer exists.')
    this.write(kept, name)
  }
}

export const libraries = new Map(appCatalog.map(({ id }) => [id, new AppPresetLibrary(id)]))
// The primary picker is identified by the bank object it already renders.
// Secondary controls (e.g. one lens setting) stay scoped to their own recipes.
const owners = new Map<object, AppId>(Object.entries(appBanks).map(([app, bank]) => [bank, app as AppId]))
export function libraryFor(bank: object) {
  const owner = owners.get(bank)
  return owner && libraries.get(owner)
}

export function listAppPresets() {
  return new Map([...libraries].map(([id, library]) => [id, library.list()]))
}
