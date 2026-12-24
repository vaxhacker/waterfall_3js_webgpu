/** What an agent in the browser can do here: the tools, their input and what
 * each answers. */
import { readTourPatch } from '../sim/config'
import { sceneCatalog, sceneFilter } from '../sim/scene-search'
import { maxDocument, tooLarge } from '../sim/shared-document'
import { controls, defaults, type Parameter, type Settings } from '../sim/settings'
import { searchTours } from '../sim/tour-search'
import { tourDuration, tours, type Tour } from '../sim/tours'
import { appDirectory, findApps, type AppId } from '../ui/app-directory'
import { choices, isChoice, isField, searchSettings, settingLabel } from '../ui/catalog'

const sceneActions = [
  'splash', 'skip', 'drop', 'pause', 'resume', 'step', 'sound_on', 'sound_off', 'douse', 'relight', 'reset_view', 'undo', 'redo',
] as const
const tourActions = ['next', 'previous', 'hold', 'resume', 'stop'] as const
export type SceneAction = (typeof sceneActions)[number]
export type TourAction = (typeof tourActions)[number]
/** Degrees and metres. */
export interface View {
  azimuth: number
  elevation: number
  distance: number
  target: [number, number, number]
}
/** What an agent may do. The shell implements it with the same methods its
 * own buttons and keys call. */
export interface AgentHost {
  /** Why nothing can change now, if so. */
  readonly blocked: string | undefined
  readonly scene: string
  /** The last picture is standing still until the next scene is ready. */
  readonly loading: boolean
  readonly paused: boolean
  readonly sound: string
  readonly tour: { name: string; scene: number; scenes: number; held: boolean } | undefined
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
}
type Args = Record<string, unknown>
export interface AgentTool {
  name: string
  title: string
  description: string
  inputSchema: { type: 'object'; properties: Record<string, object>; required?: readonly string[]; additionalProperties: false }
  annotations: { readOnlyHint?: boolean; untrustedContentHint?: boolean }
  run(host: AgentHost, args: Args): unknown
}

const text = (args: Args, key: string) => {
  const value = args[key] ?? ''
  if (typeof value !== 'string') throw Error(`${key} must be text.`)
  return value
}
const number = (args: Args, key: string, min: number, max: number) => {
  const value = args[key]
  if (value === undefined) return
  if (typeof value !== 'number' || !(value >= min && value <= max)) throw Error(`${key} must be a number from ${min} to ${max}.`)
  return value
}
const oneOf = <T extends string>(args: Args, key: string, options: readonly T[]) => {
  const value = options.find((option) => option === args[key])
  if (!value) throw Error(`${key} must be one of: ${options.join(', ')}.`)
  return value
}
const page = <T>(found: readonly T[], args: Args, show: (item: T) => unknown) =>
  ({ found: found.length, results: found.slice(0, Math.round(number(args, 'limit', 1, 50) ?? 10)).map(show) })
/** The one with this exact name, or an error that offers what a search finds. */
function named<T extends { name: string }>(list: readonly T[], name: string, kind: string, search: (query: string) => readonly T[]) {
  const item = list.find((item) => item.name.toLowerCase() === name.trim().toLowerCase())
  if (item) return item
  const near = name.trim() ? search(name).slice(0, 5).map((item) => item.name) : []
  throw Error(`There is no ${kind} called “${name}”. ${near.length ? `Is it one of these: ${near.join(', ')}?` : `Search with find_${kind}s.`}`)
}
const searchScenes = (query: string) => query.trim() ? sceneCatalog().filter(sceneFilter(query)) : sceneCatalog()

const editable = (key: string): key is keyof Settings =>
  Object.hasOwn(defaults, key) && typeof defaults[key as keyof Settings] !== 'object' && defaults[key as keyof Settings] !== undefined
