import type { ReactiveController, ReactiveControllerHost } from 'lit'
import { avenue, avenuePreset } from '@waterfallmusic/sdk/avenue'
import { storedPresets, watchPresets } from '@waterfallsim/sdk/presets'
import { readAppPatch } from '@waterfallsim/studio/scene/config'
import type { RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import {
  bindingDefault,
  channelIds,
  deviceKeys,
  eqFields,
  type Binding,
  type TrackId,
} from '@waterfallsim/studio/scene/insert-design'
import { deviceControls } from '@waterfallsim/studio/scene/processor-routing'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Action } from '@waterfallsim/studio/ui/action-menu'
import type { AppId } from '@waterfallsim/studio/ui/app-directory'
import { AppPresetLibrary, libraries } from '@waterfallsim/studio/ui/app-presets'
import { settled } from '@waterfallsim/studio/ui/eq-address'
import type { NameRequest } from '@waterfallsim/studio/ui/program-bar'
import type { DeviceProgram } from '@waterfallsim/studio/ui/rack-device'
import { addTo, canRemove, devicesOn, type ChainPlace } from '@waterfallmusic/sdk/chain-place'
import { deviceBank, patchFor, defaultsFor } from '@waterfallmusic/sdk/devices/bank'
import type { Patch } from '@waterfallmusic/sdk/devices/types'
import { guitarPower } from '@waterfallmusic/sdk/guitar/devices'
import {
  emptyMidiChain,
  isBasic,
  midiControls,
  midiDevices,
  type BasicDevice,
} from '@waterfallmusic/sdk/midi-effects'
import { devices as constellation } from '@waterfallmusic/sdk/constellation/bank'
import { readDevicePatch } from '@waterfallmusic/sdk/constellation/parameters'
import { presetTags } from '@waterfallmusic/sdk/preset-tags'
import { MusicProject } from '@waterfallmusic/sdk/project'
import type { DeviceSettings, Program, ProgramSource, TrackDevice } from '@waterfallmusic/sdk/track-devices'

// Presets need a stable bank and settings. A standalone app has no track.
type ProgramOwner = Pick<TrackDevice, 'uid' | 'id' | 'programKey' | 'project' | 'bus' | 'settings'> & {
  readonly entry: Pick<TrackDevice['entry'], 'key' | 'title'>
}

const nameLimit = 60
const clean = (name: string) => name.trim().toLowerCase()

/** Most devices hold numbers. A strip effect can also hold text, null and nested values. */
type Values = Readonly<Record<string, unknown>>
interface Row extends Program {
  readonly patch: Values
  /** The same program where the song lacks what `patch` is made from. */
  readonly alone?: Values
}
/** The saved presets of one device in this browser. */
interface UserBank {
  readonly key: string
  /** Empty when any part of the bank is damaged. */
  read(): readonly { readonly name: string; readonly values: Values }[]
  save(name: string, values: Values, replace?: string): void
  rename(from: string, to: string): void
  remove(name: string): void
  watch(refresh: () => void): () => void
}
/** What a program of a device holds and where the user's own are. */
interface Shape {
  /** For a factory list without a Default. */
  readonly defaults?: Values
  /** The page on screen, or the power switch. Neither belongs to a program. */
  readonly skip?: string | readonly string[] | undefined
  /** What the device cannot change in this place, such as the mix of the tape on
   * a return. A program keeps its own value of it, and it is never an edit. */
  readonly fixed?: readonly string[]
  /** Returns what a program keeps, or throws. */
  check(values: Values): Values
  readonly user: UserBank
}

const isObject = (value: unknown): value is Values =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

/** JSON brings it back unchanged. It leaves out a field that is undefined. */
function plain(value: unknown): boolean {
  if (typeof value === 'number') return Number.isFinite(value)
  if (Array.isArray(value)) return value.every(plain)
  if (isObject(value)) return Object.values(value).every(plain)
  return value === null || value === undefined || typeof value === 'string' || typeof value === 'boolean'
}
/** An empty field and a missing one are the same setting. */
function same(a: unknown, b: unknown): boolean {
  if ((a ?? null) === (b ?? null)) return true
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((item, i) => same(item, b[i]))
  return isObject(a) && isObject(b) && Object.keys({ ...a, ...b }).every(key => same(a[key], b[key]))
}
function anything(values: unknown): Values {
  if (!isObject(values) || !plain(values)) throw TypeError('Expected a preset')
  return values
}
const pick = (values: Values, wanted: (key: string) => boolean): Values =>
  Object.fromEntries(Object.entries(values).filter(([key]) => wanted(key)))

