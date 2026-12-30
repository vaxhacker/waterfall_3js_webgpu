import { colorDefaults } from '@waterfallsim/studio/scene/color'
import { readAppPatch } from '@waterfallsim/studio/scene/config'
import { calderaFireKeys, calderaKeys, galliumKeys, materialDials, materialEdit } from '@waterfallsim/studio/scene/material-studio'
import { mixerKeys } from '@waterfallsim/studio/scene/mixer'
import { pourDefaults } from '@waterfallsim/studio/scene/pour'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import { chainDefaults } from '@waterfallsim/studio/scene/sidechain-design'
import { skipDefaults } from '@waterfallsim/studio/scene/skipping'
import { splashDefaults } from '@waterfallsim/studio/scene/splash'
import { gradeKeys } from '@waterfallsim/studio/scene/zones'
import { changeLinks, target, type AppLink } from '@waterfallsim/studio/ui/app-collections'
import { appBanks, banksFor } from '@waterfallsim/studio/ui/app-banks'
import { appCatalog, appDirectory, type AppId } from '@waterfallsim/studio/ui/app-directory'
import { storageKey as shroomStorageKey, nameLimit as shroomLimit } from '@waterfallsim/studio/ui/shroomz-play'
import { recallPattern } from '@waterfallsim/studio/ui/px24-bank'
import { realFallsBank } from '@waterfallsim/studio/ui/real-falls'
import { shroomzKeys } from '@waterfallsim/studio/ui/shroomz-settings'
import type { LoupeSettings } from '@waterfallsim/studio/ui/loupe'
import { asList, prepareRecipe, preservedKeys, recallRecipe, type Recipe, type RecipeBank } from '@waterfallsim/studio/ui/recipes'

export type Snapshot = { patch: Partial<Settings> } | { loupe: LoupeSettings }

export interface AppPreset extends Recipe {
  app: AppId
  saved?: string
  loupe?: LoupeSettings
  recall: (settings: Settings, scene?: object, time?: number) => Partial<Settings>
}

const captureKeys: Partial<Record<AppId, readonly string[]>> = {
  shroomz: shroomzKeys,
  headworks: [...appDirectory.headworks.keys, 'flow'],
  forecast: [...appDirectory.forecast.keys, 'airTemp'],
  philter: [...appDirectory.philter.keys, 'rasterLines'],
  underwater: [...appDirectory.underwater.keys, 'clearWater', 'caustics', 'diveBubbles', 'diveHeight'],
  debris: [...appDirectory.debris.keys, 'debrisRate'],
  stacks: ['surgePattern', ...Object.keys(realFallsBank.base)],
  gallium: galliumKeys,
  caldera: [...calderaKeys, ...calderaFireKeys],
  sensor: [...appDirectory.sensor.keys, 'chainAttack', 'chainHold', 'chainRelease', 'chainDepth', 'chainAdsr'],
  px24: ['px24'],
  orbit: ['frameRadius', 'frameYaw', 'framePitch', 'frameX', 'frameY', 'frameZ', 'smoothing'],
  speed: ['timeScale'],
  drop: ['ball', 'radius', 'dropHeight', 'force', 'bounce', 'wake', 'buoyancy', 'gravity', 'steam', 'steamFade', 'fireDrying'],
  skip: [...Object.keys(skipDefaults), 'spin', 'wake', 'skipMist'],
  splash: Object.keys(splashDefaults),
  pour: [...Object.keys(pourDefaults), 'discharge'],
  input: Object.keys(chainDefaults),
  mixer: [...mixerKeys, 'audioLevel'],
  color: [...gradeKeys, ...Object.keys(colorDefaults)],
}

/** The app's controls define what it can save, including custom edits. */
function ownedKeys(app: AppId) {
  const spec = appDirectory[app]
  const keys = captureKeys[app] ?? ('keys' in spec ? spec.keys : [])
  return new Set<string>(keys.filter(key => Object.hasOwn(defaults, key)))
}

function values(settings: Settings, keys: Set<string>) {
  return Object.fromEntries([...keys].map(key => [key, settings[key as keyof Settings]]))
}

function program(app: AppId, bank: RecipeBank, source: Recipe): AppPreset {
  const item = prepareRecipe(source, bank.base, preservedKeys(bank))
  const name = bank.label ? bank.label + ' · ' + item.name : item.name
  return {
    ...item, name, app,
    recall: (settings, scene, time) => recallRecipe(item, settings, bank, scene, time),
  }
}

interface Saved { name: string; data: Snapshot }
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>
const prefix = 'waterfallsim.app-presets.v1.'
const deviceBankFormat = 'waterfallsim.insert-bank.v1'
const clean = (name: string) => name.trim().toLowerCase()