function allowed(key: string) {
  if (Object.hasOwn(controls, key)) {
    const [, min, max, , unit] = controls[key as Parameter] as readonly [string, number, number, number, string?]
    return { min, max, ...(unit ? { unit } : {}) }
  }
  if (typeof defaults[key as keyof Settings] === 'boolean') return { options: [true, false] }
  return isField(key) && isChoice(key) ? { options: choices[key][1] } : {}
}
function describe(host: AgentHost, key: string) {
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
    if (!editable(key)) {
      problems.push(`There is no setting “${key}”. Search with find_settings.`)
      continue
    }
    let read: unknown
    try {
      read = readTourPatch({ $mix: 1, [key]: wanted })[key]
    } catch { /* Reported below, with what it does accept. */ }
    if (read === undefined) problems.push(`${key} does not accept ${JSON.stringify(wanted)}. It accepts ${JSON.stringify(allowed(key))}.`)
    else patch[key] = read
  }
  if (problems.length) throw Error(`${problems.join(' ')} Nothing was changed.`)
  if (!Object.keys(patch).length) throw Error('settings is empty.')
  return patch as Partial<Settings>
}

const object = (properties: Record<string, object> = {}, required: readonly string[] = []): AgentTool['inputSchema'] =>
  ({ type: 'object', properties, ...(required.length ? { required } : {}), additionalProperties: false })
const limit = { type: 'integer', minimum: 1, maximum: 50, default: 10 }
const query = (description: string) => ({ type: 'string', description })
const reads = { readOnlyHint: true }
/** A scene or tour from a link carries words that someone else wrote. */
const readsShared = { readOnlyHint: true, untrustedContentHint: true }