const musicKey = (device: string) => 'waterfallmusic.presets.v1.' + device
function musicBank(device: string, check: Shape['check']): UserBank {
  const key = musicKey(device)
  const library = storedPresets<Values>({ key, nameLimit, decode: data => check(anything(data)) })
  return {
    key,
    read() {
      try {
        return library.list().map(({ name, data }) => ({ name, values: data }))
      } catch {
        return []
      }
    },
    save: (name, values, replace) => library.save(name, values, replace),
    rename: (from, to) => library.rename(from, to),
    remove: name => library.remove(name),
    watch: refresh => watchPresets(key, refresh),
  }
}

/** A bank that WaterfallSim has too. It reads and writes the same file, so a
 * preset saved in either one shows up in the other. */
function sharedBank(library: AppPresetLibrary): UserBank {
  return {
    key: library.storageKey,
    read: () => library.saved().map(({ name, patch, more }) => ({ name, values: { ...more, ...patch } })),
    save(name, values, replace) {
      // WaterfallSim saves some settings that a track device does not have. Keep those.
      const old = replace === undefined ? undefined : library.saved().find(row => row.name === replace)
      const patch = { ...old?.patch, ...pick(values, key => library.keys.has(key)) } as Partial<Settings>
      // The other way around, its reader ignores what stands beside the patch.
      const more = pick(values, key => !library.keys.has(key))
      library.save(name, Object.keys(more).length ? { patch, more } : { patch }, replace)
    },
    rename: (from, to) => library.rename(from, to),
    remove: name => library.remove(name),
    watch: refresh => library.watch(refresh),
  }
}

function basicShape(id: BasicDevice): Omit<Shape, 'user'> {
  const { fields } = midiDevices[id]
  const { values } = emptyMidiChain()
  const defaults: Patch = Object.fromEntries(fields.map(field => [field, values[field]]))
  return {
    defaults,
    check(patch) {
      const full = { ...defaults, ...patch } as Patch
      if (Object.keys(full).length !== fields.length) throw RangeError('Unknown setting')
      for (const field of fields) {
        const { min, max } = midiControls[field]
        const value = full[field]!
        if (!Number.isInteger(value) || value < min || value > max) throw RangeError('Invalid ' + field)
      }
      if (id === 'range' && full.lowNote! > full.highNote!) throw RangeError('Invalid note range')
      return full
    },
  }
}

/** An effect of an audio strip. Its dials have the same names on every channel.
 * Like in WaterfallSim, a program sets the dials it lists and leaves the others. */
function stripShape(name: RackEffect, fields: readonly string[], bus: TrackId): Omit<Shape, 'user'> {
  const [skip] = deviceControls(name)
  const strip = deviceKeys(bus) as Readonly<Record<string, Binding>>
  const isDial = (key: string) => Object.hasOwn(strip, key)
  const dials = fields.filter(key => key !== skip && isDial(key))
  return {
    skip,
    // A dial on the audio tracks that this place has no address for.
    fixed: fields.filter(key => Object.hasOwn(deviceKeys(channelIds[0]!), key) && !isDial(key)),
    ...(dials.length
      ? { defaults: Object.fromEntries(dials.map(key => [key, bindingDefault(strip[key]!)])) }
      : {}),
    check(values) {
      const patch = pick(anything(values), key => !isDial(key) || dials.includes(key))
      // Studio's own reader knows the range of every dial.
      const addresses = Object.keys(patch)
        .filter(isDial)
        .map(key => [strip[key]!, patch[key]] as const)
      if (addresses.length)
        readAppPatch(Object.fromEntries(addresses), new Set(addresses.map(([key]) => key)))
      return patch
    },
  }
}

/** The bank that a device shares with an app of WaterfallSim, if it has one. */
const appBank = (key: string) => libraries.get((key.startsWith('studio:') ? key.slice(7) : key) as AppId)
let equalizers: AppPresetLibrary | undefined
/** The file behind "My EQs". */
const eqBank = () => (equalizers ??= new AppPresetLibrary('mixer', undefined, { id: 'EQ', keys: eqFields }))

