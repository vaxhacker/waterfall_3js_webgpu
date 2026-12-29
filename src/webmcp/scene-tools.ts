import { lockGroups, motionModes, recipes, shuffleDefaults, type Lock, type Recipe } from '@waterfallsim/studio/scene/random'
import { sceneCatalog } from '@waterfallsim/studio/scene/scene-search'
import { transitions, type Transition } from '@waterfallsim/studio/scene/slides'
import type { AgentTool } from '@waterfallsim/studio/automation/host'
import { flag, named, number, object, oneOf, searchScenes, text } from '@waterfallsim/studio/automation/input'

const changes = (Object.keys(transitions) as Transition[]).filter((name) => name !== 'Cut')
const locks = Object.keys(lockGroups) as Lock[]
const styles = Object.keys(recipes) as Recipe[]
const amounts = ['remix', 'new', 'wild'] as const
const ways = ['next', 'previous', 'random'] as const
const restarts = ['automation', 'patterns'] as const

export const sceneTools: readonly AgentTool[] = [
  {
    name: 'morph_scene',
    title: 'Morph into a scene',
    description: 'Turn the scene on screen gradually into a library scene. It ends a tour or mix. loading in get_status stays true until the new scene is ready.',
    inputSchema: object({
      scene: { type: 'string', description: 'A name from find_scenes.' },
      seconds: { type: 'number', minimum: 0.5, maximum: 20, default: 4 },
      transition: { type: 'string', enum: changes, default: 'Soft morph' },
    }, ['scene']),
    annotations: {},
    run(host, args) {
      const { name, index } = named(sceneCatalog(), text(args, 'scene'), 'scene', searchScenes)
      const seconds = number(args, 'seconds', 0.5, 20) ?? 4
      const mode = args.transition === undefined ? 'Soft morph' : oneOf(args, 'transition', changes)
      host.morphTo(index, { mode, hold: 0, out: seconds / 2, in: seconds / 2 })
      return { morphingInto: name, seconds, transition: mode }
    },
  },
  {
    name: 'step_scene',
    title: 'Go to another scene',
    description: 'Go to the next or previous scene of the library, or to a random one, as the buttons beside the scene name do.',
    inputSchema: object({ to: { type: 'string', enum: ways } }, ['to']),
    annotations: {},
    run(host, args) {
      const to = oneOf(args, 'to', ways)
      host.browse(to)
      // Some come in with a morph, so the name is not there yet.
      return to === 'random' || host.loading ? { to, note: 'It is on its way. get_status has its name when it is there.' } : { to, scene: host.scene }
    },
  },
  {
    name: 'randomize_scene',
    title: 'Randomize the scene',
    description: 'Make up a scene. remix changes the one on screen, new makes one that fits together, and wild lets anything happen. The undo action of do_action brings the old one back.',
    inputSchema: object({
      amount: { type: 'string', enum: amounts, default: 'new' },
      style: { type: 'string', enum: styles, default: 'Any scene', description: 'A mood to stay in.' },
      motion: { type: 'string', enum: motionModes, default: 'Scene', description: 'Automation in the new scene. Scene leaves the choice to the scene.' },
      keep: { type: 'array', items: { type: 'string', enum: locks }, description: 'Parts that stay as they are.' },
      change_sound: { type: 'boolean', default: false },
      seed: { type: 'string', maxLength: 80, description: 'The same words make the same scene again.' },
    }),
    annotations: {},
    run(host, args) {
      const amount = args.amount === undefined ? 'new' : oneOf(args, 'amount', amounts)
      const recipe = args.style === undefined ? 'Any scene' : oneOf(args, 'style', styles)
      const motion = args.motion === undefined ? 'Scene' : oneOf(args, 'motion', motionModes)
      const { keep = [] } = args
      if (!Array.isArray(keep) || keep.some((part) => !locks.includes(part))) throw Error(`keep must be a list of: ${locks.join(', ')}.`)
      const seed = text(args, 'seed')
      const startedFrom = host.scene
      host.shuffle({
        ...shuffleDefaults, wild: amount === 'wild', remix: amount === 'remix', recipe, motion, locks: keep as Lock[],
        includeAudio: flag(args, 'change_sound', false), ...(seed ? { seed } : {}),
      })
      return { startedFrom, amount, style: recipe }
    },
  },
  {
    name: 'restart_motion',
    title: 'Restart motion',
    description: 'Start all LFOs of the scene from the beginning, or put the moving patterns in the picture back to their first position.',
    inputSchema: object({ what: { type: 'string', enum: restarts } }, ['what']),
    annotations: {},
    run(host, args) {
      const what = oneOf(args, 'what', restarts)
      host.restart(what)
      return { restarted: what }
    },
  },
]
