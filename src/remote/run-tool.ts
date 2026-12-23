import { readTourPatch } from '../sim/config'
import { sceneCatalog, sceneFilter } from '../sim/scene-search'
import { controls, defaults, type Parameter, type Settings } from '../sim/settings'
import { searchTours } from '../sim/tour-search'
import { tourDuration, tours, type Tour } from '../sim/tours'
import { appDirectory, type AppId } from '../ui/app-directory'
import { appNotes } from '../ui/app-notes'
import { choices, isChoice, isField, searchSettings, settingLabel } from '../ui/catalog'

export type SceneAction = 'splash' | 'skip' | 'drop' | 'pause' | 'resume' | 'step' | 'sound_on' | 'sound_off' | 'douse' | 'relight' | 'reset_view'
export type TourAction = 'next' | 'previous' | 'hold' | 'resume' | 'stop'
export interface View {
  azimuth: number
  elevation: number
  distance: number
  target: [number, number, number]
}
/** What a remote controller may do. The shell implements it with the same
 * methods its own buttons and keys call. */
export interface RemoteHost {
  readonly ready: boolean
  readonly scene: string
  readonly paused: boolean
  readonly sound: string
  readonly tour: { name: string; cue: number; cues: number; held: boolean } | undefined
  /** Saved values of the scene being edited, and the values playing now. */
  readonly settings: Settings
  readonly live: Settings
  readonly apps: ReadonlySet<AppId>
  view: View
  change(patch: Partial<Settings>): void
  loadScene(index: number): void
  json(): string
  openScene(json: string): void
  playTour(tour: Tour): void
  controlTour(action: TourAction): void
  setApp(id: AppId, open: boolean): void
  act(action: SceneAction, x?: number, z?: number): void | Promise<void>
  /** Base64 JPEG. */
  picture(size: number): Promise<string>
}
type Content = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string }
export interface ToolReply {
  /** One line for the person watching. */
  detail: string
  content: Content[]
  isError?: boolean
}
type Args = Record<string, unknown>

const reply = (value: unknown, detail = ''): ToolReply =>
  ({ detail, content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) }] })
const text = (args: Args, key: string) => {
  const value = args[key] ?? ''
  if (typeof value !== 'string') throw Error(`${key} must be text.`)
  return value
}
const number = (args: Args, key: string, min: number, max: number) => {
  const value = args[key]
  if (value === undefined) return
  if (typeof value !== 'number' || !(value >= min && value <= max)) throw Error(`${key} must be between ${min} and ${max}.`)
  return value
}
const some = (args: Args) => Math.round(number(args, 'limit', 1, 100) ?? 20)
const oneOf = <T extends string>(args: Args, key: string, options: readonly T[]) => {
  const value = options.find((option) => option === args[key])
  if (!value) throw Error(`${key} must be one of: ${options.join(', ')}.`)
  return value
}
const page = <T>(found: readonly T[], limit: number, show: (item: T) => unknown) =>
  ({ found: found.length, results: found.slice(0, limit).map(show) })
function named<T extends { name: string }>(list: readonly T[], name: string, kind: string) {
  const index = list.findIndex((item) => item.name.toLowerCase() === name.trim().toLowerCase())
  if (index < 0) throw Error(`There is no ${kind} called “${name}”. Search with find_${kind}s.`)
  return index
}

const editable = (key: string): key is keyof Settings =>
  Object.hasOwn(defaults, key) && typeof defaults[key as keyof Settings] !== 'object' && defaults[key as keyof Settings] !== undefined
const allowed = (key: string) => {
  if (Object.hasOwn(controls, key)) {
    const [, min, max, , unit] = controls[key as Parameter] as readonly [string, number, number, number, string?]
    return { min, max, ...(unit ? { unit } : {}) }
  }
  if (typeof defaults[key as keyof Settings] === 'boolean') return { options: [true, false] }
  return isField(key) && isChoice(key) ? { options: choices[key][1] } : {}
}
function describe(host: RemoteHost, key: string) {
  if (!editable(key)) throw Error(`There is no setting “${key}”. Search with find_settings.`)
  const value = host.settings[key]
  const live = host.live[key]
  return { key, ...(isField(key) ? { label: settingLabel(key) } : {}), value, ...(live !== value ? { live } : {}), ...allowed(key) }
}
/** Check everything before changing anything. */
function readPatch(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('settings must be an object of keys and values.')
  const patch: Record<string, unknown> = {}
  const problems: string[] = []
  for (const [key, wanted] of Object.entries(value)) {
    if (!editable(key)) problems.push(`There is no setting “${key}”.`)
    else try {
      patch[key] = readTourPatch({ $mix: 1, [key]: wanted })[key]
    } catch {
      problems.push(`${key} does not accept ${JSON.stringify(wanted)}. It accepts ${JSON.stringify(allowed(key))}.`)
    }
  }
  if (problems.length) throw Error(problems.join(' ') + ' Nothing was changed.')
  if (!Object.keys(patch).length) throw Error('settings is empty.')
  return patch as Partial<Settings>
}