function shapeFor({ entry, settings, bus = channelIds[0]! }: ProgramOwner): Shape {
  const [bank, id = ''] = entry.key.split(/:(.*)/s)
  const fields = Object.keys(settings!.read())
  const music = (shape: Omit<Shape, 'user'>) => ({ ...shape, user: musicBank(entry.key, shape.check) })
  if (bank === 'chain') {
    if (isBasic(id)) return music(basicShape(id))
    const model = deviceBank.get(id)
    if (model) {
      const power = guitarPower(id)
      return music({
        defaults: defaultsFor(model),
        skip: power ?? model.viewKey,
        check(values) {
          const full = patchFor(model, values as Patch)
          // A guitar program can leave the mix and the stereo routing alone.
          return power ? pick(full, key => key !== power && Object.hasOwn(values, key)) : full
        },
      })
    }
  }
  const spec = bank === 'constellation' && Object.hasOwn(constellation, id) ? constellation[id] : undefined
  if (spec) {
    // Use the same missing-key values as a song, before matching or loading.
    // The host omits routing fields from a modulator's portable settings.
    const dials = spec.dials.filter(d => fields.includes(d.key))
    return music({ skip: spec.viewKeys, check: patch => readDevicePatch({ ...spec, dials }, patch) })
  }
  if (bank === 'strip') {
    if (entry.key === avenue.key) return music({ check: avenuePreset })
    const shape = stripShape(id as RackEffect, fields, bus)
    if (id !== 'EQ') return music(shape)
    return { ...shape, check: values => settled(shape.check(values)), user: sharedBank(eqBank()) }
  }
  // The sound windows of Studio, which WaterfallSim opens as apps.
  const app = appBank(entry.key)
  if (app && fields.some(key => app.keys.has(key)))
    return { check: values => pick(anything(values), key => fields.includes(key)), user: sharedBank(app) }
  return music({ check: anything })
}
const shapes = new Map<string, Shape>()
function shapeOf(device: ProgramOwner) {
  const key = device.entry.key + '@' + (device.bus ?? '')
  const shape = shapes.get(key) ?? shapeFor(device)
  shapes.set(key, shape)
  return shape
}

/** What everybody may see of a program. The patch stays here. */
const card = ({ id, name, bank, tags, family, velocities }: Program): Program =>
  Object.freeze({
    id,
    name,
    bank,
    ...(tags && { tags }),
    ...(family && { family }),
    ...(velocities && { velocities }),
  })

interface Bank {
  readonly factory: readonly Row[]
  rows: readonly Row[]
  /** The same rows, for the public. */
  list: readonly Program[]
  text?: string | null
}
// Titlebars draw while the song plays. Read a bank again only when its text changed.
// Two devices of one kind can start from other dials, as the Equalizer does on
// Master. Each kind of start brings a factory list of its own.
const banks = new WeakMap<DeviceSettings['factory'], Bank>()
function bankOf(key: string, authored: DeviceSettings['factory'], { defaults, check }: Shape): Bank {
  const known = banks.get(authored)
  if (known) return known
  const named = authored.some(({ name }) => clean(name) === 'default')
  const tags = presetTags(key)
  const programs: DeviceSettings['factory'] =
    defaults && !named ? [{ name: 'Default', patch: defaults }, ...authored] : authored
  const factory = programs.map(({ name, patch, family, velocities, alone }) => ({
    id: 'factory:' + name,
    name,
    ...(family && { family }),
    ...(velocities && { velocities }),
    bank: 'Factory' as const,
    tags: Object.freeze([...(tags.get(name) ?? [])]),
    patch: structuredClone(check(patch)),
    ...(alone && { alone: structuredClone(check(alone)) }),
  }))
  const bank: Bank = { factory, rows: factory, list: Object.freeze(factory.map(card)) }
  banks.set(authored, bank)
  return bank
}

/** Each song remembers the choice for each device and pattern. */
const loaded = new WeakMap<object, Map<string, Map<string, string>>>()
const nowhere = {}
/** History keeps choices, never the contents of the User bank. */
export function rememberPrograms(song: object) {
  const choices: [string, [string, string][]][] = []
  for (const [key, last] of loaded.get(song) ?? []) if (last.size) choices.push([key, [...last]])
  return choices
}
export function restorePrograms(song: object, choices: ReturnType<typeof rememberPrograms>) {
  loaded.set(song, new Map(choices.map(([key, rows]) => [key, new Map(rows)])))
}