function readLoupe({ zoom, size, mode, pinned, square, pixels, crosshair }: LoupeSettings) {
  if (!Number.isFinite(zoom) || zoom < 1 || zoom > 24 || !Number.isFinite(size) || size < 128 || size > 480 ||
    !['Live', 'Freeze', 'Split'].includes(mode) || [pinned, square, pixels, crosshair].some(v => typeof v !== 'boolean'))
    throw Error('Invalid loupe options')
  return { zoom, size, mode, pinned, square, pixels, crosshair }
}

function snapshot(app: AppId, { name, data }: Saved): AppPreset {
  const patch = 'patch' in data ? data.patch : {}
  // Keep the original field on disk. Only Entrances can apply it now.
  if (app === 'designer') delete patch.waterwayEntry
  return {
    app, name, ...data, patch, saved: name,
    recall(settings) {
      if (app === 'px24') return recallPattern(settings, patch)
      if (app === 'gallium' || app === 'caldera') return materialEdit(app, settings, patch)
      return structuredClone(patch)
    },
  }
}

/** One store per app. Read before each mutation so a second window cannot
 * overwrite a newer list. A malformed file is never silently replaced. */
export class AppPresetLibrary {
  readonly keys: Set<string>
  private readonly readable: Set<string>
  readonly kind: 'settings' | 'loupe'
  private programs?: readonly AppPreset[]
  readonly storageKey: string
  readonly nameLimit: number

  constructor(
    readonly app: AppId, private storage: () => StoragePort = () => localStorage,
    private readonly device?: { id: string; keys: readonly (keyof Settings)[] },
  ) {
    // A mixer device stores its own portable patch. Its names and edits
    // must never change whole-mixer snapshots or their collection links.
    if (device && app !== 'mixer') throw Error('Device presets belong to the mixer.')
    this.keys = device ? new Set(device.keys) : ownedKeys(app)
    // Older material saves used the secondary inlet's setting directly.
    this.readable = app === 'gallium' ? new Set([...this.keys, 'metalTension'])
      : app === 'caldera' ? new Set([...this.keys, 'magmaViscosity'])
      : app === 'designer' ? new Set([...this.keys, 'waterwayEntry']) : this.keys
    this.kind = app === 'loupe' ? 'loupe' : 'settings'
    // PX-24 used to share the old layout-only format. Leave those records alone.
    this.storageKey = device ? prefix + 'mixer.' + device.id
      : app === 'shroomz' ? shroomStorageKey : app === 'px24' ? 'waterfallsim.app-presets.v2.px24' : prefix + app
    this.nameLimit = app === 'shroomz' ? shroomLimit : 60
  }

  get factory(): readonly AppPreset[] {
    this.programs ??= this.device ? [] : banksFor(this.app).flatMap(bank =>
      asList(bank.recipes).map(entry => program(this.app, bank, entry)))
    return this.programs
  }

  capture(settings: Settings): Snapshot {
    if (this.kind !== 'settings') throw Error('Open this app to save its view.')
    // Save the visible dial once. The active inlet determines which setting
    // receives it on recall.
    const { app, keys } = this
    const material = app === 'gallium' || app === 'caldera'
    const patch = values(material ? materialDials(app, settings, settings) : settings, keys)
    return { patch: readAppPatch(patch, keys) }
  }

  private check({ name, data }: Saved): Saved {
    if (typeof name !== 'string' || !name.trim() || name.length > this.nameLimit) throw Error('Choose a short preset name.')
    if (this.kind === 'settings' && 'patch' in data)
      return { name, data: { patch: readAppPatch(data.patch, this.readable) } }
    if (this.kind === 'loupe' && 'loupe' in data) return { name, data: { loupe: readLoupe(data.loupe) } }
    throw Error('Wrong preset type.')
  }

  private read(recover = false): Saved[] {
    const raw = this.storage().getItem(this.storageKey)
    if (raw === null) return []
    const rows: unknown = JSON.parse(raw)
    if (!Array.isArray(rows)) throw Error('Unreadable preset list.')
    // Keep the existing Shroomz file readable by both its My looks picker
    // and the shared manager, without copying or migrating user data.
    if (this.app === 'shroomz') {
      const saved: Saved[] = []
      for (const row of rows) {
        try {
          const { name, look } = row
          if (!shroomzKeys.every(key => Object.hasOwn(look, key))) throw Error('Incomplete Shroomz look.')
          saved.push(this.check({ name, data: { patch: recover ? values(look, this.keys) : look } }))
        } catch (error) {
          // Older My looks files can contain damaged rows. Show intact looks
          // without allowing a write to silently replace the damaged file.
          if (!recover) throw error
        }
      }
      return saved
    }
    return rows.map(row => this.check(row))
  }

