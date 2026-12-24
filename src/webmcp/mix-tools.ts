import { sceneCatalog } from '../sim/scene-search'
import type { AgentTool } from './host'
import { choiceKeys, named, number, object, oneOf, searchScenes, text } from './input'

const endings = ['apply', 'keep', 'cancel'] as const

export const mixTools: readonly AgentTool[] = [
  {
    name: 'mix_scenes',
    title: 'Mix two scenes',
    description: 'Blend the scene on screen, A, with another one, B. Give scene to start. position sets the blend, and sweep_seconds crosses over to the other scene. Without scene it moves the mix that is open. Changes to settings usually go to the side that shows more. A change stops a sweep, and a sweep stops slow changes.',
    inputSchema: object({
      scene: { type: 'string', description: 'The scene for B, a name from find_scenes.' },
      position: { type: 'number', minimum: 0, maximum: 100, description: '0 shows only A, 50 half of each and 100 only B.' },
      sweep_seconds: { type: 'number', minimum: 0.25, maximum: 30, description: 'Time for a full pass from one scene to the other, after position is set. From in between it takes less.' },
    }),
    annotations: {},
    run(host, args) {
      const position = number(args, 'position', 0, 100), seconds = number(args, 'sweep_seconds', 0.25, 30)
      const scene = args.scene === undefined ? undefined : named(sceneCatalog(), text(args, 'scene'), 'scene', searchScenes)
      if (!scene && !host.mix) throw Error('No mix is open. Give scene to start one with the scene on screen.')
      if (!scene && position === undefined && seconds === undefined) throw Error('Give scene, position or sweep_seconds.')
      if (scene) host.startMix(scene.index)
      if (position !== undefined) host.moveMix(position / 100)
      if (seconds !== undefined) host.sweepMix(seconds)
      return { mix: host.mix ?? null }
    },
  },
  {
    name: 'finish_mix',
    title: 'Finish the mix',
    description: 'apply makes one scene: numbers are blended, but the landscape, weather, sky and other choices come from the side that shows more. leftOut lists what the other side had. keep leaves both scenes live and only puts the mixer away. cancel goes back to the scene from before the mix.',
    inputSchema: object({ action: { type: 'string', enum: endings } }, ['action']),
    annotations: {},
    run(host, args) {
      const action = oneOf(args, 'action', endings)
      if (!host.mix) throw Error('No mix is open.')
      if (action === 'apply' && host.mix.style) throw Error('This mix shows one scene through parts of the other, which can’t become one scene. Use keep or cancel.')
      const weaker = action === 'apply' && host.mix.position > 0 && host.mix.position < 100 ? host.sides?.[host.mix.position > 50 ? 0 : 1] : undefined
      host.finishMix(action)
      if (action !== 'keep' && host.mix) throw Error('The mix is still open. The page could not finish it.')
      const leftOut = weaker && choiceKeys.filter((key) => weaker[key] !== host.settings[key])
      return {
        done: action, scene: host.scene, mix: host.mix ?? null,
        ...(weaker && leftOut?.length ? {
          leftOut: Object.fromEntries(leftOut.slice(0, 40).map((key) => [key, weaker[key]])),
          note: 'Bring any of these over with change_settings. To have both scenes whole, use keep instead of apply.',
        } : {}),
      }
    },
  },
]