/** The project can go on to another song while somebody keeps a device. */
const songOf = ({ project }: ProgramOwner) => project?.scene ?? nowhere
function lastOf(device: ProgramOwner) {
  const song = songOf(device)
  const kinds = loaded.get(song) ?? new Map<string, Map<string, string>>()
  loaded.set(song, kinds)
  const last = kinds.get(device.entry.key) ?? new Map<string, string>()
  kinds.set(device.entry.key, last)
  return last
}
const programKey = (device: ProgramOwner) => device.programKey ?? device.uid + '#' + (device.id ?? '')
/** The next device with this uid starts anew, including all its patterns. */
export function forgetPrograms(device: TrackDevice) {
  const last = loaded.get(songOf(device))?.get(device.entry.key)
  if (!last) return
  const prefix = programKey(device) + '#'
  for (const at of last.keys()) if (at.startsWith(prefix)) last.delete(at)
}
export function takeOff(device: TrackDevice) {
  device.remove()
  forgetPrograms(device)
}

// Keep the catalog's bank reader independent of the staged device. The
// Factory list can stay, but a user save in another tab must still show up.
function bankReader(bank: Bank, { user, check }: Shape) {
  const rows = (): readonly Row[] => {
    let text: string | null = null
    try {
      text = localStorage.getItem(user.key)
    } catch {
      // Blocked storage leaves the Factory bank.
    }
    if (bank.text === text) return bank.rows
    let saved: Row[] = []
    try {
      if (text !== null)
        saved = user
          .read()
          .map(({ name, values }) => ({ id: 'user:' + name, name, bank: 'User', patch: check(values) }))
    } catch {
      // One bad preset spoils the bank. Leave the file alone, as below.
    }
    bank.text = text
    bank.rows = [...bank.factory, ...saved]
    bank.list = Object.freeze(bank.rows.map(card))
    return bank.rows
  }
  return {
    rows,
    list() {
      rows()
      return bank.list
    },
  }
}

/** The presets of one device: a locked Factory bank and a User bank that every
 * tab shares. Reading never throws. An edit that cannot be kept throws an Error
 * with a message to show. */
export function programSource(device: ProgramOwner): ProgramSource | undefined {
  const { settings } = device
  // A placement can move while its selected program is still being edited.
  const uid = programKey(device)
  if (!settings) return
  const shape = shapeOf(device)
  const { skip, fixed = [], check, user } = shape
  const omitted = (field: string) =>
    fixed.includes(field) || (typeof skip === 'string' ? field === skip : skip?.includes(field))
  const bank = bankOf(device.entry.key, settings.factory, shape)
  const at = () => uid + '#' + (settings.part ?? '')
  const { rows, list } = bankReader(bank, shape)
  const twin = (name: string, bank: Program['bank'] = 'User') =>
    rows().find(row => row.bank === bank && clean(row.name) === clean(name))
  const userRow = (id: string) => {
    const row = rows().find(row => row.id === id)
    if (!row) throw Error('This preset is gone.')
    if (row.bank === 'Factory') throw Error('Factory presets are locked.')
    return row
  }
  /** Never write over a bank that could not be read. */
  const edit = (change: () => void) => {
    let text: string | null
    try {
      text = localStorage.getItem(user.key)
    } catch {
      throw Error('Saved presets cannot be read.')
    }
    if (text !== null && text !== '[]' && !rows().some(row => row.bank === 'User'))
      throw Error('Saved presets cannot be read.')
    try {
      change()
    } catch (error) {
      throw error instanceof DOMException ? Error('No room to save presets.') : error
    }
  }
  const named = (name: string, change: () => void) => {
    if (twin(name, 'Factory') && !twin(name)) throw Error('A factory preset has this name.')
    edit(change)
    const row = twin(name)
    if (!row) throw Error('Could not save this preset.')
    return row
  }
  return {
    list,
    current() {
      const list = rows()
      const last = lastOf(device)
      const now: Values = settings.read()
      const holds = (patch: Values, fields: Values) =>
        Object.keys(fields).every(field => omitted(field) || same(patch[field], now[field]))
      // A program keeps its name when what it listens to comes or goes later.
      const either = ({ patch, alone }: Row, test: (patch: Values) => boolean) =>
        test(patch) || (!!alone && test(alone))
      const fits = (row: Row) => either(row, patch => holds(patch, patch))
      // A program that sets only some dials cannot tell where the others came from.
      const exact = (row: Row) => either(row, patch => holds(patch, patch) && holds(patch, now))
      const chosen = list.find(({ id }) => id === last.get(at()))
      // Two programs can hold the same settings. Prefer the one that was chosen, then a name of the user's own.
      const match =
        chosen && fits(chosen)
          ? chosen
          : (list.find(row => row.bank === 'User' && exact(row)) ??
            list.find(exact) ??
            (chosen ? undefined : list.find(fits)))
      if (match) last.set(at(), match.id)
      const row = match ?? chosen
      return row ? { id: row.id, edited: !match } : { edited: false }
    },
    load(id) {
      const row = rows().find(row => row.id === id)
      if (!row) throw Error('This preset is gone.')
      const patch = structuredClone((!settings.fed?.() && row.alone) || row.patch)
      settings.write({ ...patch, ...settings.levels?.(patch) })
      lastOf(device).set(at(), id)
      // The bank stays user-owned. Only name the resulting song edit.
      if (device.project instanceof MusicProject)
        device.project.dispatchEvent(
          new CustomEvent('device-program', {
            detail: device.entry.title + ' · ' + row.name,
          }),
        )
    },
    /** A name in the User bank is replaced. */
    save(name) {
      const old = twin(name)
      const values = check({ ...settings.read(), ...pick(old?.patch ?? {}, key => fixed.includes(key)) })
      const row = named(name, () => user.save(name, values, old?.name))
      lastOf(device).set(at(), row.id)
      return card(row)
    },
    rename(id, name) {
      const { name: from } = userRow(id)
      const row = named(name, () => user.rename(from, name))
      const last = lastOf(device)
      for (const [other, program] of last) if (program === id) last.set(other, row.id)
      return card(row)
    },
    remove(id) {
      const { name } = userRow(id)
      edit(() => user.remove(name))
    },
  }
}