  exportDeviceBank() {
    if (!this.device) throw Error('Choose an insert first.')
    const presets = this.read().map(({ name, data }) => {
      if (!('patch' in data)) throw Error('Wrong preset type.')
      return { name, patch: data.patch }
    })
    if (!presets.length) throw Error('Save a preset first.')
    return JSON.stringify({ format: deviceBankFormat, device: this.device.id, presets })
  }

  /** Validate every patch, even on name collisions. Re-read local names after
   * the file load and publish the merged list in one storage operation. */
  importDeviceBank(text: string) {
    const bank = JSON.parse(text)
    if (!this.device || bank?.format !== deviceBankFormat || bank.device !== this.device.id ||
      !Array.isArray(bank.presets) || !bank.presets.length) throw Error('Wrong or empty insert bank.')
    const rows = this.read()
    const local = new Set(rows.map(row => clean(row.name)))
    const seen = new Set<string>()
    const added: Saved[] = []
    for (const item of bank.presets) {
      if (typeof item?.name !== 'string') throw Error('Missing preset name.')
      const row = this.check({ name: item.name.trim(), data: { patch: item.patch } })
      const key = clean(row.name)
      if (seen.has(key)) throw Error('Duplicate name in bank.')
      seen.add(key)
      if (!local.has(key)) added.push(row)
    }
    if (added.length) this.write([...added, ...rows])
    return { added: added.length, skipped: seen.size - added.length }
  }

  saved(): AppPreset[] {
    try {
      return this.read(true).map(row => snapshot(this.app, row))
    } catch { return [] }
  }

  watch(refresh: () => void) {
    const changed = (event: Event) => {
      if (event instanceof CustomEvent && event.detail !== (this.device ? this.storageKey : this.app)) return
      if (event instanceof StorageEvent && event.key && event.key !== this.storageKey) return
      refresh()
    }
    window.addEventListener('app-presets-changed', changed)
    window.addEventListener('storage', changed)
    return () => {
      window.removeEventListener('app-presets-changed', changed)
      window.removeEventListener('storage', changed)
    }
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
    const previous = !this.device && from && from !== to ? storage.getItem(this.storageKey) : null
    const next = JSON.stringify(file)
    storage.setItem(this.storageKey, next)
    if (previous !== null && from) {
      try { changeLinks(storage, this.app, from, to) }
      catch (error) {
        // A longer name can fit in the bank but run out of room in a folder.
        // Restore the original bytes unless another tab has since changed them.
        if (storage.getItem(this.storageKey) === next) storage.setItem(this.storageKey, previous)
        throw error
      }
    }
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('app-presets-changed', { detail: this.device ? this.storageKey : this.app }))
  }

  save(name: string, data: Snapshot, replace?: string) {
    if (this.app === 'designer' && 'patch' in data && 'waterwayEntry' in data.patch) throw Error('Invalid app preset')
    const rows = this.read()
    this.put(rows, name, data, replace)
  }

  private put(rows: Saved[], name: string, data: Snapshot, replace?: string) {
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
    const rows = this.read()
    const row = rows.find(row => row.name === from)
    if (!row) throw Error('Preset no longer exists.')
    this.put(rows, to, row.data, from)
  }

  remove(name: string) {
    const rows = this.read()
    const kept = rows.filter(row => row.name !== name)
    if (kept.length === rows.length) throw Error('Preset no longer exists.')
    this.write(kept, name)
  }
}

// A utility with no preset data stays an ordinary app in the launcher.
export const libraries = new Map<AppId, AppPresetLibrary>()
for (const { id } of appCatalog) {
  const library = new AppPresetLibrary(id)
  if (library.keys.size || library.kind === 'loupe') libraries.set(id, library)
}

export function appLibrary(app: AppId) {
  const library = libraries.get(app)
  if (!library) throw Error(`No preset library for ${app}`)
  return library
}

// The primary picker is identified by the bank object it already renders.
// Secondary controls (e.g. one lens setting) stay scoped to their own recipes.
const owners = new Map<object, AppId>(Object.entries(appBanks).map(([app, bank]) => [bank, app as AppId]))
export function libraryFor(bank: object) {
  const owner = owners.get(bank)
  return owner && libraries.get(owner)
}

/** One opening of Apps. Only pins and expanded folders need preset lists.
 * Reopening reads saved programs again, including changes from another tab. */
export class MenuPresets {
  private readonly lists = new Map<AppId, readonly AppPreset[]>()

  /** Factory pins can be resolved without reading or validating saved programs. */
  pin(link: AppLink) {
    return target(link, link.saved ? this.get(link.app) : libraries.get(link.app)?.factory)
  }

  get(id: AppId) {
    const library = libraries.get(id)
    if (!library) return undefined
    let items = this.lists.get(id)
    if (!items) {
      items = library.list()
      this.lists.set(id, items)
    }
    return items
  }
}
