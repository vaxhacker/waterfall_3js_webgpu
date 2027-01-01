import { framingKeys } from '@waterfallsim/studio/scene/framing'
import { patchView } from '@waterfallsim/studio/scene/recipe'
import { maxDocument, tooLarge } from '@waterfallsim/studio/scene/shared-document'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { searchTours } from '@waterfallsim/studio/scene/tour-search'
import { tourDuration, tours } from '@waterfallsim/studio/scene/tours'
import { appDirectory, findApps, type AppId } from '@waterfallsim/studio/ui/app-directory'
import { appNotes } from '@waterfallsim/studio/ui/app-notes'
import { searchSettings } from '@waterfallsim/studio/ui/catalog'
import type { Glide } from '@waterfallsim/studio/ui/setting-glides'
import { hears } from '@waterfallsim/studio/automation/automation'
import { automationTools } from '@waterfallsim/studio/automation/automation-tools'
import { bindingTools } from '@waterfallsim/studio/automation/binding-tools'
import { bookTools } from '@waterfallsim/studio/automation/book-tools'
import { sceneActions, tourActions, type AgentHost, type AgentTool, type Args, type View } from '@waterfallsim/studio/automation/host'
import { describeSettings, editable, pagination, named, namedScene, number, object, oneOf, page, query, reads, readsShared, readPatch, searchScenes, text } from '@waterfallsim/studio/automation/input'
import { logTools } from '@waterfallsim/studio/automation/log-tools'
import { macroTools } from '@waterfallsim/studio/automation/macro-tools'
import { mixTools } from '@waterfallsim/studio/automation/mix-tools'
import { musicTools } from '@waterfallsim/studio/automation/music-tools'
import { sceneTools } from '@waterfallsim/studio/automation/scene-tools'
import { tourTools } from '@waterfallsim/studio/automation/tour-tools'
import { viewTools } from '@waterfallsim/studio/automation/view-tools'
import { waterTools } from '@waterfallsim/studio/automation/water-tools'

function findSettings(host: AgentHost, args: Args) {
  const words = text(args, 'query').trim().toLowerCase()
  const search = (query: string) => searchSettings(query, host.settings).filter(editable)
  let found = search(words), part = ''
  // “time of day” finds nothing as a whole.
  if (!found.length) for (const word of words.split(/\s+/).filter((word) => word.length > 3)) {
    if (found.length) break
    found = search(word)
    part = word
  }
  // An agent often asks by the key itself, such as “rain”.
  const exact = found.filter((key) => key.toLowerCase() === words)
  return {
    ...page([...exact, ...found.filter((key) => !exact.includes(key))], args, describeSettings(host)),
    ...(found.length ? part ? { note: `Nothing has all of these words. These have “${part}”.` } : {}
      : { note: 'No setting has these words. Try one plain word for the thing itself, such as sunset, lightning, fog, colour or volume.' }),
  }
}

// These fields restart a shot or rebuild the banks on presence alone.
// They cannot be macro targets. Upstream also sets frameRadius implicitly.
const reframes = new Set<keyof Settings>([...framingKeys, 'path', 'riverEnabled', 'region', 'foliage', 'plantLayout', 'hempForm'])

function repeatsSettings(host: AgentHost, patch: Partial<Settings>, keys: (keyof Settings)[]) {
  const { settings, gliding } = host
  // Naming a moving slider stops it. An explicit sound level claims the
  // fader, and setting fire again can relight it.
  if (keys.some(key => settings[key] !== patch[key] || gliding.has(key as Parameter) || key === 'fire' || key.startsWith('audio'))) return false
  // Reapplying a liquid or a theme can still reset its dependent settings.
  const next = patchView(settings, patch)
  return (Object.keys(next) as (keyof Settings)[]).every(key => settings[key] === next[key])
}