/** A song that never plays and is never saved, with one device in it. The
 * picker shows the presets and the face of a device from here, so the song that
 * is open stays as it is. */
export class DeviceStage {
  private made?: MusicProject
  get project() {
    if (!this.made) {
      this.made = new MusicProject()
      this.made.addMidiTrack()
    }
    return this.made
  }
  /** Where a device for this place stands here. Master holds what any strip can. */
  place(place: ChainPlace, key: string): ChainPlace {
    return typeof place === 'number' && key !== avenue.key ? 1 : 'Master'
  }
  /** Put a new one there. Undefined when it does not go in this place. */
  put(place: ChainPlace, key: string): TrackDevice | undefined {
    const { project } = this
    const on = this.place(place, key)
    let uid = ''
    try {
      // One change of the song, not one for each step.
      project.batch(() => {
        const fixed = devicesOn(project, on).filter(device => {
          if (!canRemove(device)) return true
          // Real tracks park patches when a device leaves. This private
          // stage has a single device and must start the next picture clean.
          const key = device.entry.key
          if (device.chainId) project.sequence.setChain(device.channel, emptyMidiChain())
          else if (key.startsWith('generator:'))
            project.sequence.setGenerator(device.channel, { active: null, patches: {} })
          else if (!device.bus && key.startsWith('constellation:')) {
            const rack = { ...project.constellation }
            delete rack[key.slice('constellation:'.length)]
            project.setConstellation(rack)
          } else device.remove()
          forgetPrograms(device)
          return false
        })
        uid = fixed.find(({ entry }) => entry.key === key)?.uid ?? addTo(project, on, key)
      })
    } catch (error) {
      if (error instanceof RangeError) return undefined
      throw error
    }
    const device = devicesOn(project, on).find(device => device.uid === uid)
    // The last program of each device is known by its uid. This is no device of
    // the open song, so it needs one of its own.
    return device && { ...device, uid: 'stage:' + uid }
  }
  /** Stage the picture and let the picker read its bank without adding the
   * device a second time. Variants still use the base device on the shelf. */
  preview(place: ChainPlace, key: string, program?: string) {
    const device = this.put(place, key)
    if (!device) return
    const name = this.place(place, key) + ' ' + key
    const remember = device.entry.key === key && !lists.has(name)
    if (!remember && program === undefined) return
    const source = programSource(device)
    if (remember) lists.set(name, source?.list)
    // Another tab can delete a User preset while the picture is waiting.
    if (program !== undefined && source) {
      if (program.startsWith('user:') && !source.list().some(row => row.id === program)) return
      source.load(program)
    }
  }
}
const shelf = new DeviceStage()
const lists = new Map<string, ProgramSource['list'] | undefined>()
/** The presets that a device will have once it is added, for the picker. */
export function programsFor(place: ChainPlace, key: string): readonly Program[] {
  // `strip:EQ+:classic` is `strip:EQ+` once it is there.
  const holder = key.split(':', 2).join(':')
  const name = shelf.place(place, holder) + ' ' + holder
  if (!lists.has(name)) {
    const device = shelf.put(place, holder)
    lists.set(name, device && programSource(device)?.list)
  }
  return lists.get(name)?.() ?? []
}