const run: Record<string, (host: RemoteHost, args: Args) => ToolReply | Promise<ToolReply>> = {
  status: (host) => reply({
    scene: host.scene, tour: host.tour ?? null, paused: host.paused, sound: host.sound, camera: host.view, openApps: [...host.apps],
  }),
  find_settings(host, args) {
    const query = text(args, 'query')
    return reply(page(searchSettings(query, host.settings), some(args), (key) => describe(host, key)), query)
  },
  get_settings(host, { keys }) {
    if (!Array.isArray(keys) || !keys.length) throw Error('keys must be a list of setting keys.')
    return reply(keys.map((key) => describe(host, String(key))), keys.join(', '))
  },
  change_settings(host, args) {
    const patch = readPatch(args.settings)
    host.change(patch)
    const keys = Object.keys(patch) as (keyof Settings)[]
    const refused = keys.filter((key) => host.settings[key] !== patch[key])
    const values = Object.fromEntries(keys.map((key) => [key, host.settings[key]]))
    return reply({ values, ...(refused.length ? { notApplied: refused } : {}) },
      keys.map((key) => `${isField(key) ? settingLabel(key) : key} ${String(host.settings[key])}`).join(', '))
  },
  find_scenes(_host, args) {
    const query = text(args, 'query')
    const found = query.trim() ? sceneCatalog().filter(sceneFilter(query)) : sceneCatalog()
    return reply(page(found, some(args), ({ name, description, group }) => ({ name, description, group })), query)
  },
  load_scene(host, args) {
    const list = sceneCatalog()
    const scene = list[named(list, text(args, 'name'), 'scene')]!
    host.loadScene(scene.index)
    return reply(`Loaded ${scene.name}.`, scene.name)
  },
  read_scene: (host) => reply(host.json(), host.scene),
  open_scene(host, args) {
    host.openScene(text(args, 'json'))
    return reply(`Opened. The scene is based on ${host.scene}.`, host.scene)
  },
  find_tours(_host, args) {
    const query = text(args, 'query')
    return reply(page(searchTours(tours, query), some(args), (tour) =>
      ({ name: tour.name, scenes: tour.cues.length, length: tourDuration(tour) })), query)
  },
  play_tour(host, args) {
    const tour = tours[named(tours, text(args, 'name'), 'tour')]!
    host.playTour(tour)
    return reply(`Playing ${tour.name}.`, tour.name)
  },
  control_tour(host, args) {
    const action = oneOf(args, 'action', ['next', 'previous', 'hold', 'resume', 'stop'])
    if (!host.tour) throw Error('No tour is playing.')
    host.controlTour(action)
    return reply({ tour: host.tour ?? null }, action)
  },
  list_apps: (host) => reply((Object.keys(appDirectory) as AppId[]).map((id) =>
    ({ id, title: appDirectory[id].title, use: appNotes[id].use, open: host.apps.has(id) }))),
  set_app(host, { id, open }) {
    if (typeof id !== 'string' || !Object.hasOwn(appDirectory, id)) throw Error(`There is no app “${String(id)}”. See list_apps.`)
    if (typeof open !== 'boolean') throw Error('open must be true or false.')
    if (id === 'mcp' && !open) throw Error('Only the person at the computer closes this window.')
    host.setApp(id as AppId, open)
    const { title } = appDirectory[id as AppId]
    return reply(`${title} is ${open ? 'open' : 'closed'}.`, `${open ? 'Open' : 'Close'} ${title}`)
  },
  async act(host, args) {
    const action = oneOf(args, 'action',
      ['splash', 'skip', 'drop', 'pause', 'resume', 'step', 'sound_on', 'sound_off', 'douse', 'relight', 'reset_view'])
    await host.act(action, number(args, 'x', -10, 10), number(args, 'z', -3, 15))
    return reply({ done: action, paused: host.paused, sound: host.sound }, action.replace('_', ' '))
  },
  move_camera(host, args) {
    const { target } = args
    if (target !== undefined && !(Array.isArray(target) && target.length === 3 && target.every((n) => typeof n === 'number' && Math.abs(n) <= 20)))
      throw Error('target must be three numbers from -20 to 20.')
    const now = host.view
    host.view = {
      azimuth: number(args, 'azimuth', -3600, 3600) ?? now.azimuth,
      elevation: number(args, 'elevation', -31, 88) ?? now.elevation,
      distance: number(args, 'distance', 0.45, 37) ?? now.distance,
      target: (target as View['target'] | undefined) ?? now.target,
    }
    return reply(host.view)
  },
  async take_picture(host, args) {
    const data = await host.picture(Math.round(number(args, 'size', 256, 2048) ?? 1024))
    return { detail: host.scene, content: [{ type: 'image', data, mimeType: 'image/jpeg' }] }
  },
}
export const toolNames = Object.keys(run)

export async function runTool(host: RemoteHost, name: string, args: Args): Promise<ToolReply> {
  const tool = Object.hasOwn(run, name) ? run[name] : undefined
  if (!tool) throw Error('This version of the page does not know that tool. Reload the page or update the helper.')
  if (!host.ready) throw Error('The simulator is still starting. Try again in a few seconds.')
  return tool(host, args)
}