export const agentTools: readonly AgentTool[] = [
  {
    name: 'get_status',
    title: 'Read the simulator',
    description: 'What WaterfallSim is showing now: scene, tour, A/B mix, pause, sound, camera and open apps. loading is true until a new scene is on screen. morphingInto is the scene a morph leads to. moving lists settings on their way to a value. screen tells which controls and panels show.',
    inputSchema: object(),
    annotations: readsShared,
    run: ({ scene, loading, waitingForMix, tour, mix, paused, orbiting, sound, view, apps, gliding, settings, input, screen, morphingInto }) => ({
      scene, loading: loading || !!waitingForMix, tour: tour ?? null, mix: mix ?? null, paused, frozenOrbit: orbiting, sound,
      // The speed of a camera path can follow a microphone too.
      camera: hears({ settings, input }) && (orbiting || settings.path !== 'Manual') ? null : view, openApps: [...apps],
      ...(morphingInto ? { morphingInto } : {}), screen,
      moving: Object.fromEntries([...gliding].map(([key, { to }]) => [key, to])),
    }),
  },
  {
    name: 'find_settings',
    title: 'Search settings',
    description: 'Search the settings of the waterfall, landscape, weather, light, camera, picture and sound. Returns each key with its place in the app, what it does, its value and its range or options, for change_settings. If the first ones don’t fit, raise limit.',
    inputSchema: object({ query: query('A name, place or option, for example “flow rate”, “moon” or “reverb”.'), ...pagination }, ['query']),
    annotations: readsShared,
    run: findSettings,
  },
  {
    name: 'get_settings',
    title: 'Read settings',
    description: 'Read settings by key. live is given where something such as an LFO or a macro is moving the value now, except while settings follow a microphone or other audio.',
    inputSchema: object({ keys: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 50 } }, ['keys']),
    annotations: readsShared,
    run(host, { keys }) {
      if (!Array.isArray(keys) || !keys.length || keys.length > 50) throw Error('keys must be a list of 1 to 50 setting keys.')
      const describe = describeSettings(host)
      return keys.map((key) => {
        try {
          return describe(String(key))
        } catch (error) {
          return { key: String(key), error: error instanceof Error ? error.message : String(error) }
        }
      })
    },
  },
  {
    name: 'change_settings',
    title: 'Change settings',
    description: 'Change one or more settings of the scene on screen. Nothing changes if any key or value is invalid. Returns the values afterwards. A tour that is playing goes on and takes these settings back at a later scene.',
    inputSchema: object({
      settings: {
        type: 'object', additionalProperties: { type: ['number', 'string', 'boolean'] }, minProperties: 1,
        description: 'Keys from find_settings with their new values, for example {"flow": 18, "rain": 40}.',
      },
      seconds: { type: 'number', minimum: 0, maximum: 600, description: 'Move numbers there gradually in this time. Everything else changes at once. Leave it out for no delay.' },
    }, ['settings']),
    annotations: {},
    run(host, args) {
      const patch = readPatch(args.settings)
      const seconds = number(args, 'seconds', 0, 600) ?? 0
      const keys = Object.keys(patch) as (keyof Settings)[]
      const gradual = new Map<Parameter, Glide>()
      const now: Record<string, unknown> = {}
      for (const key of keys) {
        const value = patch[key]
        const upstream = patch.path === 'Upstream' && (key === 'frameRadius' || key === 'path')
        if (seconds && typeof value === 'number' && Object.hasOwn(controls, key)) gradual.set(key as Parameter, { to: value, seconds })
        else if (!host.background || upstream || !reframes.has(key) || value !== host.settings[key] || host.gliding.has(key as Parameter)) now[key] = value
      }
      const rest = Object.keys(now).length ? now : undefined
      if (gradual.size) host.glide(gradual, rest)
      else if (rest && !(host.background && repeatsSettings(host, patch, keys))) host.change(rest)
      const refused = keys.filter((key) => !gradual.has(key as Parameter) && host.settings[key] !== patch[key])
      const automated = keys.filter((key) => host.settings.routes[key as Parameter])
      return {
        values: Object.fromEntries(keys.map((key) => [key, host.settings[key]])),
        ...(gradual.size ? { moving: Object.fromEntries([...gradual].map(([key, { to }]) => [key, to])), seconds } : {}),
        ...(refused.length ? { notApplied: refused } : {}),
        ...(automated.length ? { automated, note: 'Automation still moves these. stop_automation ends it.' } : {}),
      }
    },
  },
  {
    name: 'find_scenes',
    title: 'Search scenes',
    description: 'Search the library of ready-made scenes, for load_scene.',
    inputSchema: object({ query: query('A name, words from the description or a #tag. Leave it out to list from the start.'), ...pagination }),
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
      const { name, index } = namedScene(text(args, 'name'))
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
    inputSchema: object({ query: query('A name, or words about a scene in the tour. Leave it out to list from the start.'), ...pagination }),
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
    description: 'Move through the tour that is playing. hold stays at the current scene, resume carries on and stop ends the tour. go_to cuts to a scene by its number in read_tour.',
    inputSchema: object({
      action: { type: 'string', enum: tourActions },
      scene: { type: 'integer', minimum: 1, description: 'The number of the scene, for go_to. The first is 1.' },
    }, ['action']),
    annotations: { untrustedContentHint: true },
    run(host, args) {
      const action = oneOf(args, 'action', tourActions)
      if (!host.tour) throw Error('No tour is playing.')
      const scene = number(args, 'scene', 1, host.tour.scenes)
      if ((action === 'go_to') !== (scene !== undefined) || (scene !== undefined && !Number.isInteger(scene)))
        throw Error(`go_to, and no other action, takes scene: a whole number from 1 to ${host.tour.scenes}.`)
      host.controlTour(action, scene === undefined ? undefined : scene - 1)
      return { tour: host.tour ?? null }
    },
  },
  {
    name: 'find_apps',
    title: 'Search apps',
    description: 'Search the app windows of WaterfallSim, for set_app. Each has its own controls and drawings for one subject.',
    inputSchema: object({ query: query('A name, a subject such as “fire” or “synth”, or a #tag. Leave it out to list from the start.'), ...pagination }),
    annotations: reads,
    run: (host, args) => page(findApps(text(args, 'query')).ids, args, (id) =>
      ({ id, title: appDirectory[id].title, use: appNotes[id].use, open: host.apps.has(id) })),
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
    description: 'splash, skip (a stone) and drop (the object in the “ball” setting) play in the pool. pause, resume and step control time. sound_on and sound_off control sound. douse and relight control the fire. reset_view returns to the scene’s own camera. undo and redo go through the changes to the scene. orbit_on freezes the water and circles the camera around it. orbit_off stops the camera, and resume starts the water again.',
    inputSchema: object({
      action: { type: 'string', enum: sceneActions },
      x: { type: 'number', minimum: -10, maximum: 10, description: 'Metres right of the falls, for splash and drop.' },
      z: { type: 'number', minimum: -3, maximum: 15, description: 'Metres in front of the falls, for splash and drop.' },
    }, ['action']),
    annotations: { untrustedContentHint: true },
    async run(host, args) {
      const action = oneOf(args, 'action', sceneActions)
      const did = await host.act(action, number(args, 'x', -10, 10), number(args, 'z', -3, 15))
      if (action === 'sound_on' && host.sound !== 'running')
        throw Error('The browser has not started the sound. The person has to click the page once first.')
      return {
        done: action, scene: host.scene, paused: host.paused, sound: host.sound,
        ...(did ? { result: did } : action === 'undo' || action === 'redo'
          ? { note: `Nothing changed. There is nothing to ${action}, or the person is changing something right now.` } : {}),
      }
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
      const azimuth = number(args, 'azimuth', -360, 360)
      const elevation = number(args, 'elevation', -31, 88)
      const distance = number(args, 'distance', 0.45, 37)
      if (azimuth === undefined && elevation === undefined && distance === undefined && target === undefined)
        throw Error('Give an azimuth, elevation, distance or target.')
      host.moveCamera({
        ...(azimuth !== undefined ? { azimuth } : {}),
        ...(elevation !== undefined ? { elevation } : {}),
        ...(distance !== undefined ? { distance } : {}),
        ...(target !== undefined ? { target: target as View['target'] } : {}),
      })
      return host.view
    },
  },
  ...bindingTools,
  ...automationTools,
  ...tourTools,
  ...mixTools,
  ...sceneTools,
  ...waterTools,
  ...macroTools,
  ...musicTools,
  ...viewTools,
  ...bookTools,
  ...logTools,
]