/** Anything a person has saved for a device, in any of the files it may be in. */
function hasOwnPrograms(key: string) {
  const files = [musicKey(key), key === 'strip:EQ' ? eqBank().storageKey : appBank(key)?.storageKey]
  try {
    return files.some(file => file !== undefined && (localStorage.getItem(file) ?? '[]') !== '[]')
  } catch {
    // Blocked storage leaves the Factory bank.
    return false
  }
}
const named = new Map<string, readonly Program[]>()
/** The same presets as programsFor(), for a search over all devices at once.
 * programsFor() has to build a device to read its bank, which took seconds for
 * 230 of them. The names and tags of the Factory presets are in a table, so
 * only a device with presets of a person's own is built. The order can differ. */
export function programNames(place: ChainPlace, key: string): readonly Program[] {
  const holder = key.split(':', 2).join(':')
  const tags = presetTags(holder)
  if (!tags.size || hasOwnPrograms(holder)) return programsFor(place, key)
  const known = named.get(holder)
  if (known) return known
  const list = Object.freeze(
    [...tags].map(([name, tags]) =>
      Object.freeze({ id: 'factory:' + name, name, bank: 'Factory' as const, tags }),
    ),
  )
  named.set(holder, list)
  return list
}

/** Load the next program in either direction. The list goes around. */
export function stepProgram(source: ProgramSource, by: 1 | -1) {
  const list = source.list()
  const { id } = source.current()
  const at = list.findIndex(program => program.id === id)
  const next = list[at < 0 && by < 0 ? list.length - 1 : (at + by + list.length) % list.length]
  if (next) source.load(next.id)
}

/** What a titlebar needs, in the shape rack-device takes it. */
export interface ProgramView {
  readonly program: DeviceProgram
  readonly programs: readonly Program[]
  readonly actions: readonly Action[]
  step(by: 1 | -1): void
  load(id: string): void
  /** One of `actions`. The bar asks for the name when it needs one. */
  act(id: string, bar: { askProgram(request: NameRequest): Promise<string | undefined> }): Promise<void>
}

/** Draws its host again when a bank changes, in this tab or another, and when
 * the settings do. `changes` gives the target of the `change` event, such as
 * the sequence. Leave it out if the host already follows that. */
export class DevicePrograms implements ReactiveController {
  private readonly banks = new Map<string, () => void>()
  private readonly visible = new Set<string>()
  private readonly notices = new Map<
    string,
    {
      text: string
      song: object
      id: TrackDevice['id']
      shown: boolean
      timer: ReturnType<typeof setTimeout>
    }
  >()
  private target: EventTarget | undefined
  private connected = false

  constructor(
    private readonly host: ReactiveControllerHost,
    private readonly changes?: () => EventTarget | undefined,
  ) {
    host.addController(this)
  }
  hostConnected() {
    this.connected = true
    this.refresh()
  }
  hostUpdate() {
    this.visible.clear()
    for (const notice of this.notices.values()) notice.shown = false
    const target = this.connected ? this.changes?.() : undefined
    if (target === this.target) return
    this.target?.removeEventListener('change', this.refresh)
    this.target = target
    target?.addEventListener('change', this.refresh)
  }
  hostUpdated() {
    for (const [key, stop] of this.banks) {
      if (this.visible.has(key)) continue
      stop()
      this.banks.delete(key)
    }
    for (const [uid, notice] of this.notices) {
      if (notice.shown) continue
      clearTimeout(notice.timer)
      this.notices.delete(uid)
    }
  }
  hostDisconnected() {
    this.connected = false
    this.target?.removeEventListener('change', this.refresh)
    this.target = undefined
    for (const stop of this.banks.values()) stop()
    this.banks.clear()
    this.visible.clear()
    for (const { timer } of this.notices.values()) clearTimeout(timer)
    this.notices.clear()
  }
  private readonly refresh = () => this.host.requestUpdate()