export const agentTools: readonly AgentTool[] = [
  {
    name: 'get_status',
    title: 'Read the simulator',
    description: 'What WaterfallSim is showing now: scene, tour, pause, sound, camera and open apps. loading is true until a new scene is on screen.',
    inputSchema: object(),
    annotations: readsShared,
    run: ({ scene, loading, tour, paused, sound, view, apps }) =>
      ({ scene, loading, tour: tour ?? null, paused, sound, camera: view, openApps: [...apps] }),
  },
  {
    name: 'find_settings',
    title: 'Search settings',
    description: 'Search the settings of the waterfall, landscape, weather, light, camera, picture and sound. Returns each key with its value and its range or options, for change_settings.',
    inputSchema: object({ query: query('A name, place or option, for example “flow rate”, “moon” or “reverb”.'), limit }, ['query']),
    annotations: readsShared,
    run: (host, args) => page(searchSettings(text(args, 'query'), host.settings).filter(editable), args, (key) => describe(host, key)),
  },
  {
    name: 'get_settings',
    title: 'Read settings',
    description: 'Read settings by key. live is given where something such as an LFO or a macro is moving the value now.',
    inputSchema: object({ keys: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 50 } }, ['keys']),
    annotations: readsShared,
    run(host, { keys }) {
      if (!Array.isArray(keys) || !keys.length || keys.length > 50) throw Error('keys must be a list of 1 to 50 setting keys.')
      return keys.map((key) => describe(host, String(key)))
    },
  },
  {
    name: 'change_settings',
    title: 'Change settings',
    description: 'Change one or more settings of the scene on screen. Nothing changes if any key or value is invalid. Returns the values afterwards. This usually ends a tour that is playing.',
    inputSchema: object({
      settings: {
        type: 'object', additionalProperties: { type: ['number', 'string', 'boolean'] }, minProperties: 1,
        description: 'Keys from find_settings with their new values, for example {"flow": 18, "rain": 0.4}.',
      },
    }, ['settings']),
    annotations: {},
    run(host, args) {
      const patch = readPatch(args.settings)
      host.change(patch)
      const keys = Object.keys(patch) as (keyof Settings)[]
      const refused = keys.filter((key) => host.settings[key] !== patch[key])
      return { values: Object.fromEntries(keys.map((key) => [key, host.settings[key]])), ...(refused.length ? { notApplied: refused } : {}) }
    },
  },
  {
    name: 'find_scenes',
    title: 'Search scenes',
    description: 'Search the library of ready-made scenes, for load_scene.',
    inputSchema: object({ query: query('A name, words from the description or a #tag. Leave it out to list from the start.'), limit }),
    annotations: reads,
    run: (_host, args) => page(searchScenes(text(args, 'query')), args, ({ name, description, group }) => ({ name, description, group })),
  },
  {
    name: 'load_scene',
    title: 'Load a scene',
    description: 'Load a library scene by name. It replaces the scene on screen. The undo action of do_action brings that one back, with its edits.',
    inputSchema: object({ name: { type: 'string', description: 'A name from find_scenes.' } }, ['name']),
    annotations: {},
    run(host, args) {
      const { name, index } = named(sceneCatalog(), text(args, 'name'), 'scene', searchScenes)
      host.loadScene(index)
      return { loaded: name }
    },
  },
  {
    name: 'read_scene',
    title: 'Copy the scene',
    description: 'The whole scene as JSON text: settings, camera and physics. It is long. Pass it to open_scene to come back to it.',
    inputSchema: object(),
    annotations: readsShared,
    run: (host) => ({ json: host.json() }),
  },
  {
    name: 'open_scene',
    title: 'Open scene JSON',
    description: 'Open a scene from the JSON text that read_scene returned. It replaces the scene on screen.',
    inputSchema: object({ json: { type: 'string' } }, ['json']),
    annotations: {},
    run(host, args) {
      const json = text(args, 'json')
      if (json.length > maxDocument) throw tooLarge()
      host.openScene(json)
      return { opened: host.scene }
    },
  },
  {
    name: 'find_tours',
    title: 'Search tours',
    description: 'Search the built-in tours, which play several scenes in a row, for play_tour.',
    inputSchema: object({ query: query('A name, or words about a scene in the tour. Leave it out to list from the start.'), limit }),
    annotations: reads,
    run: (_host, args) => page(searchTours(tours, text(args, 'query')), args, (tour) =>
      ({ name: tour.name, scenes: tour.cues.length, length: tourDuration(tour) })),
  },
  {
    name: 'play_tour',
    title: 'Play a tour',
    description: 'Play a built-in tour by name. It replaces the scene on screen.',
    inputSchema: object({ name: { type: 'string', description: 'A name from find_tours.' } }, ['name']),
    annotations: {},
    run(host, args) {
      const tour = named(tours, text(args, 'name'), 'tour', (words) => searchTours(tours, words))
      host.playTour(tour)
      return { playing: tour.name }
    },
  },
  {
    name: 'control_tour',
    title: 'Control the tour',
    description: 'Move through the tour that is playing. hold stays at the current scene, resume carries on and stop ends the tour.',
    inputSchema: object({ action: { type: 'string', enum: tourActions } }, ['action']),
    annotations: { untrustedContentHint: true },
    run(host, args) {
      const action = oneOf(args, 'action', tourActions)
      if (!host.tour) throw Error('No tour is playing.')
      host.controlTour(action)
      return { tour: host.tour ?? null }
    },
  },
  {
    name: 'find_apps',
    title: 'Search apps',
    description: 'Search the app windows of WaterfallSim, for set_app. Each has its own controls and drawings for one subject.',
    inputSchema: object({ query: query('A name, a subject such as “fire” or “synth”, or a #tag. Leave it out to list from the start.'), limit }),
    annotations: reads,
    run: (host, args) => page(findApps(text(args, 'query')).ids, args, (id) =>
      ({ id, title: appDirectory[id].title, use: appDirectory[id].use, open: host.apps.has(id) })),
  },
  {
    name: 'set_app',
    title: 'Open or close an app',
    description: 'Open or close an app window, for example to show the person where a control is. Settings can be changed without opening an app.',
    inputSchema: object({ id: { type: 'string', description: 'An id from find_apps.' }, open: { type: 'boolean' } }, ['id', 'open']),
    annotations: {},
    run(host, { id, open }) {
      if (typeof id !== 'string' || !Object.hasOwn(appDirectory, id)) throw Error(`There is no app “${String(id)}”. Search with find_apps.`)
      if (typeof open !== 'boolean') throw Error('open must be true or false.')
      host.setApp(id as AppId, open)
      return { app: appDirectory[id as AppId].title, open }
    },
  },
  {
    name: 'do_action',
    title: 'Do something in the scene',
    description: 'splash, skip (a stone) and drop (the object in the “ball” setting) play in the pool. pause, resume and step control time. sound_on and sound_off control sound. douse and relight control the fire. reset_view returns to the scene’s own camera. undo and redo go through the changes to the scene.',
    inputSchema: object({
      action: { type: 'string', enum: sceneActions },
      x: { type: 'number', minimum: -10, maximum: 10, description: 'Metres right of the falls, for splash and drop.' },
      z: { type: 'number', minimum: -3, maximum: 15, description: 'Metres in front of the falls, for splash and drop.' },
    }, ['action']),
    annotations: {},
    async run(host, args) {
      const action = oneOf(args, 'action', sceneActions)
      await host.act(action, number(args, 'x', -10, 10), number(args, 'z', -3, 15))
      if (action === 'sound_on' && host.sound !== 'running')
        throw Error('The browser has not started the sound. The person has to click the page once first.')
      return { done: action, scene: host.scene, paused: host.paused, sound: host.sound }
    },
  },
  {
    name: 'move_camera',
    title: 'Move the camera',
    description: 'Point the camera. Leave out what should stay as it is. This takes over from an automatic camera path. Returns the new view, in the units of get_status.',
    inputSchema: object({
      azimuth: { type: 'number', minimum: -360, maximum: 360, description: 'Degrees around the target.' },
      elevation: { type: 'number', minimum: -31, maximum: 88, description: 'Degrees above the target.' },
      distance: { type: 'number', minimum: 0.45, maximum: 37, description: 'Metres from the target.' },
      target: {
        type: 'array', items: { type: 'number', minimum: -10, maximum: 12 }, minItems: 3, maxItems: 3,
        description: 'The point to look at: x from -10 to 10, height from 0 to 12 and z from -10 to 10, in metres.',
      },
    }),
    annotations: {},
    run(host, args) {
      const { target } = args
      // As far as a drag goes.
      if (target !== undefined && !(Array.isArray(target) && target.length === 3 &&
          target.every((n, i) => typeof n === 'number' && (i === 1 ? n >= 0 && n <= 12 : Math.abs(n) <= 10))))
        throw Error('target must be three numbers: x from -10 to 10, height from 0 to 12 and z from -10 to 10.')
      const now = host.view
      host.view = {
        azimuth: number(args, 'azimuth', -360, 360) ?? now.azimuth,
        elevation: number(args, 'elevation', -31, 88) ?? now.elevation,
        distance: number(args, 'distance', 0.45, 37) ?? now.distance,
        target: (target as View['target'] | undefined) ?? now.target,
      }
      return host.view
    },
  },
]

/** An answer for the agent. Chrome drops the message of an error that a tool
 * throws, so a refusal is an answer too and says what to do instead. */
export async function runTool(tool: AgentTool, host: AgentHost, input: unknown): Promise<unknown> {
  try {
    if (!tool.annotations.readOnlyHint && host.blocked) throw Error(host.blocked)
    const args = input && typeof input === 'object' ? input as Args : {}
    const known = Object.keys(tool.inputSchema.properties)
    const unknown = Object.keys(args).filter((key) => !known.includes(key))
    if (unknown.length) throw Error(`${tool.name} has no ${unknown.join(', ')}. ${known.length ? `It takes ${known.join(', ')}.` : 'It takes nothing.'}`)
    return await tool.run(host, args)
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) }
  }
}