/** Ordinary script edits and catalog commands both need a writable scene.
 * A queued fader move can still have A active when the dial points at B. */
function requireEditable(host: AgentHost, name?: string, args?: Args) {
  if (host.blocked) throw Error(host.blocked)
  if (host.waitingForMix && name !== 'mix_scenes' &&
      !(name === 'finish_mix' && args?.action !== 'apply') &&
      !(name === 'do_action' && ['pause', 'resume', 'sound_off'].includes(String(args?.action))))
    throw Error('The other side of the mix is loading. Wait for get_status to show loading false, or cancel the mix.')
}

/** Use the same validation for the in-page terminal and WebMCP. A synchronous
 * read stays synchronous so it can be used in a WaterfallScript expression. */
function invoke(tool: AgentTool, host: AgentHost, input: unknown, signal?: AbortSignal): unknown {
  if (signal?.aborted) throw Error('The request was cancelled.')
  if (input !== undefined && (!input || typeof input !== 'object' ||
    (Object.getPrototypeOf(input) !== Object.prototype && Object.getPrototypeOf(input) !== null)))
    throw Error('Provide the tool arguments as an object.')
  const args = (input ?? {}) as Args
  if (!tool.annotations.readOnlyHint) requireEditable(host, tool.name, args)
  const known = Object.keys(tool.inputSchema.properties)
  const unknown = Object.keys(args).filter((key) => !known.includes(key))
  if (unknown.length) throw Error(`${tool.name} has no ${unknown.join(', ')}. ${known.length ? `It takes ${known.join(', ')}.` : 'It takes nothing.'}`)
  return tool.run(host, args, signal)
}