  /** A message in place of the name for a moment. */
  private notify(device: ProgramOwner, text?: string) {
    const { uid } = device
    clearTimeout(this.notices.get(uid)?.timer)
    this.notices.delete(uid)
    if (text && this.connected) {
      const timer = setTimeout(() => this.notify(device), 4000)
      this.notices.set(uid, { text, song: songOf(device), id: device.id, shown: true, timer })
    }
    this.refresh()
  }

  /** Call it from the host's render. Undefined when the device has nothing to store. */
  view(device: ProgramOwner): ProgramView | undefined {
    const source = programSource(device)
    if (!source) return
    const { uid } = device
    const { user } = shapeOf(device)
    this.visible.add(user.key)
    if (this.connected && !this.banks.has(user.key)) this.banks.set(user.key, user.watch(this.refresh))
    const programs = source.list()
    const { id, edited } = source.current()
    const now = programs.find(program => program.id === id)
    const attempt = (change: () => void) => {
      try {
        change()
        this.notify(device)
      } catch (error) {
        this.notify(device, error instanceof Error ? error.message : 'Could not change this preset.')
      }
    }
    const song = songOf(device)
    const notice = this.notices.get(uid)
    if (notice) notice.shown = notice.song === song && notice.id === device.id
    // Another song can load while somebody types a name.
    const ask = async (request: NameRequest, bar: Parameters<ProgramView['act']>[1]) => {
      const name = await bar.askProgram(request)
      return songOf(device) === song ? name : undefined
    }
    // Factory comes first. A later release may add a name somebody already saved.
    const twin = (name: string) => source.list().findLast(program => clean(program.name) === clean(name))
    const quoted = (verb: string) => `${verb} “${now?.name}”`
    return {
      program: {
        id,
        name: now?.name ?? 'Custom',
        edited,
        notice: notice?.shown ? notice.text : undefined,
      },
      programs,
      actions: [
        { id: 'save', label: 'Save preset as…' },
        ...(now?.bank === 'User'
          ? [
              ...(edited ? [{ id: 'replace', label: quoted('Replace') }] : []),
              { id: 'rename', label: quoted('Rename') + '…' },
              { id: 'delete', label: quoted('Delete') },
            ]
          : []),
      ],
      step: by => attempt(() => stepProgram(source, by)),
      load: next => attempt(() => source.load(next)),
      act: async (action, bar) => {
        if (action === 'save') {
          // Follow can move to another pattern while its name is being typed.
          const { settings } = device
          const part = settings?.part
          const pattern = part === undefined ? undefined : settings?.read()
          const name = await ask(
            {
              label: 'Preset name',
              placeholder: 'Name this preset',
              limit: nameLimit,
              recheck: true,
              check: draft => {
                const bank = twin(draft)?.bank
                return {
                  action: bank === 'User' ? 'Replace' : 'Save',
                  problem: bank === 'Factory' ? 'A factory preset has this name.' : undefined,
                }
              },
            },
            bar,
          )
          if (name)
            attempt(() => {
              if (settings && part !== undefined && pattern) {
                const fixed = { ...settings, part, read: () => pattern }
                programSource({ ...device, settings: fixed })!.save(name)
              } else source.save(name)
            })
        } else if (now?.bank !== 'User') return
        else if (action === 'replace') attempt(() => source.save(now.name))
        else if (action === 'delete') attempt(() => source.remove(now.id))
        else if (action === 'rename') {
          const name = await ask(
            {
              label: 'Preset name',
              placeholder: now.name,
              value: now.name,
              limit: nameLimit,
              check: draft => {
                const other = twin(draft)
                return {
                  action: 'Rename',
                  problem: other && other.id !== now.id ? 'Another preset has this name.' : undefined,
                }
              },
            },
            bar,
          )
          if (name) attempt(() => source.rename(now.id, name))
        }
      },
    }
  }
}