/** Only catalogued operations cross this boundary. Never give a script the
 * host, a callable from the host, or access to arbitrary object properties. */
export function simulatorCommands(host: AgentHost, signal?: AbortSignal) {
  return {
    beforeEdit() {
      if (signal?.aborted) throw Error('The request was cancelled.')
      requireEditable(host)
    },
    call(name: string, input: Args) {
      const tool = agentTools.find(item => item.name === name)
      if (!tool) throw Error(`Unknown simulator operation ${name}.`)
      const reply = invoke(tool, host, input, signal)
      // A device or a closing window may never answer. Let the script queue
      // settle on disconnect and keep handling any eventual late rejection.
      if (!signal || !(reply instanceof Promise)) return reply
      return new Promise<unknown>((resolve, reject) => {
        const cancel = () => reject(Error('The request was cancelled.'))
        if (signal.aborted) cancel()
        else signal.addEventListener('abort', cancel, { once: true })
        reply.then(resolve, reject).finally(() => signal.removeEventListener('abort', cancel))
      })
    },
  }
}

/** An answer for the agent. Chrome drops the message of an error that a tool
 * throws, so a refusal is an answer too and says what to do instead. */
export async function runTool(tool: AgentTool, host: AgentHost, input: unknown, signal?: AbortSignal): Promise<unknown> {
  try {
    return await invoke(tool, host, input, signal)
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) }
  }
}
